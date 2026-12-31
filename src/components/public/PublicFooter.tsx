import React from 'react';
import {
  GraduationCap,
  MapPin,
  Phone,
  Mail,
  Clock,
  Shield,
  Award,
  ChevronRight,
  Send,
  Heart
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface PublicFooterProps {
  setActiveTab: (tab: 'home' | 'about' | 'contact' | 'portal') => void;
}

export const PublicFooter: React.FC<PublicFooterProps> = ({ setActiveTab }) => {
  const { activeSchool } = useAuth();

  const schoolName = activeSchool?.name || 'Supreme Public School';
  const schoolAddress = activeSchool?.address || 'Freoz Kay Nagra, Tehsil Pasrur, District Sialkot, Punjab';
  const schoolPhone = activeSchool?.contactNumber || activeSchool?.phone || '03471718129';
  const schoolEmail = activeSchool?.email || 'sps.ferozkaynagra@gmail.com';

  return (
    <footer className="bg-[#090D14] border-t border-white/10 text-slate-400 text-sm">
      {/* Top Footer Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
        {/* Col 1: Brand & Mission */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white p-0.5 flex items-center justify-center shadow-lg shadow-blue-500/20 overflow-hidden">
              <img
                src={activeSchool?.logo || '/logo.jpg'}
                alt={schoolName}
                className="w-full h-full object-contain rounded-lg"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">{schoolName}</h3>
              <p className="text-xs text-blue-400 font-medium">Inspiring Minds. Shaping Futures.</p>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-slate-400">
            Supreme Public School is committed to delivering state-of-the-art education, combining academic rigor, modern STEM technologies, and moral ethics to nurture tomorrow's leaders.
          </p>

          <div className="flex items-center gap-2 pt-2">
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-semibold flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" /> BISE Affiliated
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[11px] font-semibold flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5" /> 100% Results
            </span>
          </div>
        </div>

        {/* Col 2: Quick Links */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-white uppercase tracking-wider">Quick Navigation</h4>
          <ul className="space-y-2 text-xs">
            <li>
              <button
                onClick={() => setActiveTab('home')}
                className="hover:text-blue-400 transition-colors flex items-center gap-1.5"
              >
                <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
                <span>Home Page</span>
              </button>
            </li>
            <li>
              <button
                onClick={() => setActiveTab('about')}
                className="hover:text-blue-400 transition-colors flex items-center gap-1.5"
              >
                <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
                <span>About Our School & Facilities</span>
              </button>
            </li>
            <li>
              <button
                onClick={() => setActiveTab('contact')}
                className="hover:text-blue-400 transition-colors flex items-center gap-1.5"
              >
                <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
                <span>Admissions & Contact</span>
              </button>
            </li>
            <li>
              <button
                onClick={() => setActiveTab('portal')}
                className="hover:text-blue-400 transition-colors flex items-center gap-1.5 font-semibold text-blue-400"
              >
                <ChevronRight className="w-3.5 h-3.5 text-blue-500" />
                <span>Student / Staff Login Portal</span>
              </button>
            </li>
          </ul>
        </div>

        {/* Col 3: Academic Wings */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-white uppercase tracking-wider">Academic Wings</h4>
          <ul className="space-y-2 text-xs text-slate-400">
            <li className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
              <span>Early Years / Playgroup & Prep</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              <span>Primary Wing (Grade 1 to 5)</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
              <span>Middle Wing (Grade 6 to 8)</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
              <span>Secondary Matric (Biology / Computer)</span>
            </li>
          </ul>
        </div>

        {/* Col 4: Contact & Campus Info */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-white uppercase tracking-wider">Campus Contact</h4>
          <div className="space-y-2.5 text-xs text-slate-400">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <p className="leading-snug">{schoolAddress}</p>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-blue-400 shrink-0" />
              <a href={`tel:${schoolPhone}`} className="hover:text-white transition-colors">
                {schoolPhone}
              </a>
            </div>
            <div className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-blue-400 shrink-0" />
              <a href={`mailto:${schoolEmail}`} className="hover:text-white transition-colors truncate">
                {schoolEmail}
              </a>
            </div>
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Mon – Sat: 8:00 AM – 2:00 PM</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-white/5 bg-black/40 py-4 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} {schoolName}. All rights reserved.</p>
          <a
            href="https://muhammadzohaibshahzad.site"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-slate-400 hover:text-emerald-400 transition-colors font-medium group"
          >
            <span>Developed & Designed by</span>
            <span className="font-bold text-slate-200 group-hover:text-emerald-300 underline decoration-emerald-500/40">
              Muhammad Zohaib Shahzad
            </span>
          </a>
        </div>
      </div>
    </footer>
  );
};
