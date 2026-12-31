import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { Printer, BookOpen, ShieldCheck, Cpu, Users, Award, FileText, CheckCircle2 } from 'lucide-react';
import { School } from '../../types';
import { api } from '../../services/api';
import { printDocument } from '../../utils/printDocument';
import { PrintableDocument } from './PrintableDocument';
import { PrintButton } from './PrintButton';

interface ProjectManualModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeSchool?: School | null;
}

export const ProjectManualModal: React.FC<ProjectManualModalProps> = ({
  isOpen,
  onClose,
  activeSchool: propSchool
}) => {
  const [fetchedSchool, setFetchedSchool] = useState<School | null>(null);

  useEffect(() => {
    if (isOpen) {
      api.getSchools().then(schools => {
        if (schools && schools.length > 0) {
          setFetchedSchool(schools[0]);
        }
      }).catch(err => console.error(err));
    }
  }, [isOpen]);

  const schoolInfo = propSchool || fetchedSchool;
  const schoolName = schoolInfo?.name || 'Supreme Public School';
  const schoolAddress = schoolInfo?.address || 'Feroz Kay Nagra, Tehsil Pasrur, District Sialkot';
  const principalName = schoolInfo?.principalName || 'Prof. Dr. Haris Mahmood';

  const handlePrint = () => {
    printDocument({
      targetId: 'project-manual-printable',
      documentTitle: 'SPS_Project_Manual',
      pageSize: 'A4',
      orientation: 'portrait'
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="📖 Supreme Public School — Complete A to Z Project Manual"
      subtitle="Supreme Public School Institutional Architecture & Operational Manual (v3.5)"
      maxWidth="5xl"
    >
      <div className="space-y-6">
        {/* Controls Bar */}
        <div className="flex items-center justify-between p-4 bg-slate-900/80 border border-white/10 rounded-2xl print:hidden">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <BookOpen className="w-4 h-4 text-emerald-400" />
            <span>Official System Manual & Institutional Policy Documentation</span>
          </div>
          <PrintButton
            targetId="project-manual-printable"
            documentTitle="SPS_Project_Manual"
            pageSize="A4"
            orientation="portrait"
            label="Print / Export Manual (A4)"
            variant="emerald"
          />
        </div>

        {/* Printable Manual Container */}
        <PrintableDocument id="project-manual-printable" pageSize="A4" orientation="portrait" className="bg-white text-slate-900 p-8 sm:p-14 rounded-3xl shadow-2xl border border-slate-300 max-w-[210mm] mx-auto font-sans leading-relaxed space-y-8">
          
          {/* Cover Header */}
          <div className="text-center pb-8 border-b-2 border-slate-900">
            <div className="w-16 h-16 rounded-2xl bg-blue-600 text-white font-black text-2xl flex items-center justify-center mx-auto mb-3 shadow-xl">
              SPS
            </div>
            <h1 className="text-3xl font-black uppercase tracking-wider text-slate-900">
              {schoolName}
            </h1>
            <p className="text-sm text-slate-600 font-semibold mt-1">
              {schoolAddress}
            </p>
            <div className="mt-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-100 text-slate-800 text-xs font-bold border border-slate-300">
              <span>Supreme Public School ERP Ecosystem & Tagline: "Inspiring Minds. Shaping Futures."</span>
            </div>
            <p className="text-xs text-slate-500 mt-2">
              Freoz Kay Nagra, Tehsil Pasrur, District Sialkot, Punjab, Pakistan • Ph: 03471718129 • Email: sps.ferozkaynagra@gmail.com • Reg #: SPS-REG-2018-7821
            </p>
          </div>

          {/* Table of Contents */}
          <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200">
            <h2 className="text-base font-bold text-slate-900 mb-3 uppercase tracking-wider flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-600" />
              <span>Table of Contents</span>
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700 font-medium">
              <li className="flex items-center gap-2">1. Executive Summary & Brand Identity</li>
              <li className="flex items-center gap-2">2. System Architecture & Tech Stack</li>
              <li className="flex items-center gap-2">3. Role-Based Access Control (RBAC)</li>
              <li className="flex items-center gap-2">4. Core Module Operations</li>
              <li className="flex items-center gap-2">5. Fee Management & Challan System</li>
              <li className="flex items-center gap-2">6. Leaving & Service Certificates</li>
              <li className="flex items-center gap-2">7. Examination & Grading Engine</li>
              <li className="flex items-center gap-2">8. Reports, Analytics & Audit Logs</li>
            </ul>
          </div>

          {/* Section 1 */}
          <div className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 border-b border-slate-200 pb-2 flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-blue-600 text-white text-xs flex items-center justify-center font-bold">1</span>
              <span>Executive Summary & Brand Identity</span>
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              <strong>Supreme Public School Management System</strong>, engineered under the <strong className="text-blue-700">Supreme Public School ERP Ecosystem</strong>, provides an all-in-one institutional digitization suite. With our core mission to <em>"Inspire minds and shape futures"</em> and our official tagline <em>"Inspiring Minds. Shaping Futures."</em>, this software streamlines academics, admissions, attendance, fees, examinations, and institutional compliance.
            </p>
          </div>

          {/* Section 2 */}
          <div className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 border-b border-slate-200 pb-2 flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-blue-600 text-white text-xs flex items-center justify-center font-bold">2</span>
              <span>System Architecture & Tech Stack</span>
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              Built on a robust full-stack architecture using modern web technologies:
            </p>
            <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
              <li><strong>Frontend:</strong> React 18+, Vite, TypeScript, Tailwind CSS, Lucide Icons, and Motion animations.</li>
              <li><strong>Backend:</strong> Express.js Node runtime with Vite middleware support.</li>
              <li><strong>Persistence:</strong> Real-time Firestore cloud database integration alongside secure local state synchronization.</li>
              <li><strong>Design Philosophy:</strong> Stripe/Linear-level design quality featuring dark frosted glassmorphism, high contrast typography (Poppins & Inter), and optimized A4 printable document layouts.</li>
            </ul>
          </div>

          {/* Section 3 */}
          <div className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 border-b border-slate-200 pb-2 flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-blue-600 text-white text-xs flex items-center justify-center font-bold">3</span>
              <span>Role-Based Access Control (RBAC) & Portals</span>
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              The platform secures organizational assets across 5 distinct permission tiers:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <h4 className="text-xs font-bold text-slate-900 mb-1">Super Admin / Admin</h4>
                <p className="text-[11px] text-slate-600">Full institutional control, user management, fee structures, audit logs, and settings.</p>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <h4 className="text-xs font-bold text-slate-900 mb-1">Principal / Director</h4>
                <p className="text-[11px] text-slate-600">Oversight of faculty, examinations, academic analytics, and disciplinary sign-offs.</p>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <h4 className="text-xs font-bold text-slate-900 mb-1">Teacher Portal</h4>
                <p className="text-[11px] text-slate-600">Marking daily attendance, entering term marks, and managing assigned classes.</p>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <h4 className="text-xs font-bold text-slate-900 mb-1">Student / Parent Portal</h4>
                <p className="text-[11px] text-slate-600">Viewing attendance records, fee vouchers, result cards, and digital study materials.</p>
              </div>
            </div>
          </div>

          {/* Section 4 */}
          <div className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 border-b border-slate-200 pb-2 flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-blue-600 text-white text-xs flex items-center justify-center font-bold">4</span>
              <span>Core Module Operations</span>
            </h2>
            <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1.5">
              <li><strong>Admissions & Students:</strong> Comprehensive registration, guardian tracking, code generation (e.g., SPS-2025-001), and batch enrollment.</li>
              <li><strong>Examinations & Result Cards:</strong> Subject-wise mark entry, automatic grade computation (A+, A, B, C, F), and monthly/quarterly printable result cards.</li>
              <li><strong>Attendance Engine:</strong> Daily class-wise morning/afternoon attendance logging with instant percentage calculation and absent alerts.</li>
            </ul>
          </div>

          {/* Section 5 */}
          <div className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 border-b border-slate-200 pb-2 flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-blue-600 text-white text-xs flex items-center justify-center font-bold">5</span>
              <span>Fee Management & Payment Workflow</span>
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              Automated monthly fee generation, due date tracking, and structured payment methods including JazzCash, Easypaisa, Bank Transfer, and Cash. The workflow supports pre-filled WhatsApp payment proof dispatch and receipt generation.
            </p>
          </div>

          {/* Section 6 */}
          <div className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 border-b border-slate-200 pb-2 flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-blue-600 text-white text-xs flex items-center justify-center font-bold">6</span>
              <span>Leaving & Service Certificates (SLC & Staff)</span>
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              The system features exact-format printable certificates for both graduating students (School Leaving Certificate) and departing teachers/staff (Staff Service & Leaving Certificate) complete with official school header, conduct evaluation, and signatures.
            </p>
          </div>

          {/* Footer Signoff */}
          <div className="pt-10 mt-10 border-t border-slate-300 flex justify-between items-center text-xs text-slate-600">
            <div>
              <p className="font-bold text-slate-900">Approved by Management Board</p>
              <p>Supreme Public School, Freoz Kay Nagra, Pasrur</p>
            </div>
            <div className="text-right">
              <p className="font-bold text-slate-900">Principal / Authorized Signature</p>
              <div className="h-8 border-b border-dotted border-slate-400 mt-2 font-serif font-bold text-slate-900">{principalName}</div>
            </div>
          </div>

        </PrintableDocument>
      </div>
    </Modal>
  );
};
