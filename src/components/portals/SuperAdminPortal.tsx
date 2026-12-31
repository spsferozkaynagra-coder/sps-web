import React, { useState, useEffect } from 'react';
import { SchoolStats, School, User } from '../../types';
import { api } from '../../services/api';
import {
  Building2,
  Users,
  GraduationCap,
  Briefcase,
  Layers,
  CreditCard,
  CheckCircle2,
  Plus,
  ArrowUpRight,
  TrendingUp,
  Shield,
  Search,
  School as SchoolIcon,
  Phone,
  Mail,
  MapPin,
  ExternalLink,
  Edit2
} from 'lucide-react';
import { Modal } from '../common/Modal';

export const SuperAdminPortal: React.FC = () => {
  const [stats, setStats] = useState<SchoolStats | null>(null);
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSchoolModal, setShowSchoolModal] = useState(false);
  const [selectedSchool, setSelectedSchool] = useState<Partial<School>>({
    name: '',
    address: '',
    contactNumber: '',
    email: '',
    website: '',
    principalName: '',
    status: 'active'
  });

  const loadData = async () => {
    try {
      const [statsData, schoolsData] = await Promise.all([
        api.getStats(),
        api.getSchools()
      ]);
      setStats(statsData);
      setSchools(schoolsData);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.saveSchool(selectedSchool);
      setShowSchoolModal(false);
      await loadData();
    } catch (e) {
      alert('Failed to save school');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-xs text-slate-400">
        Loading Super Admin analytics...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-blue-950/40 via-slate-900/60 to-purple-950/40 backdrop-blur-xl rounded-2xl p-6 text-white shadow-xl border border-white/15">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 text-[11px] font-semibold border border-purple-500/30 flex items-center gap-1">
                <Shield className="w-3 h-3" /> Multi-School Institutional Super Admin
              </span>
            </div>
            <h2 className="text-xl font-extrabold tracking-tight text-white">System Global Oversight & Network Management</h2>
            <p className="text-xs text-slate-300 mt-1 max-w-xl">
              Comprehensive institutional management, multi-branch network analytics, global fee auditing, and root system governance.
            </p>
          </div>
          <button
            id="add-new-school-button"
            onClick={() => {
              setSelectedSchool({ name: '', address: '', contactNumber: '', email: '', website: '', principalName: '', status: 'active' });
              setShowSchoolModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-blue-500/20 transition-all self-start md:self-auto shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Register New School / Campus</span>
          </button>
        </div>
      </div>

      {/* Global Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">School Campuses</span>
            <span className="p-2.5 rounded-xl bg-blue-500/15 text-blue-300 border border-blue-500/30">
              <Building2 className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-white mt-2">{stats?.totalSchools || 3}</p>
          <p className="text-[11px] text-emerald-400 flex items-center gap-1 mt-1.5 font-medium">
            <TrendingUp className="w-3 h-3" /> 100% operational
          </p>
        </div>

        <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Total Enrolled Students</span>
            <span className="p-2.5 rounded-xl bg-purple-500/15 text-purple-300 border border-purple-500/30">
              <GraduationCap className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-white mt-2">{stats?.totalStudents || 0}</p>
          <p className="text-[11px] text-slate-400 mt-1.5">Across 5 grade levels</p>
        </div>

        <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Faculty & Staff</span>
            <span className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-white mt-2">{(stats?.totalTeachers || 0) + (stats?.totalStaff || 0)}</p>
          <p className="text-[11px] text-emerald-400 mt-1.5 font-medium">{stats?.totalTeachers} Teachers | {stats?.totalStaff} Staff</p>
        </div>

        <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Total Revenue Collected</span>
            <span className="p-2.5 rounded-xl bg-amber-500/15 text-amber-300 border border-amber-500/30">
              <CreditCard className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl font-bold text-white mt-2">PKR {(stats?.totalFeeCollected || 0).toLocaleString()}</p>
          <p className="text-[11px] text-rose-400 mt-1.5 font-medium">PKR {(stats?.totalFeeOutstanding || 0).toLocaleString()} Pending</p>
        </div>
      </div>

      {/* School Campuses List */}
      <div className="glass-panel rounded-2xl shadow-xl shadow-black/20 overflow-hidden">
        <div className="p-5 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
          <div>
            <h3 className="text-sm font-bold text-white">Institutional School Network</h3>
            <p className="text-xs text-slate-400 mt-0.5">Authorized campuses and affiliated schools under management</p>
          </div>
          <span className="text-xs bg-white/10 text-white font-semibold px-3 py-1 rounded-xl border border-white/10">
            {schools.length} Active Campuses
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/10">
          {schools.map((school) => (
            <div key={school.id} className="p-5 flex flex-col justify-between hover:bg-white/5 transition-colors">
              <div>
                <div className="flex items-start justify-between">
                  <img
                    src={school.logo}
                    alt={school.name}
                    className="w-12 h-12 rounded-xl object-cover border border-white/20 shadow-md mb-3"
                  />
                  <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold capitalize border ${
                    school.status === 'active' ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' : 'bg-white/10 text-slate-300 border-white/10'
                  }`}>
                    {school.status}
                  </span>
                </div>

                <h4 className="text-sm font-bold text-white leading-snug">{school.name}</h4>
                <p className="text-[11px] text-blue-300 font-mono mt-0.5">{school.regNumber}</p>

                <div className="mt-3.5 space-y-2 text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{school.address}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{school.contactNumber}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{school.email}</span>
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-white/10 text-xs">
                  <span className="text-[11px] uppercase font-bold text-slate-400 block tracking-wider">Principal / Head of Institution</span>
                  <span className="font-semibold text-slate-200 mt-0.5 block">{school.principalName}</span>
                </div>
              </div>

              <div className="mt-4 pt-3.5 flex items-center justify-between border-t border-white/10">
                <button
                  id={`edit-school-${school.id}-button`}
                  onClick={() => {
                    setSelectedSchool(school);
                    setShowSchoolModal(true);
                  }}
                  className="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 font-medium transition-colors"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Configure</span>
                </button>
                <span className="text-[11px] text-slate-400">Session: 2025–26</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* School Configuration Modal */}
      <Modal
        isOpen={showSchoolModal}
        onClose={() => setShowSchoolModal(false)}
        title={selectedSchool.id ? 'Configure School Campus' : 'Register New School Campus'}
        subtitle="Specify institutional identification and leadership details"
        maxWidth="lg"
      >
        <form onSubmit={handleSaveSchool} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">School / Campus Full Name</label>
            <input
              type="text"
              value={selectedSchool.name || ''}
              onChange={(e) => setSelectedSchool({ ...selectedSchool, name: e.target.value })}
              required
              placeholder="e.g. Supreme Public School - Pasrur Campus"
              className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:ring-1 focus:ring-blue-400 focus:outline-none backdrop-blur-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Principal / Head Name</label>
              <input
                type="text"
                value={selectedSchool.principalName || ''}
                onChange={(e) => setSelectedSchool({ ...selectedSchool, principalName: e.target.value })}
                required
                placeholder="Prof. Dr. Haris Mahmood"
                className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:ring-1 focus:ring-blue-400 focus:outline-none backdrop-blur-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Registration / Board ID</label>
              <input
                type="text"
                value={selectedSchool.regNumber || ''}
                onChange={(e) => setSelectedSchool({ ...selectedSchool, regNumber: e.target.value })}
                placeholder="SPS-REG-2025-9988"
                className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:ring-1 focus:ring-blue-400 focus:outline-none backdrop-blur-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Campus Physical Address</label>
            <input
              type="text"
              value={selectedSchool.address || ''}
              onChange={(e) => setSelectedSchool({ ...selectedSchool, address: e.target.value })}
              placeholder="Freoz Kay Nagra, Tehsil Pasrur, District Sialkot"
              className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:ring-1 focus:ring-blue-400 focus:outline-none backdrop-blur-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Contact Phone</label>
              <input
                type="text"
                value={selectedSchool.contactNumber || ''}
                onChange={(e) => setSelectedSchool({ ...selectedSchool, contactNumber: e.target.value })}
                placeholder="03471718129"
                className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:ring-1 focus:ring-blue-400 focus:outline-none backdrop-blur-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Official Email</label>
              <input
                type="email"
                value={selectedSchool.email || ''}
                onChange={(e) => setSelectedSchool({ ...selectedSchool, email: e.target.value })}
                placeholder="sps.ferozkaynagra@gmail.com"
                className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:ring-1 focus:ring-blue-400 focus:outline-none backdrop-blur-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={() => setShowSchoolModal(false)}
              className="px-4 py-2 text-xs text-slate-300 hover:bg-white/10 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-blue-500/20 transition-all"
            >
              Save Campus Details
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
