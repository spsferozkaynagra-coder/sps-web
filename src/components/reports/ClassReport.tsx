import React from 'react';
import { ClassItem, Student, Section } from '../../types';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend
} from 'recharts';
import {
  Building2,
  Users,
  AlertCircle,
  CheckCircle2,
  Download
} from 'lucide-react';

interface Props {
  classes: ClassItem[];
  students: Student[];
  sections?: Section[];
}

export const ClassReport: React.FC<Props> = ({ classes, students, sections = [] }) => {
  const data = classes.map(c => {
    const enrolled = students.filter(s => s.classId === c.id).length;
    const capacity = c.capacity || 40;
    const occupancy = Math.round((enrolled / capacity) * 100);
    const boys = students.filter(s => s.classId === c.id && (s.gender || '').toLowerCase() === 'male').length;
    const girls = students.filter(s => s.classId === c.id && (s.gender || '').toLowerCase() === 'female').length;
    const secCount = sections.filter(s => s.classId === c.id).length || 1;

    return {
      id: c.id,
      name: c.name,
      enrolled,
      capacity,
      occupancy,
      boys,
      girls,
      sections: secCount
    };
  });

  const totalEnrolled = data.reduce((s, d) => s + d.enrolled, 0);
  const totalCapacity = data.reduce((s, d) => s + d.capacity, 0);
  const totalOccupancy = totalCapacity > 0 ? Math.round((totalEnrolled / totalCapacity) * 100) : 0;

  const exportClassCSV = () => {
    const headers = ['Class Name', 'Sections', 'Enrolled Students', 'Max Capacity', 'Occupancy Rate (%)', 'Boys', 'Girls'];
    const rows = data.map(d => [
      `"${d.name}"`,
      d.sections,
      d.enrolled,
      d.capacity,
      `${d.occupancy}%`,
      d.boys,
      d.girls
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `class_occupancy_report_${new Date().toISOString().slice(0, 10)}.csv`);
    void import('../../utils/driveArchiveHelper').then(({ archiveCsvToDrive }) => archiveCsvToDrive({ fileName: `class_occupancy_report_${new Date().toISOString().slice(0, 10)}.csv`, csvContent: csvContent, driveCategory: 'Executive Reports', scope: 'school' }));
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header & CSV Export */}
      <div className="flex items-center justify-between bg-slate-800/60 p-4 rounded-2xl border border-slate-700/60">
        <div>
          <h3 className="text-sm font-bold text-white">Classrooms & Seat Occupancy</h3>
          <p className="text-xs text-slate-400">Class capacity utilization and student enrollment balance</p>
        </div>
        <button
          onClick={exportClassCSV}
          className="flex items-center gap-2 px-3.5 py-2 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 rounded-xl text-xs font-semibold transition-all shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Export Class Report
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Overall Campus Capacity</span>
            <Building2 className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-bold text-white mt-2">{totalCapacity} Seats</p>
          <p className="text-[11px] text-slate-400 mt-1">Across {classes.length} academic grades</p>
        </div>

        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Occupied Seats</span>
            <Users className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-emerald-400 mt-2">{totalEnrolled} Students</p>
          <p className="text-[11px] text-emerald-400/80 mt-1">{totalCapacity - totalEnrolled} Available Vacancies</p>
        </div>

        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Seat Utilization Index</span>
            <CheckCircle2 className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-2xl font-bold text-blue-400 mt-2">{totalOccupancy}%</p>
          <div className="w-full bg-slate-700 h-1.5 rounded-full mt-2 overflow-hidden">
            <div className="bg-blue-500 h-full rounded-full" style={{ width: `${Math.min(100, totalOccupancy)}%` }} />
          </div>
        </div>
      </div>

      {/* Chart: Enrolled vs Capacity */}
      <div className="bg-slate-800/80 p-6 rounded-2xl border border-slate-700/80">
        <h3 className="text-base font-bold text-white mb-1">Class Enrollment vs Max Capacity</h3>
        <p className="text-xs text-slate-400 mb-6">Real-time classroom seat utilization comparison</p>

        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="name" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
              <Legend />
              <Bar dataKey="enrolled" fill="#6366f1" name="Enrolled Pupils" radius={[4, 4, 0, 0]} />
              <Bar dataKey="capacity" fill="#334155" name="Maximum Capacity" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Classroom Table */}
      <div className="bg-slate-800/80 rounded-2xl border border-slate-700/80 overflow-hidden">
        <div className="p-4 border-b border-slate-700/80">
          <h4 className="text-sm font-bold text-white">Classroom Strength & Section Allocation</h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/70 text-slate-400 border-b border-slate-700/80">
              <tr>
                <th className="p-3">Class Name</th>
                <th className="p-3">Sections</th>
                <th className="p-3">Enrolled</th>
                <th className="p-3">Capacity</th>
                <th className="p-3">Occupancy</th>
                <th className="p-3">Boys / Girls</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50 text-slate-300">
              {data.map((row) => (
                <tr key={row.id} className="hover:bg-slate-700/30 transition-colors">
                  <td className="p-3 font-semibold text-white">{row.name}</td>
                  <td className="p-3 text-slate-400">{row.sections} Active</td>
                  <td className="p-3 font-bold text-white">{row.enrolled}</td>
                  <td className="p-3 text-slate-400">{row.capacity}</td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-slate-700 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            row.occupancy >= 90 ? 'bg-rose-500' :
                            row.occupancy >= 70 ? 'bg-emerald-500' : 'bg-amber-500'
                          }`}
                          style={{ width: `${Math.min(100, row.occupancy)}%` }}
                        />
                      </div>
                      <span className="font-semibold text-slate-200">{row.occupancy}%</span>
                    </div>
                  </td>
                  <td className="p-3 text-slate-300">{row.boys} B / {row.girls} G</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      row.occupancy >= 95 ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' :
                      row.occupancy >= 70 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                      'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    }`}>
                      {row.occupancy >= 95 ? 'Near Full' : row.occupancy >= 70 ? 'Optimal' : 'Vacancies'}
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
