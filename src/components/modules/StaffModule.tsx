import React, { useState, useEffect } from 'react';
import { Staff } from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { checkUserPermission } from '../../utils/rbac';
import { StaffHiringFormModal, StaffHiringData } from '../common/StaffHiringFormModal';
import { StaffResignationCertificateModal } from '../common/StaffResignationCertificateModal';
import confetti from 'canvas-confetti';
import {
  Briefcase,
  Search,
  Plus,
  Mail,
  Phone,
  Edit2,
  Calendar,
  Printer,
  Download,
  FileText,
  UserCheck,
  Lock
} from 'lucide-react';

export const StaffModule: React.FC = () => {
  const { currentUser, activeSchool } = useAuth();
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [showHiringModal, setShowHiringModal] = useState(false);
  const [hiringFormMode, setHiringFormMode] = useState<'create' | 'edit' | 'view_print'>('create');
  const [selectedStaffHiringData, setSelectedStaffHiringData] = useState<Partial<StaffHiringData> | null>(null);
  
  // Resignation & Relieving Certificate State
  const [showResignModal, setShowResignModal] = useState(false);
  const [resignStaff, setResignStaff] = useState<Staff | null>(null);

  const [loading, setLoading] = useState(true);

  const isPrincipal = currentUser?.role === 'principal';
  const canCreateStaff = checkUserPermission(currentUser, 'staff.create') && !isPrincipal;

  const loadData = async () => {
    try {
      const data = await api.getStaff({
        department: selectedDept || undefined,
        search: searchQuery || undefined
      });
      setStaffList(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedDept, searchQuery]);

  const handleSaveHiringForm = async (formData: StaffHiringData, scheduleInterview?: boolean) => {
    try {
      const staffRecord: Partial<Staff> = {
        fullName: formData.fullName,
        staffCode: formData.staffCode || `STF-${Math.floor(100 + Math.random() * 900)}`,
        department: (formData.department as any) || 'Accounts & Finance',
        designation: formData.positionTitle || 'Senior Accountant',
        phone: formData.mobileNumber || formData.whatsappNumber || '',
        salary: Number(formData.basicSalary) || Number(formData.expectedSalary) || 45000,
        joiningDate: formData.joiningDate || new Date().toISOString().split('T')[0],
        employmentStatus: 'active'
      };
      await api.saveStaff(staffRecord);
      setShowHiringModal(false);
      await loadData();
    } catch (e) {
      alert('Failed to save staff hiring record');
    }
  };

  const handleOpenBlankPrintForm = () => {
    setSelectedStaffHiringData(null);
    setHiringFormMode('view_print');
    setShowHiringModal(true);
  };

  const handleOpenNewHiringForm = () => {
    setSelectedStaffHiringData(null);
    setHiringFormMode('create');
    setShowHiringModal(true);
  };

  const handleUpdateStaffStatus = async (staffId: string, newStatus: 'resigned' | 'active' | 'terminated') => {
    try {
      const target = staffList.find(s => s.id === staffId);
      if (!target) return;
      await api.saveStaff({ ...target, status: newStatus });
      await loadData();
    } catch (e) {
      console.error(e);
      alert('Failed to update staff status');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-blue-400" />
            <span>Staff & Administrative Personnel</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Non-teaching staff recruitment, 8-section hiring forms, and personnel roster
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="print-blank-staff-form-button"
            onClick={handleOpenBlankPrintForm}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-emerald-600/20 transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download Blank Form (PDF)</span>
          </button>

          {canCreateStaff ? (
            <button
              id="add-staff-hiring-button"
              onClick={handleOpenNewHiringForm}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-blue-500/20 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Staff Hiring Form</span>
            </button>
          ) : (
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/80 border border-white/10 rounded-xl text-[11px] text-slate-400">
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              <span>Staff Hiring: Super Admin Only</span>
            </div>
          )}
        </div>
      </div>

      {/* Filter */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 glass-panel p-4 rounded-2xl shadow-xl shadow-black/20">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search staff by name, code, designation..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-400 backdrop-blur-sm"
          />
        </div>

        <div>
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-400"
          >
            <option value="" className="bg-slate-900 text-white">All Departments</option>
            <option value="Accounts & Finance" className="bg-slate-900 text-white">Accounts & Finance</option>
            <option value="Admissions & Front Desk" className="bg-slate-900 text-white">Admissions & Front Desk</option>
            <option value="Information Technology" className="bg-slate-900 text-white">Information Technology</option>
            <option value="Security & Transport" className="bg-slate-900 text-white">Security & Transport</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="glass-panel rounded-2xl shadow-xl shadow-black/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-white/5 text-slate-300 uppercase text-[11px] font-bold border-b border-white/10">
              <tr>
                <th className="py-3 px-4">Staff Member & Code</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Designation</th>
                <th className="py-3 px-4">Phone / Contact</th>
                <th className="py-3 px-4">Monthly Salary</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-200">
              {staffList.map((staff) => (
                <tr key={staff.id} className="hover:bg-white/5 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={staff.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80'}
                        alt={staff.fullName}
                        className="w-8 h-8 rounded-xl object-cover border border-white/20"
                      />
                      <div>
                        <span className="font-bold text-white block">{staff.fullName}</span>
                        <span className="text-[11px] font-mono text-slate-400">{staff.staffCode}</span>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-300">{staff.department}</td>
                  <td className="py-3.5 px-4 text-slate-300">{staff.designation}</td>
                  <td className="py-3.5 px-4 font-mono text-slate-300">
                    {isPrincipal ? (
                      <span className="text-slate-400 font-mono text-[11px] flex items-center gap-1">
                        <Lock className="w-3 h-3 text-amber-400/80" /> Restricted
                      </span>
                    ) : (
                      staff.phone
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-mono font-semibold text-emerald-300">
                    {isPrincipal ? (
                      <span className="text-slate-400 font-mono text-[11px] flex items-center gap-1">
                        <Lock className="w-3 h-3 text-amber-400" /> Confidential
                      </span>
                    ) : (
                      `PKR ${(staff.salary || 0).toLocaleString()}`
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      {staff.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {isPrincipal ? (
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-amber-300/90 font-semibold bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20">
                        <Lock className="w-3.5 h-3.5 text-amber-400" /> Details Restricted
                      </span>
                    ) : (
                      <div className="flex items-center justify-end gap-2">
                        <button
                          id={`print-staff-${staff.id}-button`}
                          onClick={() => {
                            setSelectedStaffHiringData({
                              fullName: staff.fullName,
                              staffCode: staff.staffCode,
                              department: staff.department,
                              positionTitle: staff.designation,
                              mobileNumber: staff.phone,
                              basicSalary: staff.salary,
                              joiningDate: staff.joiningDate
                            });
                            setHiringFormMode('view_print');
                            setShowHiringModal(true);
                          }}
                          className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1 transition-colors"
                          title="Print Form"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Print</span>
                        </button>

                        <button
                          id={`edit-staff-${staff.id}-button`}
                          onClick={() => {
                            setSelectedStaffHiringData({
                              fullName: staff.fullName,
                              staffCode: staff.staffCode,
                              department: staff.department,
                              positionTitle: staff.designation,
                              mobileNumber: staff.phone,
                              basicSalary: staff.salary,
                              joiningDate: staff.joiningDate
                            });
                            setHiringFormMode('edit');
                            setShowHiringModal(true);
                          }}
                          className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1 transition-colors"
                          title="Edit Staff Form"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>

                        {/* Resignation / Relieving Certificate Button */}
                        <button
                          id={`resign-staff-${staff.id}-button`}
                          onClick={() => {
                            setResignStaff(staff);
                            setShowResignModal(true);
                          }}
                          className="p-1.5 text-amber-400 hover:bg-amber-500/15 rounded-lg transition-colors"
                          title="Issue Resignation, Relieving & Experience Certificate"
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 8-Section Staff Hiring Form Modal */}
      <StaffHiringFormModal
        isOpen={showHiringModal}
        onClose={() => setShowHiringModal(false)}
        onSave={handleSaveHiringForm}
        initialData={selectedStaffHiringData}
        mode={hiringFormMode}
      />

      {/* Staff Resignation & Relieving Certificate Modal */}
      <StaffResignationCertificateModal
        isOpen={showResignModal}
        onClose={() => {
          setShowResignModal(false);
          setResignStaff(null);
        }}
        staff={resignStaff}
        school={activeSchool}
        onUpdateStatus={handleUpdateStaffStatus}
      />
    </div>
  );
};
