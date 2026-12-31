import React from 'react';
import { AdmissionApplication } from '../../types';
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
import {
  UserPlus,
  CheckCircle2,
  Clock,
  XCircle,
  Download,
  Calendar
} from 'lucide-react';

interface Props {
  admissions: AdmissionApplication[];
}

export const AdmissionReport: React.FC<Props> = ({ admissions }) => {
  const total = admissions.length;
  const pending = admissions.filter(a => a.status === 'pending' || a.status === 'under_review').length;
  const approved = admissions.filter(a => a.status === 'approved' || a.status === 'enrolled').length;
  const rejected = admissions.filter(a => a.status === 'rejected').length;

  const conversionRate = total > 0 ? Math.round((approved / total) * 100) : 0;

  const statusPieData = [
    { name: 'Enrolled / Approved', value: approved, color: '#10b981' },
    { name: 'Under Review / Pending', value: pending, color: '#f59e0b' },
    { name: 'Rejected', value: rejected, color: '#ef4444' },
  ].filter(d => d.value > 0);

  // Group by Applied Class
  const classDistribution: Record<string, number> = {};
  admissions.forEach(a => {
    const cls = a.appliedClass || 'General';
    classDistribution[cls] = (classDistribution[cls] || 0) + 1;
  });

  const classBarData = Object.entries(classDistribution).map(([name, count]) => ({
    name,
    count
  }));

  const exportAdmissionsCSV = () => {
    const headers = ['Application ID', 'Applicant Name', 'Father Name', 'Applied Class', 'Status', 'Application Date', 'Contact Phone'];
    const rows = admissions.map(a => [
      a.id,
      `"${a.studentName || `${a.firstName || ''} ${a.lastName || ''}`}"`,
      `"${a.fatherName || ''}"`,
      `"${a.appliedClass || ''}"`,
      a.status,
      a.createdAt || a.applicationDate || '-',
      a.phone || a.fatherPhone || '-'
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `admission_applications_report_${new Date().toISOString().slice(0, 10)}.csv`);
    void import('../../utils/driveArchiveHelper').then(({ archiveCsvToDrive }) => archiveCsvToDrive({ fileName: `admission_applications_report_${new Date().toISOString().slice(0, 10)}.csv`, csvContent: csvContent, driveCategory: 'Executive Reports', scope: 'school' }));
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between bg-slate-800/60 p-4 rounded-2xl border border-slate-700/60">
        <div>
          <h3 className="text-sm font-bold text-white">Admission Pipeline & Inquiries</h3>
          <p className="text-xs text-slate-400">New student enrollment inquiries and verification funnel</p>
        </div>
        <button
          onClick={exportAdmissionsCSV}
          className="flex items-center gap-2 px-3.5 py-2 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 rounded-xl text-xs font-semibold transition-all shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Export Inquiries CSV
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Total Applications</span>
            <UserPlus className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-bold text-white mt-2">{total}</p>
          <p className="text-[11px] text-slate-400 mt-1">Submitted inquiries</p>
        </div>

        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Enrolled / Approved</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-emerald-400 mt-2">{approved}</p>
          <p className="text-[11px] text-emerald-400/80 mt-1">{conversionRate}% Conversion Rate</p>
        </div>

        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Pending Review</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-amber-400 mt-2">{pending}</p>
          <p className="text-[11px] text-amber-400/80 mt-1">Awaiting verification</p>
        </div>

        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Not Accepted</span>
            <XCircle className="w-4 h-4 text-rose-400" />
          </div>
          <p className="text-2xl font-bold text-rose-400 mt-2">{rejected}</p>
          <p className="text-[11px] text-slate-400 mt-1">Incomplete / Declined</p>
        </div>
      </div>

      {/* Visual Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700/80">
          <h3 className="text-sm font-bold text-white mb-1">Admission Funnel Status</h3>
          <p className="text-xs text-slate-400 mb-4">Breakdown of applications across approval pipeline</p>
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
                  formatter={(val: any, name: any) => [`${val} applications`, name]}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                />
                <Legend verticalAlign="bottom" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700/80">
          <h3 className="text-sm font-bold text-white mb-1">Applications by Target Class</h3>
          <p className="text-xs text-slate-400 mb-4">Grade demand across new admission cycle</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={classBarData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
                <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} name="Inquiries" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
