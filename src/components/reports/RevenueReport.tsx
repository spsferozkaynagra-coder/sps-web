import React, { useState } from 'react';
import { FeeVoucher } from '../../types';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  BarChart,
  Bar,
  Legend
} from 'recharts';
import {
  TrendingUp,
  DollarSign,
  Calendar,
  CreditCard,
  Building,
  Smartphone,
  Banknote,
  ArrowUpRight
} from 'lucide-react';

interface Props {
  vouchers: FeeVoucher[];
}

export const RevenueReport: React.FC<Props> = ({ vouchers }) => {
  const [timeRange, setTimeRange] = useState<'6m' | '12m' | 'all'>('6m');

  // Group vouchers by billing month
  const monthlyMap: Record<string, { month: string; billed: number; collected: number; due: number; count: number }> = {};

  vouchers.forEach((v) => {
    const month = v.billingMonth || 'Current';
    if (!monthlyMap[month]) {
      monthlyMap[month] = { month, billed: 0, collected: 0, due: 0, count: 0 };
    }
    monthlyMap[month].billed += v.totalAmount || 0;
    monthlyMap[month].collected += v.paidAmount || 0;
    monthlyMap[month].due += v.dueAmount || 0;
    monthlyMap[month].count += 1;
  });

  const monthKeys = Object.keys(monthlyMap);
  let chartData = Object.values(monthlyMap);
  if (timeRange === '6m') chartData = chartData.slice(-6);
  else if (timeRange === '12m') chartData = chartData.slice(-12);

  // Total sums
  const totalBilled = vouchers.reduce((s, v) => s + (v.totalAmount || 0), 0);
  const totalCollected = vouchers.reduce((s, v) => s + (v.paidAmount || 0), 0);
  const totalDue = vouchers.reduce((s, v) => s + (v.dueAmount || 0), 0);
  const avgMonthlyCollection = chartData.length > 0 ? Math.round(totalCollected / chartData.length) : 0;

  // Payment Methods Breakdown (from payments array inside vouchers)
  const paymentMethods: Record<string, number> = {
    cash: 0,
    bank_transfer: 0,
    online: 0,
    cheque: 0
  };

  vouchers.forEach((v) => {
    if (Array.isArray(v.payments) && v.payments.length > 0) {
      v.payments.forEach((p) => {
        const method = p.paymentMethod || 'cash';
        paymentMethods[method] = (paymentMethods[method] || 0) + (p.amount || 0);
      });
    } else if (v.paidAmount > 0) {
      paymentMethods.cash += v.paidAmount;
    }
  });

  const paymentMethodData = [
    { name: 'Cash at Counter', amount: paymentMethods.cash, icon: Banknote, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    { name: 'Bank Transfer / Deposit', amount: paymentMethods.bank_transfer, icon: Building, color: 'text-blue-400', bg: 'bg-blue-500/10' },
    { name: 'Online / Mobile Banking', amount: paymentMethods.online, icon: Smartphone, color: 'text-purple-400', bg: 'bg-purple-500/10' },
    { name: 'Cheque Clearance', amount: paymentMethods.cheque, icon: CreditCard, color: 'text-amber-400', bg: 'bg-amber-500/10' },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Cumulative Realized Revenue</span>
            <ArrowUpRight className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-emerald-400 mt-2">PKR {totalCollected.toLocaleString()}</p>
          <p className="text-[11px] text-slate-400 mt-1">Across all academic billing cycles</p>
        </div>

        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Avg Monthly Cash Inflow</span>
            <Calendar className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-bold text-white mt-2">PKR {avgMonthlyCollection.toLocaleString()}</p>
          <p className="text-[11px] text-slate-400 mt-1">Based on {chartData.length} recorded months</p>
        </div>

        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Uncollected Potential</span>
            <DollarSign className="w-4 h-4 text-rose-400" />
          </div>
          <p className="text-2xl font-bold text-rose-400 mt-2">PKR {totalDue.toLocaleString()}</p>
          <p className="text-[11px] text-slate-400 mt-1">Available for recovery</p>
        </div>
      </div>

      {/* Main Revenue Trajectory Chart */}
      <div className="bg-slate-800/80 p-6 rounded-2xl border border-slate-700/80">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-base font-bold text-white">Revenue & Fee Inflow Trajectory</h3>
            <p className="text-xs text-slate-400">Comparison of Invoiced Fees vs Realized Collections</p>
          </div>
          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-700">
            <button
              onClick={() => setTimeRange('6m')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                timeRange === '6m' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              6 Months
            </button>
            <button
              onClick={() => setTimeRange('12m')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                timeRange === '12m' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              12 Months
            </button>
            <button
              onClick={() => setTimeRange('all')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                timeRange === 'all' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              All Time
            </button>
          </div>
        </div>

        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorCollected" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="colorBilled" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="month" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" tickFormatter={v => `PKR ${(v / 1000)}k`} />
              <Tooltip
                formatter={(val: any, name: string) => [`PKR ${Number(val).toLocaleString()}`, name]}
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
              />
              <Legend verticalAlign="top" height={36} />
              <Area type="monotone" dataKey="billed" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorBilled)" name="Total Invoiced (PKR)" />
              <Area type="monotone" dataKey="collected" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorCollected)" name="Total Collected (PKR)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Payment Channel Breakdown */}
      <div className="bg-slate-800/80 p-6 rounded-2xl border border-slate-700/80">
        <h3 className="text-sm font-bold text-white mb-1">Payment Method Inflows</h3>
        <p className="text-xs text-slate-400 mb-4">Channels through which school fee payments are received</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {paymentMethodData.map((channel, i) => (
            <div key={i} className="p-4 bg-slate-900/70 border border-slate-700/60 rounded-2xl">
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-xl ${channel.bg} ${channel.color}`}>
                  <channel.icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-slate-400">{channel.name}</p>
                  <p className="text-base font-bold text-white mt-0.5">PKR {channel.amount.toLocaleString()}</p>
                </div>
              </div>
              <div className="mt-3 text-[11px] text-slate-400 flex justify-between">
                <span>Share</span>
                <span className="font-semibold text-slate-300">
                  {totalCollected > 0 ? Math.round((channel.amount / totalCollected) * 100) : 0}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
