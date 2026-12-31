import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  LayoutDashboard,
  GraduationCap,
  Users,
  Briefcase,
  Layers,
  ClipboardList,
  Award,
  CreditCard,
  Clock,
  Megaphone,
  BookOpen,
  UserCheck,
  BarChart3,
  FileText,
  History,
  FileBadge,
  Mail,
  Settings,
  Shield,
  Sun,
  Moon,
  CornerDownLeft,
  X,
  FileCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

interface CommandItem {
  id: string;
  label: string;
  category: string;
  keywords: string;
  icon: React.ReactNode;
  roles?: string[];
  action: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ open, onClose }) => {
  const { role, setActiveModule } = useAuth();
  const { isLight, toggleTheme } = useTheme();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const items = useMemo<CommandItem[]>(() => {
    const go = (mod: string) => () => {
      setActiveModule(mod);
      onClose();
    };
    const list: CommandItem[] = [
      { id: 'dashboard', label: 'Dashboard', category: 'Overview', keywords: 'home overview stats summary', icon: <LayoutDashboard className="w-4 h-4" />, action: go('dashboard') },
      { id: 'admissions', label: 'Admissions Pipeline', category: 'Academics', keywords: 'enroll new form application', icon: <FileCheck className="w-4 h-4" />, roles: ['admin', 'principal', 'staff'], action: go('admissions') },
      { id: 'students', label: 'Student Management', category: 'Academics', keywords: 'pupils roll number directory promote', icon: <GraduationCap className="w-4 h-4" />, roles: ['admin', 'principal', 'staff'], action: go('students') },
      { id: 'teachers', label: 'Teacher Management', category: 'Academics', keywords: 'faculty hiring salary', icon: <Users className="w-4 h-4" />, roles: ['admin', 'principal'], action: go('teachers') },
      { id: 'staff_mgmt', label: 'Staff Management', category: 'Academics', keywords: 'employees clerk guard peon', icon: <Briefcase className="w-4 h-4" />, roles: ['admin', 'principal'], action: go('staff_mgmt') },
      { id: 'classes', label: 'Classes & Subjects', category: 'Academics', keywords: 'sections syllabus courses', icon: <Layers className="w-4 h-4" />, roles: ['admin', 'principal'], action: go('classes') },
      { id: 'my_classes', label: 'My Assigned Classes', category: 'Teacher', keywords: 'roster students assigned', icon: <GraduationCap className="w-4 h-4" />, roles: ['teacher'], action: go('my_classes') },
      { id: 'attendance', label: 'Mark Attendance', category: 'Daily Operations', keywords: 'present absent roll call summary', icon: <ClipboardList className="w-4 h-4" />, roles: ['admin', 'principal', 'teacher', 'staff'], action: go('attendance') },
      { id: 'examinations', label: 'Exams & Marks Entry', category: 'Academics', keywords: 'tests grades result report card', icon: <Award className="w-4 h-4" />, roles: ['admin', 'principal', 'teacher'], action: go('examinations') },
      { id: 'student_results', label: 'My Report Card & Progress', category: 'Student', keywords: 'marks grades result', icon: <Award className="w-4 h-4" />, roles: ['student'], action: go('student_results') },
      { id: 'student_attendance', label: 'My Attendance', category: 'Student', keywords: 'present absent record', icon: <ClipboardList className="w-4 h-4" />, roles: ['student'], action: go('student_attendance') },
      { id: 'student_fees', label: 'Fee Vouchers & Receipts', category: 'Student', keywords: 'challan dues payment', icon: <CreditCard className="w-4 h-4" />, roles: ['student'], action: go('student_fees') },
      { id: 'fees', label: 'Fee Management & Vouchers', category: 'Finance', keywords: 'challan billing receipt defaulter', icon: <CreditCard className="w-4 h-4" />, roles: ['admin', 'principal', 'staff'], action: go('fees') },
      { id: 'timetable', label: 'Timetable & Routines', category: 'Organization', keywords: 'schedule periods conflicts room', icon: <Clock className="w-4 h-4" />, action: go('timetable') },
      { id: 'daily_diary', label: 'Daily Class Diary', category: 'Organization', keywords: 'homework photo 30d drive archive', icon: <BookOpen className="w-4 h-4" />, action: go('daily_diary') },
      { id: 'announcements', label: 'Announcements & Circulars', category: 'Organization', keywords: 'notice holiday news', icon: <Megaphone className="w-4 h-4" />, action: go('announcements') },
      { id: 'id_cards', label: 'ID Cards & QR Verify', category: 'Organization', keywords: 'badge scan print card', icon: <UserCheck className="w-4 h-4" />, action: go('id_cards') },
      { id: 'reports', label: 'Reports & Analytics', category: 'Intelligence', keywords: 'charts export pdf csv summary', icon: <BarChart3 className="w-4 h-4" />, roles: ['admin', 'principal', 'staff'], action: go('reports') },
      { id: 'documents', label: 'Documents & Policies', category: 'Repository', keywords: 'vault pdf google drive files', icon: <FileText className="w-4 h-4" />, roles: ['admin', 'principal', 'student', 'staff'], action: go('documents') },
      { id: 'audit_logs', label: 'System Audit Trail', category: 'Governance', keywords: 'security logs activity', icon: <History className="w-4 h-4" />, roles: ['admin'], action: go('audit_logs') },
      { id: 'leaving_certs', label: 'Leaving & Certificates', category: 'Governance', keywords: 'slc resignation tc', icon: <FileBadge className="w-4 h-4" />, roles: ['admin'], action: go('leaving_certs') },
      { id: 'desktop_hub', label: 'Gmail Center & Drive', category: 'Governance', keywords: 'email smtp backup restore drive', icon: <Mail className="w-4 h-4" />, roles: ['admin', 'principal'], action: go('desktop_hub') },
      { id: 'settings', label: 'System Settings & Reset', category: 'Governance', keywords: 'school logo domain config session', icon: <Settings className="w-4 h-4" />, roles: ['admin'], action: go('settings') },
      { id: 'profile', label: 'My Profile & Permissions', category: 'Account', keywords: 'password account info', icon: <Shield className="w-4 h-4" />, action: go('profile') },
      {
        id: 'toggle_theme',
        label: isLight ? 'Switch to Obsidian Dark Mode' : 'Switch to Daylight Light Mode',
        category: 'Preferences',
        keywords: 'theme dark light white black mode',
        icon: isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />,
        action: () => {
          toggleTheme();
          onClose();
        }
      }
    ];
    return list.filter((item) => !item.roles || item.roles.includes(role));
  }, [role, setActiveModule, onClose, isLight, toggleTheme]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (it) =>
        it.label.toLowerCase().includes(q) ||
        it.category.toLowerCase().includes(q) ||
        it.keywords.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'Enter' && filtered[selectedIndex]) {
        e.preventDefault();
        filtered[selectedIndex].action();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, filtered, selectedIndex, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-sm flex items-start justify-center pt-[10vh] px-3 sm:px-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Quick navigation search"
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-[#070e1e] border border-blue-500/25 shadow-2xl shadow-black/60 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10">
          <Search className="w-4 h-4 text-blue-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Jump to module, attendance, fees, timetable, theme..."
            className="flex-1 bg-transparent text-sm text-white placeholder-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close quick jump"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[56vh] overflow-y-auto p-2 space-y-0.5 custom-scrollbar">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No matching pages for &ldquo;{query}&rdquo;
            </div>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={item.action}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 min-h-[44px] rounded-xl text-left transition-colors cursor-pointer ${
                    active ? 'bg-blue-600 text-white' : 'text-slate-200 hover:bg-white/5'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className={active ? 'text-white' : 'text-blue-400'}>{item.icon}</span>
                    <span className="text-sm font-medium truncate">{item.label}</span>
                  </span>
                  <span className="flex items-center gap-2 shrink-0">
                    <span className={`text-[11px] font-medium ${active ? 'text-blue-100' : 'text-slate-400'}`}>
                      {item.category}
                    </span>
                    {active && <CornerDownLeft className="w-3.5 h-3.5 text-blue-100" />}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400 bg-black/20">
          <span>Use ↑ ↓ arrows and Enter to jump</span>
          <span className="font-mono px-1.5 py-0.5 rounded bg-white/10 text-slate-300">ESC</span>
        </div>
      </div>
    </div>
  );
};
