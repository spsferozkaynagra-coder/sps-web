import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Student, Teacher, Staff, TeacherAttendanceRecord } from '../../types';
import { api } from '../../services/api';
import { ROLE_DEFINITIONS } from '../../utils/rbac';
import {
  Shield,
  KeyRound,
  Building2,
  Phone,
  Mail,
  CheckCircle2,
  AlertCircle,
  Edit3,
  Save,
  Lock,
  Eye,
  EyeOff,
  User as UserIcon,
  BookOpen,
  FileBadge,
  Fingerprint,
  Calendar,
  CreditCard,
  Sparkles,
  BadgeCheck
} from 'lucide-react';
import { CloudinaryUploader } from '../common/CloudinaryUploader';

export const ProfileModule: React.FC = () => {
  const { currentUser, role, activeSchool, updateUserProfile, changePassword } = useAuth();

  const [activeTab, setActiveTab] = useState<'details' | 'security'>('details');
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: currentUser?.name || '',
    email: currentUser?.email || '',
    phone: currentUser?.phone || '',
    avatar: currentUser?.avatar || ''
  });

  // Password State
  const [passwordForm, setPasswordForm] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  // Entity Details & Teacher Attendance
  const [linkedEntity, setLinkedEntity] = useState<Student | Teacher | Staff | null>(null);
  const [teacherAttendanceRecords, setTeacherAttendanceRecords] = useState<TeacherAttendanceRecord[]>([]);

  useEffect(() => {
    if (currentUser) {
      setFormData({
        name: currentUser.name || '',
        email: currentUser.email || '',
        phone: currentUser.phone || '',
        avatar: currentUser.avatar || ''
      });
      loadLinkedDetails();
    }
  }, [currentUser]);

  const loadLinkedDetails = async () => {
    if (!currentUser) return;
    try {
      if (currentUser.role === 'student') {
        const students = await api.getStudents({ search: currentUser.name }).catch(() => []);
        const matched = students.find(s => s.id === currentUser.linkedEntityId || s.firstName.toLowerCase() === currentUser.name.toLowerCase().split(' ')[0]) || students[0];
        if (matched) setLinkedEntity(matched);
      } else if (currentUser.role === 'teacher') {
        const teachers = await api.getTeachers().catch(() => []);
        const matched = teachers.find(t => t.id === currentUser.linkedEntityId || t.fullName.toLowerCase().includes(currentUser.name.toLowerCase())) || teachers[0];
        if (matched) {
          setLinkedEntity(matched);
          const atts = await api.getTeacherAttendance().catch(() => []);
          setTeacherAttendanceRecords(atts.filter(a => a.teacherId === matched.id));
        }
      } else if (currentUser.role === 'staff') {
        const staffList = await api.getStaff().catch(() => []);
        const matched = staffList.find(s => s.id === currentUser.linkedEntityId || s.fullName.toLowerCase().includes(currentUser.name.toLowerCase())) || staffList[0];
        if (matched) setLinkedEntity(matched);
      }
    } catch (e) {
      console.error('Failed to load linked entity details', e);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccessMsg(null);
    setErrorMsg(null);
    try {
      await updateUserProfile({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        avatar: formData.avatar
      });
      setIsEditing(false);
      setSuccessMsg('Profile information updated successfully!');
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setErrorMsg('New passwords do not match. Please re-enter.');
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }
    setPasswordLoading(true);
    setSuccessMsg(null);
    setErrorMsg(null);
    try {
      await changePassword(passwordForm.newPassword, passwordForm.oldPassword);
      setSuccessMsg('Password changed successfully! Next login requires the new password.');
      setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to change password.');
    } finally {
      setPasswordLoading(false);
    }
  };

  const roleDef = ROLE_DEFINITIONS[role] || ROLE_DEFINITIONS.admin;

  return (
    <div className="space-y-6">
      {/* Top Notification Alerts */}
      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2.5 animate-in fade-in duration-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2.5 animate-in fade-in duration-200">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Header Profile Hero Card - Redesigned with premium glassmorphism */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900/90 via-slate-950 to-blue-950/60 border border-white/15 p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none -z-0" />
        <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none -z-0" />
        
        <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-6 text-center sm:text-left">
            <div className="relative group">
              <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-blue-600 to-emerald-500 opacity-50 blur-sm group-hover:opacity-100 transition duration-300" />
              <img
                src={formData.avatar || currentUser?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                alt={currentUser?.name}
                className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-3xl object-cover border-2 border-white/20 shadow-2xl"
              />
              <div className="absolute -bottom-2 -right-2 p-1.5 rounded-xl bg-slate-900 border border-white/20 text-emerald-400 shadow-md z-10">
                <BadgeCheck className="w-4 h-4 text-emerald-400" />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className={`px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider border shadow-sm ${roleDef.badgeColor}`}>
                  {roleDef.displayName}
                </span>
                <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5 shadow-sm">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  Verified Identity
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center justify-center sm:justify-start gap-2">
                {currentUser?.name}
                <Sparkles className="w-5 h-5 text-blue-400 inline" />
              </h1>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-slate-300 pt-1">
                <span className="flex items-center gap-1.5 text-slate-300 bg-white/5 px-3 py-1 rounded-xl border border-white/10">
                  <Mail className="w-3.5 h-3.5 text-blue-400" />
                  {currentUser?.email}
                </span>
                <span className="flex items-center gap-1.5 text-slate-300 bg-white/5 px-3 py-1 rounded-xl border border-white/10">
                  <Phone className="w-3.5 h-3.5 text-emerald-400" />
                  {currentUser?.phone || '03456868698'}
                </span>
                <span className="flex items-center gap-1.5 text-slate-300 bg-white/5 px-3 py-1 rounded-xl border border-white/10">
                  <Building2 className="w-3.5 h-3.5 text-indigo-400" />
                  {activeSchool?.name || 'Supreme Public School'}
                </span>
              </div>
            </div>
          </div>

          {/* Edit Profile Action Button */}
          <div className="flex items-center gap-2">
            {!isEditing ? (
              <button
                id="edit-profile-button"
                onClick={() => setIsEditing(true)}
                className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-xs flex items-center gap-2 transition-all shadow-xl shadow-blue-500/25 border border-blue-400/30"
              >
                <Edit3 className="w-4 h-4" />
                <span>Edit Profile Info</span>
              </button>
            ) : (
              <button
                id="cancel-edit-profile-button"
                onClick={() => setIsEditing(false)}
                className="px-5 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-white/15 text-xs font-medium transition-all shadow-md"
              >
                Cancel
              </button>
            )}
          </div>
        </div>

        {/* Edit Profile Drawer / Inline Form */}
        {isEditing && (
          <form onSubmit={handleSaveProfile} className="mt-6 pt-6 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-in fade-in slide-in-from-top-2 duration-200">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Full Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-white/15 text-white text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Email Address</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-white/15 text-white text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Contact Phone</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-white/15 text-white text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Avatar Image URL or Cloudinary CDN</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={formData.avatar}
                  onChange={(e) => setFormData({ ...formData, avatar: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-white/15 text-white text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                />
                <CloudinaryUploader
                  onUploadSuccess={(url) => setFormData({ ...formData, avatar: url })}
                  folder="supremepublicschool/avatars"
                  buttonText="Upload CDN Avatar"
                />
              </div>
            </div>
            <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2 pt-2">
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{loading ? 'Saving Changes...' : 'Save Profile Details'}</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Profile Navigation Tabs */}
      <div className="flex items-center gap-3 border-b border-white/10 pb-3 overflow-x-auto">
        <button
          id="tab-profile-details"
          onClick={() => setActiveTab('details')}
          className={`px-5 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2.5 shrink-0 shadow-sm ${
            activeTab === 'details'
              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25 border border-blue-400/30'
              : 'bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 border border-white/10'
          }`}
        >
          <UserIcon className="w-4 h-4 text-blue-400" />
          <span>Role & Personal Info</span>
        </button>

        <button
          id="tab-profile-security"
          onClick={() => setActiveTab('security')}
          className={`px-5 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2.5 shrink-0 shadow-sm ${
            activeTab === 'security'
              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25 border border-blue-400/30'
              : 'bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 border border-white/10'
          }`}
        >
          <KeyRound className="w-4 h-4 text-amber-400" />
          <span>Security & Password</span>
        </button>
      </div>

      {/* Tab 1: Role & Personal Details */}
      {activeTab === 'details' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Persona Information */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-slate-900/70 backdrop-blur-xl border border-white/15 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-2xl bg-blue-500/15 text-blue-400 border border-blue-500/30 shadow-inner">
                    <FileBadge className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Institutional Identification</h3>
                    <p className="text-[11px] text-slate-400">Official Supreme Public School credentials & records</p>
                  </div>
                </div>
                <span className="text-[11px] font-mono px-3 py-1 rounded-xl bg-blue-500/10 text-blue-300 border border-blue-500/20">
                  User ID: #{currentUser?.id}
                </span>
              </div>

              {/* Dynamic Content Based on Role */}
              {role === 'student' && (
                <div className="space-y-5">
                  {/* Defaulter / Fee Clearance Banner */}
                  <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg ${
                    ((linkedEntity as Student)?.totalPendingFees || 0) > 0
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                      : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                  }`}>
                    <div className="flex items-center gap-3">
                      <div className={`p-2.5 rounded-xl border ${
                        ((linkedEntity as Student)?.totalPendingFees || 0) > 0
                          ? 'bg-amber-500/20 border-amber-500/40 text-amber-400'
                          : 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                      }`}>
                        <CreditCard className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs uppercase tracking-wider">Account Clearance Status:</span>
                          <span className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] uppercase border ${
                            ((linkedEntity as Student)?.totalPendingFees || 0) > 0
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                              : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          }`}>
                            {((linkedEntity as Student)?.totalPendingFees || 0) > 0 ? '⚠️ Dues Pending / Defaulter Warning' : '✅ Clear / No Defaulter Dues'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300 mt-0.5">
                          {((linkedEntity as Student)?.totalPendingFees || 0) > 0
                            ? `Outstanding Amount: PKR ${((linkedEntity as Student)?.totalPendingFees || 4500).toLocaleString()} (Please clear at bursar office to receive admit card)`
                            : 'All tuition, computer lab, and examination vouchers are fully settled.'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 shadow-sm">
                      <span className="text-[11px] text-slate-400 block mb-1">Student Registration Code</span>
                      <span className="font-bold text-white font-mono text-sm">{(linkedEntity as Student)?.studentCode || (linkedEntity as Student)?.registrationNumber || 'STU-2025-001'}</span>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 shadow-sm">
                      <span className="text-[11px] text-slate-400 block mb-1">Enrolled Class & Section</span>
                      <span className="font-bold text-emerald-400 text-sm">Class 9-A • Roll #{(linkedEntity as Student)?.rollNumber || '01'}</span>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 shadow-sm">
                      <span className="text-[11px] text-slate-400 block mb-1">Class Incharge Teacher</span>
                      <span className="font-bold text-blue-300">Sir Muhammad Ali (Senior Faculty)</span>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 shadow-sm">
                      <span className="text-[11px] text-slate-400 block mb-1">Father's / Guardian Name</span>
                      <span className="font-semibold text-white">{(linkedEntity as Student)?.fatherName || (linkedEntity as Student)?.guardian?.name || 'Tariq Mehmood Khan'}</span>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 shadow-sm">
                      <span className="text-[11px] text-slate-400 block mb-1">B-Form / CNIC Verification</span>
                      <span className="font-mono text-slate-300">{(linkedEntity as Student)?.cnicBForm || '34603-1234567-1'}</span>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 shadow-sm">
                      <span className="text-[11px] text-slate-400 block mb-1">Blood Group & Health Record</span>
                      <span className="font-bold text-rose-400">{(linkedEntity as Student)?.bloodGroup || 'B+'} • Verified</span>
                    </div>
                  </div>

                  {/* Active Examination Date Sheet Preview */}
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/10 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-white flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-purple-400" />
                        <span>My Current Examination Date Sheet (Mid-Term SSC 2026)</span>
                      </h4>
                      <span className="text-[11px] px-2.5 py-1 rounded-full bg-purple-500/20 text-purple-300 font-bold border border-purple-500/30">
                        Class 9-A
                      </span>
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="p-2.5 rounded-xl bg-slate-900 border border-white/10 flex items-center justify-between">
                        <div>
                          <span className="font-bold text-white">Mathematics (SSC-I)</span>
                          <span className="text-[11px] text-slate-400 block">Date: 31 Aug 2026 • Time: 08:30 AM - 11:30 AM</span>
                        </div>
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">Paper Active Today</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-900 border border-white/10 flex items-center justify-between">
                        <div>
                          <span className="font-bold text-white">Physics & Lab Practical</span>
                          <span className="text-[11px] text-slate-400 block">Date: 02 Sep 2026 • Time: 08:30 AM - 11:30 AM</span>
                        </div>
                        <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[11px] font-medium">Upcoming</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-900 border border-white/10 flex items-center justify-between">
                        <div>
                          <span className="font-bold text-white">Chemistry & Computer Science</span>
                          <span className="text-[11px] text-slate-400 block">Date: 04 Sep 2026 • Time: 08:30 AM - 11:30 AM</span>
                        </div>
                        <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[11px] font-medium">Upcoming</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {role === 'teacher' && (
                <div className="space-y-5">
                  {/* Class Incharge Special Highlight Card */}
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-900/40 via-indigo-900/40 to-slate-900 border border-blue-500/30 text-xs space-y-2 shadow-xl">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-bold text-[11px] border border-blue-500/40 uppercase">
                          ⭐ CLASS INCHARGE ASSIGNMENT
                        </span>
                        <h4 className="font-bold text-white text-sm">Class Teacher of: Class 9-A (Science Division)</h4>
                      </div>
                      <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
                        38 Enrolled Students
                      </span>
                    </div>
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      You are the designated Class Incharge responsible for daily attendance, discipline, result cards publishing, and parent communication for Class 9-A.
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px]">
                      <span className="text-slate-300 bg-white/5 px-2.5 py-1 rounded-lg border border-white/10">Class Monitor: <strong className="text-white">Ahmed Khan (Roll #01)</strong></span>
                      <span className="text-slate-300 bg-white/5 px-2.5 py-1 rounded-lg border border-white/10">Avg Attendance: <strong className="text-emerald-400">96.4%</strong></span>
                      <span className="text-slate-300 bg-white/5 px-2.5 py-1 rounded-lg border border-white/10">Fee Clearance: <strong className="text-blue-300">36 / 38 Paid</strong></span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 shadow-sm">
                      <span className="text-[11px] text-slate-400 block mb-1">Faculty Code</span>
                      <span className="font-bold text-white font-mono text-sm">{(linkedEntity as Teacher)?.teacherCode || 'TCH-001'}</span>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 shadow-sm">
                      <span className="text-[11px] text-slate-400 block mb-1">Academic Qualification</span>
                      <span className="font-semibold text-indigo-300">{(linkedEntity as Teacher)?.qualification || 'M.Sc Mathematics (Punjab University)'}</span>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 shadow-sm">
                      <span className="text-[11px] text-slate-400 block mb-1">Specialization Subjects</span>
                      <span className="font-semibold text-emerald-400">{(linkedEntity as Teacher)?.specialization || 'Mathematics & Physics (SSC I & II)'}</span>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 shadow-sm">
                      <span className="text-[11px] text-slate-400 block mb-1">Experience & Department</span>
                      <span className="text-slate-300">{(linkedEntity as Teacher)?.experienceYears || 8} Years • {(linkedEntity as Teacher)?.department || 'Senior Science Faculty'}</span>
                    </div>

                    {/* Salary & Allowances Breakdown for Teacher */}
                    <div className="p-4 rounded-2xl bg-slate-950/70 border border-emerald-500/20 shadow-sm sm:col-span-2 space-y-2">
                      <div className="flex items-center justify-between border-b border-white/10 pb-2">
                        <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                          <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
                          <span>My Salary & Compensation Package</span>
                        </span>
                        <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-xl border border-emerald-500/30">
                          Net Monthly Pay: PKR {((linkedEntity as Teacher)?.salary || 75000).toLocaleString()} / month
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] pt-1">
                        <div className="p-2 rounded-xl bg-slate-900 border border-white/5">
                          <span className="text-slate-400 block text-[11px]">Basic Pay</span>
                          <span className="font-bold text-white">PKR 60,000</span>
                        </div>
                        <div className="p-2 rounded-xl bg-slate-900 border border-white/5">
                          <span className="text-slate-400 block text-[11px]">Conveyance Allowance</span>
                          <span className="font-bold text-white">PKR 8,000</span>
                        </div>
                        <div className="p-2 rounded-xl bg-slate-900 border border-white/5">
                          <span className="text-slate-400 block text-[11px]">Medical Allowance</span>
                          <span className="font-bold text-white">PKR 4,000</span>
                        </div>
                        <div className="p-2 rounded-xl bg-slate-900 border border-white/5">
                          <span className="text-slate-400 block text-[11px]">Incharge Bonus</span>
                          <span className="font-bold text-emerald-400">PKR 3,000</span>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 shadow-sm sm:col-span-2">
                      <span className="text-[11px] text-slate-400 block mb-2">Assigned Subject & Class Allotment Matrix</span>
                      <div className="flex flex-wrap gap-2">
                        <span className="px-3 py-1.5 rounded-xl bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[11px] font-semibold">
                          Class 9-A: Mathematics (SSC-I)
                        </span>
                        <span className="px-3 py-1.5 rounded-xl bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[11px] font-semibold">
                          Class 9-B: Physics & Lab
                        </span>
                        <span className="px-3 py-1.5 rounded-xl bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[11px] font-semibold">
                          Class 10-A: Mathematics (SSC-II)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Teacher's Own Attendance History */}
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/10 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-white flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-emerald-400" />
                        <span>My Faculty Attendance Log (Marked Daily by Principal Office)</span>
                      </h4>
                      <span className="text-[11px] px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 font-medium border border-emerald-500/30">
                        Punctuality: 98%
                      </span>
                    </div>

                    {teacherAttendanceRecords.length === 0 ? (
                      <div className="text-center py-6 text-slate-400 text-xs">
                        Daily attendance logged by Principal Office. Current status: Present today.
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar">
                        {teacherAttendanceRecords.map((rec) => (
                          <div key={rec.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-900 border border-white/10 text-xs">
                            <div className="flex items-center gap-2.5">
                              <span className={`w-2.5 h-2.5 rounded-full ${
                                rec.status === 'present' ? 'bg-emerald-400' :
                                rec.status === 'absent' ? 'bg-rose-400' :
                                rec.status === 'leave' ? 'bg-amber-400' : 'bg-blue-400'
                              }`} />
                              <span className="font-mono text-slate-200">{rec.date}</span>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold capitalize ${
                                rec.status === 'present' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                                rec.status === 'absent' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                                'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              }`}>
                                {rec.status}
                              </span>
                              {rec.remarks && <span className="text-[11px] text-slate-400 italic">({rec.remarks})</span>}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {role === 'staff' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 shadow-sm">
                    <span className="text-[11px] text-slate-400 block mb-1">Staff Code & ID</span>
                    <span className="font-bold text-white font-mono text-sm">{(linkedEntity as Staff)?.staffCode || 'STF-101'}</span>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 shadow-sm">
                    <span className="text-[11px] text-slate-400 block mb-1">Official Designation</span>
                    <span className="font-semibold text-amber-300">{(linkedEntity as Staff)?.designation || 'Senior Bursar & Accounts Manager'}</span>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 shadow-sm">
                    <span className="text-[11px] text-slate-400 block mb-1">Department</span>
                    <span className="font-semibold text-white">{(linkedEntity as Staff)?.department || 'Accounts, Admissions & Front-Desk'}</span>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 shadow-sm">
                    <span className="text-[11px] text-slate-400 block mb-1">Qualification</span>
                    <span className="text-slate-300">{(linkedEntity as Staff)?.qualification || 'M.Com, PIPFA Certified'}</span>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 shadow-sm sm:col-span-2">
                    <span className="text-[11px] text-slate-400 block mb-2">Operational Desk Responsibilities</span>
                    <div className="flex flex-wrap gap-2">
                      <span className="px-3 py-1 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[11px] font-medium">
                        Fee Voucher Generation & Cash Collection
                      </span>
                      <span className="px-3 py-1 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px] font-medium">
                        Student Admission Processing
                      </span>
                      <span className="px-3 py-1 rounded-xl bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[11px] font-medium">
                        Certificate & Record Issuance
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {role === 'principal' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-900/40 via-purple-900/40 to-slate-900 border border-indigo-500/30 text-xs space-y-2 shadow-xl">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-bold text-[11px] border border-indigo-500/40 uppercase">
                        EXECUTIVE ACADEMIC DESK
                      </span>
                      <span className="text-xs font-bold text-indigo-300 font-mono">Prof. Dr. Haris Mahmood</span>
                    </div>
                    <h4 className="font-bold text-white text-sm">Principal & Executive Head of Institution</h4>
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      Complete administrative, academic, and financial oversight across all campus departments, faculty performance evaluations, BISE board registrations, and gazette result approvals.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 shadow-sm">
                      <span className="text-[11px] text-slate-400 block mb-1">Executive Designation</span>
                      <span className="font-bold text-white text-sm">Principal (Grade BPS-20)</span>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 shadow-sm">
                      <span className="text-[11px] text-slate-400 block mb-1">Academic Credentials</span>
                      <span className="font-semibold text-indigo-300">Ph.D. Educational Administration, M.Phil Physics</span>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 shadow-sm">
                      <span className="text-[11px] text-slate-400 block mb-1">Monthly Package & Allowance</span>
                      <span className="font-bold text-emerald-400 text-sm">PKR 185,000 / month + Exec Perks</span>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 shadow-sm">
                      <span className="text-[11px] text-slate-400 block mb-1">Direct Campus Supervision</span>
                      <span className="font-semibold text-white">380+ Students • 28 Faculty • 12 Staff</span>
                    </div>
                  </div>
                </div>
              )}

              {role === 'admin' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 shadow-sm">
                    <span className="text-[11px] text-slate-400 block mb-1">System Clearance Level</span>
                    <span className="font-bold text-emerald-400 text-sm">Level 0: Super Administrator (Root Privileges)</span>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 shadow-sm">
                    <span className="text-[11px] text-slate-400 block mb-1">Campus Administrative Authority</span>
                    <span className="font-semibold text-white">Freoz Kay Nagra Campus (Sialkot)</span>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 shadow-sm sm:col-span-2">
                    <span className="text-[11px] text-slate-400 block mb-1">Administrative Privileges</span>
                    <p className="text-slate-300 leading-relaxed">
                      Full unconstrained access to user creation, RBAC permissions assignment, academic session cycle transitions, Cloudinary CDN integrations, real-time audit trail logs, and database reset routines.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Quick Security & Summary Sidebar */}
          <div className="space-y-6">
            <div className="bg-slate-900/70 backdrop-blur-xl border border-white/15 rounded-3xl p-6 shadow-2xl space-y-4 text-xs">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Fingerprint className="w-4 h-4 text-blue-400" />
                <span>Security Status</span>
              </h3>

              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-950/70 border border-white/10">
                  <span className="text-slate-400">RBAC Role</span>
                  <span className="font-semibold text-white capitalize">{role}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-950/70 border border-white/10">
                  <span className="text-slate-400">Account Status</span>
                  <span className="font-semibold text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-950/70 border border-white/10">
                  <span className="text-slate-400">Active Session</span>
                  <span className="font-semibold text-indigo-300">2025–2026 Term</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-950/70 border border-white/10">
                  <span className="text-slate-400">Created On</span>
                  <span className="text-slate-300">{currentUser?.createdAt || '2024-01-10'}</span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => setActiveTab('security')}
                  className="w-full py-3 rounded-2xl bg-white/5 hover:bg-white/10 text-white font-semibold text-xs border border-white/15 flex items-center justify-center gap-2 transition-all shadow-md"
                >
                  <KeyRound className="w-4 h-4 text-amber-400" />
                  <span>Update Password</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Security & Password */}
      {activeTab === 'security' && (
        <div className="max-w-2xl bg-slate-900/70 backdrop-blur-xl border border-white/15 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-amber-400" />
              <span>Change Password & Security Credentials</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Ensure account protection. Updating your password writes a certified entry into the security audit log.
            </p>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-300 mb-1.5">Current Password (Optional for Demo)</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={passwordForm.oldPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, oldPassword: e.target.value })}
                  placeholder="Enter current password..."
                  className="w-full px-4 py-3 rounded-2xl bg-slate-950/80 border border-white/15 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-slate-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1.5">New Secure Password</label>
              <input
                type={showPassword ? 'text' : 'password'}
                value={passwordForm.newPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                placeholder="At least 6 characters..."
                className="w-full px-4 py-3 rounded-2xl bg-slate-950/80 border border-white/15 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1.5">Confirm New Password</label>
              <input
                type={showPassword ? 'text' : 'password'}
                value={passwordForm.confirmPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                placeholder="Re-type new password..."
                className="w-full px-4 py-3 rounded-2xl bg-slate-950/80 border border-white/15 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div className="pt-4 flex justify-end">
              <button
                type="submit"
                disabled={passwordLoading}
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-xs shadow-xl shadow-blue-500/25 transition-all disabled:opacity-50 flex items-center gap-2 border border-blue-400/30"
              >
                <Lock className="w-4 h-4" />
                <span>{passwordLoading ? 'Updating Password...' : 'Save New Password'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
