import React, { useState } from 'react';
import { 
  Check, 
  Copy, 
  Eye, 
  EyeOff, 
  LogIn, 
  Printer, 
  Share2, 
  ShieldCheck, 
  Key, 
  ExternalLink,
  Phone,
  QrCode,
  GraduationCap,
  Download,
  Loader2,
  Calendar,
  Building2,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';
import { Student, AdmissionApplication, StudentCredentials } from '../../types';
import { Modal } from './Modal';
import { useAuth } from '../../context/AuthContext';
import { printDocument } from '../../utils/printDocument';
import { downloadElementAsPDF } from '../../utils/pdfExport';
import { PrintableDocument } from './PrintableDocument';
import { generateRandomPassword } from '../../utils/passwordGenerator';

interface StudentCredentialsModalProps {
  isOpen: boolean;
  onClose: () => void;
  student?: Student | null;
  admission?: AdmissionApplication | null;
  credentials?: StudentCredentials | null;
  onLoginAsStudent?: (username: string) => void;
}

export const StudentCredentialsModal: React.FC<StudentCredentialsModalProps> = ({
  isOpen,
  onClose,
  student,
  admission,
  credentials,
  onLoginAsStudent
}) => {
  const { switchRole } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [printSuccessNotice, setPrintSuccessNotice] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState<string>(() => {
    if (credentials?.password && credentials.password !== 'password123') return credentials.password;
    if (credentials?.defaultPassword && credentials.defaultPassword !== 'password123') return credentials.defaultPassword;
    return generateRandomPassword();
  });

  React.useEffect(() => {
    if (!isOpen) return;
    if (credentials?.password && credentials.password !== 'password123') {
      setCurrentPassword(credentials.password);
    } else if (credentials?.defaultPassword && credentials.defaultPassword !== 'password123') {
      setCurrentPassword(credentials.defaultPassword);
    } else {
      const generated = generateRandomPassword();
      setCurrentPassword(generated);
      if (credentials) {
        credentials.password = generated;
        credentials.defaultPassword = generated;
      }
    }
  }, [isOpen, credentials?.studentCode, credentials?.username, credentials?.applicationNumber, student?.id, admission?.id]);

  if (!isOpen) return null;

  // Extract display values
  const studentName = student?.fullName || (student ? `${student.firstName} ${student.lastName}` : admission?.studentName || credentials?.studentName || 'Student');
  const fatherName = student?.fatherName || admission?.fatherName || credentials?.fatherName || 'Parent / Guardian';
  const className = credentials?.className || (student ? `Class ${student.classId}` : admission ? `Class ${admission.appliedClassId}` : 'Class');
  const sectionName = credentials?.sectionName || (student ? `Section ${student.sectionId}` : 'Section A');
  const rollNumber = student?.rollNumber || credentials?.rollNumber || 'N/A';
  const studentCode = student?.studentCode || credentials?.studentCode || admission?.applicationNumber || credentials?.applicationNumber || 'STU-2025';
  const photo = student?.profilePicture || (student as any)?.avatar || admission?.profilePicture || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80';

  // Credentials
  const rawFirst = student ? student.firstName : (admission?.studentName || 'student').split(' ')[0];
  const cleanFirst = rawFirst.toLowerCase().replace(/[^a-z0-9]/g, '');
  const username = credentials?.username || (student ? `student_${cleanFirst}` : `student_${cleanFirst}`);

  const handleRegeneratePassword = () => {
    const freshPassword = generateRandomPassword();
    setCurrentPassword(freshPassword);
    if (credentials) {
      credentials.password = freshPassword;
      credentials.defaultPassword = freshPassword;
    }
    if (student?.portalCredentials) {
      student.portalCredentials.password = freshPassword;
      student.portalCredentials.defaultPassword = freshPassword;
    }
    setPrintSuccessNotice(`New Random Password Generated: ${freshPassword}`);
    setTimeout(() => setPrintSuccessNotice(null), 3500);
  };

  const portalUrl = 'https://www.supremepublicschool.online';
  const issueDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

  const copyToClipboard = (text: string, fieldName: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2500);
  };

  const handlePrintSlip = async () => {
    if (isGeneratingPDF) return;
    setIsGeneratingPDF(true);
    const filename = `Student_Login_Slip_${(studentCode || studentName || 'SPS').replace(/\s+/g, '_')}.pdf`;

    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      
      // Download high-resolution single-page A4 PDF file
      await downloadElementAsPDF('student-credential-printable-slip', filename);
      
      // Also open browser print preview
      printDocument({
        targetId: 'student-credential-printable-slip',
        documentTitle: `Student_Login_Slip_${studentCode}`,
        pageSize: 'A4',
        orientation: 'portrait'
      });

      setPrintSuccessNotice('Login slip printed and PDF saved successfully!');
      setTimeout(() => setPrintSuccessNotice(null), 4000);
    } catch (err) {
      console.error('Print slip error:', err);
      printDocument({
        targetId: 'student-credential-printable-slip',
        documentTitle: `Student_Login_Slip_${studentCode}`,
        pageSize: 'A4',
        orientation: 'portrait'
      });
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (isGeneratingPDF) return;
    setIsGeneratingPDF(true);
    const filename = `Student_Login_Slip_${(studentCode || studentName || 'SPS').replace(/\s+/g, '_')}.pdf`;

    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      await downloadElementAsPDF('student-credential-printable-slip', filename);
      setPrintSuccessNotice('Official PDF Slip downloaded successfully!');
      setTimeout(() => setPrintSuccessNotice(null), 4000);
    } catch (err) {
      console.error('Download PDF error:', err);
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const handleShareWhatsApp = () => {
    const message = `*Supreme Public School, Feroz Kay Nagra*\n*🎓 Student Portal Login Credentials (طالب علم لاگ ان)*\n\n` +
      `👤 *Student Name:* ${studentName}\n` +
      `👨‍👦 *Father Name:* ${fatherName}\n` +
      `🏫 *Class & Section:* ${className} (${sectionName})\n` +
      `🔢 *Roll Number:* ${rollNumber}\n` +
      `🆔 *Student Code:* ${studentCode}\n\n` +
      `🔑 *PORTAL LOGIN CREDENTIALS:*\n` +
      `👉 *Username:* ${username}\n` +
      `👉 *Password:* ${currentPassword}\n` +
      `🌐 *Portal Link:* ${portalUrl}\n\n` +
      `ℹ️ _You can also login using your Student Code (${studentCode}) or registered phone number._\n` +
      `_Use this portal to view admission status, fee vouchers, daily attendance, timetable, and exam result cards online._`;

    const encoded = encodeURIComponent(message);
    const phone = student?.contactNumber || admission?.phone || '';
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const waUrl = cleanPhone ? `https://wa.me/${cleanPhone.startsWith('92') ? cleanPhone : '92' + cleanPhone.replace(/^0/, '')}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
    window.open(waUrl, '_blank');
  };

  const handleDirectLogin = () => {
    if (onLoginAsStudent) {
      onLoginAsStudent(username);
    } else {
      switchRole('student', username);
    }
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Student Portal Login Credentials (طالب علم لاگ ان)"
      subtitle="Official student credentials for Supreme Public School online portal"
      maxWidth="2xl"
    >
      <div className="space-y-4">
        
        {/* Success Alert if printed / downloaded */}
        {printSuccessNotice && (
          <div className="flex items-center gap-2 px-3.5 py-2.5 bg-emerald-500/20 border border-emerald-500/40 rounded-xl text-emerald-300 text-xs font-semibold animate-in fade-in slide-in-from-top-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{printSuccessNotice}</span>
          </div>
        )}

        {/* Printable Card Area - Official School A4 Slip Design */}
        <PrintableDocument 
          id="student-credential-printable-slip"
          pageSize="A4"
          orientation="portrait"
          className="bg-white text-slate-900 p-5 sm:p-6 rounded-2xl border-2 border-emerald-800 shadow-2xl relative overflow-hidden font-sans select-text"
        >
          {/* Subtle Watermark Decoration */}
          <div className="absolute -right-8 -bottom-8 opacity-5 pointer-events-none text-emerald-950">
            <GraduationCap className="w-48 h-48" />
          </div>



          {/* School Header & Monogram */}
          <div className="flex items-center justify-between border-b-2 border-emerald-800 pb-3 mb-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-850 flex items-center justify-center shadow-md border border-emerald-700 text-white shrink-0 bg-[#064e3b]">
                <GraduationCap className="w-7 h-7 text-white" />
              </div>
              <div>
                <h3 className="font-black text-base sm:text-lg text-slate-950 tracking-tight leading-tight">
                  SUPREME PUBLIC SCHOOL
                </h3>
                <p className="text-[11px] font-bold text-emerald-850 text-[#065f46]">
                  Feroz Kay Nagra, Pasrur • District Sialkot
                </p>
                <p className="text-[10px] text-slate-500 font-medium">
                  Phone: 0347-2324992 • Web: supremepublicschool.online
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="inline-block bg-[#065f46] text-white px-2.5 py-1 rounded text-[10px] font-bold tracking-wider uppercase shadow-sm">
                Official Login Slip
              </span>
              <span className="block text-[10px] text-slate-500 font-semibold mt-1">
                Date: {issueDate}
              </span>
            </div>
          </div>

          {/* Official Document Banner */}
          <div className="bg-emerald-50 border border-emerald-300 rounded-lg py-1 px-3 text-center mb-3">
            <p className="text-[11px] font-bold text-emerald-950 uppercase tracking-wider">
              STUDENT ONLINE PORTAL ACCESS SLIP (طالب علم پورٹل لاگ ان سلپ)
            </p>
          </div>

          {/* Student Profile Row */}
          <div className="flex flex-col sm:flex-row items-center gap-3.5 bg-slate-50 p-3 rounded-xl border border-slate-200 mb-3">
            <img 
              src={photo} 
              alt={studentName} 
              className="w-14 h-14 rounded-xl object-cover border-2 border-emerald-700 shadow-sm shrink-0 bg-white"
              crossOrigin="anonymous"
            />
            <div className="flex-1 min-w-0 w-full">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                <div>
                  <span className="text-[10px] text-slate-500 block uppercase font-bold">Student Name</span>
                  <strong className="text-slate-900 text-sm truncate block font-bold">{studentName}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block uppercase font-bold">Father's Name</span>
                  <strong className="text-slate-900 text-sm truncate block font-bold">{fatherName}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block uppercase font-bold">Student Code</span>
                  <span className="font-mono font-bold text-emerald-900 bg-emerald-100 px-2 py-0.5 rounded text-xs inline-block border border-emerald-300">
                    {studentCode}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block uppercase font-bold">Class & Section</span>
                  <strong className="text-slate-900 block font-bold">{className} ({sectionName})</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block uppercase font-bold">Roll Number</span>
                  <strong className="text-emerald-900 font-mono font-bold text-sm block">{rollNumber}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block uppercase font-bold">Portal Status</span>
                  <span className="text-emerald-750 font-bold text-xs inline-flex items-center gap-1 text-[#047857]">
                    <ShieldCheck className="w-3.5 h-3.5" /> Active & Verified
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Golden / Emerald Credentials Card */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
            
            {/* Username / Login ID Field */}
            <div className="p-3 bg-blue-50/90 rounded-xl border-2 border-blue-400 space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-blue-700" />
                  <span>Assigned Username (لاگ ان آئی ڈی)</span>
                </label>
                <button
                  type="button"
                  onClick={() => copyToClipboard(username, 'username')}
                  className="no-print print:hidden text-[10px] flex items-center gap-1 text-blue-700 hover:text-blue-900 px-2 py-0.5 rounded bg-blue-100 hover:bg-blue-200 transition-colors font-semibold"
                >
                  {copiedField === 'username' ? (
                    <span className="text-emerald-700 font-semibold flex items-center gap-1">
                      <Check className="w-3 h-3" /> Copied
                    </span>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" /> Copy
                    </>
                  )}
                </button>
              </div>
              <div className="font-mono text-sm sm:text-base font-black text-blue-950 tracking-wider bg-white p-2 rounded-lg border border-blue-300 select-all shadow-inner text-center sm:text-left">
                {username}
              </div>
            </div>

            {/* Password Field */}
            <div className="p-3 bg-emerald-50/90 rounded-xl border-2 border-emerald-500 space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Portal Password (پاس ورڈ)</span>
                </label>
                <div className="flex items-center gap-1.5 no-print print:hidden">
                  <button
                    type="button"
                    onClick={handleRegeneratePassword}
                    className="text-[10px] flex items-center gap-1 text-emerald-800 hover:text-emerald-950 px-2 py-0.5 rounded bg-emerald-200/80 hover:bg-emerald-300 transition-colors font-bold shadow-xs cursor-pointer"
                    title="Generate New Random Password (نیا رینڈم پاس ورڈ بنائیں)"
                  >
                    <RefreshCw className="w-3 h-3 text-emerald-800" />
                    <span>Generate New</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(currentPassword, 'password')}
                    className="text-[10px] flex items-center gap-1 text-emerald-800 hover:text-emerald-950 px-2 py-0.5 rounded bg-emerald-100 hover:bg-emerald-200 transition-colors font-semibold cursor-pointer"
                  >
                    {copiedField === 'password' ? (
                      <span className="text-emerald-700 font-semibold flex items-center gap-1">
                        <Check className="w-3 h-3" /> Copied
                      </span>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" /> Copy
                      </>
                    )}
                  </button>
                </div>
              </div>
              {/* Note: Always shows visible random password on print and PDF export so student can login */}
              <div className="font-mono text-sm sm:text-base font-black text-emerald-950 tracking-wider bg-white p-2 rounded-lg border border-emerald-300 select-all shadow-inner text-center sm:text-left flex items-center justify-between">
                <span>{currentPassword}</span>
                <span className="text-[9px] font-sans font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300 uppercase tracking-wide">
                  Random Pass
                </span>
              </div>
            </div>

          </div>

          {/* Portal Access Link & Instructions */}
          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs mb-3">
            <div className="space-y-0.5">
              <span className="text-[10px] text-slate-500 block font-bold uppercase">Online Portal Website URL:</span>
              <span className="text-xs font-mono font-bold text-blue-700 break-all">{portalUrl}</span>
            </div>
            <button
              type="button"
              onClick={() => copyToClipboard(portalUrl, 'portalUrl')}
              className="no-print print:hidden text-xs px-2.5 py-1 bg-blue-100 hover:bg-blue-200 text-blue-900 font-semibold rounded-lg flex items-center gap-1.5 self-start sm:self-center transition-colors"
            >
              {copiedField === 'portalUrl' ? (
                <span className="text-emerald-700 font-semibold flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> URL Copied
                </span>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Copy Portal URL
                </>
              )}
            </button>
          </div>

          {/* Accepted Alternative Login Identifiers */}
          <div className="text-[11px] text-slate-700 bg-amber-50/80 p-2.5 rounded-lg border border-amber-200 flex items-start gap-2 mb-3">
            <span className="text-amber-700 text-sm mt-0.5 shrink-0">💡</span>
            <div className="leading-snug">
              <strong className="text-amber-950 font-bold">Alternative Login Option:</strong> Students and parents can also sign in using their 
              <span className="text-blue-800 font-mono font-bold mx-1">Student Code ({studentCode})</span> 
              or registered phone number with password <strong className="text-emerald-900 font-mono font-bold mx-1">{currentPassword}</strong>.
              <p className="text-[10px] text-amber-900 mt-1">
                ہدایت: اس سلپ پر موجود لاگ ان آئی ڈی سے فیس واؤچرز، روزانہ حاضری، ٹائم ٹیبل اور امتحانی نتائج آن لائن دیکھے جا سکتے ہیں۔
              </p>
            </div>
          </div>

          {/* Official Signatures & Seal Section */}
          <div className="border-t-2 border-dashed border-slate-300 pt-3 flex items-end justify-between text-xs text-slate-600">
            <div className="text-center">
              <div className="w-32 border-b border-slate-400 mb-1 h-6"></div>
              <span className="text-[9px] font-bold text-slate-700 uppercase">Issuing Authority</span>
            </div>
            <div className="text-center">
              <div className="w-20 h-10 rounded-full border border-dashed border-slate-300 flex items-center justify-center text-[8px] text-slate-400 font-serif italic mx-auto mb-1">
                Official Seal
              </div>
              <span className="text-[9px] font-semibold text-slate-500">School Stamp</span>
            </div>
            <div className="text-center">
              <div className="w-32 border-b border-slate-400 mb-1 h-6"></div>
              <span className="text-[9px] font-bold text-slate-700 uppercase">Principal Signature</span>
            </div>
          </div>

          {/* Developer Signature & Link Line */}
          <div className="mt-2 pt-1 border-t border-slate-200 text-center text-[8px] text-slate-500 font-medium">
            Developed & Designed by <a href="https://muhammadzohaibshahzad.site" target="_blank" rel="noopener noreferrer" className="font-bold text-emerald-800 underline">Muhammad Zohaib Shahzad</a> (muhammadzohaibshahzad.site)
          </div>

        </PrintableDocument>

        {/* Action Controls - Matches Focus-Mode CSS Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
          
          {/* 1. Direct Login Button */}
          <button
            id="direct-login-student-portal-btn"
            type="button"
            onClick={handleDirectLogin}
            className="flex items-center justify-center gap-2 px-3.5 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-blue-500/25 transition-all transform active:scale-95 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Login as Student</span>
          </button>

          {/* 2. WhatsApp Share Button */}
          <button
            id="share-student-credentials-whatsapp-btn"
            type="button"
            onClick={handleShareWhatsApp}
            className="flex items-center justify-center gap-2 px-3.5 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-emerald-500/20 transition-all transform active:scale-95 cursor-pointer"
          >
            <Phone className="w-4 h-4" />
            <span>Share via WhatsApp</span>
          </button>

          {/* 3. Print Slip Button (Exact element matched by user's selector) */}
          <button
            id="print-student-credential-slip-btn"
            type="button"
            disabled={isGeneratingPDF}
            onClick={handlePrintSlip}
            className="flex items-center justify-center gap-2 px-3.5 py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs border border-white/10 shadow-lg shadow-black/20 transition-all transform active:scale-95 cursor-pointer disabled:opacity-50"
            title="Print Official Login Slip or Download PDF"
          >
            {isGeneratingPDF ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                <span>Printing Slip...</span>
              </>
            ) : (
              <>
                <Printer className="w-4 h-4 text-emerald-400" />
                <span>Print Login Slip</span>
              </>
            )}
          </button>

          {/* 4. Download PDF Button */}
          <button
            id="download-student-credential-pdf-btn"
            type="button"
            disabled={isGeneratingPDF}
            onClick={handleDownloadPDF}
            className="flex items-center justify-center gap-2 px-3.5 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-blue-500/20 border border-blue-400/30 transition-all transform active:scale-95 cursor-pointer disabled:opacity-50"
            title="Download Official High-Definition PDF Slip"
          >
            {isGeneratingPDF ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving PDF...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Download PDF</span>
              </>
            )}
          </button>

        </div>

      </div>
    </Modal>
  );
};

export default StudentCredentialsModal;
