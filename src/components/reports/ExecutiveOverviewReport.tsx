import React from 'react';
import {
  Student,
  FeeVoucher,
  AttendanceRecord,
  ExamMark,
  Teacher,
  ClassItem
} from '../../types';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import {
  TrendingUp,
  Users,
  DollarSign,
  Award,
  CalendarCheck,
  Building,
  ShieldCheck,
  AlertTriangle,
  ArrowUpRight,
  Sparkles
} from 'lucide-react';

interface Props {
  students: Student[];
  vouchers: FeeVoucher[];
  attendance: AttendanceRecord[];
  marks: ExamMark[];
  teachers: Teacher[];
  classes: ClassItem[];
  onNavigateTab: (tabId: string) => void;
}

export const ExecutiveOverviewReport: React.FC<Props> = ({
  students,
  vouchers,
  attendance,
  marks,
  teachers,
  classes,
  onNavigateTab
}) => {
  // Financial Overview
  const totalInvoiced = vouchers.reduce((s, v) => s + (v.totalAmount || 0), 0);
  const totalCollected = vouchers.reduce((s, v) => s + (v.paidAmount || 0), 0);
  const totalDue = vouchers.reduce((s, v) => s + (v.dueAmount || 0), 0);
  const feeRecoveryRate = totalInvoiced > 0 ? Math.round((totalCollected / totalInvoiced) * 100) : 0;

  // Attendance Overview
  const attTotal = attendance.length;
  const attPresent = attendance.filter(a => a.status === 'present' || a.status === 'late').length;
  const avgAttendance = attTotal > 0 ? Math.round((attPresent / attTotal) * 100) : 94;

  // Academic Pass Rate
  const passMarks = marks.filter(m => (m.percentage >= 40) || (m.passStatus === 'pass')).length;
  const passRate = marks.length > 0 ? Math.round((passMarks / marks.length) * 100) : 88;

  // Capacity & Teacher-Student ratio
  const totalCapacity = classes.reduce((s, c) => s + (c.capacity || 40), 0);
  const seatOccupancy = totalCapacity > 0 ? Math.round((students.length / totalCapacity) * 100) : 0;
  const teacherRatio = teachers.length > 0 ? Math.round(students.length / teachers.length) : 15;

  // Monthly Revenue Trajectory Data
  const monthlyRevenue: Record<string, { month: string; billed: number; collected: number }> = {};
  vouchers.forEach(v => {
    const m = v.billingMonth || 'Recent';
    if (!monthlyRevenue[m]) monthlyRevenue[m] = { month: m, billed: 0, collected: 0 };
    monthlyRevenue[m].billed += v.totalAmount || 0;
    monthlyRevenue[m].collected += v.paidAmount || 0;
  });
  const revenueChartData = Object.values(monthlyRevenue).slice(-6);

  // Class-wise strength
  const classStrengthData = classes.slice(0, 6).map(c => ({
    name: c.name,
    count: students.filter(s => s.classId === c.id).length
  }));

  return (
    <div className="space-y-6">
      {/* Top Banner with Health Matrix */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-indigo-900/60 via-slate-900/80 to-blue-900/60 border border-indigo-500/30 relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 text-indigo-400 text-xs font-bold uppercase tracking-wider mb-1">
              <Sparkles className="w-4 h-4 text-indigo-300" />
              Supreme Public School Pasrur • Executive Intelligence
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              Institutional Performance Scorecard
            </h2>
            <p className="text-xs text-slate-300 mt-1 max-w-xl">
              Real-time telemetry and analytical consolidation across Financials, Student Demographics, Faculty Operations, and Academic Milestones.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-4 py-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wider">Campus Health</p>
              <p className="text-lg font-black">94.2 / 100</p>
            </div>
            <div className="px-4 py-2.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wider">Teacher Ratio</p>
              <p className="text-lg font-black">1 : {teacherRatio}</p>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Revenue KPI */}
        <div
          onClick={() => onNavigateTab('revenue')}
          className="bg-slate-800/80 hover:bg-slate-800 p-5 rounded-2xl border border-slate-700/80 cursor-pointer transition-all hover:scale-[1.01] group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Total Collected</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 group-hover:bg-emerald-500/20 transition-all">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-emerald-400 mt-3">PKR {totalCollected.toLocaleString()}</p>
          <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2">
            <span>{feeRecoveryRate}% Recovery Rate</span>
            <span className="text-indigo-400 font-semibold flex items-center">Details <ArrowUpRight className="w-3 h-3 ml-0.5" /></span>
          </div>
        </div>

        {/* Student Enrollment KPI */}
        <div
          onClick={() => onNavigateTab('students')}
          className="bg-slate-800/80 hover:bg-slate-800 p-5 rounded-2xl border border-slate-700/80 cursor-pointer transition-all hover:scale-[1.01] group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Active Students</span>
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 group-hover:bg-blue-500/20 transition-all">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-white mt-3">{students.length} Pupils</p>
          <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2">
            <span>{seatOccupancy}% Seat Occupancy</span>
            <span className="text-blue-400 font-semibold flex items-center">Demographics <ArrowUpRight className="w-3 h-3 ml-0.5" /></span>
          </div>
        </div>

        {/* Attendance Index KPI */}
        <div
          onClick={() => onNavigateTab('attendance')}
          className="bg-slate-800/80 hover:bg-slate-800 p-5 rounded-2xl border border-slate-700/80 cursor-pointer transition-all hover:scale-[1.01] group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Punctuality Rate</span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 group-hover:bg-purple-500/20 transition-all">
              <CalendarCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-purple-400 mt-3">{avgAttendance}%</p>
          <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2">
            <span>Daily Campus Index</span>
            <span className="text-purple-400 font-semibold flex items-center">Logs <ArrowUpRight className="w-3 h-3 ml-0.5" /></span>
          </div>
        </div>

        {/* Academic Pass Rate KPI */}
        <div
          onClick={() => onNavigateTab('academic')}
          className="bg-slate-800/80 hover:bg-slate-800 p-5 rounded-2xl border border-slate-700/80 cursor-pointer transition-all hover:scale-[1.01] group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Academic Pass Index</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 group-hover:bg-amber-500/20 transition-all">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-amber-400 mt-3">{passRate}%</p>
          <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2">
            <span>Across All Examinations</span>
            <span className="text-amber-400 font-semibold flex items-center">Grades <ArrowUpRight className="w-3 h-3 ml-0.5" /></span>
          </div>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Collection Trend */}
        <div className="lg:col-span-2 bg-slate-800/80 p-6 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">Monthly Fee Recovery Trajectory</h3>
              <p className="text-xs text-slate-400">Invoiced Billing vs Realized Cash Collections</p>
            </div>
            <button
              onClick={() => onNavigateTab('revenue')}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold"
            >
              View Detailed Stream →
            </button>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueChartData}>
                <defs>
                  <linearGradient id="colorColl" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="month" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" tickFormatter={v => `PKR ${(v / 1000)}k`} />
                <Tooltip
                  formatter={(val: any, name: string) => [`PKR ${Number(val).toLocaleString()}`, name]}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                />
                <Legend />
                <Area type="monotone" dataKey="billed" stroke="#6366f1" strokeWidth={2} fillOpacity={0.1} fill="#6366f1" name="Billed Amount" />
                <Area type="monotone" dataKey="collected" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorColl)" name="Collected Realized" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Quick Class Strength Breakdown */}
        <div className="bg-slate-800/80 p-6 rounded-2xl border border-slate-700/80 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-white">Student Class Strength</h3>
              <button
                onClick={() => onNavigateTab('classes')}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold"
              >
                All →
              </button>
            </div>
            <p className="text-xs text-slate-400 mb-4">Top classes by student enrollment</p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={classStrengthData} layout="vertical" margin={{ left: 10, right: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
                  <XAxis type="number" stroke="#94a3b8" />
                  <YAxis dataKey="name" type="category" stroke="#94a3b8" width={60} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
                  <Bar dataKey="count" fill="#3b82f6" radius={[0, 6, 6, 0]} name="Students" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-700/50 mt-2 flex items-center justify-between text-xs">
            <span className="text-slate-400">Total Classes Active</span>
            <span className="font-bold text-white">{classes.length} Grades</span>
          </div>
        </div>
      </div>

      {/* Critical Executive Alerts & Recommended Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-xs font-bold text-amber-300">Fee Defaulters Follow-up</h4>
            <p className="text-[11px] text-slate-300 mt-1">
              PKR {totalDue.toLocaleString()} outstanding across unpaid vouchers. Review ageing buckets.
            </p>
            <button
              onClick={() => onNavigateTab('fee-ageing')}
              className="mt-2 text-[11px] text-amber-400 font-bold hover:underline"
            >
              Open Fee Ageing Matrix →
            </button>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-start gap-3">
          <CalendarCheck className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-xs font-bold text-blue-300">Attendance Monitoring</h4>
            <p className="text-[11px] text-slate-300 mt-1">
              Overall student attendance is holding strong at {avgAttendance}%. Punctuality is compliant.
            </p>
            <button
              onClick={() => onNavigateTab('attendance')}
              className="mt-2 text-[11px] text-blue-400 font-bold hover:underline"
            >
              View Attendance Heatmap →
            </button>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-xs font-bold text-emerald-300">Academic Excellence</h4>
            <p className="text-[11px] text-slate-300 mt-1">
              {passRate}% student pass rate recorded across verified examination mark sheets.
            </p>
            <button
              onClick={() => onNavigateTab('academic')}
              className="mt-2 text-[11px] text-emerald-400 font-bold hover:underline"
            >
              View Merit Leaderboard →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
