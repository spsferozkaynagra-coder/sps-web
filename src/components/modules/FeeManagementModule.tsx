import React, { useState, useEffect } from 'react';
import { FeeVoucher, FeeStructure, ClassItem, School } from '../../types';
import { api } from '../../services/api';
import { Modal } from '../common/Modal';
import { FeeVoucherModal } from '../common/FeeVoucherModal';
import { FeeVoucherFormModal } from '../common/FeeVoucherFormModal';
import { VoucherGenerationModal } from '../common/VoucherGenerationModal';
import { FeeStructureFormModal } from '../common/FeeStructureFormModal';
import {
  CreditCard,
  Search,
  Plus,
  Printer,
  Sparkles,
  Banknote,
  Calendar,
  Layers,
  ArrowRight,
  TrendingUp,
  Receipt,
  FilePlus,
  Edit,
  Trash2
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const FeeManagementModule: React.FC = () => {
  const [vouchers, setVouchers] = useState<FeeVoucher[]>([]);
  const [feeStructures, setFeeStructures] = useState<FeeStructure[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [school, setSchool] = useState<School | null>(null);

  const [activeTab, setActiveTab] = useState<'vouchers' | 'payments' | 'structures'>('vouchers');
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Fee Structure CRUD Modal state
  const [showStructureModal, setShowStructureModal] = useState(false);
  const [editingStructure, setEditingStructure] = useState<FeeStructure | null>(null);

  // Fee Voucher Form Modal (New / Edit)
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingVoucher, setEditingVoucher] = useState<FeeVoucher | null>(null);

  // Batch Voucher Generator Modal
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [batchClassId, setBatchClassId] = useState('');
  const [batchMonth, setBatchMonth] = useState(() =>
    new Date(Date.now() + 5 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
  );
  const [batchDueDate, setBatchDueDate] = useState(() => {
    const pkt = new Date(Date.now() + 5 * 60 * 60 * 1000);
    pkt.setUTCDate(10);
    if (pkt.getTime() < Date.now() + 5 * 60 * 60 * 1000) pkt.setUTCMonth(pkt.getUTCMonth() + 1);
    return pkt.toISOString().split('T')[0];
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const loadSeqRef = React.useRef(0);

  // Voucher preview modal
  const [selectedVoucher, setSelectedVoucher] = useState<FeeVoucher | null>(null);
  const [showVoucherModal, setShowVoucherModal] = useState(false);

  const loadData = async () => {
    const seq = ++loadSeqRef.current;
    try {
      const [vchs, fstructs, cls, schools] = await Promise.all([
        api.getFeeVouchers({
          status: statusFilter || undefined,
          search: searchQuery || undefined
        }),
        api.getFeeStructures(),
        api.getClasses(),
        api.getSchools()
      ]);
      if (seq !== loadSeqRef.current) return;
      const safeClasses = Array.isArray(cls) ? cls : [];
      setVouchers(Array.isArray(vchs) ? vchs : []);
      setFeeStructures(Array.isArray(fstructs) ? fstructs : []);
      setClasses(safeClasses);
      if (safeClasses.length > 0) {
        setBatchClassId((prev) => (prev && safeClasses.some((c) => c.id === prev) ? prev : safeClasses[0].id));
      }
      setSchool(Array.isArray(schools) && schools.length > 0 ? schools[0] : null);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, searchQuery ? 300 : 0);
    return () => {
      clearTimeout(timer);
      loadSeqRef.current += 1;
    };
  }, [statusFilter, searchQuery]);

  const handleGenerateBatchVouchers = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsGenerating(true);
    try {
      const res = await api.generateBatchFeeVouchers({
        classId: batchClassId,
        billingMonth: batchMonth,
        dueDate: batchDueDate
      });
      confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
      setShowBatchModal(false);
      await loadData();
      alert(`Success! Generated ${res.generatedCount} monthly fee vouchers for ${batchMonth}!`);
    } catch (e: any) {
      alert('Failed to generate vouchers: ' + e.message);
    } finally {
      setIsGenerating(false);
    }
  };

  // Metrics (safe numeric coercion prevents NaN on partial records)
  const totalReceivables = vouchers.reduce((acc, v) => acc + (Number(v.totalAmount) || 0), 0);
  const totalCollected = vouchers.reduce((acc, v) => acc + (Number(v.paidAmount) || 0), 0);
  const totalOutstanding = vouchers.reduce((acc, v) => acc + (Number(v.dueAmount) || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-rose-400" />
            <span>Fee Structures, Challan Generation & Bursar Counter</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Automate monthly voucher generation, collect tuition dues, and print 2-part (student & School) challans
          </p>
        </div>

        <div className="flex items-center gap-2 flex-nowrap shrink-0 overflow-x-auto">
          <button
            onClick={() => {
              setEditingStructure(null);
              setShowStructureModal(true);
            }}
            className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-indigo-500/20 transition-all border border-indigo-400/30 whitespace-nowrap"
          >
            <Layers className="w-4 h-4" />
            <span>+ Fee Schedule</span>
          </button>

          <button
            id="create-fee-voucher-form-button"
            onClick={() => {
              setEditingVoucher(null);
              setShowFormModal(true);
            }}
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-emerald-500/20 transition-all border border-emerald-400/30 whitespace-nowrap"
          >
            <FilePlus className="w-4 h-4" />
            <span>+ Create Fee Voucher</span>
          </button>

          <button
            id="batch-generate-vouchers-button"
            onClick={() => setShowBatchModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-rose-600 hover:bg-rose-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-rose-500/20 transition-all whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            <span>Generate Fee Vouchers</span>
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
          <span className="text-xs font-semibold text-slate-400">Total Billed Revenue</span>
          <p className="text-xl font-bold text-white mt-1">PKR {(totalReceivables || 0).toLocaleString()}</p>
          <span className="text-[11px] text-slate-500">Total Invoiced to date</span>
        </div>

        <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
          <span className="text-xs font-semibold text-emerald-400">Collected Revenue</span>
          <p className="text-xl font-bold text-emerald-300 mt-1">PKR {(totalCollected || 0).toLocaleString()}</p>
          <span className="text-[11px] text-emerald-500">Real-time collections</span>
        </div>

        <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
          <span className="text-xs font-semibold text-rose-400">Pending Receivables</span>
          <p className="text-xl font-bold text-rose-300 mt-1">PKR {(totalOutstanding || 0).toLocaleString()}</p>
          <span className="text-[11px] text-rose-500">Outstanding fee balance</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/10 glass-panel px-4 rounded-2xl shadow-xl shadow-black/20 overflow-x-auto">
        <button
          onClick={() => setActiveTab('vouchers')}
          className={`py-3.5 px-4 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'vouchers' ? 'border-rose-500 text-rose-400' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Fee Vouchers Register ({vouchers.length})
        </button>
        <button
          onClick={() => setActiveTab('payments')}
          className={`py-3.5 px-4 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'payments' ? 'border-rose-500 text-rose-400' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Receipt className="w-3.5 h-3.5 text-emerald-400" />
          <span>Payment History & Receipts ({vouchers.flatMap(v => v.payments || []).length})</span>
        </button>
        <button
          onClick={() => setActiveTab('structures')}
          className={`py-3.5 px-4 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'structures' ? 'border-rose-500 text-rose-400' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Institutional Fee Schedules ({feeStructures.length})
        </button>
      </div>

      {activeTab === 'vouchers' && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 glass-panel p-4 rounded-2xl shadow-xl shadow-black/20">
            <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl text-xs font-semibold border border-white/10">
              <button
                onClick={() => setStatusFilter('')}
                className={`px-3 py-1 rounded-lg transition-colors ${!statusFilter ? 'bg-white/20 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
              >
                All
              </button>
              <button
                onClick={() => setStatusFilter('unpaid')}
                className={`px-3 py-1 rounded-lg transition-colors ${statusFilter === 'unpaid' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' : 'text-slate-400 hover:text-slate-200'}`}
              >
                Unpaid
              </button>
              <button
                onClick={() => setStatusFilter('paid')}
                className={`px-3 py-1 rounded-lg transition-colors ${statusFilter === 'paid' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'text-slate-400 hover:text-slate-200'}`}
              >
                Paid
              </button>
              <button
                onClick={() => setStatusFilter('partial')}
                className={`px-3 py-1 rounded-lg transition-colors ${statusFilter === 'partial' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'text-slate-400 hover:text-slate-200'}`}
              >
                Partial
              </button>
            </div>

            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search voucher #, student or roll #..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-rose-400 backdrop-blur-sm"
              />
            </div>
          </div>

          {/* Vouchers Table */}
          <div className="glass-panel rounded-2xl shadow-xl shadow-black/20 overflow-hidden">
            <table className="w-full text-xs text-left">
              <thead className="bg-white/5 text-slate-300 uppercase text-[11px] font-bold border-b border-white/10">
                <tr>
                  <th className="py-3 px-4">Voucher Number</th>
                  <th className="py-3 px-4">Student Details</th>
                  <th className="py-3 px-4">Billing Month</th>
                  <th className="py-3 px-4">Total Fee</th>
                  <th className="py-3 px-4">Paid (PKR)</th>
                  <th className="py-3 px-4 font-bold">Balance Due</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-200">
                {(vouchers || []).map((v) => (
                  <tr key={v.id} className="hover:bg-white/5 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-white">{v.voucherNumber}</td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-white block">{v.studentName}</span>
                      <span className="text-[11px] text-slate-400">ID: {v.studentId} | Roll #{v.rollNumber}</span>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-300">{v.billingMonth}</td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-white">PKR {(v.totalAmount || 0).toLocaleString()}</td>
                    <td className="py-3.5 px-4 font-mono text-emerald-400">PKR {(v.paidAmount || 0).toLocaleString()}</td>
                    <td className="py-3.5 px-4 font-mono font-bold text-rose-400">PKR {(v.dueAmount || 0).toLocaleString()}</td>
                    <td className="py-3.5 px-4 text-slate-300">{v.dueDate}</td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase border ${
                        v.status === 'paid' ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' :
                        v.status === 'partial' ? 'bg-amber-500/15 text-amber-300 border-amber-500/30' :
                        'bg-rose-500/15 text-rose-300 border-rose-500/30'
                      }`}>
                        {v.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right flex items-center justify-end gap-1.5">
                      <button
                        id={`edit-voucher-form-${v.id}-button`}
                        onClick={() => {
                          setEditingVoucher(v);
                          setShowFormModal(true);
                        }}
                        className="p-1.5 bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white rounded-xl text-xs font-semibold border border-white/15 transition-all"
                        title="Edit Voucher Details"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>

                      <button
                        id={`open-voucher-${v.id}-button`}
                        onClick={() => {
                          setSelectedVoucher(v);
                          setShowVoucherModal(true);
                        }}
                        className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border border-white/15 transition-all shadow-sm"
                      >
                        <Printer className="w-3.5 h-3.5 text-rose-400" />
                        <span>{v.status === 'paid' ? 'Print Challan' : 'Collect Fee'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'payments' && (
        <div className="space-y-4">
          <div className="glass-panel p-4 rounded-2xl shadow-xl shadow-black/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Receipt className="w-4 h-4 text-emerald-400" />
                <span>All Received Payment Transactions & Receipts Ledger</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Complete audit history of who paid, when, payment method, reference #, and receiving officer.
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search ref #, student or voucher..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-400 backdrop-blur-sm"
              />
            </div>
          </div>

          <div className="glass-panel rounded-2xl shadow-xl shadow-black/20 overflow-hidden">
            <table className="w-full text-xs text-left">
              <thead className="bg-white/5 text-slate-300 uppercase text-[11px] font-bold border-b border-white/10">
                <tr>
                  <th className="py-3 px-4">Payment Date</th>
                  <th className="py-3 px-4">Student & Roll #</th>
                  <th className="py-3 px-4">Voucher & Month</th>
                  <th className="py-3 px-4">Payment Method (Channel)</th>
                  <th className="py-3 px-4">Trx Ref / Cheque #</th>
                  <th className="py-3 px-4 font-bold text-emerald-400">Amount Paid</th>
                  <th className="py-3 px-4">Received / Verified By</th>
                  <th className="py-3 px-4 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-200">
                {(() => {
                  const allPayments = (vouchers || []).flatMap(v =>
                    (v.payments || []).map(p => ({
                      ...p,
                      voucher: v,
                      studentName: v.studentName,
                      studentId: v.studentId,
                      rollNumber: v.rollNumber,
                      voucherNumber: v.voucherNumber,
                      billingMonth: v.billingMonth
                    }))
                  ).filter(p => {
                    const q = searchQuery.toLowerCase();
                    return !q ||
                      (p.studentName || '').toLowerCase().includes(q) ||
                      (p.studentId || '').toLowerCase().includes(q) ||
                      (p.voucherNumber || '').toLowerCase().includes(q) ||
                      (p.transactionRef || '').toLowerCase().includes(q) ||
                      (p.paymentMethod || '').toLowerCase().includes(q);
                  });

                  if (allPayments.length === 0) {
                    return (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-400">
                          No payment receipts found. Select a voucher from "Fee Vouchers Register" to collect payments.
                        </td>
                      </tr>
                    );
                  }

                  return allPayments.map((p, idx) => (
                    <tr key={p.paymentId || idx} className="hover:bg-white/5 transition-colors">
                      <td className="py-3.5 px-4 font-mono text-slate-300">{p.paymentDate}</td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-white block">{p.studentName}</span>
                        <span className="text-[11px] text-slate-400">ID: {p.studentId} | Roll #{p.rollNumber}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-mono font-bold text-indigo-300 block">{p.voucherNumber}</span>
                        <span className="text-[11px] text-slate-400">{p.billingMonth}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase bg-white/10 text-white border border-white/15">
                          {p.paymentMethod === 'online' ? '🌐 1Link / KuickPay' :
                           p.paymentMethod === 'bank_transfer' ? '🏛️ Bank Transfer' :
                           p.paymentMethod === 'cheque' ? '📜 Cheque / DD' : '💵 Cash Desk'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-300">{p.transactionRef || 'N/A'}</td>
                      <td className="py-3.5 px-4 font-mono font-bold text-emerald-400 text-sm">
                        + PKR {(p.amount || 0).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-300">
                        {p.receivedByUserName || 'Accounts Officer'}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => {
                            setSelectedVoucher(p.voucher);
                            setShowVoucherModal(true);
                          }}
                          className="px-2.5 py-1 bg-white/10 hover:bg-emerald-600 text-white rounded-lg text-xs font-semibold border border-white/15 transition-all inline-flex items-center gap-1"
                        >
                          <Printer className="w-3 h-3 text-emerald-400" />
                          <span>Receipt</span>
                        </button>
                      </td>
                    </tr>
                  ));
                })()}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'structures' && (
        <div className="space-y-4">
          <div className="glass-panel p-4 rounded-2xl shadow-xl shadow-black/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-400" />
                <span>Class-wise Fee Schedules & Tariff Register</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Manage monthly tuition fees, admission charges, lab/library fees, and fine rules for each class.
              </p>
            </div>
            <button
              onClick={() => {
                setEditingStructure(null);
                setShowStructureModal(true);
              }}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-500/20 transition-all flex items-center gap-1.5 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>+ Add / Configure Fee Schedule</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {(feeStructures || []).map((fs) => {
              const cls = (classes || []).find(c => c.id === fs.classId);
              const totalAmt = fs.totalMonthlyAmount || fs.totalAmount || 0;
              const headsList = fs.heads || [
                { headName: 'Tuition Fee', amount: fs.breakdown?.tuitionFee || 0, type: 'Monthly' },
                ...(fs.breakdown?.examFee ? [{ headName: 'Exam Fee', amount: fs.breakdown.examFee, type: 'Monthly' }] : []),
                ...(fs.breakdown?.admissionFee ? [{ headName: 'Admission Fee', amount: fs.breakdown.admissionFee, type: 'One-Time' }] : []),
                ...(fs.breakdown?.transportFee ? [{ headName: 'Transport Fee', amount: fs.breakdown.transportFee, type: 'Monthly' }] : []),
                ...(fs.breakdown?.labFee ? [{ headName: 'Lab Charges', amount: fs.breakdown.labFee, type: 'Monthly' }] : []),
                ...(fs.breakdown?.libraryFee ? [{ headName: 'Library Fee', amount: fs.breakdown.libraryFee, type: 'Monthly' }] : []),
                ...(fs.breakdown?.otherCharges ? [{ headName: 'Other Charges', amount: fs.breakdown.otherCharges, type: 'Monthly' }] : [])
              ];

              return (
                <div key={fs.id} className="glass-panel rounded-2xl p-5 shadow-xl shadow-black/20 flex flex-col justify-between border border-white/10 hover:border-indigo-400/40 transition-all">
                  <div>
                    <div className="flex items-center justify-between pb-3 border-b border-white/10">
                      <div>
                        <h3 className="text-base font-bold text-white">{cls?.name || fs.name || fs.classId}</h3>
                        <span className="text-[11px] text-indigo-300 font-semibold uppercase tracking-wider block">
                          Academic Schedule
                        </span>
                      </div>
                      <span className="text-xs font-mono font-bold bg-indigo-500/20 text-indigo-300 px-3 py-1 rounded-xl border border-indigo-500/30">
                        PKR {totalAmt.toLocaleString()}/mo
                      </span>
                    </div>

                    <div className="mt-3 space-y-2 text-xs">
                      {headsList.map((h, i) => (
                        <div key={i} className="flex justify-between py-1 border-b border-dashed border-white/10">
                          <span className="text-slate-300 font-medium">{h.headName} <span className="text-[11px] text-slate-500">({h.type})</span></span>
                          <span className="font-mono font-semibold text-white">PKR {(h.amount || 0).toLocaleString()}</span>
                        </div>
                      ))}

                      {fs.breakdown?.lateFinePerDay !== undefined && (
                        <div className="pt-1 text-[11px] text-rose-300 flex justify-between font-mono">
                          <span>Late Fine Per Day:</span>
                          <span className="font-bold">+ PKR {fs.breakdown.lateFinePerDay}/day</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                    <button
                      onClick={() => {
                        setEditingStructure(fs);
                        setShowStructureModal(true);
                      }}
                      className="flex-1 py-1.5 bg-white/10 hover:bg-indigo-600 text-white rounded-xl text-xs font-semibold border border-white/15 transition-all flex items-center justify-center gap-1.5"
                    >
                      <Edit className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Edit Schedule</span>
                    </button>

                    <button
                      onClick={async () => {
                        if (!confirm(`Delete fee schedule for ${cls?.name || fs.classId}?`)) return;
                        try {
                          await api.deleteFeeStructure(fs.id);
                          await loadData();
                        } catch (err: any) {
                          alert('Failed to delete: ' + err.message);
                        }
                      }}
                      className="px-2.5 py-1.5 bg-rose-900/30 hover:bg-rose-600 text-rose-300 hover:text-white rounded-xl text-xs font-semibold border border-rose-500/30 transition-all flex items-center gap-1"
                      title="Delete fee schedule"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Fee Structure CRUD Modal */}
      {showStructureModal && (
        <FeeStructureFormModal
          existingStructure={editingStructure}
          classes={classes}
          onClose={() => {
            setShowStructureModal(false);
            setEditingStructure(null);
          }}
          onSaved={async () => {
            await loadData();
            setShowStructureModal(false);
            setEditingStructure(null);
          }}
        />
      )}

      {/* 3-Mode Voucher Generation Modal */}
      {showBatchModal && (
        <VoucherGenerationModal
          onClose={() => setShowBatchModal(false)}
          onSuccess={async () => {
            await loadData();
          }}
          onOpenIndividualForm={(stdId) => {
            setShowBatchModal(false);
            setEditingVoucher(null);
            setShowFormModal(true);
          }}
        />
      )}

      {/* Printable 3-Part Bank Challan Modal */}
      <FeeVoucherModal
        voucher={selectedVoucher}
        school={school}
        isOpen={showVoucherModal}
        onClose={() => setShowVoucherModal(false)}
        onPaymentSuccess={async () => {
          await loadData();
          setShowVoucherModal(false);
        }}
        canRecordPayment={true}
      />

      {/* Fee Voucher Form Modal (New / Edit) */}
      {showFormModal && (
        <FeeVoucherFormModal
          existingVoucher={editingVoucher}
          onClose={() => {
            setShowFormModal(false);
            setEditingVoucher(null);
          }}
          onVoucherSaved={async (v) => {
            await loadData();
            setShowFormModal(false);
            setEditingVoucher(null);
          }}
          onPrintPreview={(v) => {
            setSelectedVoucher(v);
            setShowFormModal(false);
            setShowVoucherModal(true);
          }}
        />
      )}
    </div>
  );
};
