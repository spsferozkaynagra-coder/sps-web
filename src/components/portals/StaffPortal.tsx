import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { FeeVoucher, SchoolStats } from '../../types';
import { api } from '../../services/api';
import {
  CreditCard,
  Search,
  CheckCircle2,
  Printer,
  Banknote,
  FileCheck,
  Building2,
  ArrowRight,
  TrendingUp,
  Receipt
} from 'lucide-react';
import { FeeVoucherModal } from '../common/FeeVoucherModal';

export const StaffPortal: React.FC = () => {
  const { currentUser, activeSchool, setActiveModule } = useAuth();
  const [stats, setStats] = useState<SchoolStats | null>(null);
  const [vouchers, setVouchers] = useState<FeeVoucher[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVoucher, setSelectedVoucher] = useState<FeeVoucher | null>(null);
  const [showVoucherModal, setShowVoucherModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [statsData, vouchersData] = await Promise.all([
        api.getStats(),
        api.getFeeVouchers()
      ]);
      setStats(statsData);
      setVouchers(vouchersData);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredVouchers = vouchers.filter((v) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      (v.voucherNumber || '').toLowerCase().includes(q) ||
      (v.studentName || '').toLowerCase().includes(q) ||
      (v.rollNumber || '').toLowerCase().includes(q) ||
      (v.studentId || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Staff Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-950/40 via-slate-900/60 to-purple-950/40 backdrop-blur-xl rounded-2xl p-6 text-white shadow-xl border border-white/15">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-[11px] font-semibold border border-blue-500/30 flex items-center gap-1">
                <Receipt className="w-3 h-3" /> Accounts, Bursar & Front Desk
              </span>
            </div>
            <h2 className="text-xl font-extrabold tracking-tight text-white">Staff Operations & Cashier Counter</h2>
            <p className="text-xs text-slate-300 mt-1 max-w-xl">
              Officer: {currentUser?.name}. Real-time fee collection, voucher verification, payment receipts, and admissions processing.
            </p>
          </div>
          <button
            onClick={() => setActiveModule('fees')}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-blue-500/20 transition-all shrink-0 flex items-center gap-1.5"
          >
            <CreditCard className="w-4 h-4" />
            <span>Open Fee Management Module</span>
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Collected Revenue</span>
            <span className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              <Banknote className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl font-bold text-white mt-2">PKR {(stats?.totalFeeCollected || 0).toLocaleString()}</p>
          <p className="text-[11px] text-emerald-400 mt-1.5 font-medium">Recorded in Accounts</p>
        </div>

        <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Outstanding Receivables</span>
            <span className="p-2.5 rounded-xl bg-rose-500/15 text-rose-300 border border-rose-500/30">
              <CreditCard className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl font-bold text-white mt-2">PKR {(stats?.totalFeeOutstanding || 0).toLocaleString()}</p>
          <p className="text-[11px] text-rose-400 mt-1.5 font-medium">Pending Vouchers</p>
        </div>

        <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Admissions Desk</span>
            <span className="p-2.5 rounded-xl bg-purple-500/15 text-purple-300 border border-purple-500/30">
              <FileCheck className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-white mt-2">{stats?.pendingAdmissions || 0}</p>
          <button
            onClick={() => setActiveModule('admissions')}
            className="text-[11px] text-blue-400 hover:text-blue-300 font-medium flex items-center gap-1 mt-1.5 transition-colors"
          >
            Admissions Desk <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Active Students</span>
            <span className="p-2.5 rounded-xl bg-blue-500/15 text-blue-300 border border-blue-500/30">
              <Building2 className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-white mt-2">{stats?.totalStudents || 0}</p>
          <p className="text-[11px] text-slate-400 mt-1.5">Class 6–10 Rosters</p>
        </div>
      </div>

      {/* Fee Collection Counter & Voucher Search */}
      <div className="glass-panel rounded-2xl shadow-xl shadow-black/20 overflow-hidden">
        <div className="p-5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/[0.02]">
          <div>
            <h3 className="text-sm font-bold text-white">Fee Voucher Verification & Payment Desk</h3>
            <p className="text-xs text-slate-400 mt-0.5">Search by student name, roll number, or challan number to collect payment and print official receipt</p>
          </div>
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search voucher #, student, roll #..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:ring-1 focus:ring-blue-400 focus:outline-none backdrop-blur-sm"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-white/5 text-slate-300 uppercase text-[11px] font-bold border-b border-white/10">
              <tr>
                <th className="py-3 px-4">Voucher Number</th>
                <th className="py-3 px-4">Student Details</th>
                <th className="py-3 px-4">Billing Month</th>
                <th className="py-3 px-4">Total (PKR)</th>
                <th className="py-3 px-4">Due (PKR)</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-200">
              {filteredVouchers.map((v) => (
                <tr key={v.id} className="hover:bg-white/5 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-blue-300">{v.voucherNumber}</td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-white">{v.studentName}</div>
                    <div className="text-[11px] text-slate-400">ID: {v.studentId} | Roll #{v.rollNumber}</div>
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-300">{v.billingMonth}</td>
                  <td className="py-3.5 px-4 font-mono text-slate-300">{(v.totalAmount || 0).toLocaleString()}</td>
                  <td className="py-3.5 px-4 font-mono font-bold text-white">{(v.dueAmount || 0).toLocaleString()}</td>
                  <td className="py-3.5 px-4 text-slate-400">{v.dueDate}</td>
                  <td className="py-3.5 px-4 text-center">
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase border ${
                      v.status === 'paid' ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' :
                      v.status === 'partial' ? 'bg-amber-500/15 text-amber-300 border-amber-500/30' :
                      v.status === 'overdue' ? 'bg-rose-500/15 text-rose-300 border-rose-500/30' :
                      'bg-white/10 text-slate-300 border-white/10'
                    }`}>
                      {v.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      id={`staff-collect-voucher-${v.id}-button`}
                      onClick={() => {
                        setSelectedVoucher(v);
                        setShowVoucherModal(true);
                      }}
                      className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-xl text-xs transition-colors shadow-xs"
                    >
                      {v.status === 'paid' ? 'View Voucher' : 'Collect Fee'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <FeeVoucherModal
        voucher={selectedVoucher}
        school={activeSchool}
        isOpen={showVoucherModal}
        onClose={() => setShowVoucherModal(false)}
        onPaymentSuccess={async () => {
          await loadData();
          setShowVoucherModal(false);
        }}
        canRecordPayment={true}
      />
    </div>
  );
};
