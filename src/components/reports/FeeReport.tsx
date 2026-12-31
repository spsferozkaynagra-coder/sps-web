import React, { useState } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import { FeeVoucher, ClassItem } from '../../types';
import {
  DollarSign,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Filter,
  Search,
  Receipt
} from 'lucide-react';

interface Props {
  vouchers: FeeVoucher[];
  classes?: ClassItem[];
}

export const FeeReport: React.FC<Props> = ({ vouchers, classes = [] }) => {
  const [filterClass, setFilterClass] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Filter vouchers based on selection
  const filteredVouchers = vouchers.filter(v => {
    const matchClass = filterClass === 'all' || v.classId === filterClass;
    const matchSearch = searchTerm === '' ||
      v.studentName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.voucherNumber?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchClass && matchSearch;
  });

  const totalBilled = filteredVouchers.reduce((sum, v) => sum + (v.totalAmount || 0), 0);
  const totalCollected = filteredVouchers.reduce((sum, v) => sum + (v.paidAmount || 0), 0);
  const totalOutstanding = filteredVouchers.reduce((sum, v) => sum + (v.dueAmount || Math.max(0, (v.totalAmount || 0) - (v.paidAmount || 0))), 0);
  const recoveryRate = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0;

  const paidCount = filteredVouchers.filter(v => v.status === 'paid').length;
  const partialCount = filteredVouchers.filter(v => v.status === 'partial').length;
  const dueCount = filteredVouchers.filter(v => v.status === 'due' || (v.status !== 'paid' && v.status !== 'partial' && v.status !== 'overdue')).length;
  const overdueCount = filteredVouchers.filter(v => v.status === 'overdue').length;

  const statusPieData = [
    { name: 'Fully Paid', value: paidCount, amount: filteredVouchers.filter(v => v.status === 'paid').reduce((s, v) => s + v.paidAmount, 0), color: '#10b981' },
    { name: 'Partially Paid', value: partialCount, amount: filteredVouchers.filter(v => v.status === 'partial').reduce((s, v) => s + v.paidAmount, 0), color: '#3b82f6' },
    { name: 'Pending Due', value: dueCount, amount: filteredVouchers.filter(v => v.status === 'due').reduce((s, v) => s + v.dueAmount, 0), color: '#f59e0b' },
    { name: 'Overdue / Late', value: overdueCount, amount: filteredVouchers.filter(v => v.status === 'overdue').reduce((s, v) => s + v.dueAmount, 0), color: '#ef4444' }
  ].filter(d => d.value > 0);

  // Breakdown by Fee Heads
  const headTotals = filteredVouchers.reduce(
    (acc, v) => {
      const b = v.breakdown || ({} as any);
      acc.tuition += b.tuitionFee || 0;
      acc.admission += b.admissionFee || 0;
      acc.exam += b.examFee || 0;
      acc.transport += b.transportFee || 0;
      acc.lab += b.labFee || 0;
      acc.other += (b.otherCharges || 0) + (b.libraryFee || 0);
      return acc;
    },
    { tuition: 0, admission: 0, exam: 0, transport: 0, lab: 0, other: 0 }
  );

  const feeHeadBarData = [
    { name: 'Tuition', amount: headTotals.tuition, fill: '#6366f1' },
    { name: 'Exam', amount: headTotals.exam, fill: '#8b5cf6' },
    { name: 'Admission', amount: headTotals.admission, fill: '#ec4899' },
    { name: 'Transport', amount: headTotals.transport, fill: '#06b6d4' },
    { name: 'Lab/Library', amount: headTotals.lab + headTotals.other, fill: '#14b8a6' },
  ].filter(d => d.amount > 0);

  const exportCSV = () => {
    const headers = ['Voucher Number', 'Student Name', 'Billing Month', 'Total Amount', 'Paid Amount', 'Due Amount', 'Status', 'Due Date'];
    const rows = filteredVouchers.map(v => [
      v.voucherNumber,
      `"${v.studentName}"`,
      v.billingMonth,
      v.totalAmount,
      v.paidAmount,
      v.dueAmount,
      v.status,
      v.dueDate
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `fee_report_${new Date().toISOString().slice(0, 10)}.csv`);
    void import('../../utils/driveArchiveHelper').then(({ archiveCsvToDrive }) => archiveCsvToDrive({ fileName: `fee_report_${new Date().toISOString().slice(0, 10)}.csv`, csvContent: csvContent, driveCategory: 'Fee Reports', scope: 'school' }));
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-800/60 p-4 rounded-2xl border border-slate-700/60">
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search student or voucher #..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 text-xs text-white rounded-xl pl-9 pr-3 py-2 focus:outline-none focus:border-indigo-500"
            />
          </div>
          <select
            value={filterClass}
            onChange={e => setFilterClass(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-xs text-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
          >
            <option value="all">All Classes</option>
            {classes.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <button
          onClick={exportCSV}
          className="flex items-center gap-2 px-3.5 py-2 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 rounded-xl text-xs font-semibold transition-all shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Total Invoiced</span>
            <div className="p-2 bg-indigo-500/10 rounded-xl text-indigo-400">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-white mt-2">PKR {totalBilled.toLocaleString()}</p>
          <p className="text-[11px] text-slate-400 mt-1">{filteredVouchers.length} Total Vouchers</p>
        </div>

        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Total Collected</span>
            <div className="p-2 bg-emerald-500/10 rounded-xl text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-emerald-400 mt-2">PKR {totalCollected.toLocaleString()}</p>
          <div className="flex items-center gap-1.5 mt-1 text-[11px] text-emerald-400/90 font-semibold">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>{recoveryRate}% Recovery Rate</span>
          </div>
        </div>

        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Outstanding Due</span>
            <div className="p-2 bg-rose-500/10 rounded-xl text-rose-400">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-rose-400 mt-2">PKR {totalOutstanding.toLocaleString()}</p>
          <p className="text-[11px] text-rose-300/80 mt-1">{overdueCount + dueCount} Unpaid Vouchers</p>
        </div>

        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Collection Status</span>
            <div className="p-2 bg-amber-500/10 rounded-xl text-amber-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mt-2">
            <p className="text-2xl font-bold text-white">{paidCount}</p>
            <span className="text-xs text-slate-400">/ {filteredVouchers.length} paid</span>
          </div>
          <div className="w-full bg-slate-700 h-1.5 rounded-full mt-2 overflow-hidden">
            <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${recoveryRate}%` }} />
          </div>
        </div>
      </div>

      {/* Visual Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Fee Collection Status Donut */}
        <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700/80">
          <h3 className="text-sm font-bold text-white mb-1">Voucher Status Distribution</h3>
          <p className="text-xs text-slate-400 mb-4">Breakdown of active fee vouchers by payment state</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusPieData}
                  innerRadius={65}
                  outerRadius={85}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {statusPieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any, name: any, item: any) => [
                    `${val} vouchers (PKR ${(item.payload?.amount || 0).toLocaleString()})`,
                    name
                  ]}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                />
                <Legend
                  verticalAlign="bottom"
                  formatter={(val: string) => <span className="text-xs text-slate-300 ml-1">{val}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Fee Heads Revenue Distribution */}
        <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700/80">
          <h3 className="text-sm font-bold text-white mb-1">Revenue by Fee Heads</h3>
          <p className="text-xs text-slate-400 mb-4">Contribution of Tuition, Exams, Transport & Other Fees</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={feeHeadBarData} layout="vertical" margin={{ left: 20, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
                <XAxis type="number" stroke="#94a3b8" tickFormatter={v => `PKR ${(v / 1000)}k`} />
                <YAxis dataKey="name" type="category" stroke="#94a3b8" width={80} />
                <Tooltip
                  formatter={(val: any) => [`PKR ${Number(val).toLocaleString()}`, 'Total Invoiced']}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                />
                <Bar dataKey="amount" radius={[0, 8, 8, 0]}>
                  {feeHeadBarData.map((entry, idx) => (
                    <Cell key={`bar-${idx}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Defaulters / Pending Vouchers Table */}
      <div className="bg-slate-800/80 rounded-2xl border border-slate-700/80 overflow-hidden">
        <div className="p-4 border-b border-slate-700/80 flex items-center justify-between">
          <div>
            <h4 className="text-sm font-bold text-white">Pending & Overdue Vouchers List</h4>
            <p className="text-xs text-slate-400">Students requiring fee recovery follow-up</p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-400 text-xs font-semibold border border-rose-500/20">
            {filteredVouchers.filter(v => v.status !== 'paid').length} Pending
          </span>
        </div>

        <div className="overflow-x-auto max-h-72 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/60 text-slate-400 sticky top-0 border-b border-slate-700/80">
              <tr>
                <th className="p-3">Voucher #</th>
                <th className="p-3">Student Name</th>
                <th className="p-3">Month</th>
                <th className="p-3">Total Amount</th>
                <th className="p-3">Paid</th>
                <th className="p-3">Due Balance</th>
                <th className="p-3">Due Date</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50 text-slate-300">
              {filteredVouchers.filter(v => v.status !== 'paid').slice(0, 10).map((v) => (
                <tr key={v.id} className="hover:bg-slate-700/30 transition-colors">
                  <td className="p-3 font-mono text-slate-400">{v.voucherNumber}</td>
                  <td className="p-3 font-semibold text-white">{v.studentName}</td>
                  <td className="p-3">{v.billingMonth}</td>
                  <td className="p-3">PKR {v.totalAmount?.toLocaleString()}</td>
                  <td className="p-3 text-emerald-400">PKR {v.paidAmount?.toLocaleString()}</td>
                  <td className="p-3 font-bold text-rose-400">PKR {v.dueAmount?.toLocaleString()}</td>
                  <td className="p-3 text-slate-400">{v.dueDate}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                      v.status === 'overdue' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' :
                      v.status === 'partial' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' :
                      'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    }`}>
                      {v.status}
                    </span>
                  </td>
                </tr>
              ))}
              {filteredVouchers.filter(v => v.status !== 'paid').length === 0 && (
                <tr>
                  <td colSpan={8} className="p-6 text-center text-slate-400">
                    🎉 Excellent! No pending or overdue vouchers found in this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
