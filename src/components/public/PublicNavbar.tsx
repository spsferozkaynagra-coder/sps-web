import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Phone,
  Mail,
  MapPin,
  Sparkles,
  Lock,
  ArrowRight,
  Menu,
  X,
  GraduationCap,
  Building2,
  LayoutDashboard
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ThemeToggle } from '../common/ThemeToggle';

interface PublicNavbarProps {
  activeTab: 'home' | 'about' | 'contact' | 'portal';
  setActiveTab: (tab: 'home' | 'about' | 'contact' | 'portal') => void;
  onOpenPortal?: () => void;
}

export const PublicNavbar: React.FC<PublicNavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenPortal
}) => {
  const { currentUser, role, activeSchool } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const schoolName = activeSchool?.name || 'Supreme Public School';
  const schoolAddress = activeSchool?.address || 'Freoz Kay Nagra, Pasrur, Sialkot';
  const schoolPhone = activeSchool?.contactNumber || activeSchool?.phone || '03471718129';
  const schoolEmail = activeSchool?.email || 'sps.ferozkaynagra@gmail.com';

  const navLinks = [
    { id: 'home', label: 'Home' },
    { id: 'about', label: 'About Us' },
    { id: 'contact', label: 'Contact Us' }
  ] as const;

  return (
    <header className="sticky top-0 z-50 bg-[#0D1117]/90 backdrop-blur-xl border-b border-white/10 shadow-2xl">
      {/* Top Announcement & Quick Contact Bar */}
      <div className="bg-gradient-to-r from-blue-900/60 via-slate-900 to-blue-950/80 border-b border-white/5 py-1.5 px-4 sm:px-6 text-xs text-slate-300">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[11px] font-medium text-emerald-400">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-white font-semibold">Admissions Open 2026-2027</span>
            <span className="hidden md:inline text-slate-400">| Playgroup to Matric (Science & Arts)</span>
          </div>

          <div className="hidden sm:flex items-center gap-4 text-[11px] text-slate-400">
            <a
              href={`tel:${schoolPhone}`}
              className="flex items-center gap-1.5 hover:text-white transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-blue-400" />
              <span>{schoolPhone}</span>
            </a>
            <span className="text-slate-700">|</span>
            <a
              href={`mailto:${schoolEmail}`}
              className="flex items-center gap-1.5 hover:text-white transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-blue-400" />
              <span>{schoolEmail}</span>
            </a>
            <span className="text-slate-700">|</span>
            <a
              href="https://maps.app.goo.gl/XwjEfvgQip5YAJPg9"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-slate-400 hover:text-white transition-colors cursor-pointer"
              title="Open school location in Google Maps"
            >
              <MapPin className="w-3.5 h-3.5 text-rose-400" />
              <span>{schoolAddress}</span>
            </a>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
        {/* Brand Logo & Title */}
        <button
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-3 text-left group focus:outline-none"
        >
          <div className="w-11 h-11 rounded-xl bg-white p-0.5 shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-transform flex items-center justify-center overflow-hidden border border-blue-500/30 shrink-0">
            <img
              src={activeSchool?.logo || '/logo.jpg'}
              alt={schoolName}
              className="w-full h-full object-contain rounded-[9px]"
              onError={(e) => {
                const target = e.currentTarget;
                target.onerror = null;
                target.src = '/logo.jpg';
              }}
              referrerPolicy="no-referrer"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-black tracking-tight text-white group-hover:text-blue-400 transition-colors leading-tight">
                {schoolName}
              </h1>
            </div>
            <p className="text-[11px] text-slate-400 font-medium tracking-wide">
              Inspiring Minds. Shaping Futures.
            </p>
          </div>
        </button>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-1 bg-white/5 p-1 rounded-2xl border border-white/10 relative">
          {navLinks.map((link) => {
            const isActive = activeTab === link.id;
            return (
              <button
                key={link.id}
                id={`nav-link-${link.id}`}
                onClick={() => setActiveTab(link.id)}
                className={`relative px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                  isActive ? 'text-white font-bold' : 'text-slate-300 hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="navbar-active-pill"
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 shadow-md shadow-blue-600/30 -z-0"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                <span className="relative z-10">{link.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Portal Entry Button & User State */}
        <div className="hidden md:flex items-center gap-2.5">
          <ThemeToggle />
          {currentUser ? (
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              id="btn-go-to-erp-dashboard"
              onClick={onOpenPortal}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white text-xs font-bold shadow-lg shadow-blue-500/25 flex items-center gap-2 border border-blue-400/30"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Portal Dashboard ({role})</span>
              <ArrowRight className="w-3.5 h-3.5 text-blue-200" />
            </motion.button>
          ) : (
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              id="btn-nav-portal-login"
              onClick={() => setActiveTab('portal')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border ${
                activeTab === 'portal'
                  ? 'bg-blue-600 text-white border-blue-400 shadow-lg shadow-blue-600/30'
                  : 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white border-blue-500/40 shadow-md shadow-blue-500/20'
              }`}
            >
              <Lock className="w-3.5 h-3.5 text-blue-200" />
              <span>Login Portal</span>
              <ArrowRight className="w-3.5 h-3.5 text-blue-200" />
            </motion.button>
          )}
        </div>

        {/* Mobile Hamburger Button */}
        <div className="flex md:hidden items-center gap-2">
          <ThemeToggle compact />
          <button
            onClick={() => setActiveTab('portal')}
            className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-md"
          >
            <Lock className="w-3 h-3" />
            <span>Portal</span>
          </button>

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:text-white"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="md:hidden border-t border-white/10 bg-[#0D1117]/95 px-4 py-4 space-y-3 overflow-hidden"
          >
            <div className="flex flex-col gap-1.5">
              {navLinks.map((link) => (
                <button
                  key={link.id}
                  onClick={() => {
                    setActiveTab(link.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    activeTab === link.id
                      ? 'bg-blue-600 text-white font-bold'
                      : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  {link.label}
                </button>
              ))}

              <button
                onClick={() => {
                  if (currentUser && onOpenPortal) {
                    onOpenPortal();
                  } else {
                    setActiveTab('portal');
                  }
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold bg-gradient-to-r from-blue-600 to-blue-700 text-white flex items-center justify-between mt-2 shadow-lg"
              >
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-blue-200" />
                  <span>{currentUser ? `Dashboard (${role})` : 'Student / Staff Portal Login'}</span>
                </div>
                <ArrowRight className="w-4 h-4 text-blue-200" />
              </button>
            </div>

            <div className="pt-3 border-t border-white/10 space-y-1.5 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-blue-400" />
                <span>{schoolPhone}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-blue-400" />
                <span>{schoolEmail}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
