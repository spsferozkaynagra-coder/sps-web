import React, { useState } from 'react';
import { Student, ClassItem } from '../../types';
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
  Users,
  UserCheck,
  UserX,
  Heart,
  Download,
  Search,
  Filter,
  GraduationCap,
  Sparkles
} from 'lucide-react';

interface Props {
  students: Student[];
  classes?: ClassItem[];
}

export const StudentReport: React.FC<Props> = ({ students, classes = [] }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterClass, setFilterClass] = useState('all');

  const filteredStudents = students.filter(s => {
    const matchClass = filterClass === 'all' || s.classId === filterClass;
    const name = (s.fullName || `${s.firstName || ''} ${s.lastName || ''}`).toLowerCase();
    const code = (s.studentCode || s.registrationNumber || '').toLowerCase();
    const matchSearch = searchTerm === '' || name.includes(searchTerm.toLowerCase()) || code.includes(searchTerm.toLowerCase());
    return matchClass && matchSearch;
  });

  const total = filteredStudents.length;
  const active = filteredStudents.filter(s => s.status === 'active').length;
  const inactive = filteredStudents.filter(s => s.status !== 'active').length;
  const boys = filteredStudents.filter(s => (s.gender || '').toLowerCase() === 'male').length;
  const girls = filteredStudents.filter(s => (s.gender || '').toLowerCase() === 'female').length;
  const otherGender = total - boys - girls;

  const genderPieData = [
    { name: 'Boys', value: boys, color: '#3b82f6' },
    { name: 'Girls', value: girls, color: '#ec4899' },
    ...(otherGender > 0 ? [{ name: 'Other', value: otherGender, color: '#a855f7' }] : [])
  ].filter(d => d.value > 0);

  // Blood Group breakdown
  const bloodGroups: Record<string, number> = {};
  filteredStudents.forEach(s => {
    const bg = s.bloodGroup || 'Unspecified';
    bloodGroups[bg] = (bloodGroups[bg] || 0) + 1;
  });

  const bloodGroupData = Object.entries(bloodGroups).map(([bg, count]) => ({
    group: bg,
    count,
    fill: '#ef4444'
  }));

  // Class-wise count
  const classCounts = classes.map(c => ({
    name: c.name,
    students: students.filter(s => s.classId === c.id).length,
    boys: students.filter(s => s.classId === c.id && (s.gender || '').toLowerCase() === 'male').length,
    girls: students.filter(s => s.classId === c.id && (s.gender || '').toLowerCase() === 'female').length,
  }));

  const exportStudentsCSV = () => {
    const headers = ['Student ID/Code', 'Full Name', 'Father Name', 'Gender', 'Blood Group', 'Contact Phone', 'Status'];
    const rows = filteredStudents.map(s => [
      s.studentCode || s.registrationNumber || s.id,
      `"${s.fullName || `${s.firstName || ''} ${s.lastName || ''}`}"`,
      `"${s.fatherName || ''}"`,
      s.gender,
      s.bloodGroup || '-',
      s.contactNumber || s.fatherPhone || '-',
      s.status
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `student_demographics_${new Date().toISOString().slice(0, 10)}.csv`);
    void import('../../utils/driveArchiveHelper').then(({ archiveCsvToDrive }) => archiveCsvToDrive({ fileName: `student_demographics_${new Date().toISOString().slice(0, 10)}.csv`, csvContent: csvContent, driveCategory: 'Executive Reports', scope: 'school' }));
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-800/60 p-4 rounded-2xl border border-slate-700/60">
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search student name or code..."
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
          onClick={exportStudentsCSV}
          className="flex items-center gap-2 px-3.5 py-2 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 rounded-xl text-xs font-semibold transition-all shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Export Demographics CSV
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Total Strength</span>
            <Users className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-bold text-white mt-2">{total}</p>
          <p className="text-[11px] text-slate-400 mt-1">Enrolled Pupils</p>
        </div>

        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Active Students</span>
            <UserCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-emerald-400 mt-2">{active}</p>
          <p className="text-[11px] text-emerald-400/80 mt-1">
            {total > 0 ? Math.round((active / total) * 100) : 0}% Active Retention
          </p>
        </div>

        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Boys Enrollment</span>
            <span className="w-2.5 h-2.5 rounded-full bg-blue-400" />
          </div>
          <p className="text-2xl font-bold text-blue-400 mt-2">{boys}</p>
          <p className="text-[11px] text-slate-400 mt-1">
            {total > 0 ? Math.round((boys / total) * 100) : 0}% of Total
          </p>
        </div>

        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Girls Enrollment</span>
            <span className="w-2.5 h-2.5 rounded-full bg-pink-400" />
          </div>
          <p className="text-2xl font-bold text-pink-400 mt-2">{girls}</p>
          <p className="text-[11px] text-slate-400 mt-1">
            {total > 0 ? Math.round((girls / total) * 100) : 0}% of Total
          </p>
        </div>
      </div>

      {/* Visual Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gender Distribution Donut */}
        <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700/80">
          <h3 className="text-sm font-bold text-white mb-1">Gender Ratio & Diversity</h3>
          <p className="text-xs text-slate-400 mb-4">Pupils ratio distribution across campus</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={genderPieData}
                  innerRadius={65}
                  outerRadius={85}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {genderPieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any, name: any) => [`${val} students (${total > 0 ? Math.round((val / total) * 100) : 0}%)`, name]}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                />
                <Legend verticalAlign="bottom" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Blood Group Distribution Bar Chart */}
        <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-sm font-bold text-white">Blood Group Records</h3>
            <Heart className="w-4 h-4 text-rose-400" />
          </div>
          <p className="text-xs text-slate-400 mb-4">Emergency medical database profile</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bloodGroupData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="group" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  formatter={(val: any) => [`${val} students`, 'Count']}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                />
                <Bar dataKey="count" fill="#f43f5e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Class Enrollment Breakdown */}
      {classCounts.length > 0 && (
        <div className="bg-slate-800/80 p-6 rounded-2xl border border-slate-700/80">
          <h3 className="text-sm font-bold text-white mb-1">Class-wise Enrollment & Gender Distribution</h3>
          <p className="text-xs text-slate-400 mb-6">Distribution of male vs female students per academic grade</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={classCounts}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
                <Legend />
                <Bar dataKey="boys" fill="#3b82f6" name="Boys" stackId="a" />
                <Bar dataKey="girls" fill="#ec4899" name="Girls" stackId="a" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};
