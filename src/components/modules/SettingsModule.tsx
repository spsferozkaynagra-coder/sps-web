import React, { useState, useEffect } from 'react';
import { School, AcademicSession, Teacher, Staff } from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../common/Modal';
import { CloudinaryUploader } from '../common/CloudinaryUploader';
import { processSignatureImage } from '../../utils/processSignatureImage';
import { UserManagementModule } from './UserManagementModule';
import {
  Settings,
  Building2,
  Calendar,
  RefreshCw,
  Save,
  CheckCircle2,
  Plus,
  Phone,
  Mail,
  MapPin,
  Edit2,
  Trash2,
  Radio,
  Clock,
  Shield,
  UserCheck,
  Database,
  AlertCircle,
  LogIn,
  LogOut,
  Download,
  PenTool,
  Upload
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  firestoreSync,
  FIREBASE_PROJECT_INFO,
  FirestoreHealthReport,
  MONITORED_COLLECTIONS,
  SyncProgressUpdate,
  AutoSyncState
} from '../../services/firestoreService';
import { offlineQueue, OfflineSyncState } from '../../services/offlineQueue';
import { SettingsFirebasePanel } from './settings/SettingsFirebasePanel';
import { SettingsTelemetryPanel } from './settings/SettingsTelemetryPanel';
import { SettingsSessionsPanel } from './settings/SettingsSessionsPanel';

export const SettingsModule: React.FC = () => {
  const { updateSchoolProfile, switchActiveSession, refreshAcademicSessions, role, setActiveSchool: setContextActiveSchool } = useAuth();
  const [settingsTab, setSettingsTab] = useState<'institution' | 'sessions' | 'rbac' | 'firebase' | 'system'>('firebase');
  const [schools, setSchools] = useState<School[]>([]);
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [activeSchool, setActiveSchool] = useState<School | null>(null);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [sigUploadError, setSigUploadError] = useState('');

  const [showSessionModal, setShowSessionModal] = useState(false);
  const [editingSession, setEditingSession] = useState<Partial<AcademicSession> | null>(null);
  const [newSession, setNewSession] = useState<Partial<AcademicSession>>({
    name: 'Academic Year 2026–2027',
    startDate: '2026-08-01',
    endDate: '2027-05-31',
    isCurrent: false,
    status: 'upcoming'
  });

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [sessionActionLoading, setSessionActionLoading] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const [schoolsData, sessionsData, teachersData, staffData] = await Promise.all([
        api.getSchools(),
        api.getAcademicSessions(),
        api.getTeachers().catch(() => []),
        api.getStaff().catch(() => [])
      ]);
      setSchools(schoolsData);
      setActiveSchool(schoolsData[0] || null);
      setSessions(sessionsData);
      setTeachers(teachersData);
      setStaffList(staffData);
    } catch (e) {
      console.error('Failed to load settings data', e);
    }
  };

  // Live Firebase Firestore State in Settings
  const [fbReport, setFbReport] = useState<FirestoreHealthReport | null>(null);
  const [fbEmail, setFbEmail] = useState<string | null>(firestoreSync.getCurrentUser()?.email || null);
  const [isLoadingFbStatus, setIsLoadingFbStatus] = useState(false);
  const [isSigningInGoogle, setIsSigningInGoogle] = useState(false);
  const [isTestingFb, setIsTestingFb] = useState(false);
  const [isSyncingFb, setIsSyncingFb] = useState(false);
  const [isPullingFb, setIsPullingFb] = useState(false);
  const [fbSyncProgress, setFbSyncProgress] = useState<SyncProgressUpdate | null>(null);
  const [fbActionBanner, setFbActionBanner] = useState<{ type: 'success' | 'error' | 'warning'; text: string } | null>(null);
  const [autoSyncState, setAutoSyncState] = useState<AutoSyncState>(() => firestoreSync.getAutoSyncState());
  const [offlineState, setOfflineState] = useState<OfflineSyncState>(() => offlineQueue.getState());
  const [isFlushingQueue, setIsFlushingQueue] = useState(false);

  const loadDatabaseStatus = async () => {
    setIsLoadingFbStatus(true);
    try {
      const report = await firestoreSync.getHealthReport();
      setFbReport(report);
    } catch (e: any) {
      setFbReport({
        ok: false,
        state: 'error',
        projectId: FIREBASE_PROJECT_INFO.projectId,
        databaseId: FIREBASE_PROJECT_INFO.databaseId,
        authEmail: firestoreSync.getCurrentUser()?.email || null,
        authVerified: Boolean(firestoreSync.getCurrentUser()?.emailVerified),
        latencyMs: 0,
        totalDocs: 0,
        collectionsReady: 0,
        totalCollections: MONITORED_COLLECTIONS.length,
        collections: MONITORED_COLLECTIONS.map((m) => ({
          key: m.key,
          name: m.name,
          collectionName: m.firestoreCollection,
          category: m.category,
          count: 0,
          status: 'error',
          error: e?.message || 'Unable to inspect Firestore'
        })),
        message: e?.message || 'Failed to inspect Firebase Firestore status.',
        error: e?.message || 'Inspection failed',
        checkedAt: new Date().toISOString()
      });
    } finally {
      setIsLoadingFbStatus(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsSigningInGoogle(true);
    setFbActionBanner(null);
    try {
      const user = await firestoreSync.signInWithGoogle();
      setFbEmail(user.email || null);
      await loadDatabaseStatus();
      setFbActionBanner({
        type: 'success',
        text: `Signed in as ${user.email || 'Google user'}. Checking live Firestore access.`
      });
    } catch (err: any) {
      setFbActionBanner({
        type: 'error',
        text: err?.message || 'Google Sign-In failed or was cancelled.'
      });
    } finally {
      setIsSigningInGoogle(false);
    }
  };

  const handleGoogleSignOut = async () => {
    try {
      await firestoreSync.signOutFirebase();
      setFbEmail(null);
      setFbActionBanner(null);
      await loadDatabaseStatus();
    } catch (err: any) {
      setFbActionBanner({
        type: 'error',
        text: err?.message || 'Failed to sign out of Firebase Auth.'
      });
    }
  };

  const testFirebaseConnection = async () => {
    setIsTestingFb(true);
    setFbActionBanner(null);
    try {
      const res = await firestoreSync.testConnection();
      setFbActionBanner({
        type: res.ok ? 'success' : 'warning',
        text: res.message
      });
      await loadDatabaseStatus();
    } catch (err: any) {
      setFbActionBanner({
        type: 'error',
        text: err?.message || 'Firestore connection test failed.'
      });
    } finally {
      setIsTestingFb(false);
    }
  };

  const startFirebaseSync = async () => {
    setIsSyncingFb(true);
    setFbActionBanner(null);
    setFbSyncProgress(null);
    try {
      const res = await firestoreSync.seedInitialDataToFirestore((prog) => {
        setFbSyncProgress(prog);
      });
      setFbActionBanner({ type: 'success', text: res.message });
      confetti({ particleCount: 60, spread: 55, origin: { y: 0.6 } });
      await loadDatabaseStatus();
    } catch (err: any) {
      setFbActionBanner({
        type: 'error',
        text: err?.message || 'Failed to sync collections to Firebase Firestore.'
      });
    } finally {
      setIsSyncingFb(false);
    }
  };

  const handlePullFromFirestore = async () => {
    setIsPullingFb(true);
    setFbActionBanner(null);
    setFbSyncProgress(null);
    try {
      const res = await firestoreSync.pullFromFirestoreToBackend((prog) => {
        setFbSyncProgress(prog);
      });
      setFbActionBanner({
        type: res.totalRecords > 0 ? 'success' : 'warning',
        text: res.message
      });
      if (res.totalRecords > 0) {
        await loadData();
      }
      await loadDatabaseStatus();
    } catch (err: any) {
      setFbActionBanner({
        type: 'error',
        text: err?.message || 'Failed to load data from Firebase Firestore.'
      });
    } finally {
      setIsPullingFb(false);
    }
  };

  const handleToggleAutoSync = () => {
    const next = !autoSyncState.enabled;
    firestoreSync.setAutoSyncEnabled(next);
    setFbActionBanner({
      type: next ? 'success' : 'warning',
      text: next
        ? 'Real-time Firebase auto-sync enabled. Every save/edit/delete now syncs automatically.'
        : 'Real-time Firebase auto-sync paused. Changes will be queued locally until resumed.'
    });
  };

  const handleFlushPendingQueue = async () => {
    setIsFlushingQueue(true);
    setFbActionBanner(null);
    try {
      const res = await offlineQueue.flush();
      if (res.error) {
        setFbActionBanner({ type: 'error', text: res.error });
      } else {
        setFbActionBanner({
          type: 'success',
          text: res.uploaded > 0
            ? `Synced ${res.uploaded} pending offline/cloud change(s) to server & Firebase Firestore.`
            : 'No queued changes waiting to sync.'
        });
        if (res.uploaded > 0) await loadDatabaseStatus();
      }
    } finally {
      setIsFlushingQueue(false);
    }
  };

  useEffect(() => {
    loadData();
    const unsub = firestoreSync.subscribeAuth((user) => {
      setFbEmail(user?.email || null);
      void loadDatabaseStatus();
    });
    const unsubAutoSync = firestoreSync.subscribeAutoSync((state) => {
      setAutoSyncState(state);
    });
    const unsubOffline = offlineQueue.subscribe((state) => {
      setOfflineState(state);
    });
    return () => {
      unsub();
      unsubAutoSync();
      unsubOffline();
    };
  }, []);

  const handleSaveSchoolProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSchool) return;
    setIsSaving(true);
    try {
      await updateSchoolProfile(activeSchool);
      confetti({ particleCount: 60, spread: 50, origin: { y: 0.6 } });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (e) {
      alert('Failed to update school profile');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveSession = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = editingSession ? editingSession : newSession;
      await api.saveAcademicSession({
        ...payload,
        schoolId: activeSchool?.id || 'sch-01'
      });
      setShowSessionModal(false);
      setEditingSession(null);
      await loadData();
      await refreshAcademicSessions();
      confetti({ particleCount: 50, spread: 50 });
    } catch (e) {
      alert('Failed to save academic session');
    }
  };

  const handleSetActiveSession = async (session: AcademicSession) => {
    setSessionActionLoading(session.id);
    try {
      await switchActiveSession(session.id);
      await loadData();
      confetti({ particleCount: 60, spread: 60 });
    } catch (e) {
      alert('Failed to activate session');
    } finally {
      setSessionActionLoading(null);
    }
  };

  const handleDeleteSession = async (session: AcademicSession) => {
    if (session.isCurrent) {
      alert('You cannot delete the active academic session. Please activate another session first.');
      return;
    }
    if (confirm(`Are you sure you want to delete session "${session.name}"?`)) {
      setSessionActionLoading(session.id);
      try {
        await api.deleteAcademicSession(session.id);
        await loadData();
        await refreshAcademicSessions();
      } catch (e) {
        alert('Failed to delete academic session');
      } finally {
        setSessionActionLoading(null);
      }
    }
  };

  const openCreateSessionModal = () => {
    setEditingSession(null);
    setNewSession({
      name: `Academic Year ${new Date().getFullYear() + 1}–${new Date().getFullYear() + 2}`,
      startDate: `${new Date().getFullYear() + 1}-08-01`,
      endDate: `${new Date().getFullYear() + 2}-05-31`,
      isCurrent: false,
      status: 'upcoming'
    });
    setShowSessionModal(true);
  };

  const openEditSessionModal = (session: AcademicSession) => {
    setEditingSession({ ...session });
    setShowSessionModal(true);
  };

  const handleResetData = async () => {
    if (confirm('Are you sure you want to reset all data back to the clean Supreme Public School seed?')) {
      try {
        await api.resetToSeed();
        confetti({ particleCount: 80, spread: 60 });
        alert('Database reseeded successfully!');
        window.location.reload();
      } catch (e) {
        alert('Failed to reset seed');
      }
    }
  };

  if (role !== 'admin') {
    return (
      <div className="glass-panel p-8 rounded-2xl text-center space-y-4 max-w-lg mx-auto my-12 border border-red-500/20 shadow-2xl">
        <div className="w-16 h-16 rounded-full bg-red-500/20 border border-red-500/30 flex items-center justify-center mx-auto text-red-400">
          <Shield className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-bold text-white">Access Restricted</h3>
        <p className="text-xs text-slate-300">
          System settings and institutional configuration can only be modified by the <strong className="text-emerald-400">Super Administrator</strong>.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Settings className="w-5 h-5 text-emerald-400" />
            <span>Institution Configuration & System Settings</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure official branding, campus contact details, academic session cycles, and multi-session syncing
          </p>
        </div>

        <button
          id="reset-demo-data-button"
          onClick={handleResetData}
          className="flex items-center gap-1.5 px-3.5 py-2 glass-panel hover:bg-white/10 text-slate-200 font-semibold rounded-xl text-xs transition-all cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
          <span>Reset to Clean SPS Seed</span>
        </button>
      </div>

      {/* Settings Top Sub-Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-white/10 pb-2 overflow-x-auto">
        <button
          id="settings-tab-institution"
          onClick={() => setSettingsTab('institution')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 shrink-0 ${
            settingsTab === 'institution'
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/20'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Institution Branding & Profile</span>
        </button>

        <button
          id="settings-tab-sessions"
          onClick={() => setSettingsTab('sessions')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 shrink-0 ${
            settingsTab === 'sessions'
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/20'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Academic Sessions & Terms</span>
        </button>

        <button
          id="settings-tab-rbac"
          onClick={() => setSettingsTab('rbac')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 shrink-0 ${
            settingsTab === 'rbac'
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/20'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>RBAC Roles & Permissions</span>
        </button>

        <button
          id="settings-tab-firebase"
          onClick={() => setSettingsTab('firebase')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 shrink-0 whitespace-nowrap ${
            settingsTab === 'firebase'
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/20'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>
            Firebase Firestore{' '}
            {fbReport?.state === 'connected'
              ? '(Connected)'
              : fbReport?.state === 'empty'
              ? '(Empty)'
              : fbReport?.state === 'needs_auth'
              ? '(Sign In)'
              : fbReport?.state === 'permission_denied'
              ? '(Access Denied)'
              : fbReport?.state === 'error'
              ? '(Error)'
              : '(Checking...)'}
          </span>
        </button>

        <button
          id="settings-tab-system"
          onClick={() => setSettingsTab('system')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 shrink-0 ${
            settingsTab === 'system'
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/20'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Radio className="w-4 h-4 text-emerald-400" />
          <span>🖥️ System & Telemetry Details</span>
        </button>
      </div>

      {/* RBAC Tab Panel */}
      {settingsTab === 'rbac' && <UserManagementModule />}

      <SettingsFirebasePanel ctx={{ autoSyncState, fbActionBanner, fbEmail, fbReport, fbSyncProgress, handleFlushPendingQueue, handleGoogleSignIn, handleGoogleSignOut, handlePullFromFirestore, handleToggleAutoSync, isFlushingQueue, isLoadingFbStatus, isPullingFb, isSigningInGoogle, isSyncingFb, isTestingFb, offlineState, settingsTab, startFirebaseSync, testFirebaseConnection }} />


      <SettingsTelemetryPanel ctx={{ settingsTab }} />

      {/* School Live Identity Preview Banner */}
      {settingsTab === 'institution' && activeSchool && (
        <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-950/50 via-slate-900 to-teal-950/40 border border-emerald-500/20 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 font-black text-2xl shadow-lg shadow-emerald-500/10 overflow-hidden shrink-0">
              {activeSchool.logo ? (
                <img
                  src={activeSchool.logo}
                  alt={activeSchool.name}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                'SPS'
              )}
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h3 className="text-xl font-black text-white tracking-tight">{activeSchool.name}</h3>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold border border-emerald-500/30">
                  {activeSchool.code || 'SPS'}
                </span>
              </div>
              <p className="text-xs text-emerald-400 font-medium italic mt-0.5">
                &ldquo;{activeSchool.motto || 'Excellence in Education & Character Building'}&rdquo;
              </p>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 mt-2">
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                  {activeSchool.address}
                </span>
                <span className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-400" />
                  {activeSchool.contactNumber || activeSchool.phone}
                </span>
                <span className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-emerald-400" />
                  {activeSchool.email}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <span className="text-[11px] uppercase font-bold text-slate-400 block">Registration Code</span>
              <span className="text-xs font-mono font-bold text-white">{activeSchool.regNumber || 'SPS-REG-2018-7821'}</span>
            </div>
          </div>
        </div>
      )}

      {/* School Profile Form */}
      {settingsTab === 'institution' && activeSchool && (
        <div className="glass-panel rounded-2xl p-6 shadow-xl shadow-black/20">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-emerald-400" />
              <span>Official Institutional Profile & Contact Settings</span>
            </h3>
            {saveSuccess && (
              <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> Changes saved and applied!
              </span>
            )}
          </div>

          <form onSubmit={handleSaveSchoolProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Official School Name</label>
                <input
                  id="settings-school-name"
                  type="text"
                  value={activeSchool.name}
                  onChange={(e) => setActiveSchool({ ...activeSchool, name: e.target.value })}
                  required
                  className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-400 backdrop-blur-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">School Code / Prefix</label>
                <input
                  id="settings-school-code"
                  type="text"
                  value={activeSchool.code || ''}
                  onChange={(e) => setActiveSchool({ ...activeSchool, code: e.target.value })}
                  required
                  className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-400 backdrop-blur-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Official Phone Number</label>
                <input
                  id="settings-school-phone"
                  type="text"
                  value={activeSchool.phone || activeSchool.contactNumber || ''}
                  onChange={(e) => setActiveSchool({ ...activeSchool, phone: e.target.value, contactNumber: e.target.value })}
                  required
                  placeholder="03471718129"
                  className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-400 backdrop-blur-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Official Email Address</label>
                <input
                  id="settings-school-email"
                  type="email"
                  value={activeSchool.email}
                  onChange={(e) => setActiveSchool({ ...activeSchool, email: e.target.value })}
                  required
                  placeholder="sps.ferozkaynagra@gmail.com"
                  className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-400 backdrop-blur-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Registration / Accreditation No.</label>
                <input
                  id="settings-school-reg"
                  type="text"
                  value={activeSchool.regNumber}
                  onChange={(e) => setActiveSchool({ ...activeSchool, regNumber: e.target.value })}
                  required
                  placeholder="SPS-REG-2018-7821"
                  className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-400 backdrop-blur-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Campus Location & Address</label>
                <input
                  id="settings-school-address"
                  type="text"
                  value={activeSchool.address}
                  onChange={(e) => setActiveSchool({ ...activeSchool, address: e.target.value })}
                  required
                  placeholder="Freoz Kay Nagra, Tehsil Pasrur, District Sialkot"
                  className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-400 backdrop-blur-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Motto / Tagline</label>
                <input
                  id="settings-school-motto"
                  type="text"
                  value={activeSchool.motto || ''}
                  onChange={(e) => setActiveSchool({ ...activeSchool, motto: e.target.value })}
                  placeholder="Knowledge, Discipline & Character"
                  className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-400 backdrop-blur-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Official Website URL</label>
                <input
                  id="settings-school-website"
                  type="url"
                  value={activeSchool.website || ''}
                  onChange={(e) => setActiveSchool({ ...activeSchool, website: e.target.value })}
                  placeholder="https://www.supremepublicschool.online"
                  className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-400 backdrop-blur-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  ID Card QR Verification Domain (Redirect URL)
                </label>
                <input
                  id="settings-school-verify-domain"
                  type="url"
                  value={activeSchool.verificationDomain || ''}
                  onChange={(e) => setActiveSchool({ ...activeSchool, verificationDomain: e.target.value })}
                  placeholder="https://sps.vercel.app or https://www.supremepublicschool.online"
                  className="w-full px-3 py-2 text-xs bg-white/5 border border-emerald-500/40 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-400 backdrop-blur-sm font-mono"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  When anyone scans a student/staff ID card QR, it opens <code className="text-emerald-400">/verify/...</code> on this domain.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-300">Principal / Head of Institution</label>
                  <button
                    type="button"
                    onClick={() => {
                      // Find principal in teachers or staff
                      const foundPrincipal = 
                        teachers.find(t => (t.designation || t.department || '').toLowerCase().includes('principal') || (t.designation || '').toLowerCase().includes('head')) ||
                        staffList.find(s => (s.designation || '').toLowerCase().includes('principal') || (s.designation || '').toLowerCase().includes('head')) ||
                        teachers[0] ||
                        staffList[0];
                      if (foundPrincipal && activeSchool) {
                        const avatarUrl = (foundPrincipal as any).avatar || (foundPrincipal as any).photo || activeSchool.principalPhoto;
                        setActiveSchool({
                          ...activeSchool,
                          principalName: foundPrincipal.fullName,
                          principalPhoto: avatarUrl,
                          principalImage: avatarUrl
                        });
                      }
                    }}
                    className="text-[11px] text-emerald-400 hover:text-emerald-300 font-medium flex items-center gap-1 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20 transition-all"
                  >
                    <UserCheck className="w-3 h-3" /> Auto-Fetch Faculty Name
                  </button>
                </div>
                <div className="space-y-2">
                  <select
                    id="settings-school-principal-select"
                    value={
                      teachers.some(t => t.fullName === activeSchool?.principalName)
                        ? activeSchool?.principalName
                        : staffList.some(s => s.fullName === activeSchool?.principalName)
                        ? activeSchool?.principalName
                        : 'custom'
                    }
                    onChange={(e) => {
                      if (e.target.value !== 'custom' && activeSchool) {
                        const selTeacher = teachers.find(t => t.fullName === e.target.value);
                        const selStaff = staffList.find(s => s.fullName === e.target.value);
                        const selPhoto = selTeacher?.avatar || selStaff?.avatar || (selTeacher as any)?.photo || (selStaff as any)?.photo || activeSchool.principalPhoto;
                        setActiveSchool({
                          ...activeSchool,
                          principalName: e.target.value,
                          principalPhoto: selPhoto,
                          principalImage: selPhoto
                        });
                      }
                    }}
                    className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-400 cursor-pointer"
                  >
                    <option value="custom" className="bg-slate-900 text-slate-300">
                      -- Select or Auto-Fetch Principal Name --
                    </option>
                    {teachers.length > 0 && (
                      <optgroup label="Faculty & Teachers">
                        {teachers.map((t) => (
                          <option key={t.id} value={t.fullName} className="bg-slate-900 text-white">
                            {t.fullName} ({t.designation || t.department || 'Teacher'})
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {staffList.length > 0 && (
                      <optgroup label="Administrative Staff">
                        {staffList.map((s) => (
                          <option key={s.id} value={s.fullName} className="bg-slate-900 text-white">
                            {s.fullName} ({s.designation || 'Staff'})
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>

                  <input
                    id="settings-school-principal"
                    type="text"
                    value={activeSchool?.principalName || ''}
                    onChange={(e) => activeSchool && setActiveSchool({ ...activeSchool, principalName: e.target.value })}
                    required
                    placeholder="Principal / Head of Institution Name"
                    className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-400 backdrop-blur-sm"
                  />

                  {/* Principal Photo / Image URL Input & Preview */}
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <label className="block text-[11px] font-semibold text-slate-300">Principal Photo / Portrait URL</label>
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-slate-950 border border-white/15 overflow-hidden shrink-0 flex items-center justify-center">
                        {(activeSchool?.principalPhoto || activeSchool?.principalImage) ? (
                          <img
                            src={activeSchool.principalPhoto || activeSchool.principalImage}
                            alt="Principal Portrait"
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <UserCheck className="w-6 h-6 text-slate-500" />
                        )}
                      </div>
                      <div className="flex-1 space-y-1">
                        <input
                          id="settings-principal-photo-input"
                          type="text"
                          value={activeSchool?.principalPhoto || activeSchool?.principalImage || ''}
                          onChange={(e) =>
                            activeSchool &&
                            setActiveSchool({
                              ...activeSchool,
                              principalPhoto: e.target.value,
                              principalImage: e.target.value
                            })
                          }
                          placeholder="Image URL or upload via Cloudinary below"
                          className="w-full px-3 py-1.5 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-400 backdrop-blur-sm font-mono"
                        />
                        <CloudinaryUploader
                          folder="sps/principal"
                          buttonText="Upload Principal Photo"
                          onUploadSuccess={(res) => {
                            if (activeSchool) {
                              setActiveSchool({
                                ...activeSchool,
                                principalPhoto: res.secure_url,
                                principalImage: res.secure_url
                              });
                            }
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Principal Official Signature (Auto-rendered on ID Cards) */}
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
                      <PenTool className="w-3.5 h-3.5 text-blue-400" />
                      <span>Principal Signature (Auto-appears on ID Cards)</span>
                    </label>
                    <div className="flex items-center gap-3">
                      <div className="w-28 h-12 rounded-xl bg-white border border-slate-300 overflow-hidden shrink-0 flex items-center justify-center p-1">
                        {activeSchool?.principalSignature ? (
                          <img
                            src={activeSchool.principalSignature}
                            alt="Principal Signature"
                            className="max-w-full max-h-full object-contain"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">No signature</span>
                        )}
                      </div>
                      <div className="flex-1 flex flex-wrap items-center gap-2">
                        <label className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{activeSchool?.principalSignature ? 'Change Signature' : 'Upload Signature'}</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              if (!file || !activeSchool) return;
                              try {
                                setSigUploadError('');
                                const transparentPng = await processSignatureImage(file);
                                let finalUrl = transparentPng;
                                try {
                                  const uploaded = await api.uploadToCloudinary(transparentPng, 'supremepublicschool/signatures');
                                  if (uploaded?.secure_url || uploaded?.url) {
                                    finalUrl = uploaded.secure_url || uploaded.url;
                                  }
                                } catch {
                                  // keep processed transparent PNG data URL
                                }
                                const saved = await api.savePrincipalSignature(finalUrl, activeSchool.id);
                                const nextSchool = { ...activeSchool, principalSignature: saved.principalSignature };
                                setActiveSchool(nextSchool);
                                setContextActiveSchool(nextSchool);
                              } catch (err: any) {
                                setSigUploadError(err?.message || 'Failed to process signature image.');
                              }
                            }}
                          />
                        </label>
                        {activeSchool?.principalSignature && (
                          <button
                            type="button"
                            onClick={async () => {
                              setSigUploadError('');
                              if (!activeSchool) return;
                              try {
                                await api.savePrincipalSignature('', activeSchool.id);
                                const nextSchool = { ...activeSchool, principalSignature: '' };
                                setActiveSchool(nextSchool);
                                setContextActiveSchool(nextSchool);
                              } catch (err: any) {
                                setSigUploadError(err?.message || 'Failed to remove signature.');
                              }
                            }}
                            className="px-2.5 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        )}
                        <span className="text-[11px] text-slate-400 w-full">
                          White paper photos are auto-cleaned to transparent PNG. Click Save Settings to apply.
                        </span>
                        {sigUploadError && (
                          <span className="text-[11px] text-rose-400 w-full">{sigUploadError}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">School Timings</label>
                <input
                  id="settings-school-timing"
                  type="text"
                  value={activeSchool.timing || '08:00 AM - 02:00 PM'}
                  onChange={(e) => setActiveSchool({ ...activeSchool, timing: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-400 backdrop-blur-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2">School Official Logo & Emblem</label>
              <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-col md:flex-row items-center gap-6">
                <div className="w-24 h-24 rounded-2xl overflow-hidden bg-slate-900 border border-white/15 flex items-center justify-center shrink-0 shadow-lg">
                  {activeSchool.logo ? (
                    <img src={activeSchool.logo} alt="School Logo" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <Building2 className="w-10 h-10 text-slate-500" />
                  )}
                </div>
                <div className="flex-1 w-full space-y-2">
                  <CloudinaryUploader
                    label="Upload High-Res Logo to Cloudinary"
                    folder="supremepublicschool/branding"
                    currentUrl={activeSchool.logo}
                    onUploadSuccess={(url) => setActiveSchool({ ...activeSchool, logo: url })}
                    helperText="Upload transparent PNG or SVG/JPG school crest. Stored on Cloudinary CDN."
                  />
                  <input
                    id="settings-school-logo"
                    type="text"
                    value={activeSchool.logo || ''}
                    onChange={(e) => setActiveSchool({ ...activeSchool, logo: e.target.value })}
                    placeholder="Or enter direct URL: https://res.cloudinary.com/..."
                    className="w-full px-3 py-1.5 text-xs font-mono bg-white/5 border border-white/15 rounded-xl text-slate-300 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-3">
              <button
                id="settings-save-school-button"
                type="submit"
                disabled={isSaving}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-emerald-500/20 transition-all flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'Saving Changes...' : 'Save School Profile'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <SettingsSessionsPanel ctx={{ editingSession, handleDeleteSession, handleSaveSession, handleSetActiveSession, newSession, openCreateSessionModal, openEditSessionModal, sessionActionLoading, sessions, setEditingSession, setNewSession, setShowSessionModal, settingsTab, showSessionModal }} />
    </div>
  );
};
