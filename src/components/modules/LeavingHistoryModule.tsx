import React, { useState, useEffect } from 'react';
import { Student, Staff, School } from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { SchoolLeavingCertificateModal } from '../common/SchoolLeavingCertificateModal';
import { StaffResignationCertificateModal } from '../common/StaffResignationCertificateModal';
import { 
  FileBadge, 
  UserX, 
  GraduationCap, 
  Briefcase, 
  Printer, 
  Search, 
  Calendar, 
  ShieldAlert,
  CheckCircle2,
  Trash2,
  FileText
} from 'lucide-react';

export const LeavingHistoryModule: React.FC = () => {
  const { role, activeSchool } = useAuth();
  const [activeTab, setActiveTab] = useState<'students' | 'staff'>('students');
  const [searchQuery, setSearchQuery] = useState('');
  
  const [students, setStudents] = useState<Student[]>([]);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [showSlcModal, setShowSlcModal] = useState(false);

  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
  const [showResignModal, setShowResignModal] = useState(false);

  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const [sData, stData] = await Promise.all([
        api.getStudents(),
        api.getStaff()
      ]);
      setStudents(sData || []);
      setStaffList(stData || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (role !== 'admin') {
    return (
      <div className="p-10 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-red-500/10 text-red-400 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold text-white">Access Restricted</h3>
        <p className="text-sm text-slate-400">School Leaving & Resignation History section is strictly restricted to Administrators.</p>
      </div>
    );
  }

  // Filter students (those who might have left or all for issuing SLC)
  const filteredStudents = students.filter(s => 
    `${s.firstName} ${s.lastName} ${s.studentCode} ${s.fatherName}`.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Filter staff (those who are resigned or all)
  const filteredStaff = staffList.filter(st => 
    `${st.fullName} ${st.staffCode} ${st.designation} ${st.department}`.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass-panel p-6 rounded-3xl shadow-xl shadow-black/20 border border-white/10">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="px-3 py-1 rounded-xl bg-emerald-500/20 text-emerald-300 font-mono text-xs border border-emerald-500/30 font-bold">
              Admin Exclusive
            </span>
            <span className="text-slate-400 text-xs">• Leaving & Relieving Archive</span>
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2.5">
            <FileBadge className="w-7 h-7 text-emerald-400" />
            <span>School Leaving & Staff Resignation History</span>
          </h1>
          <p className="text-xs text-slate-400 max-w-2xl">
            Manage official School Leaving Certificates (SLC) for students and Experience & Relieving Certificates for resigned staff members with complete audit trails.
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-2xl border border-white/10 shrink-0">
          <button
            onClick={() => setActiveTab('students')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === 'students'
                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/20'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Student Leaving Certificates ({students.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('staff')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === 'staff'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>Teacher & Staff Leaving ({staffList.filter(s => s.status === 'resigned').length})</span>
          </button>
        </div>
      </div>

      {/* Search & Stats Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 glass-panel p-4 rounded-2xl border border-white/10">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder={activeTab === 'students' ? 'Search student by name, code...' : 'Search staff by name, code, designation...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-950 border border-white/10 rounded-xl text-white text-xs placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-400"
          />
        </div>

        <div className="text-xs text-slate-400 font-medium">
          Showing records for <span className="text-white font-bold">{activeSchool?.name || 'Supreme Public School'}</span>
        </div>
      </div>

      {/* Content Table */}
      {activeTab === 'students' ? (
        <div className="glass-panel rounded-3xl border border-white/10 overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 bg-slate-900/80 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-4 px-5">Student / GR No</th>
                  <th className="py-4 px-5">Father Name</th>
                  <th className="py-4 px-5">Class / Section</th>
                  <th className="py-4 px-5">Status</th>
                  <th className="py-4 px-5 text-right">Actions / Issue SLC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-500">
                      No student records found.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((std) => (
                    <tr key={std.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold text-xs shrink-0">
                            {std.firstName[0]}
                          </div>
                          <div>
                            <div className="font-bold text-white">{std.firstName} {std.lastName}</div>
                            <div className="font-mono text-[11px] text-emerald-400">{std.studentCode || 'SPS-GR-001'}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-slate-300 font-medium">{std.fatherName || std.guardian?.name || 'N/A'}</td>
                      <td className="py-3.5 px-5 text-slate-300 font-semibold">{std.className} ({std.section || 'A'})</td>
                      <td className="py-3.5 px-5">
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-bold text-[11px] border border-emerald-500/30">
                          Active / Eligible for SLC
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          onClick={() => {
                            setSelectedStudent(std);
                            setShowSlcModal(true);
                          }}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition-all shadow-md shadow-emerald-600/20 flex items-center gap-1.5 ml-auto"
                        >
                          <FileBadge className="w-3.5 h-3.5" />
                          <span>Issue / Print SLC</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="glass-panel rounded-3xl border border-white/10 overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 bg-slate-900/80 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-4 px-5">Staff Member / Code</th>
                  <th className="py-4 px-5">Designation</th>
                  <th className="py-4 px-5">Department</th>
                  <th className="py-4 px-5">Employment Status</th>
                  <th className="py-4 px-5 text-right">Relieving Certificate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs">
                {filteredStaff.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-500">
                      No staff records found.
                    </td>
                  </tr>
                ) : (
                  filteredStaff.map((staff) => (
                    <tr key={staff.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 font-bold text-xs shrink-0">
                            {staff.fullName[0]}
                          </div>
                          <div>
                            <div className="font-bold text-white">{staff.fullName}</div>
                            <div className="font-mono text-[11px] text-blue-400">{staff.staffCode || 'STF-001'}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-slate-300 font-semibold">{staff.designation}</td>
                      <td className="py-3.5 px-5 text-slate-300">{staff.department}</td>
                      <td className="py-3.5 px-5">
                        <span className={`px-2.5 py-1 rounded-lg font-bold text-[11px] border ${
                          staff.status === 'resigned'
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                            : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                        }`}>
                          {staff.status === 'resigned' ? 'Resigned / Relieved' : 'Active Service'}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          onClick={() => {
                            setSelectedStaff(staff);
                            setShowResignModal(true);
                          }}
                          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-all shadow-md shadow-blue-600/20 flex items-center gap-1.5 ml-auto"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Resignation & Experience Cert</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* School Leaving Certificate Modal */}
      <SchoolLeavingCertificateModal
        isOpen={showSlcModal}
        onClose={() => {
          setShowSlcModal(false);
          setSelectedStudent(null);
        }}
        student={selectedStudent}
        school={activeSchool}
      />

      {/* Staff Resignation Certificate Modal */}
      <StaffResignationCertificateModal
        isOpen={showResignModal}
        onClose={() => {
          setShowResignModal(false);
          setSelectedStaff(null);
        }}
        staff={selectedStaff}
        school={activeSchool}
        onUpdateStatus={async (id, status) => {
          await api.saveStaff({ ...selectedStaff!, status });
          loadData();
        }}
      />
    </div>
  );
};
