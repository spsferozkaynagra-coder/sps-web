import React, { useState } from 'react';
import { FeeVoucher } from '../../types';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell
} from 'recharts';
import {
  AlertOctagon,
  Clock,
  Send,
  Download,
  AlertTriangle,
  ShieldAlert,
  ChevronRight
} from 'lucide-react';

interface Props {
  vouchers: FeeVoucher[];
}

export const FeeAgeingReport: React.FC<Props> = ({ vouchers }) => {
  const [selectedBucket, setSelectedBucket] = useState<string>('all');
  const now = new Date();

  // Find all vouchers that have due balances
  const overdueVouchers = vouchers.filter(v => (v.status === 'overdue' || v.status === 'due' || v.dueAmount > 0) && v.status !== 'paid');

  const categorized = overdueVouchers.map(v => {
    const dueDate = v.dueDate ? new Date(v.dueDate) : new Date();
    const diffDays = Math.max(0, Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 3600 * 24)));
    let bracket = '0-30 Days';
    let urgency: 'low' | 'medium' | 'high' | 'critical' = 'low';

    if (diffDays > 90) {
      bracket = '90+ Days (Critical)';
      urgency = 'critical';
    } else if (diffDays > 60) {
      bracket = '61-90 Days';
      urgency = 'high';
    } else if (diffDays > 30) {
      bracket = '31-60 Days';
      urgency = 'medium';
    }

    return { ...v, overdueDays: diffDays, bracket, urgency };
  });

  const buckets = [
    {
      key: '0-30 Days',
      label: '0-30 Days (Grace/Current)',
      color: '#f59e0b',
      bgColor: 'bg-amber-500/10',
      borderColor: 'border-amber-500/30',
      textColor: 'text-amber-400',
      items: categorized.filter(c => c.bracket === '0-30 Days')
    },
    {
      key: '31-60 Days',
      label: '31-60 Days (Moderate Overdue)',
      color: '#f97316',
      bgColor: 'bg-orange-500/10',
      borderColor: 'border-orange-500/30',
      textColor: 'text-orange-400',
      items: categorized.filter(c => c.bracket === '31-60 Days')
    },
    {
      key: '61-90 Days',
      label: '61-90 Days (High Risk)',
      color: '#ef4444',
      bgColor: 'bg-rose-500/10',
      borderColor: 'border-rose-500/30',
      textColor: 'text-rose-400',
      items: categorized.filter(c => c.bracket === '61-90 Days')
    },
    {
      key: '90+ Days (Critical)',
      label: '90+ Days (Critical Default)',
      color: '#991b1b',
      bgColor: 'bg-red-950/40',
      borderColor: 'border-red-500/40',
      textColor: 'text-red-400',
      items: categorized.filter(c => c.bracket === '90+ Days (Critical)')
    }
  ];

  const chartData = buckets.map(b => ({
    name: b.key,
    amount: b.items.reduce((s, i) => s + (i.dueAmount || 0), 0),
    count: b.items.length,
    fill: b.color
  }));

  const totalOverdueAmount = categorized.reduce((s, c) => s + (c.dueAmount || 0), 0);

  const displayedList = selectedBucket === 'all'
    ? categorized
    : categorized.filter(c => c.bracket === selectedBucket);

  const exportDefaultersCSV = () => {
    const headers = ['Student Name', 'Voucher Number', 'Class/Roll', 'Due Amount', 'Due Date', 'Overdue Days', 'Risk Bracket'];
    const rows = displayedList.map(v => [
      `"${v.studentName}"`,
      v.voucherNumber,
      `"${v.className || v.classId} (${v.rollNumber})"`,
      v.dueAmount,
      v.dueDate,
      v.overdueDays,
      `"${v.bracket}"`
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `fee_ageing_defaulters_${new Date().toISOString().slice(0, 10)}.csv`);
    void import('../../utils/driveArchiveHelper').then(({ archiveCsvToDrive }) => archiveCsvToDrive({ fileName: `fee_ageing_defaulters_${new Date().toISOString().slice(0, 10)}.csv`, csvContent: csvContent, driveCategory: 'Fee Reports', scope: 'school' }));
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {buckets.map((b) => {
          const sum = b.items.reduce((s, i) => s + (i.dueAmount || 0), 0);
          return (
            <button
              key={b.key}
              onClick={() => setSelectedBucket(selectedBucket === b.key ? 'all' : b.key)}
              className={`p-4 rounded-2xl border text-left transition-all ${
                selectedBucket === b.key
                  ? 'ring-2 ring-indigo-500 bg-slate-800'
                  : `${b.bgColor} ${b.borderColor} hover:bg-slate-850`
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">{b.key}</span>
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${b.textColor} bg-slate-900/60`}>
                  {b.items.length} vouchers
                </span>
              </div>
              <p className="text-xl font-bold text-white mt-2">PKR {sum.toLocaleString()}</p>
              <div className="flex items-center justify-between mt-2 text-[11px] text-slate-400">
                <span>{totalOverdueAmount > 0 ? Math.round((sum / totalOverdueAmount) * 100) : 0}% of Total Due</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Visual Ageing Distribution Bar Chart */}
      <div className="bg-slate-800/80 p-6 rounded-2xl border border-slate-700/80">
        <h3 className="text-base font-bold text-white mb-1">Fee Ageing Risk Matrix</h3>
        <p className="text-xs text-slate-400 mb-6">Total outstanding unrecovered amounts grouped by days overdue</p>

        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="name" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" tickFormatter={v => `PKR ${(v / 1000)}k`} />
              <Tooltip
                formatter={(val: any) => [`PKR ${Number(val).toLocaleString()}`, 'Overdue Amount']}
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
              />
              <Bar dataKey="amount" radius={[8, 8, 0, 0]}>
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Detailed Defaulters List */}
      <div className="bg-slate-800/80 rounded-2xl border border-slate-700/80 overflow-hidden">
        <div className="p-4 border-b border-slate-700/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold text-white">
              {selectedBucket === 'all' ? 'All Outstanding Overdue Vouchers' : `${selectedBucket} Defaulters`}
            </h4>
            <p className="text-xs text-slate-400">Total {displayedList.length} vouchers pending payment</p>
          </div>
          <button
            onClick={exportDefaultersCSV}
            className="flex items-center gap-2 px-3 py-1.5 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 rounded-xl text-xs font-semibold transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            Export Defaulters CSV
          </button>
        </div>

        <div className="overflow-x-auto max-h-80 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/70 text-slate-400 sticky top-0 border-b border-slate-700/80">
              <tr>
                <th className="p-3">Student Name</th>
                <th className="p-3">Voucher #</th>
                <th className="p-3">Due Balance</th>
                <th className="p-3">Due Date</th>
                <th className="p-3">Overdue Period</th>
                <th className="p-3">Risk Level</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50 text-slate-300">
              {displayedList.map((v) => (
                <tr key={v.id} className="hover:bg-slate-700/30 transition-colors">
                  <td className="p-3">
                    <div className="font-semibold text-white">{v.studentName}</div>
                    <div className="text-[11px] text-slate-400">Roll: {v.rollNumber || '-'}</div>
                  </td>
                  <td className="p-3 font-mono text-slate-400">{v.voucherNumber}</td>
                  <td className="p-3 font-bold text-rose-400">PKR {v.dueAmount?.toLocaleString()}</td>
                  <td className="p-3 text-slate-400">{v.dueDate}</td>
                  <td className="p-3">
                    <span className="font-medium text-slate-300">{v.overdueDays} days late</span>
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                      v.urgency === 'critical' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                      v.urgency === 'high' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' :
                      v.urgency === 'medium' ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' :
                      'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    }`}>
                      {v.bracket}
                    </span>
                  </td>
                </tr>
              ))}
              {displayedList.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    No overdue vouchers in this bracket.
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
