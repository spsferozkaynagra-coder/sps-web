import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { UserRole, Examination, ExamSubjectSchedule } from '../../types';
import {
  Bell,
  Search,
  UserCheck,
  Building2,
  Calendar as CalendarIcon,
  LogOut,
  CheckCircle2,
  Clock,
  AlertCircle,
  Menu,
  Shield,
  GraduationCap,
  Briefcase,
  Users,
  Layers,
  ChevronDown,
  Cloud,
  RefreshCw,
  Database,
  X,
  Sparkles,
  Globe,
  Award,
  FileText,
  Smartphone,
  Copy,
  Check,
  ExternalLink
} from 'lucide-react';
import { api } from '../../services/api';
import { firestoreSync, SyncProgressUpdate, MONITORED_COLLECTIONS, FIREBASE_PROJECT_INFO } from '../../services/firestoreService';
import { PWAInstallModal } from './PWAInstallModal';
import { ThemeToggle } from './ThemeToggle';
import { isDesktopApp, isReadOnlyExecutiveWebMode } from '../../utils/platformMode';
import { CloudSyncHubModal } from './header/CloudSyncHubModal';
import { ScheduleListModal } from './header/ScheduleListModal';

interface HeaderProps {
  onToggleSidebar?: () => void;
  onViewWebsite?: () => void;
  onOpenCommandPalette?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleSidebar, onViewWebsite, onOpenCommandPalette }) => {
  const {
    currentUser,
    role,
    activeSchool,
    schools,
    academicSessions,
    activeSession,
    switchActiveSession,
    notifications,
    unreadNotificationsCount,
    switchRole,
    logout,
    refreshNotifications,
    setActiveModule
  } = useAuth();

  const [showNotifs, setShowNotifs] = useState(false);
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showSessionMenu, setShowSessionMenu] = useState(false);
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [showPwaModal, setShowPwaModal] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  // Live Pakistani Time (PKT - UTC+5)
  const [pktTime, setPktTime] = useState<string>('');
  const [pktDate, setPktDate] = useState<string>('');

  // Live Examination & Schedule State
  const [ongoingExam, setOngoingExam] = useState<Examination | null>(null);
  const [schedulesList, setSchedulesList] = useState<{ id: string; title: string; date: string; time: string; status: string; classNames?: string }[]>([]);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const timeStr = now.toLocaleTimeString('en-US', {
        timeZone: 'Asia/Karachi',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      });
      const dateStr = now.toLocaleDateString('en-GB', {
        timeZone: 'Asia/Karachi',
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
      setPktTime(timeStr);
      setPktDate(dateStr);
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch live examinations & schedules (visibility-aware 5m poll to protect Firestore read quota)
  useEffect(() => {
    let isMounted = true;
    let lastFetchedAt = 0;

    const loadExamsAndSchedules = async (force = false) => {
      if (typeof document !== 'undefined' && document.hidden && !force) return;
      const nowMs = Date.now();
      if (!force && nowMs - lastFetchedAt < 60_000) return;
      lastFetchedAt = nowMs;

      try {
        const [exams, schedules, classes, subjects] = await Promise.all([
          api.getExaminations().catch(() => []),
          api.getExamSchedules().catch(() => []),
          api.getClasses().catch(() => []),
          api.getSubjects().catch(() => [])
        ]);

        if (!isMounted) return;

        // PKT (Asia/Karachi, UTC+5) date string
        const todayStr = new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString().split('T')[0];

        // RBAC / Live status check: find actively ongoing or scheduled exam for today
        const activeExam = exams.find(e => {
          if (e.status === 'ongoing') return true;
          if (e.startDate && e.endDate) {
            return todayStr >= e.startDate && todayStr <= e.endDate && e.status !== 'completed';
          }
          return false;
        });

        setOngoingExam(activeExam || null);

        // Build itemized schedule list for Educational Calendar popup
        const classMap = new Map<string, string>(classes.map(c => [c.id, c.name] as [string, string]));
        const subjectMap = new Map<string, string>(subjects.map(s => [s.id, s.name] as [string, string]));

        const items = schedules.slice(0, 10).map(s => {
          const ex = exams.find(e => e.id === s.examId);
          return {
            id: s.id,
            title: `${subjectMap.get(s.subjectId) || 'Subject'} (${classMap.get(s.classId) || 'Class'}) — ${ex?.name || 'Exam'}`,
            date: s.examDate || todayStr,
            time: `${s.startTime || '08:30 AM'} - ${s.endTime || '11:30 AM'} (Room ${s.roomNumber || 'Main'})`,
            status: s.examDate === todayStr ? 'Active Today' : s.examDate < todayStr ? 'Completed' : 'Upcoming',
            classNames: classMap.get(s.classId) || ''
          };
        });

        setSchedulesList(items);
      } catch (err) {
        console.error('Failed to load live exam banner state:', err);
      }
    };

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        void loadExamsAndSchedules(false);
      }
    };

    void loadExamsAndSchedules(true);
    const interval = setInterval(() => void loadExamsAndSchedules(false), 5 * 60 * 1000);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      isMounted = false;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Firestore Sync Modal State
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState<SyncProgressUpdate | null>(null);
  const [syncDone, setSyncDone] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [activeSyncTab, setActiveSyncTab] = useState<'sync' | 'test' | 'collections' | 'rbac'>('sync');
  const [testResult, setTestResult] = useState<{ ok: boolean; latencyMs: number; message: string; projectId: string } | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [copiedRules, setCopiedRules] = useState(false);
  const copyTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const runConnectionTest = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await firestoreSync.testConnection();
      setTestResult(res);
    } catch (e: any) {
      setTestResult({
        ok: false,
        latencyMs: 0,
        message: e?.message || 'Connection test failed',
        projectId: FIREBASE_PROJECT_INFO.projectId
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleCopyRules = () => {
    const rulesNote = `// Hardened Zero-Trust Firestore rules are deployed from /firestore.rules
// Project ID: ${FIREBASE_PROJECT_INFO.projectId}
// Database ID: ${FIREBASE_PROJECT_INFO.databaseId}
// Open /firestore.rules in the project root to review or audit the exact deployed ruleset.`;
    navigator.clipboard?.writeText(rulesNote).catch(() => {});
    setCopiedRules(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedRules(false), 3000);
  };

  const startFirestoreSync = async () => {
    setIsSyncing(true);
    setSyncError(null);
    setSyncDone(false);
    try {
      await firestoreSync.seedInitialDataToFirestore((prog) => {
        setSyncProgress(prog);
      });
      setSyncDone(true);
    } catch (err: any) {
      setSyncError(err?.message || 'Failed to sync with Firestore. Please check your Firestore rules.');
    } finally {
      setIsSyncing(false);
    }
  };

  const demoRoles: { role: UserRole; username: string; label: string; desc: string; icon: React.ReactNode; color: string }[] = [
    { role: 'admin', username: 'admin', label: 'Admin', desc: 'Engr. Junaid Babar (Full Access)', icon: <Shield className="w-4 h-4 text-emerald-400" />, color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
    { role: 'principal', username: 'principal', label: 'Principal', desc: 'Prof. Dr. Haris Mahmood (Head)', icon: <Building2 className="w-4 h-4 text-indigo-400" />, color: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
    { role: 'teacher', username: 'teacher_ali', label: 'Teacher (Ali)', desc: 'Sir Muhammad Ali (Faculty)', icon: <Users className="w-4 h-4 text-blue-400" />, color: 'bg-blue-100 text-blue-800 border-blue-200' },
    { role: 'student', username: 'student_ahmed', label: 'Student (Ahmed)', desc: 'Ahmed Khan (Class 9-A)', icon: <GraduationCap className="w-4 h-4 text-purple-400" />, color: 'bg-purple-100 text-purple-800 border-purple-200' },
    { role: 'staff', username: 'staff_asif', label: 'Staff (Accounts)', desc: 'Rana Muhammad Asif (Bursar)', icon: <Briefcase className="w-4 h-4 text-amber-400" />, color: 'bg-amber-100 text-amber-800 border-amber-200' }
  ];

  const handleMarkAllRead = async () => {
    if (currentUser) {
      await api.markAllNotificationsRead(currentUser.id);
      await refreshNotifications();
    }
  };

  const handleNotificationClick = async (notifId: string, linkModule?: string) => {
    await api.markNotificationRead(notifId);
    await refreshNotifications();
    if (linkModule) {
      setActiveModule(linkModule);
    }
    setShowNotifs(false);
  };

  return (
    <header className={`shrink-0 sticky top-0 ${showCalendarModal || showSyncModal || showRoleMenu || showPwaModal ? 'z-[100]' : 'z-40'} bg-[#070e1e]/90 backdrop-blur-xl border-b border-blue-500/15 text-slate-100`}>
      <div className="flex items-center justify-between px-3 sm:px-4 lg:px-6 h-16 gap-2">
        {/* Left Side */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            id="mobile-sidebar-toggle-button"
            type="button"
            onClick={onToggleSidebar}
            className="lg:hidden w-10 h-10 flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 rounded-xl transition-colors shrink-0 cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white p-0.5 flex items-center justify-center font-bold text-sm shadow-sm border border-white/20 overflow-hidden shrink-0">
              <img
                src={activeSchool?.logo || '/logo.jpg'}
                alt="SPS Logo"
                className="w-full h-full object-contain rounded-lg"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="hidden sm:block min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-[15px] font-bold text-white tracking-tight leading-none truncate">
                  {activeSchool?.name || 'Supreme Public School'}
                </h1>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-300 font-semibold border border-blue-500/25 shrink-0">
                  ERP
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate max-w-[220px] md:max-w-xs mt-0.5 font-normal">
                {activeSchool?.address || 'Feroz Kay Nagra, Tehsil Pasrur, District Sialkot'}
              </p>
            </div>
            {/* Mobile Header School Title */}
            <div className="block sm:hidden leading-tight min-w-0">
              <h1 className="text-xs font-bold text-white tracking-tight truncate max-w-[110px]">
                SPS Portal
              </h1>
              <span className="text-[11px] text-blue-400 font-semibold block truncate capitalize">
                {role.replace('_', ' ')}
              </span>
            </div>
          </div>
        </div>

        {/* Middle Desktop Quick Jump / Search */}
        <div className="hidden md:flex items-center flex-1 max-w-md mx-4">
          <button
            id="header-global-search-input"
            type="button"
            onClick={() => onOpenCommandPalette ? onOpenCommandPalette() : setShowMobileSearch(true)}
            className="w-full flex items-center justify-between gap-2 px-3.5 py-2 text-xs bg-white/5 hover:bg-white/10 border border-blue-500/20 hover:border-blue-400/40 rounded-xl text-slate-400 hover:text-slate-200 transition-all cursor-pointer"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="w-4 h-4 text-blue-400 shrink-0" />
              <span className="truncate">Jump to module, students, fees, diary...</span>
            </span>
            <kbd className="hidden lg:inline-flex items-center px-1.5 py-0.5 text-[11px] font-mono rounded-md bg-white/10 text-slate-300 border border-white/10 shrink-0">
              Ctrl K
            </kbd>
          </button>
        </div>

        {/* Right Side Controls (Calm Obsidian Blue palette) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Theme Toggle (White / Obsidian Dark) */}
          <ThemeToggle compact />

          {/* Platform Mode Badge */}
          {isDesktopApp() ? (
            <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/15 border border-blue-500/25 text-[11px] font-semibold text-blue-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Desktop
            </span>
          ) : isReadOnlyExecutiveWebMode(role) ? (
            <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/25 text-[11px] font-semibold text-amber-300" title="Heavy PDF, Gmail SMTP & Drive uploads run inside the Desktop App">
              View-Only
            </span>
          ) : null}

          {/* Mobile Search / Quick Jump Toggle */}
          <button
            id="header-mobile-search-toggle-btn"
            type="button"
            onClick={() => (onOpenCommandPalette ? onOpenCommandPalette() : setShowMobileSearch(!showMobileSearch))}
            className="md:hidden w-10 h-10 flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
            title="Quick Search"
            aria-label="Open quick search"
          >
            <Search className="w-5 h-5" />
          </button>

          {/* Live Pakistani Time Badge (PKT - UTC+5) */}
          <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#030712]/70 border border-blue-500/20 text-slate-200 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-blue-400 shrink-0" />
            <div className="flex flex-col text-[11px] font-mono leading-tight">
              <span className="font-bold text-white tracking-tight">
                {pktTime || '—'} <span className="text-blue-400 font-sans font-semibold">PKT</span>
              </span>
              <span className="text-[11px] text-slate-400">{pktDate || '—'}</span>
            </div>
          </div>

          {/* Academic Calendar Button */}
          <button
            id="header-academic-calendar-btn"
            type="button"
            onClick={() => setShowCalendarModal(true)}
            className="hidden sm:flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl border border-blue-500/20 hover:border-blue-400/45 bg-white/5 hover:bg-blue-500/15 text-xs font-semibold text-slate-200 transition-all cursor-pointer"
            title="Open Integrated Academic Calendar"
          >
            <CalendarIcon className="w-4 h-4 text-blue-400 shrink-0" />
            <span className="hidden lg:inline">Calendar</span>
          </button>

          {/* Install Mobile App / Shortcut Button */}
          <button
            id="header-install-app-shortcut-btn"
            type="button"
            onClick={() => setShowPwaModal(true)}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[40px] rounded-xl border border-blue-500/30 hover:border-blue-400/60 bg-blue-600/15 hover:bg-blue-600/25 text-xs font-semibold text-blue-300 transition-all cursor-pointer"
            title="Install Supreme Public School App / Add Mobile Shortcut"
          >
            <Smartphone className="w-4 h-4 text-blue-400 shrink-0" />
            <span className="text-[11px] sm:text-xs">App</span>
          </button>

          {/* View Public Website Button */}
          {onViewWebsite && (
            <button
              id="header-view-website-btn"
              type="button"
              onClick={onViewWebsite}
              className="hidden md:flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl border border-blue-500/20 hover:border-blue-400/45 bg-white/5 hover:bg-blue-500/15 text-xs font-semibold text-slate-200 transition-all cursor-pointer"
              title="Return to Public Website (Home, About, Contact)"
            >
              <Globe className="w-4 h-4 text-blue-400 shrink-0" />
              <span className="hidden xl:inline">Website</span>
            </button>
          )}

          {/* Notifications Bell */}
          <div className="relative">
            <button
              id="notifications-bell-button"
              type="button"
              onClick={() => {
                setShowNotifs(!showNotifs);
                setShowRoleMenu(false);
                setShowProfileMenu(false);
              }}
              className="relative w-10 h-10 flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                  {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                </span>
              )}
            </button>

            {showNotifs && (
              <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] max-w-sm sm:w-96 bg-slate-900/95 backdrop-blur-2xl rounded-2xl shadow-2xl border border-white/15 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="flex items-center justify-between px-4 py-3 bg-white/5 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-white">Notifications</span>
                    {unreadNotificationsCount > 0 && (
                      <span className="text-[11px] bg-rose-500/20 text-rose-300 font-semibold px-2 py-0.5 rounded-full border border-rose-500/30">
                        {unreadNotificationsCount} new
                      </span>
                    )}
                  </div>
                  {unreadNotificationsCount > 0 && (
                    <button
                      id="mark-all-read-button"
                      onClick={handleMarkAllRead}
                      className="text-[11px] text-blue-400 hover:text-blue-300 font-medium"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-white/5">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">
                      No notifications available
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => handleNotificationClick(n.id, n.linkModule)}
                        className={`p-3.5 hover:bg-white/5 cursor-pointer transition-colors ${
                          !n.isRead ? 'bg-blue-500/10' : ''
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <div className="mt-1">
                            {n.type === 'fee' && <div className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]" />}
                            {n.type === 'exam' && <div className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.8)]" />}
                            {n.type === 'attendance' && <div className="w-2 h-2 rounded-full bg-blue-400 shadow-[0_0_6px_rgba(96,165,250,0.8)]" />}
                            {n.type === 'admission' && <div className="w-2 h-2 rounded-full bg-purple-400 shadow-[0_0_6px_rgba(192,132,252,0.8)]" />}
                            {n.type === 'announcement' && <div className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_6px_rgba(34,211,238,0.8)]" />}
                            {n.type === 'system' && <div className="w-2 h-2 rounded-full bg-slate-400" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-white truncate">{n.title}</p>
                            <p className="text-[11px] text-slate-300 line-clamp-2 mt-0.5">{n.message}</p>
                            <span className="text-[11px] text-slate-400 mt-1 block">
                              {new Date(n.createdAt).toLocaleDateString()} at {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User Profile */}
          <div className="relative">
            <button
              id="profile-dropdown-button"
              onClick={() => {
                setShowProfileMenu(!showProfileMenu);
                setShowNotifs(false);
                setShowRoleMenu(false);
              }}
              className="flex items-center gap-2.5 p-1 sm:px-2.5 sm:py-1.5 rounded-xl hover:bg-white/10 border border-transparent hover:border-white/10 transition-colors"
            >
              <img
                src={currentUser?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                alt={currentUser?.name}
                className="w-8 h-8 rounded-full object-cover border border-white/20 shadow-md"
              />
              <div className="hidden lg:block text-left">
                <p className="text-xs font-semibold text-white leading-tight truncate max-w-[130px]">
                  {currentUser?.name || 'User'}
                </p>
                <p className="text-[11px] text-slate-400 capitalize">{role.replace('_', ' ')}</p>
              </div>
            </button>

            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-56 bg-slate-900/95 backdrop-blur-2xl rounded-2xl shadow-2xl border border-white/15 py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="px-4 py-2.5 border-b border-white/10">
                  <p className="text-xs font-semibold text-white">{currentUser?.name}</p>
                  <p className="text-[11px] text-slate-400 truncate">{currentUser?.email}</p>
                </div>
                <div className="p-1.5 space-y-0.5">
                  <button
                    id="menu-profile-button"
                    onClick={() => {
                      setActiveModule('profile');
                      setShowProfileMenu(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-slate-200 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
                  >
                    <UserCheck className="w-4 h-4 text-blue-400" />
                    <span>My Profile</span>
                  </button>
                  {onViewWebsite && (
                    <button
                      id="menu-view-public-site-button"
                      onClick={() => {
                        onViewWebsite();
                        setShowProfileMenu(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-blue-300 hover:text-white hover:bg-blue-600/20 rounded-xl transition-colors"
                    >
                      <Globe className="w-4 h-4 text-blue-400" />
                      <span>Public Website</span>
                    </button>
                  )}
                  <button
                    id="menu-firebase-sync-button"
                    onClick={() => {
                      setShowSyncModal(true);
                      setShowProfileMenu(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-amber-300 hover:text-white hover:bg-amber-500/15 rounded-xl transition-colors"
                  >
                    <Database className="w-4 h-4 text-amber-400" />
                    <span>Firebase Cloud & RBAC Hub</span>
                  </button>
                  <button
                    id="menu-logout-button"
                    onClick={() => {
                      logout();
                      setShowProfileMenu(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-500/15 rounded-xl font-medium transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Expandable Mobile Search Bar */}
      {showMobileSearch && (
        <div className="md:hidden px-3 pb-3 pt-1 border-t border-white/10 bg-slate-900/90 animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="relative w-full">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="header-mobile-global-search-input"
              type="text"
              placeholder="Search students, roll #, teachers, vouchers..."
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              autoFocus
              className="w-full pl-9 pr-8 py-2 text-xs bg-white/10 focus:bg-white/15 border border-white/15 focus:border-blue-400/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-400/30 transition-all"
            />
            {globalSearch && (
              <button
                onClick={() => setGlobalSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Firestore Cloud Sync & RBAC Hub Modal */}
      {showSyncModal && (
        <CloudSyncHubModal
          activeSyncTab={activeSyncTab}
          setActiveSyncTab={setActiveSyncTab}
          isSyncing={isSyncing}
          syncProgress={syncProgress}
          syncDone={syncDone}
          syncError={syncError}
          isTesting={isTesting}
          testResult={testResult}
          copiedRules={copiedRules}
          onClose={() => setShowSyncModal(false)}
          onStartSync={startFirestoreSync}
          onRunTest={runConnectionTest}
          onCopyRules={handleCopyRules}
        />
      )}
      {/* Live Examination & Test Alert Banner — ONLY shown when a test or assessment is actively running */}
      {ongoingExam && (
        <div className="bg-[#0b162d] border-t border-b border-blue-500/25 px-3 sm:px-4 py-2 flex items-center justify-between gap-2 text-xs text-slate-200 animate-in fade-in duration-200">
          <div className="flex items-center gap-2 overflow-hidden min-w-0">
            <div className="flex items-center gap-1.5 shrink-0 px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/35 text-amber-300 font-bold text-[11px] uppercase tracking-wide">
              <Award className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Live Exam</span>
              <span className="sm:hidden">Live</span>
            </div>
            <span className="truncate text-slate-200 font-medium">
              <strong className="text-white">{ongoingExam.name}</strong> ({ongoingExam.type}) — Active Today ({pktTime || '08:30 AM - 11:30 AM'})
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0 text-[11px]">
            <button
              id="live-exam-banner-view-datesheet-btn"
              type="button"
              onClick={() => setActiveModule('examinations')}
              className="text-blue-400 hover:text-blue-300 font-semibold underline flex items-center gap-1 transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" /> <span className="hidden sm:inline">View Date Sheet</span><span className="sm:hidden">Dates</span>
            </button>
          </div>
        </div>
      )}

      {/* Educational Schedule & Date Sheet List Modal */}
      {showCalendarModal && (
        <ScheduleListModal
          schedulesList={schedulesList}
          role={role}
          onClose={() => setShowCalendarModal(false)}
          onGoToExams={() => setActiveModule('examinations')}
        />
      )}

      {/* Mobile App & PWA Shortcut Install Modal */}
      <PWAInstallModal isOpen={showPwaModal} onClose={() => setShowPwaModal(false)} />
    </header>
  );
};
