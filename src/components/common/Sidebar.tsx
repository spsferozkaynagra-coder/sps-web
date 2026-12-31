import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Building2,
  Users,
  FileCheck,
  GraduationCap,
  Briefcase,
  Layers,
  ClipboardList,
  Award,
  CreditCard,
  Clock,
  Megaphone,
  BarChart3,
  FileText,
  History,
  Settings,
  FileBadge,
  ChevronDown,
  ChevronRight,
  LogOut,
  Shield,
  HelpCircle,
  Menu,
  X,
  TrendingUp,
  User,
  KeyRound,
  UserCheck,
  Mail,
  BookOpen
} from 'lucide-react';

interface SidebarProps {
  mobileOpen?: boolean;
  setMobileOpen?: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, setMobileOpen }) => {
  const { role, activeModule, setActiveModule, currentUser, logout, activeSchool } = useAuth();
  const [collapsedCategories, setCollapsedCategories] = useState<{ [key: string]: boolean }>({});

  const toggleCategory = (cat: string) => {
    setCollapsedCategories(prev => ({ ...prev, [cat]: !prev[cat] }));
  };

  interface NavItem {
    id: string;
    label: string;
    icon: React.ReactNode;
    badge?: string;
    category?: string;
    roles?: string[];
  }

  const allNavItems: NavItem[] = [
    // Core
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" />, roles: ['admin', 'principal', 'teacher', 'student', 'staff'] },

    // Admissions & Students
    { id: 'admissions', label: 'Admissions Pipeline', icon: <FileCheck className="w-4 h-4" />, category: 'Academics', roles: ['admin', 'principal', 'staff'] },
    { id: 'students', label: 'Student Management', icon: <GraduationCap className="w-4 h-4" />, category: 'Academics', roles: ['admin', 'principal', 'staff'] },
    { id: 'teachers', label: 'Teacher Management', icon: <Users className="w-4 h-4" />, category: 'Academics', roles: ['admin', 'principal'] },
    { id: 'staff_mgmt', label: 'Staff Management', icon: <Briefcase className="w-4 h-4" />, category: 'Academics', roles: ['admin', 'principal'] },
    { id: 'classes', label: 'Classes & Subjects', icon: <Layers className="w-4 h-4" />, category: 'Academics', roles: ['admin', 'principal'] },

    // Teacher Specific
    { id: 'my_classes', label: 'My Assigned Classes', icon: <GraduationCap className="w-4 h-4" />, category: 'Teacher Portal', roles: ['teacher'] },
    { id: 'attendance', label: 'Mark Attendance', icon: <ClipboardList className="w-4 h-4" />, category: 'Daily Operations', roles: ['admin', 'principal', 'teacher', 'staff'] },
    { id: 'examinations', label: 'Exams & Marks Entry', icon: <Award className="w-4 h-4" />, category: 'Academics', roles: ['admin', 'principal', 'teacher'] },

    // Student Specific
    { id: 'student_results', label: 'My Report Card & Progress', icon: <TrendingUp className="w-4 h-4" />, category: 'Academic Record', roles: ['student'] },
    { id: 'student_attendance', label: 'My Attendance', icon: <ClipboardList className="w-4 h-4" />, category: 'Academic Record', roles: ['student'] },
    { id: 'student_fees', label: 'Fee Vouchers & Receipts', icon: <CreditCard className="w-4 h-4" />, category: 'Accounts', roles: ['student'] },

    // Finance & Fees
    { id: 'fees', label: 'Fee Management & Vouchers', icon: <CreditCard className="w-4 h-4" />, category: 'Finance', roles: ['admin', 'principal', 'staff'] },

    // Schedules & Communication
    { id: 'timetable', label: 'Timetable & Routines', icon: <Clock className="w-4 h-4" />, category: 'Organization', roles: ['admin', 'principal', 'teacher', 'student', 'staff'] },
    { id: 'announcements', label: 'Announcements & Circulars', icon: <Megaphone className="w-4 h-4" />, category: 'Organization', roles: ['admin', 'principal', 'teacher', 'student', 'staff'] },
    { id: 'daily_diary', label: 'Daily Class Diary', icon: <BookOpen className="w-4 h-4" />, category: 'Organization', roles: ['admin', 'principal', 'teacher', 'student', 'staff'] },
    { id: 'id_cards', label: 'ID Cards & QR Verify', icon: <UserCheck className="w-4 h-4" />, category: 'Organization', roles: ['admin', 'principal', 'teacher', 'student', 'staff'] },

    // Reports & System
    { id: 'reports', label: 'Reports & Analytics', icon: <BarChart3 className="w-4 h-4" />, category: 'Intelligence', roles: ['admin', 'principal', 'staff'] },
    { id: 'documents', label: 'Documents & Policies', icon: <FileText className="w-4 h-4" />, category: 'Repository', roles: ['admin', 'principal', 'student', 'staff'] },
    { id: 'audit_logs', label: 'System Audit Trail', icon: <History className="w-4 h-4" />, category: 'Governance', roles: ['admin'] },
    { id: 'leaving_certs', label: 'Leaving & Certificates', icon: <FileBadge className="w-4 h-4" />, category: 'Governance', roles: ['admin'] },
    { id: 'desktop_hub', label: 'Gmail Center & Drive', icon: <Mail className="w-4 h-4" />, category: 'Governance', roles: ['admin', 'principal'] },
    { id: 'settings', label: 'System Settings & Reset', icon: <Settings className="w-4 h-4" />, category: 'Governance', roles: ['admin'] },

    // Account & RBAC Profile
    { id: 'profile', label: 'My Profile & Permissions', icon: <Shield className="w-4 h-4" />, category: 'Account & Security', roles: ['admin', 'principal', 'teacher', 'student', 'staff'] }
  ];

  const visibleNavItems = allNavItems.filter((item) => !item.roles || item.roles.includes(role));

  // Group by category
  const categories: { [key: string]: NavItem[] } = {};
  visibleNavItems.forEach((item) => {
    const cat = item.category || 'Overview';
    if (!categories[cat]) categories[cat] = [];
    categories[cat].push(item);
  });

  return (
    <aside className={`fixed inset-y-0 left-0 z-40 lg:static lg:z-auto w-[272px] max-w-[85vw] lg:w-64 bg-[#050b18] border-r border-blue-500/15 flex flex-col h-full shrink-0 select-none transition-transform duration-200 ease-in-out ${
      mobileOpen ? 'translate-x-0 shadow-2xl shadow-black/60' : '-translate-x-full lg:translate-x-0'
    }`}>
      {/* School Brand Header */}
      <div className="p-4 border-b border-blue-500/15 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-10 h-10 rounded-xl bg-white p-0.5 flex items-center justify-center font-bold text-sm shrink-0 shadow-md border border-white/20 overflow-hidden">
            <img
              src={activeSchool?.logo || '/logo.jpg'}
              alt="Logo"
              className="w-full h-full object-contain rounded-lg"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="min-w-0">
            <h2 className="text-xs font-bold text-white tracking-tight truncate">
              {activeSchool?.name || 'Supreme Public School'}
            </h2>
            <p className="text-[11px] text-blue-400 font-semibold truncate">
              {role.toUpperCase()} PORTAL
            </p>
          </div>
        </div>

        {setMobileOpen && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden w-10 h-10 flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation List */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-4 custom-scrollbar min-h-0">
        {Object.entries(categories).map(([categoryName, items]) => {
          const isCollapsed = Boolean(collapsedCategories[categoryName]);
          return (
            <div key={categoryName} className="space-y-1">
              <button
                type="button"
                onClick={() => toggleCategory(categoryName)}
                className="w-full px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 hover:text-slate-200 flex items-center justify-between transition-colors cursor-pointer"
              >
                <span>{categoryName}</span>
                {isCollapsed ? (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                )}
              </button>
              {!isCollapsed && items.map((item) => {
                const isActive = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    id={`nav-${item.id}-button`}
                    type="button"
                    onClick={() => {
                      setActiveModule(item.id);
                      if (setMobileOpen) setMobileOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 min-h-[44px] lg:min-h-[40px] rounded-xl text-[13px] font-medium transition-all duration-150 group cursor-pointer ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25 font-semibold'
                        : 'text-slate-300 hover:bg-blue-500/10 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`${isActive ? 'text-white' : 'text-slate-400 group-hover:text-blue-400'} transition-colors shrink-0`}>
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold shrink-0 ${
                        isActive ? 'bg-white/20 text-white' : 'bg-blue-500/15 text-blue-300 border border-blue-500/25'
                      }`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* User Profile & Action Buttons Footer */}
      <div className="p-3 border-t border-slate-800/80 bg-slate-900/60 shrink-0 space-y-2">
        {/* Main User Card with Click-to-Open Profile */}
        <div
          id="sidebar-user-card"
          onClick={() => {
            setActiveModule('profile');
            if (setMobileOpen) setMobileOpen(false);
          }}
          className={`flex items-center justify-between gap-2.5 p-2.5 rounded-xl border transition-all cursor-pointer group ${
            activeModule === 'profile'
              ? 'bg-blue-600/20 border-blue-500/40 shadow-md shadow-blue-500/10'
              : 'bg-slate-900/90 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
          }`}
          title="Click to view & edit your complete profile"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative shrink-0">
              <img
                src={currentUser?.avatar || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&auto=format&fit=crop&q=80'}
                alt={currentUser?.name}
                className="w-9 h-9 rounded-xl object-cover border border-slate-700 group-hover:border-blue-400/50 transition-colors shadow-xs"
                referrerPolicy="no-referrer"
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 border-2 border-slate-900 rounded-full" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-bold text-white truncate group-hover:text-blue-300 transition-colors">
                  {currentUser?.name || 'User'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-blue-500/15 text-blue-300 uppercase tracking-wider border border-blue-500/20">
                  {currentUser?.role || role}
                </span>
                <span className="text-[11px] text-slate-400 truncate">
                  {currentUser?.phone || 'Active'}
                </span>
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all shrink-0" />
        </div>

        {/* Quick Action Profile Buttons */}
        <div className="grid grid-cols-2 gap-1.5 pt-0.5">
          <button
            id="sidebar-profile-button"
            type="button"
            onClick={() => {
              setActiveModule('profile');
              if (setMobileOpen) setMobileOpen(false);
            }}
            className={`flex items-center justify-center gap-1.5 min-h-[40px] px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeModule === 'profile'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10'
            }`}
            title="Open User Profile & Details"
          >
            <UserCheck className="w-3.5 h-3.5 text-blue-400" />
            <span>Profile</span>
          </button>

          <button
            id="sidebar-logout-button"
            type="button"
            onClick={logout}
            className="flex items-center justify-center gap-1.5 min-h-[40px] px-2 rounded-lg text-xs font-medium bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 hover:text-rose-200 border border-rose-500/20 hover:border-rose-500/40 transition-all cursor-pointer"
            title="Sign Out of Portal"
          >
            <LogOut className="w-3.5 h-3.5 text-rose-400" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* Developer Credit Footer */}
        <div className="pt-2 text-center border-t border-blue-500/15">
          <a
            href="https://muhammadzohaibshahzad.site"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] text-slate-400 hover:text-blue-400 font-medium transition-colors inline-flex flex-wrap items-center justify-center gap-1 group"
          >
            <span>Developed &amp; Designed by</span>
            <span className="font-bold text-slate-300 group-hover:text-blue-300 underline decoration-blue-500/40">Muhammad Zohaib Shahzad</span>
          </a>
        </div>
      </div>
    </aside>
  );
};
