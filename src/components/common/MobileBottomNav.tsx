import React from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  BookOpen,
  Award,
  GraduationCap,
  CreditCard,
  Clock,
  Menu
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface MobileBottomNavProps {
  onOpenMenu: () => void;
}

interface BottomItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  isMenu?: boolean;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ onOpenMenu }) => {
  const { role, activeModule, setActiveModule } = useAuth();

  const items: BottomItem[] =
    role === 'student'
      ? [
          { id: 'dashboard', label: 'Home', icon: <LayoutDashboard className="w-5 h-5" /> },
          { id: 'student_attendance', label: 'Attend', icon: <ClipboardList className="w-5 h-5" /> },
          { id: 'daily_diary', label: 'Diary', icon: <BookOpen className="w-5 h-5" /> },
          { id: 'student_results', label: 'Results', icon: <Award className="w-5 h-5" /> },
          { id: '__menu__', label: 'Menu', icon: <Menu className="w-5 h-5" />, isMenu: true }
        ]
      : role === 'teacher'
      ? [
          { id: 'dashboard', label: 'Home', icon: <LayoutDashboard className="w-5 h-5" /> },
          { id: 'attendance', label: 'Roll Call', icon: <ClipboardList className="w-5 h-5" /> },
          { id: 'daily_diary', label: 'Diary', icon: <BookOpen className="w-5 h-5" /> },
          { id: 'timetable', label: 'Routine', icon: <Clock className="w-5 h-5" /> },
          { id: '__menu__', label: 'Menu', icon: <Menu className="w-5 h-5" />, isMenu: true }
        ]
      : [
          { id: 'dashboard', label: 'Home', icon: <LayoutDashboard className="w-5 h-5" /> },
          { id: 'students', label: 'Students', icon: <GraduationCap className="w-5 h-5" /> },
          { id: 'fees', label: 'Fees', icon: <CreditCard className="w-5 h-5" /> },
          { id: 'timetable', label: 'Routine', icon: <Clock className="w-5 h-5" /> },
          { id: '__menu__', label: 'Menu', icon: <Menu className="w-5 h-5" />, isMenu: true }
        ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#070e1e]/95 backdrop-blur-xl border-t border-blue-500/20 px-1.5 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] shadow-[0_-4px_24px_rgba(0,0,0,0.4)]"
    >
      <div className="grid grid-cols-5 gap-1">
        {items.map((item) => {
          const isActive = !item.isMenu && activeModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.isMenu) onOpenMenu();
                else setActiveModule(item.id);
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center min-h-[48px] rounded-xl gap-0.5 transition-colors cursor-pointer ${
                isActive ? 'text-blue-400' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span
                className={`px-3 py-1 rounded-full transition-colors ${
                  isActive ? 'bg-blue-500/15' : 'bg-transparent'
                }`}
              >
                {item.icon}
              </span>
              <span className="text-[11px] font-semibold leading-none tracking-tight">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
