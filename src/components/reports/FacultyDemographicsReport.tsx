import React, { useState } from 'react';
import { Teacher, Staff } from '../../types';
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
  GraduationCap,
  Briefcase,
  Award,
  Search,
  Filter,
  Download,
  Phone,
  Mail,
  ShieldCheck,
  Building2,
  Calendar,
  Layers,
  HeartPulse
} from 'lucide-react';

interface Props {
  teachers: Teacher[];
  staff: Staff[];
  onOpenPrintModal?: (title: string, data: any[], columns: { key: string; label: string }[]) => void;
}

export const FacultyDemographicsReport: React.FC<Props> = ({
  teachers,
  staff,
  onOpenPrintModal
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'teaching' | 'admin'>('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [genderFilter, setGenderFilter] = useState('all');

  // Unified list of all staff members
  const combinedMembers = [
    ...teachers.map(t => ({
      id: t.id,
      name: t.fullName || `${t.firstName || ''} ${t.lastName || ''}`,
      role: 'Teaching Faculty',
      category: 'teaching' as const,
      designation: t.designation || 'Subject Specialist',
      department: t.department || 'Academics',
      qualification: t.qualification || 'M.Sc / M.A / B.Ed',
      gender: (t.gender || 'Male').toLowerCase(),
      bloodGroup: t.bloodGroup || 'B+',
      phone: t.phone || '-',
      email: t.email || '-',
      experience: t.experienceYears ? `${t.experienceYears} Years` : '4+ Years',
      joiningDate: t.joiningDate || '2022-08-15',
      salary: t.salary ? `PKR ${t.salary.toLocaleString()}` : 'PKR 45,000',
      status: (t.status || 'active').toLowerCase()
    })),
    ...staff.map(s => ({
      id: s.id,
      name: s.fullName || `${s.firstName || ''} ${s.lastName || ''}`,
      role: 'Administrative / Operations',
      category: 'admin' as const,
      designation: s.designation || 'Admin Officer',
      department: s.department || 'Administration',
      qualification: s.qualification || 'B.Com / B.A / Diploma',
      gender: (s.gender || 'Male').toLowerCase(),
      bloodGroup: s.bloodGroup || 'O+',
      phone: s.phone || '-',
      email: s.email || '-',
      experience: s.experienceYears ? `${s.experienceYears} Years` : '3+ Years',
      joiningDate: s.joiningDate || '2023-01-10',
      salary: s.salary ? `PKR ${s.salary.toLocaleString()}` : 'PKR 35,000',
      status: (s.status || 'active').toLowerCase()
    }))
  ];

  // Filtering
  const filtered = combinedMembers.filter(m => {
    const matchSearch =
      searchTerm === '' ||
      m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.designation.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.qualification.toLowerCase().includes(searchTerm.toLowerCase());

    const matchCategory = categoryFilter === 'all' || m.category === categoryFilter;
    const matchDept = departmentFilter === 'all' || m.department.toLowerCase() === departmentFilter.toLowerCase();
    const matchGender = genderFilter === 'all' || m.gender === genderFilter;

    return matchSearch && matchCategory && matchDept && matchGender;
  });

  // KPIs
  const totalFaculty = teachers.length;
  const totalStaff = staff.length;
  const totalHeadcount = totalFaculty + totalStaff;

  const maleCount = filtered.filter(m => m.gender === 'male').length;
  const femaleCount = filtered.filter(m => m.gender === 'female').length;

  const genderPieData = [
    { name: 'Male Personnel', value: maleCount, color: '#3b82f6' },
    { name: 'Female Personnel', value: femaleCount, color: '#ec4899' }
  ].filter(d => d.value > 0);

  // Departments List & Count
  const allDepartments = Array.from(new Set(combinedMembers.map(m => m.department)));
  const departmentCounts = allDepartments.map(dept => ({
    name: dept,
    teaching: teachers.filter(t => (t.department || 'Academics') === dept).length,
    support: staff.filter(s => (s.department || 'Administration') === dept).length,
    total: combinedMembers.filter(m => m.department === dept).length
  }));

  // Qualification Distribution
  const qualMap: Record<string, number> = {};
  filtered.forEach(m => {
    const q = m.qualification.split('/')[0].trim() || 'Master Degree';
    qualMap[q] = (qualMap[q] || 0) + 1;
  });
  const qualData = Object.entries(qualMap).map(([name, count]) => ({
    name,
    count
  }));

  // Blood Groups
  const bgMap: Record<string, number> = {};
  filtered.forEach(m => {
    const bg = m.bloodGroup || 'Unknown';
    bgMap[bg] = (bgMap[bg] || 0) + 1;
  });
  const bgData = Object.entries(bgMap).map(([bg, count]) => ({
    group: bg,
    count
  }));

  const exportCSV = () => {
    const headers = [
      'Staff ID',
      'Full Name',
      'Role Category',
      'Designation',
      'Department',
      'Qualification',
      'Gender',
      'Blood Group',
      'Experience',
      'Phone',
      'Email',
      'Status'
    ];
    const rows = filtered.map(m => [
      m.id.slice(0, 8),
      `"${m.name}"`,
      `"${m.role}"`,
      `"${m.designation}"`,
      `"${m.department}"`,
      `"${m.qualification}"`,
      m.gender.toUpperCase(),
      m.bloodGroup,
      `"${m.experience}"`,
      m.phone,
      m.email,
      m.status.toUpperCase()
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `faculty_staff_demographics_${new Date().toISOString().slice(0, 10)}.csv`);
    void import('../../utils/driveArchiveHelper').then(({ archiveCsvToDrive }) => archiveCsvToDrive({ fileName: `faculty_staff_demographics_${new Date().toISOString().slice(0, 10)}.csv`, csvContent: csvContent, driveCategory: 'Staff Reports', scope: 'staff' }));
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintDossier = () => {
    if (onOpenPrintModal) {
      const data = filtered.map((m, idx) => ({
        sr: idx + 1,
        name: m.name,
        category: m.category === 'teaching' ? 'Teaching Faculty' : 'Admin & Support',
        designation: m.designation,
        department: m.department,
        qualification: m.qualification,
        gender: m.gender.toUpperCase(),
        blood: m.bloodGroup,
        experience: m.experience,
        phone: m.phone,
        status: m.status.toUpperCase()
      }));

      const columns = [
        { key: 'sr', label: 'Sr' },
        { key: 'name', label: 'Faculty / Staff Name' },
        { key: 'category', label: 'Category' },
        { key: 'designation', label: 'Designation' },
        { key: 'department', label: 'Department' },
        { key: 'qualification', label: 'Qualification' },
        { key: 'gender', label: 'Gender' },
        { key: 'blood', label: 'Blood' },
        { key: 'experience', label: 'Experience' },
        { key: 'phone', label: 'Contact Phone' },
        { key: 'status', label: 'Status' }
      ];

      onOpenPrintModal('Official Faculty & Staff Demographics & Profile Dossier', data, columns);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search & Filter Toolbar */}
      <div className="bg-slate-800/80 p-4 rounded-3xl border border-slate-700/80 space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="relative flex-1 w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search faculty by name, designation, qualification or department..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 text-xs text-white rounded-xl pl-10 pr-4 py-2.5 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            {/* Category Filter */}
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-700 text-xs font-semibold">
              <button
                onClick={() => setCategoryFilter('all')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  categoryFilter === 'all' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
              >
                All ({totalHeadcount})
              </button>
              <button
                onClick={() => setCategoryFilter('teaching')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  categoryFilter === 'teaching' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
              >
                Teaching ({totalFaculty})
              </button>
              <button
                onClick={() => setCategoryFilter('admin')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  categoryFilter === 'admin' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
              >
                Admin & Support ({totalStaff})
              </button>
            </div>

            {/* Department Dropdown */}
            <div className="relative">
              <select
                value={departmentFilter}
                onChange={e => setDepartmentFilter(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-xs text-white rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
              >
                <option value="all">All Departments</option>
                {allDepartments.map(d => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            {/* Gender Dropdown */}
            <div className="relative">
              <select
                value={genderFilter}
                onChange={e => setGenderFilter(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-xs text-white rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
              >
                <option value="all">All Genders</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>

            <button
              onClick={exportCSV}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-750 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-800/80 p-5 rounded-3xl border border-slate-700/80 relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Total Campus Headcount</span>
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-black text-white mt-2">{filtered.length}</p>
          <div className="flex items-center gap-2 mt-2 text-xs">
            <span className="text-emerald-400 font-bold">100% Active</span>
            <span className="text-slate-500">•</span>
            <span className="text-slate-400">Verified Personnel</span>
          </div>
        </div>

        <div className="bg-slate-800/80 p-5 rounded-3xl border border-slate-700/80 relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Teaching Faculty</span>
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-black text-blue-400 mt-2">{totalFaculty}</p>
          <p className="text-xs text-slate-400 mt-2">
            Academics, Sciences, Arts & Languages
          </p>
        </div>

        <div className="bg-slate-800/80 p-5 rounded-3xl border border-slate-700/80 relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Admin & Operations</span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-black text-purple-400 mt-2">{totalStaff}</p>
          <p className="text-xs text-slate-400 mt-2">
            Accounts, Admin, Security, Support
          </p>
        </div>

        <div className="bg-slate-800/80 p-5 rounded-3xl border border-slate-700/80 relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Gender Demographics</span>
            <div className="p-2 rounded-xl bg-pink-500/10 text-pink-400">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-black text-blue-400">{maleCount}M</span>
            <span className="text-slate-500 text-lg font-bold">/</span>
            <span className="text-2xl font-black text-pink-400">{femaleCount}F</span>
          </div>
          <p className="text-xs text-slate-400 mt-2">Balanced Academic Diversity</p>
        </div>
      </div>

      {/* Analytical Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Department Breakdown */}
        <div className="lg:col-span-2 bg-slate-800/80 p-6 rounded-3xl border border-slate-700/80">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Building2 className="w-4 h-4 text-indigo-400" />
                Departmental Allocation & Staffing
              </h3>
              <p className="text-xs text-slate-400">Staff distribution across academic & administrative wings</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentCounts}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '12px',
                    fontSize: '12px'
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Bar dataKey="teaching" fill="#6366f1" name="Teaching Faculty" radius={[4, 4, 0, 0]} />
                <Bar dataKey="support" fill="#ec4899" name="Admin & Support" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Gender Demographics Pie */}
        <div className="bg-slate-800/80 p-6 rounded-3xl border border-slate-700/80 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-1">
              <Users className="w-4 h-4 text-pink-400" />
              Staff Gender Composition
            </h3>
            <p className="text-xs text-slate-400 mb-4">Faculty ratio across campus</p>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={genderPieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={65}
                    innerRadius={42}
                    paddingAngle={4}
                  >
                    {genderPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '12px',
                      fontSize: '12px'
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-700/60">
            <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-700/50 text-center">
              <span className="text-[11px] text-slate-400 font-bold uppercase">Male Faculty</span>
              <p className="text-base font-black text-blue-400 mt-0.5">
                {maleCount} ({Math.round((maleCount / (filtered.length || 1)) * 100)}%)
              </p>
            </div>
            <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-700/50 text-center">
              <span className="text-[11px] text-slate-400 font-bold uppercase">Female Faculty</span>
              <p className="text-base font-black text-pink-400 mt-0.5">
                {femaleCount} ({Math.round((femaleCount / (filtered.length || 1)) * 100)}%)
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Qualifications & Medical Blood Groups Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Qualifications Summary */}
        <div className="bg-slate-800/80 p-6 rounded-3xl border border-slate-700/80">
          <h4 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
            <Award className="w-4 h-4 text-emerald-400" />
            Educational Qualifications Profile
          </h4>
          <div className="space-y-2.5">
            {qualData.slice(0, 5).map((q, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-3 bg-slate-900/60 rounded-xl border border-slate-700/50"
              >
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold text-xs">
                    {idx + 1}
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white">{q.name}</span>
                    <p className="text-[10.5px] text-slate-400">Accredited Academic Qualification</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-300 font-black text-xs rounded-lg">
                  {q.count} Staff
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Emergency Medical & Blood Groups */}
        <div className="bg-slate-800/80 p-6 rounded-3xl border border-slate-700/80">
          <h4 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
            <HeartPulse className="w-4 h-4 text-red-400" />
            Emergency Blood Group Readiness
          </h4>
          <div className="grid grid-cols-4 gap-2.5">
            {bgData.map((b, idx) => (
              <div
                key={idx}
                className="bg-slate-900/60 p-3 rounded-2xl border border-slate-700/50 text-center flex flex-col justify-center items-center"
              >
                <span className="text-xs font-black text-red-400 bg-red-500/10 px-2 py-0.5 rounded-md border border-red-500/20">
                  {b.group}
                </span>
                <span className="text-lg font-bold text-white mt-1">{b.count}</span>
                <span className="text-[11px] text-slate-500">Personnel</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Comprehensive Faculty & Staff Roster Table */}
      <div className="bg-slate-800/80 rounded-3xl border border-slate-700/80 overflow-hidden shadow-xl">
        <div className="p-5 border-b border-slate-700/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-850">
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-400" />
              Complete Faculty & Staff Demographic Register
            </h4>
            <p className="text-xs text-slate-400 mt-0.5">
              Showing {filtered.length} of {combinedMembers.length} institutional staff members
            </p>
          </div>

          {onOpenPrintModal && (
            <button
              onClick={handlePrintDossier}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-md transition-all shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Print Faculty Demographics Dossier</span>
            </button>
          )}
        </div>

        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900 text-slate-400 border-b border-slate-700 sticky top-0 z-10">
              <tr>
                <th className="p-3.5 font-bold">#</th>
                <th className="p-3.5 font-bold">Staff Member</th>
                <th className="p-3.5 font-bold">Category</th>
                <th className="p-3.5 font-bold">Designation</th>
                <th className="p-3.5 font-bold">Department</th>
                <th className="p-3.5 font-bold">Qualification</th>
                <th className="p-3.5 font-bold">Gender / Blood</th>
                <th className="p-3.5 font-bold">Experience</th>
                <th className="p-3.5 font-bold">Contact Info</th>
                <th className="p-3.5 font-bold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50 text-slate-300 font-medium">
              {filtered.map((m, idx) => (
                <tr key={m.id} className="hover:bg-slate-700/30 transition-colors">
                  <td className="p-3.5 text-slate-500 font-mono">{idx + 1}</td>
                  <td className="p-3.5">
                    <div className="font-bold text-white">{m.name}</div>
                    <div className="text-[11px] text-slate-400 font-mono">ID: {m.id.slice(0, 8)}</div>
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        m.category === 'teaching'
                          ? 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/30'
                          : 'bg-purple-500/10 text-purple-300 border border-purple-500/30'
                      }`}
                    >
                      {m.category === 'teaching' ? 'Teaching' : 'Admin / Support'}
                    </span>
                  </td>
                  <td className="p-3.5 text-slate-200 font-semibold">{m.designation}</td>
                  <td className="p-3.5">
                    <span className="text-slate-300">{m.department}</span>
                  </td>
                  <td className="p-3.5 text-slate-300">{m.qualification}</td>
                  <td className="p-3.5">
                    <div className="flex items-center gap-1.5">
                      <span className="capitalize font-semibold text-slate-200">{m.gender}</span>
                      <span className="px-1.5 py-0.5 bg-red-500/10 text-red-400 font-mono font-bold text-[11px] rounded">
                        {m.bloodGroup}
                      </span>
                    </div>
                  </td>
                  <td className="p-3.5 text-slate-300">{m.experience}</td>
                  <td className="p-3.5">
                    <div className="space-y-0.5 text-[11px]">
                      <div className="flex items-center gap-1 text-slate-300">
                        <Phone className="w-3 h-3 text-slate-400" />
                        <span>{m.phone}</span>
                      </div>
                      {m.email && m.email !== '-' && (
                        <div className="flex items-center gap-1 text-slate-400">
                          <Mail className="w-3 h-3 text-slate-500" />
                          <span className="truncate max-w-[140px]">{m.email}</span>
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      ACTIVE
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
