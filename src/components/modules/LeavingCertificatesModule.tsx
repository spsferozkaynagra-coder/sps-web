import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Student, Staff, School } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { SchoolLeavingCertificateModal } from '../common/SchoolLeavingCertificateModal';
import { StaffResignationCertificateModal } from '../common/StaffResignationCertificateModal';
import {
  FileBadge,
  GraduationCap,
  Briefcase,
  Printer,
  Search,
  Calendar,
  UserCheck,
  ShieldAlert,
  FileText,
  Clock,
  CheckCircle2
} from 'lucide-react';

export const LeavingCertificatesModule: React.FC = () => {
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

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [allStudents, allStaff] = await Promise.all([
        api.getStudents(),
        api.getStaff()
      ]);
      setStudents(allStudents);
      setStaffList(allStaff);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (role !== 'admin') {
    return (
      <div className="p-12 text-center space-y-4">
        <ShieldAlert className="w-16 h-16 text-rose-500 mx-auto animate-bounce" />
        <h2 className="text-xl font-bold text-white">Access Restricted</h2>
        <p className="text-sm text-slate-400">School Leaving & Resignation Certificates Archive is restricted to Supreme Administrators only.</p>
      </div>
    );
  }

  // Filter students (those who have leaving history or just all students to issue certificates)
  const filteredStudents = students.filter(s => 
    `${s.firstName} ${s.lastName} ${s.studentCode}`.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredStaff = staffList.filter(st =>
    `${st.fullName} ${st.staffCode} ${st.designation}`.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass-panel p-6 rounded-3xl border border-white/10 shadow-xl">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 flex items-center justify-center text-white shadow-lg shadow-emerald-600/30">
            <FileBadge className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Leaving & Certificates Archive
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Official School Leaving Certificates (SLC) & Staff Resignation / Relieving History Registry
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-400" />
            <span>Secure Registry (Admin Only)</span>
          </div>
        </div>
      </div>

      {/* Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 bg-slate-900/80 p-1.5 rounded-2xl border border-white/10">
          <button
            onClick={() => setActiveTab('students')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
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
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'staff'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>Staff Resignation & Relieving ({staffList.length})</span>
          </button>
        </div>

        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder={activeTab === 'students' ? 'Search student by name or code...' : 'Search staff by name or code...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full sm:w-72 pl-10 pr-4 py-2.5 bg-slate-900 border border-white/10 rounded-2xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
          />
        </div>
      </div>

      {/* Content Section */}
      {activeTab === 'students' ? (
        <div className="glass-panel rounded-3xl border border-white/10 overflow-hidden shadow-xl">
          <div className="p-5 border-b border-white/10 bg-slate-900/60 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-emerald-400" />
              <span>Student Leaving & Transfer Certificate Directory</span>
            </h3>
            <span className="text-xs text-slate-400 font-mono">Total Records: {filteredStudents.length}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 bg-slate-950/60 text-slate-400 uppercase font-mono text-[10px]">
                  <th className="p-4">Student Info</th>
                  <th className="p-4">Class / Section</th>
                  <th className="p-4">GR / Code</th>
                  <th className="p-4">Father Name</th>
                  <th className="p-4 text-right">Action / Issue Certificate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-300">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-500">
                      No students found matching your search.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((std) => (
                    <tr key={std.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={std.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                            alt=""
                            className="w-9 h-9 rounded-xl object-cover border border-white/10"
                            referrerPolicy="no-referrer"
                          />
                          <div>
                            <p className="font-bold text-white">{std.firstName} {std.lastName}</p>
                            <p className="text-[10px] text-slate-400 font-mono">ID: {std.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 font-semibold text-white">
                        Grade {std.grade} ({std.section || 'A'})
                      </td>
                      <td className="p-4 font-mono text-emerald-400">
                        {std.studentCode || 'SPS-2025-001'}
                      </td>
                      <td className="p-4 text-slate-300">
                        {std.fatherName || std.guardian?.name || 'N/A'}
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => {
                            setSelectedStudent(std);
                            setShowSlcModal(true);
                          }}
                          className="px-3.5 py-2 bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white font-bold rounded-xl transition-all border border-emerald-500/30 flex items-center gap-1.5 ml-auto text-xs"
                        >
                          <Printer className="w-3.5 h-3.5" />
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
        <div className="glass-panel rounded-3xl border border-white/10 overflow-hidden shadow-xl">
          <div className="p-5 border-b border-white/10 bg-slate-900/60 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-blue-400" />
              <span>Staff Resignation & Relieving Certificate Directory</span>
            </h3>
            <span className="text-xs text-slate-400 font-mono">Total Staff: {filteredStaff.length}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 bg-slate-950/60 text-slate-400 uppercase font-mono text-[10px]">
                  <th className="p-4">Staff Member</th>
                  <th className="p-4">Designation</th>
                  <th className="p-4">Department</th>
                  <th className="p-4">Employment Status</th>
                  <th className="p-4 text-right">Action / Resignation Cert</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-300">
                {filteredStaff.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-500">
                      No staff members found matching your search.
                    </td>
                  </tr>
                ) : (
                  filteredStaff.map((staff) => (
                    <tr key={staff.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={staff.avatar || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100'}
                            alt=""
                            className="w-9 h-9 rounded-xl object-cover border border-white/10"
                            referrerPolicy="no-referrer"
                          />
                          <div>
                            <p className="font-bold text-white">{staff.fullName}</p>
                            <p className="text-[10px] text-slate-400 font-mono">{staff.staffCode || 'STF-001'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 font-semibold text-white">
                        {staff.designation}
                      </td>
                      <td className="p-4 text-slate-300">
                        {staff.department}
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          staff.status === 'resigned'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            : staff.status === 'terminated'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        }`}>
                          {staff.status || 'Active'}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => {
                            setSelectedStaff(staff);
                            setShowResignModal(true);
                          }}
                          className="px-3.5 py-2 bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white font-bold rounded-xl transition-all border border-blue-500/30 flex items-center gap-1.5 ml-auto text-xs"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Issue / Relieving Cert</span>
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

      {/* Student Leaving Certificate Modal */}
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
          await loadData();
        }}
      />
    </div>
  );
};
