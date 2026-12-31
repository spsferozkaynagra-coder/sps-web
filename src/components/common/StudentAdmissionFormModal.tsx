import React, { useState, useEffect } from 'react';
import {
  AdmissionApplication,
  Student,
  ClassItem,
  Section,
  School,
  AttachedDocumentsChecklist
} from '../../types';
import { CloudinaryUploader } from './CloudinaryUploader';
import { downloadElementAsPDF } from '../../utils/pdfExport';
import { printDocument } from '../../utils/printDocument';
import { PrintableDocument } from './PrintableDocument';
import { PrintButton } from './PrintButton';
import {
  User,
  Phone,
  BookOpen,
  Users,
  AlertTriangle,
  FileCheck,
  CheckSquare,
  Square,
  Printer,
  Download,
  X,
  Sparkles,
  Save,
  CheckCircle,
  Building,
  Calendar,
  CreditCard,
  MapPin,
  Mail,
  ShieldCheck,
  Eye,
  Edit3,
  UploadCloud,
  FileText,
  ExternalLink,
  Loader2
} from 'lucide-react';

interface StudentAdmissionFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit?: (data: Partial<AdmissionApplication>) => Promise<void>;
  initialData?: Partial<AdmissionApplication | Student> | null;
  classes: ClassItem[];
  sections?: Section[];
  activeSchool: School | null;
  mode?: 'create' | 'edit' | 'view_print';
  title?: string;
}

export const StudentAdmissionFormModal: React.FC<StudentAdmissionFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  classes,
  sections = [],
  activeSchool,
  mode = 'create',
  title = 'Student Information & Admission Form'
}) => {
  const [activeTab, setActiveTab] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [viewMode, setViewMode] = useState<'all' | 'tabs' | 'print'>(mode === 'view_print' ? 'print' : 'all');
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const isPrintView = viewMode === 'print';

  // Form State initialized with 7 sections
  const [formData, setFormData] = useState<{
    // 1. Personal Details
    studentName: string;
    dob: string;
    gender: 'Male' | 'Female' | 'Other';
    nationality: string;
    religion: string;
    bloodGroup: string;
    cnicBForm: string;
    profilePicture: string;

    // 2. Contact Information
    permanentAddress: string;
    currentAddress: string;
    phone: string;
    email: string;

    // 3. Academic Information
    appliedClassId: string;
    previousSchool: string;
    previousClassCompleted: string;
    previousRollNumber: string;
    previousMarksPercent: number;
    previousGradeScore: string;

    // 4. Parent / Guardian Details
    fatherName: string;
    fatherOccupation: string;
    fatherPhone: string;
    motherName: string;
    motherOccupation: string;
    motherPhone: string;
    guardianName: string;
    guardianRelation: string;
    guardianPhone: string;
    guardianOccupation: string;

    // 5. Emergency Contact
    emergencyName: string;
    emergencyRelation: string;
    emergencyPhone: string;

    // 6. Documents Attached (checklist)
    documentsChecklist: AttachedDocumentsChecklist;

    // 7. Declaration & Signature
    parentSignatureName: string;
    applicantSignatureName: string;
    declarationDate: string;
    isDeclarationAgreed: boolean;
  }>({
    studentName: '',
    dob: '',
    gender: '',
    nationality: 'Pakistani',
    religion: 'Islam',
    bloodGroup: '',
    cnicBForm: '',
    profilePicture: '',

    permanentAddress: '',
    currentAddress: '',
    phone: '',
    email: '',

    appliedClassId: '',
    previousSchool: '',
    previousClassCompleted: '',
    previousRollNumber: '',
    previousMarksPercent: 0,
    previousGradeScore: '',

    fatherName: '',
    fatherOccupation: '',
    fatherPhone: '',
    motherName: '',
    motherOccupation: '',
    motherPhone: '',
    guardianName: '',
    guardianRelation: '',
    guardianPhone: '',
    guardianOccupation: '',

    emergencyName: '',
    emergencyRelation: '',
    emergencyPhone: '',

    documentsChecklist: {
      birthCertificate: false,
      leavingCertificate: false,
      reportCard: false,
      photographs: false,
      studentBForm: false,
      parentCnic: false
    },

    parentSignatureName: '',
    applicantSignatureName: '',
    declarationDate: '',
    isDeclarationAgreed: false
  });

  useEffect(() => {
    if (initialData) {
      const isStu = 'firstName' in initialData;
      const sName = isStu
        ? `${initialData.firstName || ''} ${initialData.lastName || ''}`.trim()
        : (initialData as AdmissionApplication).studentName || '';

      const fName = initialData.fatherName || '';
      const mName = initialData.motherName || '';

      const docCheck: AttachedDocumentsChecklist = (initialData as any).documentsChecklist || {
        birthCertificate: true,
        leavingCertificate: true,
        reportCard: true,
        photographs: true,
        studentBForm: true,
        parentCnic: true
      };

      setFormData({
        studentName: sName,
        dob: initialData.dob || '',
        gender: (initialData.gender as any) || '',
        nationality: (initialData as any).nationality || 'Pakistani',
        religion: (initialData as any).religion || 'Islam',
        bloodGroup: initialData.bloodGroup || '',
        cnicBForm: initialData.cnicBForm || '',
        profilePicture: (initialData as any).profilePicture || '',

        permanentAddress: (initialData as any).permanentAddress || initialData.address || '',
        currentAddress: (initialData as any).currentAddress || initialData.address || '',
        phone: (initialData as any).contactNumber || (initialData as any).phone || '',
        email: initialData.email || '',

        appliedClassId: (initialData as any).appliedClassId || (initialData as any).classId || (initialData as any).class || '',
        previousSchool: initialData.previousSchool || '',
        previousClassCompleted: (initialData as any).previousClassCompleted || '',
        previousRollNumber: (initialData as any).previousRollNumber || '',
        previousMarksPercent: (initialData as any).previousMarksPercent || 0,
        previousGradeScore: (initialData as any).previousGradeScore || '',

        fatherName: fName,
        fatherOccupation: (initialData as any).fatherOccupation || (initialData as any).guardian?.occupation || '',
        fatherPhone: (initialData as any).fatherPhone || (initialData as any).guardian?.phone || '',
        motherName: mName,
        motherOccupation: (initialData as any).motherOccupation || '',
        motherPhone: (initialData as any).motherPhone || '',
        guardianName: (initialData as any).guardianName || (initialData as any).guardian?.name || '',
        guardianRelation: (initialData as any).guardianRelation || (initialData as any).guardian?.relationship || '',
        guardianPhone: (initialData as any).guardianPhone || (initialData as any).guardian?.phone || '',
        guardianOccupation: (initialData as any).guardianOccupation || (initialData as any).guardian?.occupation || '',

        emergencyName: (initialData as any).emergencyContactInfo?.name || (initialData as any).emergencyContact?.name || '',
        emergencyRelation: (initialData as any).emergencyContactInfo?.relationship || (initialData as any).emergencyContact?.relationship || '',
        emergencyPhone: (initialData as any).emergencyContactInfo?.phone || (initialData as any).emergencyContact?.phone || (initialData as any).contactNumber || '',

        documentsChecklist: docCheck,

        parentSignatureName: (initialData as any).declaration?.parentSignatureName || '',
        applicantSignatureName: (initialData as any).declaration?.applicantSignatureName || '',
        declarationDate:
          (initialData as any).declaration?.date ||
          (initialData as any).admissionDate ||
          (initialData as any).date ||
          (initialData as any).applicationDate ||
          (typeof (initialData as any).createdAt === 'string' ? (initialData as any).createdAt.slice(0, 10) : '') ||
          new Date().toISOString().slice(0, 10),
        isDeclarationAgreed: true
      });
    } else {
      // Reset form to completely blank when initialData is null
      setFormData({
        studentName: '',
        dob: '',
        gender: '',
        nationality: 'Pakistani',
        religion: 'Islam',
        bloodGroup: '',
        cnicBForm: '',
        profilePicture: '',

        permanentAddress: '',
        currentAddress: '',
        phone: '',
        email: '',

        appliedClassId: '',
        previousSchool: '',
        previousClassCompleted: '',
        previousRollNumber: '',
        previousMarksPercent: 0,
        previousGradeScore: '',

        fatherName: '',
        fatherOccupation: '',
        fatherPhone: '',
        motherName: '',
        motherOccupation: '',
        motherPhone: '',
        guardianName: '',
        guardianRelation: '',
        guardianPhone: '',
        guardianOccupation: '',

        emergencyName: '',
        emergencyRelation: '',
        emergencyPhone: '',

        documentsChecklist: {
          birthCertificate: false,
          leavingCertificate: false,
          reportCard: false,
          photographs: false,
          studentBForm: false,
          parentCnic: false
        },

        parentSignatureName: '',
        applicantSignatureName: '',
        declarationDate: '',
        isDeclarationAgreed: false
      });
    }

    if (mode === 'view_print') {
      setViewMode('print');
    } else {
      setViewMode('all');
    }
  }, [initialData, mode, classes]);

  if (!isOpen) return null;

  const handleCheckboxToggle = (key: keyof AttachedDocumentsChecklist) => {
    setFormData(prev => ({
      ...prev,
      documentsChecklist: {
        ...prev.documentsChecklist,
        [key]: !prev.documentsChecklist[key]
      }
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.studentName.trim()) {
      alert('Please enter student name.');
      return;
    }
    const fatherNameFinal = formData.fatherName.trim() || 'Not Specified';

    setIsSubmitting(true);
    try {
      const payload: Partial<AdmissionApplication> = {
        studentName: formData.studentName.trim(),
        dob: formData.dob || '2012-01-01',
        gender: formData.gender || 'Male',
        nationality: formData.nationality || 'Pakistani',
        religion: formData.religion || 'Islam',
        bloodGroup: formData.bloodGroup || 'B+',
        cnicBForm: formData.cnicBForm || '',
        profilePicture: formData.profilePicture || '',

        permanentAddress: formData.permanentAddress || '',
        currentAddress: formData.currentAddress || '',
        address: formData.permanentAddress || '',
        phone: formData.phone || '',
        email: formData.email || '',

        appliedClassId: formData.appliedClassId || 'cls-09',
        previousSchool: formData.previousSchool || '',
        previousClassCompleted: formData.previousClassCompleted || '',
        previousRollNumber: formData.previousRollNumber || '',
        previousMarksPercent: Number(formData.previousMarksPercent) || 80,
        previousGradeScore: formData.previousGradeScore || '',

        fatherName: fatherNameFinal,
        fatherOccupation: formData.fatherOccupation || '',
        fatherPhone: formData.fatherPhone || formData.phone || '',
        motherName: formData.motherName || '',
        motherOccupation: formData.motherOccupation || '',
        motherPhone: formData.motherPhone || '',
        guardianName: formData.guardianName || fatherNameFinal,
        guardianRelation: formData.guardianRelation || 'Father',
        guardianPhone: formData.guardianPhone || formData.fatherPhone || formData.phone || '',
        guardianOccupation: formData.guardianOccupation || formData.fatherOccupation || '',

        emergencyContact: {
          name: formData.emergencyName || fatherNameFinal,
          relationship: formData.emergencyRelation || 'Father',
          phone: formData.emergencyPhone || formData.phone || ''
        },

        documentsChecklist: formData.documentsChecklist,
        documents: [],

        declaration: {
          parentSignatureName: formData.parentSignatureName || fatherNameFinal,
          applicantSignatureName: formData.applicantSignatureName || formData.studentName,
          date: formData.declarationDate || new Date().toISOString().slice(0, 10),
          isAgreed: true
        }
      };

      if (onSubmit) {
        await onSubmit(payload);
      }
      onClose();
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Error submitting student form');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (isGeneratingPDF) return;
    setIsGeneratingPDF(true);
    const filename = `Student_Admission_Form_${formData.studentName ? formData.studentName.replace(/\s+/g, '_') : 'SPS'}.pdf`;
    const payload = {
      ...formData,
      className: currentClassName,
      sectionName: selectedSection?.name,
      schoolName: activeSchool?.name || 'Supreme Public School',
      schoolAddress: activeSchool?.address,
      schoolContact: activeSchool?.contactNumber,
      schoolEmail: activeSchool?.email,
      schoolWebsite: activeSchool?.website || 'Supremepublicschool.online'
    };

    const prevMode = viewMode;
    try {
      if (viewMode !== 'print') {
        setViewMode('print');
        await new Promise((r) => setTimeout(r, 260));
      }
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      await downloadElementAsPDF('student-admission-form-printable', filename, payload);
    } catch (err) {
      console.error('PDF generation error:', err);
    } finally {
      if (prevMode !== 'print') {
        setViewMode(prevMode);
      }
      setIsGeneratingPDF(false);
    }
  };

  const handlePrint = () => {
    if (viewMode !== 'print') {
      setViewMode('print');
      setTimeout(() => {
        printDocument({
          targetId: 'student-admission-form-printable',
          documentTitle: `Student_Admission_Form_${formData.studentName ? formData.studentName.replace(/\s+/g, '_') : 'SPS'}`,
          pageSize: 'A4',
          orientation: 'portrait'
        });
      }, 150);
    } else {
      printDocument({
        targetId: 'student-admission-form-printable',
        documentTitle: `Student_Admission_Form_${formData.studentName ? formData.studentName.replace(/\s+/g, '_') : 'SPS'}`,
        pageSize: 'A4',
        orientation: 'portrait'
      });
    }
  };

  const hasStudentData = Boolean(
    formData.studentName?.trim() ||
    formData.fatherName?.trim() ||
    (initialData && (
      (initialData as any).name ||
      (initialData as any).studentName ||
      (initialData as any).id
    ))
  );

  const selectedClass = classes.find(
    c =>
      (formData.appliedClassId && (c.id === formData.appliedClassId || c.name.toLowerCase() === formData.appliedClassId.toLowerCase())) ||
      ((initialData as any)?.classId && (c.id === (initialData as any)?.classId || c.name.toLowerCase() === (initialData as any)?.classId?.toLowerCase())) ||
      ((initialData as any)?.className && c.name.toLowerCase() === (initialData as any)?.className?.toLowerCase()) ||
      ((initialData as any)?.class && c.name.toLowerCase() === (initialData as any)?.class?.toLowerCase())
  );

  const selectedSection = sections.find(
    s =>
      s.id === (initialData as any)?.sectionId ||
      (selectedClass?.id && s.classId === selectedClass.id) ||
      (formData.appliedClassId && s.classId === formData.appliedClassId)
  );

  const currentClassName =
    selectedClass?.name ||
    (initialData as any)?.className ||
    (initialData as any)?.class ||
    (initialData as any)?.portalCredentials?.className ||
    classes.find(c => c.id === (initialData as any)?.classId)?.name ||
    (formData.appliedClassId && !formData.appliedClassId.startsWith('cls_') && !formData.appliedClassId.startsWith('class_') ? formData.appliedClassId : '') ||
    '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md overflow-y-auto print:p-0 print:bg-white print:static">
      <div className="relative w-full max-w-5xl bg-slate-900 border border-white/15 rounded-3xl shadow-2xl overflow-hidden flex flex-col my-auto max-h-[94vh] print:max-h-none print:border-none print:shadow-none print:bg-white print:rounded-none">
        
        {/* Modal Top Bar (Hidden during print) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-b border-white/10 bg-slate-950/80 print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <span>{title}</span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  7-Section Comprehensive
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Supreme Public School • Feroz Kay Nagra, Pasrur
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* View Mode Switcher */}
            <div className="flex items-center gap-1 bg-black/50 p-1 rounded-xl border border-white/10">
              <button
                type="button"
                onClick={() => setViewMode('all')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  viewMode === 'all'
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
                title="View and fill all 7 sections together in one complete scrollable page"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Full Form (All Sections)</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('tabs')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  viewMode === 'tabs'
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
                title="Step-by-step guided tabs"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Tabs</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('print')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  viewMode === 'print'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
                title="Official A4 Printable document format"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / A4 View</span>
              </button>
            </div>

            <button
              id="download-student-admission-pdf-button"
              type="button"
              disabled={isGeneratingPDF}
              onClick={handleDownloadPDF}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold shadow-md transition-all border border-blue-400/30 cursor-pointer ${
                isGeneratingPDF ? 'bg-blue-700 text-blue-200 cursor-wait' : 'bg-blue-600 hover:bg-blue-500 text-white'
              }`}
              title="Download High-Resolution Official Multi-Page PDF"
            >
              {isGeneratingPDF ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>PDF</span>
                </>
              )}
            </button>

            <button
              onClick={onClose}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-md"
              title="Close Form"
            >
              <X className="w-4 h-4 text-rose-400" />
              <span>Close</span>
            </button>
          </div>
        </div>

        {/* ========================================================= */}
        {/* 1. PRINT / OFFICIAL DOCUMENT VIEW (Single A4 Page Fit)    */}
        {/* ========================================================= */}
        {isPrintView && (
          <PrintableDocument
            id="student-admission-form-printable"
            pageSize="A4"
            orientation="portrait"
            className="p-3 max-w-[794px] w-full mx-auto overflow-y-auto bg-white text-slate-900 print:p-0 print:overflow-visible font-sans leading-tight shadow-xl border border-slate-300"
            style={{ backgroundColor: '#ffffff', color: '#0f172a' }}
          >
            {/* Outer Decorative Official Border */}
            <div className="border-[2px] border-emerald-950 p-2.5 rounded bg-white relative">
              <div className="border border-emerald-900/35 p-2 rounded-xs bg-white relative">
                


                {/* Supreme Public School Official Letterhead */}
                <div className="border-b-2 border-emerald-900/90 pb-2 mb-1.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded border border-emerald-900/60 p-0.5 bg-white shadow-xs flex items-center justify-center shrink-0">
                      <img
                        src={activeSchool?.logo || '/logo.jpg'}
                        alt="School Logo"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div>
                      <h1 className="text-[17px] font-black uppercase text-emerald-950 tracking-tight leading-none" style={{ color: '#064e3b' }}>
                        {activeSchool?.name || 'SUPREME PUBLIC SCHOOL'}
                      </h1>
                      <p className="text-[8.5px] font-bold uppercase tracking-wider text-emerald-800 mt-0.5">
                        Govt. Recognized & Registered Secondary Institution (PEIMA / BISE Registered)
                      </p>
                      <p className="text-[8px] font-medium text-slate-700 mt-0.5">
                        {activeSchool?.address || 'Feroz Kay Nagra, Tehsil Pasrur, District Sialkot, Punjab, Pakistan'}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 text-[7.5px] text-slate-600 mt-0.5 font-medium">
                        <span><strong>Tel:</strong> {activeSchool?.contactNumber || '0347-1718129'}</span>
                        <span className="text-slate-300">•</span>
                        <span><strong>Email:</strong> {activeSchool?.email || 'sps.ferozkaynagra@gmail.com'}</span>
                        <span className="text-slate-300">•</span>
                        <span><strong>Web:</strong> {activeSchool?.website || 'Supremepublicschool.online'}</span>
                        <span className="text-slate-300">•</span>
                        <span className="font-bold text-emerald-900 bg-emerald-50 px-1 py-0.2 rounded border border-emerald-200">
                          Reg #: {activeSchool?.regNumber || 'SPS-REG-2018-7821'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Passport Photo Box */}
                  <div
                    className="w-20 h-24 border-2 border-dashed border-emerald-900/80 rounded bg-slate-50 relative flex flex-col items-center justify-center text-center p-0.5 shrink-0 overflow-hidden shadow-xs"
                    style={{ backgroundColor: '#f8fafc' }}
                  >
                    {formData.profilePicture ? (
                      <img
                        src={formData.profilePicture}
                        alt="Student"
                        className="w-full h-full object-cover rounded"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center p-0.5">
                        <User className="w-5 h-5 text-emerald-800/60 mb-0.5" />
                        <span className="text-[7.5px] font-bold uppercase tracking-wider text-slate-800 leading-tight">Affix Photo</span>
                        <span className="text-[6.5px] text-slate-500 mt-0.5">1.5 × 1.5 in</span>
                        <span className="text-[6.5px] text-emerald-800 font-bold mt-0.5 font-arabic">تصویر چسپاں کریں</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Official Ribbon Banner */}
                <div
                  className="bg-emerald-950 text-white py-1 px-3 rounded flex items-center justify-between text-[9.5px] font-bold uppercase tracking-wider mb-1.5 shadow-xs"
                  style={{ backgroundColor: '#064e3b', color: '#ffffff' }}
                >
                  <span className="flex items-center gap-1.5">
                    <span>Student Admission Application Form</span>
                    <span className="font-normal text-[8.5px] text-emerald-200 font-arabic">(درخواست برائے داخلہ فارم)</span>
                  </span>
                  <span className="text-[8.5px] font-mono font-medium tracking-normal text-emerald-100 flex items-center gap-3">
                    <span>Academic Session: <strong className="text-white font-bold">2025–2026</strong></span>
                    <span>Form #: <strong className="text-white bg-emerald-800 px-1.5 py-0.2 rounded font-bold">{formData.applicationNumber || (formData.studentName ? 'ADM-2025' : 'NEW-2025')}</strong></span>
                  </span>
                </div>

                {/* Form Sections */}
                <div className="space-y-1.5 text-[8.5px]">
                  
                  {/* SECTION 1: Student Particulars */}
                  <div className="border border-slate-300 rounded overflow-hidden shadow-2xs">
                    <div className="bg-slate-100 px-2 py-0.5 font-bold text-slate-800 border-b border-slate-300 flex items-center justify-between text-[9px] border-l-4 border-l-emerald-800" style={{ backgroundColor: '#f1f5f9' }}>
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3 text-emerald-800" />
                        <span>1. Candidate Personal Particulars (معلوماتِ طالب علم)</span>
                      </span>
                      <span className="text-[8px] text-slate-500 font-normal">Section A</span>
                    </div>
                    <div className="grid grid-cols-4 gap-px bg-slate-200 p-px">
                      <div className="bg-white p-1 col-span-2">
                        <span className="text-[7px] font-bold text-slate-500 uppercase block">Full Name of Student (طالب علم کا مکمل نام)</span>
                        <span className="font-black text-slate-900 text-[10px] leading-tight block truncate">{formData.studentName || '________________________________________'}</span>
                      </div>
                      <div className="bg-white p-1">
                        <span className="text-[7px] font-bold text-slate-500 uppercase block">Date of Birth (تاریخِ پیدائش)</span>
                        <span className="font-semibold text-slate-900 leading-tight block">{formData.dob || '___ / ___ / ______'}</span>
                      </div>
                      <div className="bg-white p-1">
                        <span className="text-[7px] font-bold text-slate-500 uppercase block">Gender (جنس)</span>
                        <span className="font-semibold text-slate-900 leading-tight block">
                          {formData.gender ? (formData.gender === 'Male' ? 'Male (مرد) [✓]' : 'Female (عورت) [✓]') : 'Male [  ]  Female [  ]'}
                        </span>
                      </div>
                      <div className="bg-white p-1 col-span-2">
                        <span className="text-[7px] font-bold text-slate-500 uppercase block">Student B-Form / CNIC (ب فارم نمبر)</span>
                        <span className="font-mono font-bold text-slate-900 text-[10px] tracking-wider block">{formData.cnicBForm || '_____-________-_'}</span>
                      </div>
                      <div className="bg-white p-1">
                        <span className="text-[7px] font-bold text-slate-500 uppercase block">Religion & Nationality (مذہب و قومیت)</span>
                        <span className="font-semibold text-slate-900 leading-tight block">
                          {hasStudentData ? `${formData.religion || 'Islam'} / ${formData.nationality || 'Pakistani'}` : '________________ / ________________'}
                        </span>
                      </div>
                      <div className="bg-white p-1 flex items-center justify-between">
                        <div>
                          <span className="text-[7px] font-bold text-slate-500 uppercase block">Blood Group</span>
                          <span className="font-bold text-rose-700 text-[9.5px]">{formData.bloodGroup || (hasStudentData ? '____' : '_____')}</span>
                        </div>
                        {formData.bloodGroup && (
                          <span className="px-1.5 py-0.2 rounded bg-rose-50 text-rose-700 font-bold border border-rose-200 text-[7.5px]">
                            {formData.bloodGroup}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* SECTION 2: Residential & Contact Information */}
                  <div className="border border-slate-300 rounded overflow-hidden shadow-2xs">
                    <div className="bg-slate-100 px-2 py-0.5 font-bold text-slate-800 border-b border-slate-300 flex items-center justify-between text-[9px] border-l-4 border-l-emerald-800" style={{ backgroundColor: '#f1f5f9' }}>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-emerald-800" />
                        <span>2. Residential & Contact Information (رہائش و رابطہ)</span>
                      </span>
                      <span className="text-[8px] text-slate-500 font-normal">Section B</span>
                    </div>
                    <div className="grid grid-cols-4 gap-px bg-slate-200 p-px">
                      <div className="bg-white p-1 col-span-2">
                        <span className="text-[7px] font-bold text-slate-500 uppercase block">Permanent Residential Address (مستقل رہائشی پتہ)</span>
                        <span className="font-medium text-slate-800 block truncate">{formData.permanentAddress || '____________________________________________________'}</span>
                      </div>
                      <div className="bg-white p-1 col-span-2">
                        <span className="text-[7px] font-bold text-slate-500 uppercase block">Present Postal Address (موجودہ پتہ)</span>
                        <span className="font-medium text-slate-800 block truncate">{formData.currentAddress || formData.permanentAddress || '____________________________________________________'}</span>
                      </div>
                      <div className="bg-white p-1">
                        <span className="text-[7px] font-bold text-slate-500 uppercase block">Tehsil / District (تحصیل و ضلع)</span>
                        <span className="font-semibold text-slate-900">{hasStudentData ? 'Pasrur, Sialkot' : '________________________'}</span>
                      </div>
                      <div className="bg-white p-1">
                        <span className="text-[7px] font-bold text-slate-500 uppercase block">Primary Contact # (فون نمبر)</span>
                        <span className="font-mono font-bold text-slate-900">{formData.phone || formData.fatherPhone || (hasStudentData ? '+92 3__ _________' : '____________________')}</span>
                      </div>
                      <div className="bg-white p-1 col-span-2">
                        <span className="text-[7px] font-bold text-slate-500 uppercase block">WhatsApp / Alternate Phone (واٹس ایپ نمبر)</span>
                        <span className="font-mono font-bold text-slate-900">{formData.fatherPhone || formData.phone || (hasStudentData ? '+92 3__ _________' : '____________________')}</span>
                      </div>
                    </div>
                  </div>

                  {/* SECTION 3: Academic Record & Admission Target */}
                  <div className="border border-slate-300 rounded overflow-hidden shadow-2xs">
                    <div className="bg-slate-100 px-2 py-0.5 font-bold text-slate-800 border-b border-slate-300 flex items-center justify-between text-[9px] border-l-4 border-l-emerald-800" style={{ backgroundColor: '#f1f5f9' }}>
                      <span className="flex items-center gap-1">
                        <BookOpen className="w-3 h-3 text-emerald-800" />
                        <span>3. Academic Record & Admission Target (تعلیمی کوائف و داخلہ کلاس)</span>
                      </span>
                      <span className="text-[8px] text-slate-500 font-normal">Section C</span>
                    </div>
                    <div className="grid grid-cols-4 gap-px bg-slate-200 p-px">
                      <div className="bg-white p-1">
                        <span className="text-[7px] font-bold text-slate-500 uppercase block">Admission In Class (داخلہ کلاس)</span>
                        <span className="font-black text-emerald-950 text-[10px] block border border-emerald-300 bg-emerald-50/80 px-2 py-0.5 mt-0.5 rounded text-center tracking-wide min-h-[20px]">
                          {currentClassName || (hasStudentData ? '\u00A0' : '__________________')}
                        </span>
                      </div>
                      <div className="bg-white p-1">
                        <span className="text-[7px] font-bold text-slate-500 uppercase block">Target Section (سیکشن)</span>
                        <span className="font-bold text-slate-900 block mt-0.5">
                          {selectedSection?.name || (initialData as any)?.sectionName || (initialData as any)?.section || (hasStudentData ? 'Section A' : '_____')}
                        </span>
                      </div>
                      <div className="bg-white p-1">
                        <span className="text-[7px] font-bold text-slate-500 uppercase block">Previous School Attended (سابقہ سکول)</span>
                        <span className="font-semibold text-slate-800 truncate block mt-0.5">
                          {formData.previousSchool ? formData.previousSchool : (hasStudentData ? 'None / Fresh Admission' : '____________________________________')}
                        </span>
                      </div>
                      <div className="bg-white p-1">
                        <span className="text-[7px] font-bold text-slate-500 uppercase block">Last Class & Marks % (سابقہ جماعت)</span>
                        <span className="font-bold text-slate-900 block mt-0.5">
                          {formData.previousClassCompleted
                            ? `${formData.previousClassCompleted} (${formData.previousMarksPercent ? `${formData.previousMarksPercent}%` : 'Passed'})`
                            : (hasStudentData ? 'Fresh Admission' : '________________________')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* SECTION 4: Parent & Guardian Details */}
                  <div className="border border-slate-300 rounded overflow-hidden shadow-2xs">
                    <div className="bg-slate-100 px-2 py-0.5 font-bold text-slate-800 border-b border-slate-300 flex items-center justify-between text-[9px] border-l-4 border-l-emerald-800" style={{ backgroundColor: '#f1f5f9' }}>
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3 text-emerald-800" />
                        <span>4. Parents & Guardian Particulars (کوائف والدین اور سرپرست)</span>
                      </span>
                      <span className="text-[8px] text-slate-500 font-normal">Section D</span>
                    </div>
                    <div className="grid grid-cols-3 gap-px bg-slate-200 p-px">
                      <div className="bg-white p-1">
                        <span className="text-[7px] font-bold text-slate-500 uppercase block">Father's Name (نام والد محترم)</span>
                        <span className="font-bold text-slate-900 text-[9.5px] block truncate">{formData.fatherName || '________________________'}</span>
                      </div>
                      <div className="bg-white p-1">
                        <span className="text-[7px] font-bold text-slate-500 uppercase block">Father Occupation / Profession (پیشہ)</span>
                        <span className="font-medium text-slate-800 block truncate">{formData.fatherOccupation || '________________________'}</span>
                      </div>
                      <div className="bg-white p-1">
                        <span className="text-[7px] font-bold text-slate-500 uppercase block">Father WhatsApp / Mobile (موبائل نمبر)</span>
                        <span className="font-mono font-bold text-slate-900 block truncate">{formData.fatherPhone || formData.phone || (hasStudentData ? '+92 3__ _________' : '____________________')}</span>
                      </div>

                      <div className="bg-white p-1">
                        <span className="text-[7px] font-bold text-slate-500 uppercase block">Mother's Name (نام والدہ محترمہ)</span>
                        <span className="font-semibold text-slate-900 block truncate">{formData.motherName || '________________________'}</span>
                      </div>
                      <div className="bg-white p-1">
                        <span className="text-[7px] font-bold text-slate-500 uppercase block">Mother Occupation / Mobile</span>
                        <span className="font-medium text-slate-800 block truncate">
                          {formData.motherPhone || formData.motherOccupation || (hasStudentData ? 'Housewife' : '________________________')}
                        </span>
                      </div>
                      <div className="bg-white p-1">
                        <span className="text-[7px] font-bold text-slate-500 uppercase block">Monthly Family Income / Guardian</span>
                        <span className="font-medium text-slate-800 block truncate">
                          {formData.guardianName
                            ? `${formData.guardianName} (${formData.guardianRelation || 'Guardian'})`
                            : (hasStudentData ? 'Confidential / As declared' : '________________________')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* SECTION 5: Emergency Contact & Health Record */}
                  <div className="border border-slate-300 rounded overflow-hidden shadow-2xs">
                    <div className="bg-slate-100 px-2 py-0.5 font-bold text-slate-800 border-b border-slate-300 flex items-center justify-between text-[9px] border-l-4 border-l-emerald-800" style={{ backgroundColor: '#f1f5f9' }}>
                      <span className="flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3 text-emerald-800" />
                        <span>5. Emergency Contact & Health Record (ہنگامی رابطہ و طبی کوائف)</span>
                      </span>
                      <span className="text-[8px] text-slate-500 font-normal">Section E</span>
                    </div>
                    <div className="grid grid-cols-3 gap-px bg-slate-200 p-px">
                      <div className="bg-white p-1">
                        <span className="text-[7px] font-bold text-slate-500 uppercase block">Emergency Contact Person (ہنگامی رابطہ شخص)</span>
                        <span className="font-semibold text-slate-900 block truncate">
                          {formData.emergencyName || (hasStudentData ? (formData.fatherName || 'Father / Guardian') : '________________________')}
                        </span>
                      </div>
                      <div className="bg-white p-1">
                        <span className="text-[7px] font-bold text-slate-500 uppercase block">Relationship (رشتہ)</span>
                        <span className="font-semibold text-slate-900 block truncate">
                          {formData.emergencyRelation || (hasStudentData ? (formData.fatherName ? 'Father' : 'Parent') : '____________')}
                        </span>
                      </div>
                      <div className="bg-white p-1">
                        <span className="text-[7px] font-bold text-slate-500 uppercase block">Emergency Telephone # (ہنگامی فون نمبر)</span>
                        <span className="font-mono font-bold text-rose-700 block truncate">
                          {formData.emergencyPhone || formData.fatherPhone || formData.phone || (hasStudentData ? '+92 3__ _________' : '____________________')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* SECTION 6: Attached Documents Checklist */}
                  <div className="border border-slate-300 rounded overflow-hidden shadow-2xs">
                    <div className="bg-slate-100 px-2 py-0.5 font-bold text-slate-800 border-b border-slate-300 flex items-center justify-between text-[9px] border-l-4 border-l-emerald-800" style={{ backgroundColor: '#f1f5f9' }}>
                      <span className="flex items-center gap-1">
                        <FileCheck className="w-3 h-3 text-emerald-800" />
                        <span>6. Mandatory Documents Checklist (منسلک ضروری دستاویزات)</span>
                      </span>
                      <span className="text-[8px] text-slate-500 font-normal">Section F</span>
                    </div>
                    <div className="grid grid-cols-6 gap-1 p-1 bg-emerald-50/30 text-[7.5px]" style={{ backgroundColor: '#f0fdf4' }}>
                      <div className="flex items-center gap-1 bg-white p-0.5 rounded border border-emerald-100">
                        {formData.documentsChecklist.studentBForm ? <CheckSquare className="w-2.5 h-2.5 text-emerald-700 shrink-0" /> : <Square className="w-2.5 h-2.5 text-slate-400 shrink-0" />}
                        <span className="font-medium text-slate-800 truncate">Nadra B-Form</span>
                      </div>
                      <div className="flex items-center gap-1 bg-white p-0.5 rounded border border-emerald-100">
                        {formData.documentsChecklist.birthCertificate ? <CheckSquare className="w-2.5 h-2.5 text-emerald-700 shrink-0" /> : <Square className="w-2.5 h-2.5 text-slate-400 shrink-0" />}
                        <span className="font-medium text-slate-800 truncate">Birth Certificate</span>
                      </div>
                      <div className="flex items-center gap-1 bg-white p-0.5 rounded border border-emerald-100">
                        {formData.documentsChecklist.photographs ? <CheckSquare className="w-2.5 h-2.5 text-emerald-700 shrink-0" /> : <Square className="w-2.5 h-2.5 text-slate-400 shrink-0" />}
                        <span className="font-medium text-slate-800 truncate">4x Photographs</span>
                      </div>
                      <div className="flex items-center gap-1 bg-white p-0.5 rounded border border-emerald-100">
                        {formData.documentsChecklist.parentCnic ? <CheckSquare className="w-2.5 h-2.5 text-emerald-700 shrink-0" /> : <Square className="w-2.5 h-2.5 text-slate-400 shrink-0" />}
                        <span className="font-medium text-slate-800 truncate">Father CNIC</span>
                      </div>
                      <div className="flex items-center gap-1 bg-white p-0.5 rounded border border-emerald-100">
                        {formData.documentsChecklist.reportCard ? <CheckSquare className="w-2.5 h-2.5 text-emerald-700 shrink-0" /> : <Square className="w-2.5 h-2.5 text-slate-400 shrink-0" />}
                        <span className="font-medium text-slate-800 truncate">Result Card</span>
                      </div>
                      <div className="flex items-center gap-1 bg-white p-0.5 rounded border border-emerald-100">
                        {formData.documentsChecklist.leavingCertificate ? <CheckSquare className="w-2.5 h-2.5 text-emerald-700 shrink-0" /> : <Square className="w-2.5 h-2.5 text-slate-400 shrink-0" />}
                        <span className="font-medium text-slate-800 truncate">Leaving Cert</span>
                      </div>
                    </div>
                  </div>

                  {/* SECTION 7: Declaration & Signatures */}
                  <div className="border border-slate-300 rounded bg-white p-1.5 shadow-2xs">
                    <div className="font-bold text-slate-900 text-[9px] mb-0.5 flex items-center justify-between border-b border-slate-200 pb-0.5">
                      <span className="flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3 text-emerald-800" />
                        <span>7. Solemn Declaration & Undertaking (اقرار نامہ و دستخط والدین و امیدوار)</span>
                      </span>
                      <span className="text-[8px] text-slate-500 font-normal">Section G</span>
                    </div>
                    <p className="text-[7.5px] text-slate-600 leading-tight italic mb-1">
                      "I solemnly declare that all particulars stated in this admission application are correct and true to the best of my knowledge. I promise to abide by all the rules, discipline, uniform standards, and fee policies of Supreme Public School, Feroz Kay Nagra, Pasrur."
                    </p>

                    <div className="grid grid-cols-3 gap-4 pt-1 border-t border-slate-200 text-center">
                      <div>
                        <div className="h-5 border-b border-slate-700 flex items-end justify-center pb-0.5 text-[10px] font-script font-bold text-slate-900">
                          {formData.parentSignatureName || ''}
                        </div>
                        <span className="text-[7.5px] font-bold text-slate-800 uppercase block mt-0.5">Signature of Parent / Guardian</span>
                        <span className="text-[7px] text-slate-500 block font-arabic">(دستخط والد / سرپرست)</span>
                      </div>
                      <div>
                        <div className="h-5 border-b border-slate-700 flex items-end justify-center pb-0.5 text-[8.5px] font-mono font-semibold text-slate-800">
                          {formData.declarationDate ? formData.declarationDate : (hasStudentData ? new Date().toISOString().slice(0, 10) : '\u00A0')}
                        </div>
                        <span className="text-[7.5px] font-bold text-slate-800 uppercase block mt-0.5">Date of Application</span>
                        <span className="text-[7px] text-slate-500 block font-arabic">(تاریخِ درخواست)</span>
                      </div>
                      <div>
                        <div className="h-5 border-b border-slate-700 flex items-end justify-center pb-0.5 text-[10px] font-script font-bold text-slate-900">
                          {formData.applicantSignatureName || ''}
                        </div>
                        <span className="text-[7.5px] font-bold text-slate-800 uppercase block mt-0.5">Signature of Student / Applicant</span>
                        <span className="text-[7px] text-slate-500 block font-arabic">(دستخط طالب علم / امیدوار)</span>
                      </div>
                    </div>

                    {/* Section 8: Office Use Only & Portal Pass Box */}
                    <div className="mt-1.5 pt-1 border-t-2 border-dashed border-slate-300 grid grid-cols-2 gap-2 text-[8px]">
                      <div className="border border-slate-300 p-1 rounded bg-slate-50 flex items-center justify-between" style={{ backgroundColor: '#f8fafc' }}>
                        <div className="space-y-0.5">
                          <span className="font-bold text-slate-900 block text-[8px] uppercase text-emerald-950">FOR ADMISSION DESK / OFFICE ONLY (دفتری استعمال):</span>
                          <div className="text-slate-700 text-[7.5px]">
                            Class Granted: <strong>{currentClassName || '______________'}</strong> | Section: <strong>{selectedSection?.name || (initialData as any)?.sectionName || (initialData as any)?.section || (hasStudentData ? 'A' : '_____')}</strong>
                          </div>
                          <div className="text-slate-700 text-[7.5px]">
                            Adm Date: <strong>{formData.declarationDate || (hasStudentData ? new Date().toISOString().slice(0, 10) : '____ / ____ / 20__')}</strong> | Fee Status: <strong>{hasStudentData ? 'Verified [✓]' : '[  ] Paid   [  ] Due'}</strong>
                          </div>
                        </div>
                        <div className="text-center pl-2 border-l border-slate-300">
                          <div className="w-14 border-b border-slate-500 mb-0.5 h-3"></div>
                          <span className="text-[7px] font-bold text-slate-800 block">Principal Seal</span>
                        </div>
                      </div>

                      <div className="p-1 bg-blue-50/90 border border-dashed border-blue-400 rounded text-slate-800" style={{ backgroundColor: '#eff6ff' }}>
                        <div className="flex items-center justify-between border-b border-blue-200 pb-0.5 mb-0.5">
                          <span className="font-bold text-[8px] text-blue-950 uppercase flex items-center gap-1">
                            <span>Student ERP Portal Access Slip (پورٹل سلپ)</span>
                          </span>
                          <span className="text-[6.5px] font-bold px-1 py-0.2 rounded bg-blue-200 text-blue-900">SPS ERP</span>
                        </div>
                        <div className="grid grid-cols-12 gap-1 text-[7.5px]">
                          <div className="col-span-3 bg-white p-0.5 rounded border border-blue-200">
                            <span className="text-slate-500 block text-[6px] uppercase font-bold leading-tight">Student ID:</span>
                            <span className="font-mono font-bold text-blue-900 truncate block mt-0.2 text-[7px]">
                              {formData.studentName ? `student_${formData.studentName.trim().split(' ')[0].toLowerCase().replace(/[^a-z0-9]/g, '')}` : '_______________'}
                            </span>
                          </div>
                          <div className="col-span-3 bg-white p-0.5 rounded border border-blue-200">
                            <span className="text-slate-500 block text-[6px] uppercase font-bold leading-tight">Initial Key:</span>
                            <span className="font-mono font-bold text-emerald-800 block mt-0.2 text-[7px]">{formData.studentName ? ((initialData as any)?.portalCredentials?.password || 'Sps@' + (Math.abs(formData.studentName.split('').reduce((acc: number, c: string) => acc + c.charCodeAt(0), 1000)) % 9000 + 1000)) : '_______________'}</span>
                          </div>
                          <div className="col-span-6 bg-white p-0.5 rounded border border-blue-200">
                            <span className="text-slate-500 block text-[6px] uppercase font-bold leading-tight">Web Portal:</span>
                            <span className="font-mono font-bold text-blue-700 block mt-0.2 text-[7px] whitespace-nowrap overflow-visible">
                              Supremepublicschool.online
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Developer Signature & Verification Line */}
                    <div className="mt-1.5 pt-1 border-t border-slate-200 flex items-center justify-between text-[7px] text-slate-500 font-medium">
                      <span>Official Document ID: {formData.studentName ? `ADM-${Math.abs(formData.studentName.length * 317 + 8200)}` : 'ADM-SPS-2025'}</span>
                      <span className="font-semibold text-slate-700">
                        Developed & Designed by <a href="https://muhammadzohaibshahzad.site" target="_blank" rel="noopener noreferrer" className="text-emerald-800 font-bold underline">Muhammad Zohaib Shahzad</a> (muhammadzohaibshahzad.site)
                      </span>
                    </div>

                  </div>

                </div>
              </div>
            </div>
          </PrintableDocument>
        )}

        {/* ========================================================= */}
        {/* 2. INTERACTIVE MULTI-STEP / FULL FORM ENTRY               */}
        {/* ========================================================= */}
        {!isPrintView && (
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-slate-900">
            
            {/* Step Navigator (Tabs for the 7 sections) */}
            <div className="px-6 py-2.5 bg-slate-950/40 border-b border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { id: 1, label: '1. Personal Details', icon: User },
                { id: 2, label: '2. Contact Info', icon: MapPin },
                { id: 3, label: '3. Academic Info', icon: BookOpen },
                { id: 4, label: '4. Parents / Guardian', icon: Users },
                { id: 5, label: '5. Emergency Contact', icon: AlertTriangle },
                { id: 6, label: '6. Documents Checklist', icon: FileCheck },
                { id: 7, label: '7. Declaration & Sign', icon: ShieldCheck }
              ].map((step) => {
                const Icon = step.icon;
                const isActive = activeTab === step.id;
                return (
                  <button
                    key={step.id}
                    onClick={() => setActiveTab(step.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                      isActive
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{step.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Form Content Area */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {/* SECTION 1: Personal Details */}
              {(viewMode === 'all' || activeTab === 1) && (
                <div id="form-section-1" className="space-y-4 animate-in fade-in duration-200 p-5 rounded-2xl bg-white/[0.02] border border-white/10">
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <User className="w-4 h-4 text-emerald-400" />
                        <span>1. Personal Details (ذاتی معلومات)</span>
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Candidate identity, B-Form verification, and demographic information
                      </p>
                    </div>
                    <span className="text-[11px] px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                      Section 1 of 7
                    </span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                    {/* Left 2 Cols: Text inputs */}
                    <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                          Full Name of Student <span className="text-red-400">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.studentName}
                          onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
                          placeholder="e.g. Ahmed Khan"
                          className="w-full px-3.5 py-2 text-xs bg-slate-950/60 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                          Date of Birth <span className="text-red-400">*</span>
                        </label>
                        <input
                          type="date"
                          required
                          value={formData.dob}
                          onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                          className="w-full px-3.5 py-2 text-xs bg-slate-950/60 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                          Gender <span className="text-red-400">*</span>
                        </label>
                        <select
                          value={formData.gender}
                          onChange={(e) => setFormData({ ...formData, gender: e.target.value as any })}
                          className="w-full px-3.5 py-2 text-xs bg-slate-950 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                        >
                          <option value="Male">Male (طالب علم)</option>
                          <option value="Female">Female (طالبہ)</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                          Nationality
                        </label>
                        <input
                          type="text"
                          value={formData.nationality}
                          onChange={(e) => setFormData({ ...formData, nationality: e.target.value })}
                          placeholder="Pakistani"
                          className="w-full px-3.5 py-2 text-xs bg-slate-950/60 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                          Religion (if applicable)
                        </label>
                        <input
                          type="text"
                          value={formData.religion}
                          onChange={(e) => setFormData({ ...formData, religion: e.target.value })}
                          placeholder="Islam"
                          className="w-full px-3.5 py-2 text-xs bg-slate-950/60 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                          Blood Group
                        </label>
                        <select
                          value={formData.bloodGroup}
                          onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                          className="w-full px-3.5 py-2 text-xs bg-slate-950 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                        >
                          <option value="A+">A+</option>
                          <option value="A-">A-</option>
                          <option value="B+">B+</option>
                          <option value="B-">B-</option>
                          <option value="AB+">AB+</option>
                          <option value="AB-">AB-</option>
                          <option value="O+">O+</option>
                          <option value="O-">O-</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                          Student B-Form / CNIC Number
                        </label>
                        <input
                          type="text"
                          value={formData.cnicBForm}
                          onChange={(e) => setFormData({ ...formData, cnicBForm: e.target.value })}
                          placeholder="34603-8271928-1"
                          className="w-full px-3.5 py-2 text-xs font-mono bg-slate-950/60 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                        />
                      </div>
                    </div>

                    {/* Right 1 Col: Student Photograph (Cloudinary Upload) */}
                    <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-col justify-between">
                      <div>
                        <span className="text-xs font-bold text-white block mb-1">
                          Student Photograph (تصویر)
                        </span>
                        <p className="text-[11px] text-slate-400 mb-3">
                          Upload official passport-size student picture to Cloudinary CDN
                        </p>
                      </div>

                      <CloudinaryUploader
                        label="Student Photo"
                        folder="supremepublicschool/students"
                        currentUrl={formData.profilePicture}
                        onUploadSuccess={(url) => setFormData(prev => ({ ...prev, profilePicture: url }))}
                        aspectRatio="square"
                        helperText="Blue background recommended. Stored on Cloudinary."
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 2: Contact Information */}
              {(viewMode === 'all' || activeTab === 2) && (
                <div id="form-section-2" className="space-y-4 animate-in fade-in duration-200 p-5 rounded-2xl bg-white/[0.02] border border-white/10">
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-blue-400" />
                        <span>2. Contact Information (رابطہ کی تفصیلات)</span>
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Addresses, guardian telephone lines, and digital communication
                      </p>
                    </div>
                    <span className="text-[11px] px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 font-bold">
                      Section 2 of 7
                    </span>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Permanent Address <span className="text-red-400">*</span>
                      </label>
                      <textarea
                        rows={2}
                        required
                        value={formData.permanentAddress}
                        onChange={(e) => setFormData({ ...formData, permanentAddress: e.target.value })}
                        placeholder="Village Feroz Kay Nagra, Tehsil Pasrur, District Sialkot"
                        className="w-full px-3.5 py-2 text-xs bg-slate-950/60 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-400"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Current Address (if different from permanent)
                      </label>
                      <textarea
                        rows={2}
                        value={formData.currentAddress}
                        onChange={(e) => setFormData({ ...formData, currentAddress: e.target.value })}
                        placeholder="Leave empty or same if living at permanent residence"
                        className="w-full px-3.5 py-2 text-xs bg-slate-950/60 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-400"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                          Phone Number (Primary) <span className="text-red-400">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          placeholder="03456868698"
                          className="w-full px-3.5 py-2 text-xs font-mono bg-slate-950/60 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-blue-400"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                          Email Address
                        </label>
                        <input
                          type="email"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          placeholder="parent@gmail.com"
                          className="w-full px-3.5 py-2 text-xs bg-slate-950/60 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-blue-400"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 3: Academic Information */}
              {(viewMode === 'all' || activeTab === 3) && (
                <div id="form-section-3" className="space-y-4 animate-in fade-in duration-200 p-5 rounded-2xl bg-white/[0.02] border border-white/10">
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-purple-400" />
                        <span>3. Academic Information (تعلیمی ریکارڈ)</span>
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Target class, previous school institution, grades, and marks scored
                      </p>
                    </div>
                    <span className="text-[11px] px-2.5 py-1 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 font-bold">
                      Section 3 of 7
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Class / Grade Applying For <span className="text-red-400">*</span>
                      </label>
                      <select
                        value={formData.appliedClassId}
                        onChange={(e) => setFormData({ ...formData, appliedClassId: e.target.value })}
                        className="w-full px-3.5 py-2 text-xs bg-slate-950 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-purple-400"
                      >
                        <option value="">-- Select Class (کلاس منتخب کریں) --</option>
                        {classes.map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Previous Class / Grade Completed
                      </label>
                      <input
                        type="text"
                        value={formData.previousClassCompleted}
                        onChange={(e) => setFormData({ ...formData, previousClassCompleted: e.target.value })}
                        placeholder="e.g. Class 8 / Middle"
                        className="w-full px-3.5 py-2 text-xs bg-slate-950/60 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-purple-400"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Previous School Name
                      </label>
                      <input
                        type="text"
                        value={formData.previousSchool}
                        onChange={(e) => setFormData({ ...formData, previousSchool: e.target.value })}
                        placeholder="e.g. Government High School Pasrur / Beaconhouse"
                        className="w-full px-3.5 py-2 text-xs bg-slate-950/60 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-purple-400"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Roll Number (previous, if any)
                      </label>
                      <input
                        type="text"
                        value={formData.previousRollNumber}
                        onChange={(e) => setFormData({ ...formData, previousRollNumber: e.target.value })}
                        placeholder="e.g. 14"
                        className="w-full px-3.5 py-2 text-xs font-mono bg-slate-950/60 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-purple-400"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Percentage / Grade in Last Exam
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          value={formData.previousMarksPercent}
                          onChange={(e) => setFormData({ ...formData, previousMarksPercent: parseFloat(e.target.value) || 0 })}
                          placeholder="88"
                          className="w-1/2 px-3.5 py-2 text-xs font-mono bg-slate-950/60 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-purple-400"
                        />
                        <input
                          type="text"
                          value={formData.previousGradeScore}
                          onChange={(e) => setFormData({ ...formData, previousGradeScore: e.target.value })}
                          placeholder="Grade A+"
                          className="w-1/2 px-3.5 py-2 text-xs font-bold bg-slate-950/60 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-purple-400"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 4: Parent / Guardian Details */}
              {(viewMode === 'all' || activeTab === 4) && (
                <div id="form-section-4" className="space-y-4 animate-in fade-in duration-200 p-5 rounded-2xl bg-white/[0.02] border border-white/10">
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Users className="w-4 h-4 text-emerald-400" />
                        <span>4. Parent / Guardian Details (والدین اور سرپرست)</span>
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Father, Mother, and optional local legal guardian contact details
                      </p>
                    </div>
                    <span className="text-[11px] px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                      Section 4 of 7
                    </span>
                  </div>

                  <div className="space-y-4">
                    {/* Father */}
                    <div className="p-4 rounded-2xl bg-slate-950/50 border border-white/10 space-y-3">
                      <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider block">
                        Father Details (والد کی تفصیلات)
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] text-slate-300 mb-1">Father's Name *</label>
                          <input
                            type="text"
                            required
                            value={formData.fatherName}
                            onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })}
                            placeholder="Muhammad Tariq Khan"
                            className="w-full px-3 py-1.5 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-300 mb-1">Occupation</label>
                          <input
                            type="text"
                            value={formData.fatherOccupation}
                            onChange={(e) => setFormData({ ...formData, fatherOccupation: e.target.value })}
                            placeholder="Business / Agriculture"
                            className="w-full px-3 py-1.5 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-300 mb-1">Contact Number</label>
                          <input
                            type="text"
                            value={formData.fatherPhone}
                            onChange={(e) => setFormData({ ...formData, fatherPhone: e.target.value })}
                            placeholder="03456868698"
                            className="w-full px-3 py-1.5 text-xs font-mono bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Mother */}
                    <div className="p-4 rounded-2xl bg-slate-950/50 border border-white/10 space-y-3">
                      <span className="text-xs font-bold text-pink-400 uppercase tracking-wider block">
                        Mother Details (والدہ کی تفصیلات)
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] text-slate-300 mb-1">Mother's Name</label>
                          <input
                            type="text"
                            value={formData.motherName}
                            onChange={(e) => setFormData({ ...formData, motherName: e.target.value })}
                            placeholder="Farzana Bibi"
                            className="w-full px-3 py-1.5 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-pink-400"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-300 mb-1">Occupation</label>
                          <input
                            type="text"
                            value={formData.motherOccupation}
                            onChange={(e) => setFormData({ ...formData, motherOccupation: e.target.value })}
                            placeholder="Housewife / Teacher"
                            className="w-full px-3 py-1.5 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-pink-400"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-300 mb-1">Contact Number</label>
                          <input
                            type="text"
                            value={formData.motherPhone}
                            onChange={(e) => setFormData({ ...formData, motherPhone: e.target.value })}
                            placeholder="03456868698"
                            className="w-full px-3 py-1.5 text-xs font-mono bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-pink-400"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Guardian (if applicable) */}
                    <div className="p-4 rounded-2xl bg-slate-950/50 border border-white/10 space-y-3">
                      <span className="text-xs font-bold text-amber-400 uppercase tracking-wider block">
                        Guardian Details (if applicable - سرپرست)
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] text-slate-300 mb-1">Guardian's Name</label>
                          <input
                            type="text"
                            value={formData.guardianName}
                            onChange={(e) => setFormData({ ...formData, guardianName: e.target.value })}
                            placeholder="Muhammad Tariq Khan"
                            className="w-full px-3 py-1.5 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-400"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-300 mb-1">Relationship</label>
                          <input
                            type="text"
                            value={formData.guardianRelation}
                            onChange={(e) => setFormData({ ...formData, guardianRelation: e.target.value })}
                            placeholder="Father / Uncle / Brother"
                            className="w-full px-3 py-1.5 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-400"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-300 mb-1">Contact Number</label>
                          <input
                            type="text"
                            value={formData.guardianPhone}
                            onChange={(e) => setFormData({ ...formData, guardianPhone: e.target.value })}
                            placeholder="03456868698"
                            className="w-full px-3 py-1.5 text-xs font-mono bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-400"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 5: Emergency Contact */}
              {(viewMode === 'all' || activeTab === 5) && (
                <div id="form-section-5" className="space-y-4 animate-in fade-in duration-200 p-5 rounded-2xl bg-white/[0.02] border border-white/10">
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-red-400" />
                        <span>5. Emergency Contact (ہنگامی رابطہ)</span>
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Person to contact immediately in case of medical or school emergency
                      </p>
                    </div>
                    <span className="text-[11px] px-2.5 py-1 rounded-full bg-red-500/20 text-red-300 border border-red-500/30 font-bold">
                      Section 5 of 7
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Emergency Contact Person Name <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.emergencyName}
                        onChange={(e) => setFormData({ ...formData, emergencyName: e.target.value })}
                        placeholder="e.g. Muhammad Tariq Khan"
                        className="w-full px-3.5 py-2 text-xs bg-slate-950/60 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-red-400"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Relationship with Student
                      </label>
                      <input
                        type="text"
                        value={formData.emergencyRelation}
                        onChange={(e) => setFormData({ ...formData, emergencyRelation: e.target.value })}
                        placeholder="Father / Uncle / Mother"
                        className="w-full px-3.5 py-2 text-xs bg-slate-950/60 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-red-400"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Emergency Phone Number <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.emergencyPhone}
                        onChange={(e) => setFormData({ ...formData, emergencyPhone: e.target.value })}
                        placeholder="03456868698"
                        className="w-full px-3.5 py-2 text-xs font-mono bg-slate-950/60 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-red-400"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 6: Documents Attached (checklist) */}
              {(viewMode === 'all' || activeTab === 6) && (
                <div id="form-section-6" className="space-y-4 animate-in fade-in duration-200 p-5 rounded-2xl bg-white/[0.02] border border-white/10">
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <FileCheck className="w-4 h-4 text-emerald-400" />
                        <span>6. Documents Attached (Checklist)</span>
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Verify and check mandatory documents submitted with physical application
                      </p>
                    </div>
                    <span className="text-[11px] px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                      Section 6 of 7
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      { key: 'birthCertificate', title: 'Birth Certificate (پیدائشی سرٹیفکیٹ)', desc: 'Official NADRA or Union Council birth registration copy' },
                      { key: 'leavingCertificate', title: 'School Leaving Certificate (SLC)', desc: 'Original clearance / character certificate from previous institution' },
                      { key: 'reportCard', title: 'Report Card / Marksheet', desc: 'Previous annual exam grade statement or BISE result card' },
                      { key: 'photographs', title: 'Passport-size Photographs', desc: '4 fresh blue background 1.5 x 1.5 in pictures' },
                      { key: 'studentBForm', title: 'Student B-Form / CNIC Copy', desc: 'Attested copy of candidate NADRA Bay-Form' },
                      { key: 'parentCnic', title: 'Parent / Guardian CNIC Copy', desc: 'Valid Computerized National Identity Card copy of Father/Mother' }
                    ].map((doc) => {
                      const isChecked = formData.documentsChecklist[doc.key as keyof AttachedDocumentsChecklist];
                      return (
                        <div
                          key={doc.key}
                          onClick={() => handleCheckboxToggle(doc.key as keyof AttachedDocumentsChecklist)}
                          className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 ${
                            isChecked
                              ? 'bg-emerald-500/10 border-emerald-500/30'
                              : 'bg-white/5 border-white/10 hover:border-white/20'
                          }`}
                        >
                          <div className={`mt-0.5 w-5 h-5 rounded-lg border flex items-center justify-center transition-colors ${
                            isChecked
                              ? 'bg-emerald-500 border-emerald-400 text-white'
                              : 'border-white/20 text-transparent'
                          }`}>
                            <CheckCircle className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <span className="text-xs font-bold text-white block">{doc.title}</span>
                            <span className="text-[11px] text-slate-400 mt-0.5 block">{doc.desc}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* SECTION 7: Declaration & Signature */}
              {(viewMode === 'all' || activeTab === 7) && (
                <div id="form-section-7" className="space-y-4 animate-in fade-in duration-200 p-5 rounded-2xl bg-white/[0.02] border border-white/10">
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        <span>7. Declaration & Signatures (اقرار نامہ اور تصدیق)</span>
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Legal acknowledgement of school bylaws, attendance rules, and fee terms
                      </p>
                    </div>
                    <span className="text-[11px] px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                      Section 7 of 7
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-slate-300 space-y-2">
                    <p className="italic leading-relaxed">
                      "I hereby solemnly declare that all particulars submitted in this admission form are true and authentic. I undertake to respect the code of conduct, academic policies, and fee schedule of <strong>Supreme Public School, Feroz Kay Nagra, Pasrur</strong>."
                    </p>
                    <label className="flex items-center gap-2 pt-2 cursor-pointer text-emerald-300 font-bold">
                      <input
                        type="checkbox"
                        checked={formData.isDeclarationAgreed}
                        onChange={(e) => setFormData({ ...formData, isDeclarationAgreed: e.target.checked })}
                        className="w-4 h-4 rounded text-emerald-500 focus:ring-emerald-400"
                      />
                      <span>I agree to the terms and declaration stated above</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Signature of Parent / Guardian (دستخط والد)
                      </label>
                      <input
                        type="text"
                        value={formData.parentSignatureName}
                        onChange={(e) => setFormData({ ...formData, parentSignatureName: e.target.value })}
                        placeholder="Leave blank for pen signature or enter name"
                        className="w-full px-3.5 py-2 text-xs bg-slate-950/60 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-400 font-serif italic placeholder:text-slate-500"
                      />
                      <span className="text-[10px] text-slate-400 mt-1 block">پرنٹ کے بعد والد ہاتھ سے دستخط کریں گے</span>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Date (تاریخ)
                      </label>
                      <input
                        type="date"
                        value={formData.declarationDate}
                        onChange={(e) => setFormData({ ...formData, declarationDate: e.target.value })}
                        className="w-full px-3.5 py-2 text-xs bg-slate-950/60 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Signature of Applicant (دستخط طالب علم)
                      </label>
                      <input
                        type="text"
                        value={formData.applicantSignatureName}
                        onChange={(e) => setFormData({ ...formData, applicantSignatureName: e.target.value })}
                        placeholder="Leave blank so applicant signs manually"
                        className="w-full px-3.5 py-2 text-xs bg-slate-950/60 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-400 font-serif italic placeholder:text-slate-500"
                      />
                      <span className="text-[10px] text-slate-400 mt-1 block">طالب علم فارم پر خود اپنے ہاتھ سے دستخط کرے گا</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Bottom Form Actions */}
              <div className="flex items-center justify-between pt-6 border-t border-white/10">
                <div className="flex items-center gap-2">
                  {activeTab > 1 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab(prev => prev - 1)}
                      className="px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl transition-all"
                    >
                      ← Previous Section
                    </button>
                  )}
                  {activeTab < 7 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab(prev => prev + 1)}
                      className="px-4 py-2 text-xs font-semibold text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-xl transition-all"
                    >
                      Next Section →
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-xs text-slate-400 hover:text-slate-200 hover:bg-white/5 rounded-xl transition-all"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center gap-1.5 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-xl shadow-emerald-600/30 transition-all disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    <span>{isSubmitting ? 'Saving Form...' : 'Submit 7-Section Application'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

      </div>
    </div>
  );
};
