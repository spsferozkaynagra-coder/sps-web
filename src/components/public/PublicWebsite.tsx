import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PublicNavbar } from './PublicNavbar';
import { HomePage } from './HomePage';
import { AboutPage } from './AboutPage';
import { ContactPage } from './ContactPage';
import { PublicFooter } from './PublicFooter';
import { LoginPage } from '../auth/LoginPage';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeft, GraduationCap, ShieldCheck } from 'lucide-react';

import { SEO } from '../common/SEO';

interface PublicWebsiteProps {
  onEnterDashboard?: () => void;
  initialTab?: 'home' | 'about' | 'contact' | 'portal';
}

const TAB_PATH_MAP: Record<'home' | 'about' | 'contact' | 'portal', string> = {
  home: '/',
  about: '/about',
  contact: '/contact',
  portal: '/login'
};

function getInitialTabFromUrl(fallback: 'home' | 'about' | 'contact' | 'portal'): 'home' | 'about' | 'contact' | 'portal' {
  if (typeof window === 'undefined') return fallback;
  const p = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  if (p === '/about') return 'about';
  if (p === '/contact') return 'contact';
  if (p === '/login' || p === '/portal') return 'portal';
  return fallback;
}

export const PublicWebsite: React.FC<PublicWebsiteProps> = ({
  onEnterDashboard,
  initialTab = 'home'
}) => {
  const [activeTab, setActiveTab] = useState<'home' | 'about' | 'contact' | 'portal'>(() =>
    getInitialTabFromUrl(initialTab as 'home' | 'about' | 'contact' | 'portal')
  );
  const { currentUser, role, activeSchool } = useAuth();

  const handleNavigate = (tab: 'home' | 'about' | 'contact' | 'portal') => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const targetPath = TAB_PATH_MAP[tab];
      if (window.location.pathname !== targetPath || window.location.search) {
        window.history.replaceState({}, '', targetPath);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#0D1117] text-slate-100 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      {/* Dynamic SEO Meta Tags Manager */}
      {activeTab === 'home' && (
        <SEO
          title="Supreme Public School — Inspiring Minds. Shaping Futures."
          description="Official digital platform of Supreme Public School, Freoz Kay Nagra, Tehsil Pasrur, District Sialkot. Admissions open for Nursery to Matriculation."
          canonicalUrl="https://www.supremepublicschool.online/"
        />
      )}
      {activeTab === 'about' && (
        <SEO
          title="About Us — Supreme Public School Pasrur, Sialkot"
          description="Learn about Supreme Public School's mission, history, leadership under Principal Prof. Dr. Haris Mahmood, and educational excellence in Sialkot."
          canonicalUrl="https://www.supremepublicschool.online/about"
        />
      )}
      {activeTab === 'contact' && (
        <SEO
          title="Contact Us — Supreme Public School Pasrur"
          description="Contact Supreme Public School, Freoz Kay Nagra, Tehsil Pasrur, District Sialkot. Phone: +92 347 1718129 | Email: sps.ferozkaynagra@gmail.com"
          canonicalUrl="https://www.supremepublicschool.online/contact"
        />
      )}
      {activeTab === 'portal' && (
        <SEO
          title="Portal Sign In — Supreme Public School ERP"
          description="Secure login portal for Students, Teachers, Parents, Staff, and Administrators at Supreme Public School Pasrur."
          canonicalUrl="https://www.supremepublicschool.online/login"
        />
      )}
      {/* Public Navigation Bar */}
      <PublicNavbar
        activeTab={activeTab}
        setActiveTab={handleNavigate}
        onOpenPortal={() => {
          if (currentUser && onEnterDashboard) {
            onEnterDashboard();
          } else {
            handleNavigate('portal');
          }
        }}
      />

      {/* Main Public Content */}
      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeTab === 'home' && <HomePage onNavigate={handleNavigate} />}
            {activeTab === 'about' && <AboutPage onNavigate={handleNavigate} />}
            {activeTab === 'contact' && <ContactPage onNavigate={handleNavigate} />}
            {activeTab === 'portal' && (
              <div className="py-6 sm:py-8 px-4 sm:px-6 max-w-7xl mx-auto space-y-6">
                <div className="flex items-center justify-between bg-slate-900/80 border border-white/10 p-4 rounded-2xl backdrop-blur-xl">
                  <button
                    id="btn-portal-back-to-website"
                    onClick={() => handleNavigate('home')}
                    className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-2 border border-white/10 transition-all"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>← Back to Public Website</span>
                  </button>

                  <div className="flex items-center gap-2 text-xs font-semibold text-blue-400">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span className="hidden sm:inline">256-Bit Encrypted Academic Portal</span>
                  </div>
                </div>

                {/* Embedded Full Portal Login Page */}
                <div className="rounded-3xl overflow-hidden border border-white/10 shadow-2xl">
                  <LoginPage />
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Public Footer */}
      {activeTab !== 'portal' && <PublicFooter setActiveTab={handleNavigate} />}
    </div>
  );
};
