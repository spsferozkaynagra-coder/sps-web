import React, { Suspense, lazy, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Header } from './components/common/Header';
import { Sidebar } from './components/common/Sidebar';
import { OfflineSyncBanner } from './components/common/OfflineSyncBanner';
import { DailyReportSchedulerBridge } from './components/common/DailyReportSchedulerBridge';
import { Loader } from './components/common/Loader';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { CommandPalette } from './components/common/CommandPalette';
import { MobileBottomNav } from './components/common/MobileBottomNav';
import { isReadOnlyExecutiveWebMode } from './utils/platformMode';
import { ShieldAlert, Loader2, MonitorSmartphone } from 'lucide-react';

import { PublicWebsite } from './components/public/PublicWebsite';

// Helper to lazily load named exports cleanly with automatic transient-failure retry
function lazyNamed<T extends React.ComponentType<any>, K extends string>(
  factory: () => Promise<Record<K, T>>,
  exportName: K
) {
  return lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const mod = await factory();
        return { default: mod[exportName] };
      } catch (err) {
        lastError = err;
        if (attempt < 2) {
          await new Promise((resolve) => setTimeout(resolve, 350 * (attempt + 1)));
        }
      }
    }
    throw lastError;
  });
}

// Portals (lazy-loaded per role)
const AdminPortal = lazyNamed(() => import('./components/portals/AdminPortal'), 'AdminPortal');
const PrincipalPortal = lazyNamed(() => import('./components/portals/PrincipalPortal'), 'PrincipalPortal');
const TeacherPortal = lazyNamed(() => import('./components/portals/TeacherPortal'), 'TeacherPortal');
const StaffPortal = lazyNamed(() => import('./components/portals/StaffPortal'), 'StaffPortal');
const SuperAdminPortal = lazyNamed(() => import('./components/portals/SuperAdminPortal'), 'SuperAdminPortal');
const StudentPortal = lazyNamed(() => import('./components/portals/StudentPortal'), 'StudentPortal');

// Feature Modules (lazy-loaded on demand)
const StudentsModule = lazyNamed(() => import('./components/modules/StudentsModule'), 'StudentsModule');
const TeachersModule = lazyNamed(() => import('./components/modules/TeachersModule'), 'TeachersModule');
const StaffModule = lazyNamed(() => import('./components/modules/StaffModule'), 'StaffModule');
const ClassesModule = lazyNamed(() => import('./components/modules/ClassesModule'), 'ClassesModule');
const AdmissionsModule = lazyNamed(() => import('./components/modules/AdmissionsModule'), 'AdmissionsModule');
const AttendanceModule = lazyNamed(() => import('./components/modules/AttendanceModule'), 'AttendanceModule');
const ExaminationsModule = lazyNamed(() => import('./components/modules/ExaminationsModule'), 'ExaminationsModule');
const FeeManagementModule = lazyNamed(() => import('./components/modules/FeeManagementModule'), 'FeeManagementModule');
const TimetableModule = lazyNamed(() => import('./components/modules/TimetableModule'), 'TimetableModule');
const AnnouncementsModule = lazyNamed(() => import('./components/modules/AnnouncementsModule'), 'AnnouncementsModule');
const ReportsAnalyticsModule = lazyNamed(() => import('./components/modules/ReportsAnalyticsModule'), 'ReportsAnalyticsModule');
const AuditLogsModule = lazyNamed(() => import('./components/modules/AuditLogsModule'), 'AuditLogsModule');
const DocumentsModule = lazyNamed(() => import('./components/modules/DocumentsModule'), 'DocumentsModule');
const MyAssignedClassesModule = lazyNamed(() => import('./components/modules/MyAssignedClassesModule'), 'MyAssignedClassesModule');
const SettingsModule = lazyNamed(() => import('./components/modules/SettingsModule'), 'SettingsModule');
const LeavingCertificatesModule = lazyNamed(() => import('./components/modules/LeavingCertificatesModule'), 'LeavingCertificatesModule');
const ProfileModule = lazyNamed(() => import('./components/modules/ProfileModule'), 'ProfileModule');
const LeavingHistoryModule = lazyNamed(() => import('./components/modules/LeavingHistoryModule'), 'LeavingHistoryModule');
const IdCardsModule = lazyNamed(() => import('./components/modules/IdCardsModule'), 'IdCardsModule');
const DesktopMailDriveHub = lazyNamed(() => import('./components/modules/DesktopMailDriveHub'), 'DesktopMailDriveHub');
const DailyDiaryModule = lazyNamed(() => import('./components/modules/DailyDiaryModule'), 'DailyDiaryModule');

// Public QR Verification (lazy-loaded)
const CardVerificationPage = lazyNamed(() => import('./components/public/CardVerificationPage'), 'CardVerificationPage');
const DocumentVerificationPage = lazyNamed(() => import('./components/public/DocumentVerificationPage'), 'DocumentVerificationPage');

const ModuleFallback: React.FC = () => (
  <div className="min-h-[360px] flex flex-col items-center justify-center gap-3 text-slate-400">
    <Loader2 className="w-7 h-7 text-blue-400 animate-spin" />
    <span className="text-xs font-medium tracking-wide">Loading module...</span>
  </div>
);

const MainLayout: React.FC = () => {
  const { role, activeModule, setActiveModule, currentUser, loading, activeSchool } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [viewingWebsite, setViewingWebsite] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Parse Public QR Verification Route (clean /verify/<type>/<id>/<sig>[/vN] + legacy ?verify_card= support)
  let verifyCardKey = '';
  let verifySig = '';
  let verifyVersion: string | undefined;
  let shouldUpgradeLegacyUrl = false;
  let verifyDocType = '';
  let verifyDocRef = '';
  let verifyDocCode = '';
  let verifyDocSig = '';

  if (typeof window !== 'undefined') {
    const cleanMatch = window.location.pathname.match(
      /^\/verify\/(student|teacher|staff|principal)\/([^/]+)\/([a-f0-9]{32})(?:\/v(\d+))?\/?$/i
    );
    if (cleanMatch) {
      verifyCardKey = `${cleanMatch[1].toLowerCase()}:${decodeURIComponent(cleanMatch[2])}`;
      verifySig = cleanMatch[3].toLowerCase();
      verifyVersion = cleanMatch[4] || undefined;
    } else {
      const verifyParams = new URLSearchParams(window.location.search);
      const qCard = verifyParams.get('verify_card') || '';
      const qSig = verifyParams.get('sig') || '';
      const qVer = verifyParams.get('v') || undefined;
      const qDocType = verifyParams.get('verify_doc') || '';
      const qDocRef = verifyParams.get('ref') || '';
      if (qCard && qSig) {
        verifyCardKey = qCard;
        verifySig = qSig.toLowerCase();
        verifyVersion = qVer;
        shouldUpgradeLegacyUrl = true;
      } else if (qDocType && qDocRef && qSig) {
        verifyDocType = qDocType;
        verifyDocRef = qDocRef;
        verifyDocCode = verifyParams.get('code') || '';
        verifyDocSig = qSig;
      }
    }
  }

  // Silently normalize legacy ?verify_card=... address bar to clean /verify/... URL
  React.useEffect(() => {
    if (shouldUpgradeLegacyUrl && verifyCardKey && verifySig && typeof window !== 'undefined') {
      const [cType, ...rest] = verifyCardKey.split(':');
      const cId = rest.join(':');
      const vNum = verifyVersion && Number(verifyVersion) > 1 ? `/v${Math.floor(Number(verifyVersion))}` : '';
      const cleanPath = `/verify/${encodeURIComponent(cType)}/${encodeURIComponent(cId)}/${encodeURIComponent(verifySig)}${vNum}`;
      window.history.replaceState({}, '', cleanPath);
    }
  }, [shouldUpgradeLegacyUrl, verifyCardKey, verifySig, verifyVersion]);

  // Keep portal address bar clean & human-readable when logged in
  React.useEffect(() => {
    if ((verifyCardKey && verifySig) || (verifyDocType && verifyDocRef && verifyDocSig)) return;
    if (!currentUser || viewingWebsite || typeof window === 'undefined') return;
    const cleanSlug = activeModule === 'dashboard' ? '/dashboard' : `/${activeModule.replace(/_/g, '-')}`;
    if (window.location.pathname !== cleanSlug || window.location.search) {
      window.history.replaceState({}, '', cleanSlug);
    }
  }, [currentUser, viewingWebsite, activeModule, verifyCardKey, verifySig, verifyDocType, verifyDocRef, verifyDocSig]);

  if (verifyCardKey && verifySig) {
    return (
      <Suspense fallback={<Loader message={activeSchool?.name || "Supreme Public School"} submessage="Verifying ID card..." />}>
        <CardVerificationPage
          card={verifyCardKey}
          sig={verifySig}
          version={verifyVersion}
          onExit={() => {
            window.history.replaceState({}, '', '/');
            window.location.assign('/');
          }}
        />
      </Suspense>
    );
  }

  if (verifyDocType && verifyDocRef && verifyDocSig) {
    return (
      <Suspense fallback={<Loader message={activeSchool?.name || "Supreme Public School"} submessage="Verifying document signature..." />}>
        <DocumentVerificationPage
          docType={verifyDocType}
          docId={verifyDocRef}
          studentCode={verifyDocCode}
          sig={verifyDocSig}
          schoolName={activeSchool?.name || 'Supreme Public School'}
          onExit={() => {
            window.history.replaceState({}, '', '/');
            window.location.assign('/');
          }}
        />
      </Suspense>
    );
  }

  if (loading) {
    return <Loader message={activeSchool?.name || "Supreme Public School"} submessage="Loading academic management & portal system..." />;
  }

  // If not logged in, show the Public Website (Home, About, Contact, Portal Login)
  if (!currentUser) {
    return (
      <Suspense fallback={<Loader message={activeSchool?.name || "Supreme Public School"} submessage="Loading website..." />}>
        <PublicWebsite onEnterDashboard={() => setViewingWebsite(false)} />
      </Suspense>
    );
  }

  // If logged-in user clicked "View Public Website", show the website with an easy return button
  if (viewingWebsite) {
    return (
      <Suspense fallback={<Loader message={activeSchool?.name || "Supreme Public School"} submessage="Loading website..." />}>
        <PublicWebsite onEnterDashboard={() => setViewingWebsite(false)} />
      </Suspense>
    );
  }

  // Module RBAC Matrix Guard: Zero-Trust Defense against Client-Side Privilege Escalation
  const MODULE_AUTH_MAP: Record<string, string[]> = {
    dashboard: ['admin', 'principal', 'teacher', 'student', 'staff'],
    profile: ['admin', 'principal', 'teacher', 'student', 'staff'],
    timetable: ['admin', 'principal', 'teacher', 'student', 'staff'],
    announcements: ['admin', 'principal', 'teacher', 'student', 'staff'],
    daily_diary: ['admin', 'principal', 'teacher', 'student', 'staff'],
    id_cards: ['admin', 'principal', 'teacher', 'student', 'staff'],
    documents: ['admin', 'principal', 'student', 'staff'],
    student_attendance: ['student', 'admin', 'principal'],
    student_results: ['student', 'admin', 'principal'],
    student_fees: ['student', 'admin', 'principal'],
    my_classes: ['teacher', 'admin', 'principal'],
    attendance: ['admin', 'principal', 'teacher', 'staff'],
    examinations: ['admin', 'principal', 'teacher'],
    admissions: ['admin', 'principal', 'staff'],
    students: ['admin', 'principal', 'staff'],
    teachers: ['admin', 'principal'],
    staff_mgmt: ['admin', 'principal'],
    classes: ['admin', 'principal'],
    fees: ['admin', 'principal', 'staff'],
    reports: ['admin', 'principal', 'staff'],
    audit_logs: ['admin'],
    leaving_certs: ['admin'],
    leaving_history: ['admin', 'principal'],
    desktop_hub: ['admin', 'principal'],
    settings: ['admin']
  };

  const allowedRoles = MODULE_AUTH_MAP[activeModule];
  const isAuthorized = !allowedRoles || allowedRoles.includes(role);

  if (!isAuthorized) {
    return (
      <div className="h-screen bg-[#0b0f19] flex flex-col font-sans text-slate-100 overflow-hidden">
        <Header
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          onViewWebsite={() => setViewingWebsite(true)}
        />
        <div className="flex flex-1 overflow-hidden relative">
          <Sidebar mobileOpen={sidebarOpen} setMobileOpen={setSidebarOpen} />
          <main className="flex-1 flex items-center justify-center p-6 bg-slate-950/60">
            <div className="max-w-md w-full p-8 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-center space-y-4 shadow-2xl backdrop-blur-md">
              <div className="w-16 h-16 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto border border-rose-500/40 shadow-lg">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-white tracking-tight">Access Denied (403 Forbidden)</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Your role (<span className="text-rose-300 font-bold uppercase tracking-wider">{role}</span>) is not permitted to access the module{' '}
                <span className="text-white font-mono bg-white/10 px-2 py-0.5 rounded text-[11px]">{activeModule}</span>.
              </p>
              <div className="pt-2">
                <button
                  onClick={() => setActiveModule('dashboard')}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-lg shadow-blue-500/25 transition-all"
                >
                  Return to Authorized Dashboard
                </button>
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  const renderContent = () => {
    switch (activeModule) {
      case 'dashboard':
        switch (role) {
          case 'admin':
            return <AdminPortal />;
          case 'principal':
            return <PrincipalPortal />;
          case 'teacher':
            return <TeacherPortal />;
          case 'staff':
            return <StaffPortal />;
          case 'student':
            return <StudentPortal />;
          default:
            return <StudentPortal />;
        }

      case 'multi_campus':
        return <SuperAdminPortal />;

      case 'admissions':
        return <AdmissionsModule />;

      case 'students':
        return <StudentsModule />;

      case 'teachers':
        return <TeachersModule />;

      case 'staff_mgmt':
        return <StaffModule />;

      case 'classes':
        return <ClassesModule />;

      case 'my_classes':
        return <MyAssignedClassesModule />;

      case 'attendance':
        return <AttendanceModule />;

      case 'examinations':
        return <ExaminationsModule />;

      case 'fees':
        return <FeeManagementModule />;

      case 'reports':
        return <ReportsAnalyticsModule />;

      case 'audit_logs':
        return <AuditLogsModule />;

      case 'leaving_history':
        return <LeavingHistoryModule />;

      case 'settings':
        return <SettingsModule />;

      case 'desktop_hub':
        return <DesktopMailDriveHub />;

      case 'leaving_certs':
        return <LeavingCertificatesModule />;

      case 'timetable':
        return <TimetableModule />;

      case 'announcements':
        return <AnnouncementsModule />;

      case 'daily_diary':
        return <DailyDiaryModule />;

      case 'id_cards':
        return <IdCardsModule />;

      case 'documents':
        return <DocumentsModule />;

      case 'profile':
        return <ProfileModule />;

      case 'student_attendance':
      case 'student_results':
      case 'student_fees':
        if (role === 'student') {
          return <StudentPortal />;
        }
        return <StudentPortal />;

      default:
        return <AdminPortal />;
    }
  };

  return (
    <div className="h-screen bg-[#030712] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#0b1936] via-[#040916] to-[#02050c] flex flex-col font-sans text-slate-100 selection:bg-blue-500/35 selection:text-blue-200 overflow-hidden">
      {/* Navbar Header */}
      <Header
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        onViewWebsite={() => setViewingWebsite(true)}
        onOpenCommandPalette={() => setCmdOpen(true)}
      />
      <OfflineSyncBanner />
      <DailyReportSchedulerBridge />

      {isReadOnlyExecutiveWebMode(role) && activeModule !== 'desktop_hub' && (
        <div className="px-4 py-2 bg-amber-500/10 border-b border-amber-500/20 text-[11px] text-amber-200 flex items-center justify-between gap-2 shrink-0">
          <span className="flex items-center gap-2 min-w-0">
            <MonitorSmartphone className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="truncate">
              <strong>Web View-Only Mode:</strong> Bulk PDF generation, 500/day Gmail SMTP sending &amp; Drive archive uploads run exclusively in the <strong>SPS Desktop App</strong>.
            </span>
          </span>
          <button
            onClick={() => setActiveModule('desktop_hub')}
            className="text-[11px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/30 shrink-0 cursor-pointer"
          >
            Details
          </button>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden relative min-h-0">
        {/* Ambient background glow effects */}
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none -z-10" />
        <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-blue-900/15 rounded-full blur-3xl pointer-events-none -z-10" />

        {/* Mobile Backdrop Overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Role-Based Sidebar Navigation */}
        <Sidebar mobileOpen={sidebarOpen} setMobileOpen={setSidebarOpen} />

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-3.5 sm:p-5 lg:p-7 pb-24 lg:pb-8 max-w-7xl mx-auto w-full min-h-0 custom-scrollbar">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeModule}
              initial={{ opacity: 0, y: 12, scale: 0.995 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.995 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="w-full min-h-full"
            >
              <ErrorBoundary resetKey={activeModule} inline onGoHome={() => setActiveModule('dashboard')}>
                <Suspense fallback={<ModuleFallback />}>
                  {renderContent()}
                </Suspense>
              </ErrorBoundary>

              {/* Developer Signature & Copyright Footer */}
              <footer className="mt-10 pt-4 border-t border-blue-500/15 text-center text-xs text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-2 pb-4">
                <p>© {new Date().getFullYear()} Supreme Public School. All rights reserved.</p>
                <p className="flex flex-wrap items-center justify-center gap-1.5">
                  <span>Developed &amp; Designed by</span>
                  <a
                    href="https://muhammadzohaibshahzad.site"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-blue-400 hover:text-blue-300 underline decoration-blue-500/40 hover:decoration-blue-400 transition-colors"
                  >
                    Muhammad Zohaib Shahzad
                  </a>
                </p>
              </footer>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Role-aware Mobile Web Bottom Navigation */}
      <MobileBottomNav onOpenMenu={() => setSidebarOpen(true)} />

      {/* Global Ctrl+K Command Palette */}
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </div>
  );
};

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <MainLayout />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
