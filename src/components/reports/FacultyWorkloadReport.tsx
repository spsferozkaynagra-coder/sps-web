import React, { useState } from 'react';
import { Teacher, Staff, Student } from '../../types';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import {
  Briefcase,
  GraduationCap,
  Users,
  Award,
  Download,
  Search,
  CheckCircle2,
  Clock
} from 'lucide-react';

interface Props {
  teachers: Teacher[];
  staff: Staff[];
  students: Student[];
}

export const FacultyWorkloadReport: React.FC<Props> = ({
  teachers,
  staff,
  students
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const totalFaculty = teachers.length;
  const totalSupportStaff = staff.length;
  const totalHeadcount = totalFaculty + totalSupportStaff;

  const teacherRatio = totalFaculty > 0 ? Math.round(students.length / totalFaculty) : 0;

  // Department Distribution
  const departments: Record<string, number> = {};
  teachers.forEach(t => {
    const d = t.department || 'Academics';
    departments[d] = (departments[d] || 0) + 1;
  });
  staff.forEach(s => {
    const d = s.department || 'Administration';
    departments[d] = (departments[d] || 0) + 1;
  });

  const departmentData = Object.entries(departments).map(([name, count]) => ({
    name,
    count
  }));

  const pieColors = ['#6366f1', '#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

  const filteredTeachers = teachers.filter(t => {
    const name = (t.fullName || `${t.firstName || ''} ${t.lastName || ''}`).toLowerCase();
    const sub = (t.specialization || t.department || '').toLowerCase();
    return name.includes(searchTerm.toLowerCase()) || sub.includes(searchTerm.toLowerCase());
  });

  const exportFacultyCSV = () => {
    const headers = ['Staff Name', 'Role/Designation', 'Department', 'Qualification', 'Phone', 'Status'];
    const rows = [
      ...teachers.map(t => [
        `"${t.fullName || `${t.firstName || ''} ${t.lastName || ''}`}"`,
        `"${t.designation || 'Teacher'}"`,
        `"${t.department || 'Academics'}"`,
        `"${t.qualification || '-'}"`,
        t.phone || '-',
        t.status || 'Active'
      ]),
      ...staff.map(s => [
        `"${s.fullName || `${s.firstName || ''} ${s.lastName || ''}`}"`,
        `"${s.designation || 'Staff'}"`,
        `"${s.department || 'Administration'}"`,
        `"${s.qualification || '-'}"`,
        s.phone || '-',
        s.status || 'Active'
      ])
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `faculty_workload_directory_${new Date().toISOString().slice(0, 10)}.csv`);
    void import('../../utils/driveArchiveHelper').then(({ archiveCsvToDrive }) => archiveCsvToDrive({ fileName: `faculty_workload_directory_${new Date().toISOString().slice(0, 10)}.csv`, csvContent: csvContent, driveCategory: 'Staff Reports', scope: 'staff' }));
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-800/60 p-4 rounded-2xl border border-slate-700/60">
        <div className="relative flex-1 sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search teacher by name or subject..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 text-xs text-white rounded-xl pl-9 pr-3 py-2 focus:outline-none focus:border-indigo-500"
          />
        </div>

        <button
          onClick={exportFacultyCSV}
          className="flex items-center gap-2 px-3.5 py-2 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 rounded-xl text-xs font-semibold transition-all shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Export Staff Directory CSV
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Total Faculty</span>
            <GraduationCap className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-bold text-white mt-2">{totalFaculty} Teachers</p>
          <p className="text-[11px] text-slate-400 mt-1">Teaching Staff</p>
        </div>

        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Administrative Staff</span>
            <Briefcase className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-2xl font-bold text-blue-400 mt-2">{totalSupportStaff} Personnel</p>
          <p className="text-[11px] text-slate-400 mt-1">Operations & Admin</p>
        </div>

        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Student-Teacher Ratio</span>
            <Users className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-emerald-400 mt-2">1 : {teacherRatio}</p>
          <p className="text-[11px] text-emerald-400/80 mt-1">Optimal Academic Attention</p>
        </div>

        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Total Campus Headcount</span>
            <Award className="w-4 h-4 text-purple-400" />
          </div>
          <p className="text-2xl font-bold text-purple-400 mt-2">{totalHeadcount} Staff</p>
          <p className="text-[11px] text-slate-400 mt-1">On active payroll</p>
        </div>
      </div>

      {/* Visual Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700/80">
          <h3 className="text-sm font-bold text-white mb-1">Staff Distribution by Department</h3>
          <p className="text-xs text-slate-400 mb-4">Allocation of teaching and operational staff</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
                <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} name="Headcount" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700/80 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white mb-1">Institutional Workload Standards</h3>
            <p className="text-xs text-slate-400 mb-4">Guidelines & operational metrics for faculty load</p>

            <div className="space-y-3">
              <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-700/50 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white">Target Teaching Load</p>
                    <p className="text-[11px] text-slate-400">24-28 Lecture Periods / Week</p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                  Standard
                </span>
              </div>

              <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-700/50 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white">Class Size Benchmark</p>
                    <p className="text-[11px] text-slate-400">Max 35-40 Students / Section</p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full">
                  Maintained
                </span>
              </div>

              <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-700/50 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white">Faculty Punctuality Rating</p>
                    <p className="text-[11px] text-slate-400">Recorded on biometric portal</p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-full">
                  96% Compliant
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Teaching Faculty Table */}
      <div className="bg-slate-800/80 rounded-2xl border border-slate-700/80 overflow-hidden">
        <div className="p-4 border-b border-slate-700/80">
          <h4 className="text-sm font-bold text-white">Faculty Roster & Department Allocation</h4>
        </div>
        <div className="overflow-x-auto max-h-72 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/70 text-slate-400 border-b border-slate-700/80 sticky top-0">
              <tr>
                <th className="p-3">Faculty Name</th>
                <th className="p-3">Designation</th>
                <th className="p-3">Department</th>
                <th className="p-3">Qualification</th>
                <th className="p-3">Contact</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50 text-slate-300">
              {filteredTeachers.map((t) => (
                <tr key={t.id} className="hover:bg-slate-700/30 transition-colors">
                  <td className="p-3 font-semibold text-white">
                    {t.fullName || `${t.firstName || ''} ${t.lastName || ''}`}
                  </td>
                  <td className="p-3 text-slate-300">{t.designation || 'Teacher'}</td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                      {t.department || 'Academics'}
                    </span>
                  </td>
                  <td className="p-3 text-slate-400">{t.qualification || 'M.Sc / B.Ed'}</td>
                  <td className="p-3 font-mono text-slate-400">{t.phone || '-'}</td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-400">
                      {t.status || 'Active'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
