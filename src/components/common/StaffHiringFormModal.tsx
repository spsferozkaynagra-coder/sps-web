import React, { useState, useEffect } from 'react';
import { downloadElementAsPDF } from '../../utils/pdfExport';
import { printDocument } from '../../utils/printDocument';
import { PrintableDocument } from './PrintableDocument';
import { PrintButton } from './PrintButton';
import {
  UserCheck,
  Briefcase,
  FileText,
  User,
  GraduationCap,
  Award,
  Calendar,
  DollarSign,
  Printer,
  Download,
  X,
  Plus,
  Trash2,
  CheckSquare,
  Square,
  CheckCircle2,
  Building2,
  Clock,
  ShieldCheck,
  Upload,
  Sparkles
} from 'lucide-react';
import confetti from 'canvas-confetti';

export interface QualificationEntry {
  level: string;
  degree?: string;
  institute: string;
  passingYear: string;
  marksGrade: string;
}

export interface EmploymentHistoryEntry {
  organization: string;
  designation: string;
  fromDate: string;
  toDate: string;
  reasonForLeaving: string;
}

export interface StaffHiringData {
  id?: string;
  staffCode?: string;
  // 1. Personal Information
  fullName: string;
  fatherName: string;
  gender: 'Male' | 'Female' | 'Other' | '';
  dob: string;
  cnic: string;
  mobileNumber: string;
  whatsappNumber: string;
  email: string;
  profilePicture: string;
  currentAddress: string;
  permanentAddress: string;

  // 2. Job Information
  positionTitle: string;
  department: string;
  employmentType: 'Full Time' | 'Part Time' | 'Contract' | 'Temporary' | '';
  previousOrganization: string;
  previousDesignation: string;
  totalExperienceYears: number | string;
  expectedSalary: number | string;
  availableFromDate: string;

  // 3. Education & Skills
  qualifications: QualificationEntry[];
  skillsChecklist: {
    computerSkills: boolean;
    msOffice: boolean;
    accountingSoftware: boolean;
    drivingLicense: boolean;
    otherSkillsText: string;
  };

  // 4. Previous Employment
  employmentHistory: EmploymentHistoryEntry[];

  // 5. Documents Attached
  documentsChecklist: {
    cnicCopy: boolean;
    educationalCertificates: boolean;
    experienceCertificate: boolean;
    cvResume: boolean;
    drivingLicenseCopy: boolean;
    otherDocuments: boolean;
  };

  // 6. Interview Evaluation
  interviewDate: string;
  interviewedBy: string;
  interviewScore: string;
  interviewRemarks: string;
  referenceSource: 'Walk-in' | 'Website' | 'Google' | 'Facebook' | 'Employee Reference' | 'Other' | '';

  // 7. Hiring Decision
  applicationStatus: 'Applied' | 'Shortlisted' | 'Interview' | 'Selected' | 'Rejected' | 'On Hold';
  finalDecision: 'Hire' | 'Reject' | 'Hold' | '';
  joiningDate: string;

  // 8. Salary & Employment Terms
  basicSalary: number | string;
  allowances: number | string;
  probationPeriod: string;
  contractStartDate: string;
  contractEndDate: string;
  workingHours: string;
  salaryPaymentMethod: 'Bank Transfer' | 'Cash' | 'Cheque' | '';
  remarks: string;
}

interface StaffHiringFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: StaffHiringData, scheduleInterview?: boolean) => Promise<void>;
  initialData?: Partial<StaffHiringData> | null;
  mode?: 'create' | 'edit' | 'view_print';
}

const defaultQualifications: QualificationEntry[] = [
  { level: 'Matric', degree: 'Science / Arts', institute: '', passingYear: '', marksGrade: '' },
  { level: 'Intermediate', degree: 'F.A / F.Sc / I.Com', institute: '', passingYear: '', marksGrade: '' },
  { level: 'Graduation', degree: 'B.A / B.Sc / B.Com / BS', institute: '', passingYear: '', marksGrade: '' },
  { level: 'Other', degree: 'Diploma / Certificate', institute: '', passingYear: '', marksGrade: '' }
];

export const StaffHiringFormModal: React.FC<StaffHiringFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  mode = 'create'
}) => {
  const [activeTab, setActiveTab] = useState<number>(1);
  const [isPrintView, setIsPrintView] = useState<boolean>(mode === 'view_print');
  const [saving, setSaving] = useState<boolean>(false);

  const [formData, setFormData] = useState<StaffHiringData>({
    fullName: '',
    fatherName: '',
    gender: 'Male',
    dob: '',
    cnic: '',
    mobileNumber: '',
    whatsappNumber: '',
    email: '',
    profilePicture: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    currentAddress: '',
    permanentAddress: '',

    positionTitle: 'Accountant',
    department: 'Accounts',
    employmentType: 'Full Time',
    previousOrganization: '',
    previousDesignation: '',
    totalExperienceYears: '',
    expectedSalary: '',
    availableFromDate: '',

    qualifications: defaultQualifications,
    skillsChecklist: {
      computerSkills: true,
      msOffice: true,
      accountingSoftware: false,
      drivingLicense: false,
      otherSkillsText: ''
    },

    employmentHistory: [
      { organization: '', designation: '', fromDate: '', toDate: '', reasonForLeaving: '' }
    ],

    documentsChecklist: {
      cnicCopy: false,
      educationalCertificates: false,
      experienceCertificate: false,
      cvResume: false,
      drivingLicenseCopy: false,
      otherDocuments: false
    },

    interviewDate: '',
    interviewedBy: '',
    interviewScore: '',
    interviewRemarks: '',
    referenceSource: 'Walk-in',

    applicationStatus: 'Applied',
    finalDecision: '',
    joiningDate: '',

    basicSalary: '',
    allowances: '',
    probationPeriod: '3 Months',
    contractStartDate: '',
    contractEndDate: '',
    workingHours: '08:00 AM - 02:00 PM',
    salaryPaymentMethod: 'Bank Transfer',
    remarks: ''
  });

  useEffect(() => {
    if (initialData && Object.keys(initialData).length > 0) {
      setFormData({
        fullName: initialData.fullName || '',
        fatherName: initialData.fatherName || '',
        gender: initialData.gender || 'Male',
        dob: initialData.dob || '',
        cnic: initialData.cnic || '',
        mobileNumber: initialData.mobileNumber || initialData.phone || '',
        whatsappNumber: initialData.whatsappNumber || initialData.mobileNumber || initialData.phone || '',
        email: initialData.email || '',
        profilePicture: initialData.profilePicture || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        currentAddress: initialData.currentAddress || '',
        permanentAddress: initialData.permanentAddress || '',

        positionTitle: initialData.positionTitle || initialData.designation || 'Accountant',
        department: initialData.department || 'Accounts',
        employmentType: initialData.employmentType || 'Full Time',
        previousOrganization: initialData.previousOrganization || '',
        previousDesignation: initialData.previousDesignation || '',
        totalExperienceYears: initialData.totalExperienceYears || '',
        expectedSalary: initialData.expectedSalary || '',
        availableFromDate: initialData.availableFromDate || '',

        qualifications: initialData.qualifications && initialData.qualifications.length > 0
          ? initialData.qualifications
          : defaultQualifications,
        skillsChecklist: initialData.skillsChecklist || {
          computerSkills: true,
          msOffice: true,
          accountingSoftware: false,
          drivingLicense: false,
          otherSkillsText: ''
        },

        employmentHistory: initialData.employmentHistory && initialData.employmentHistory.length > 0
          ? initialData.employmentHistory
          : [{ organization: '', designation: '', fromDate: '', toDate: '', reasonForLeaving: '' }],

        documentsChecklist: initialData.documentsChecklist || {
          cnicCopy: false,
          educationalCertificates: false,
          experienceCertificate: false,
          cvResume: false,
          drivingLicenseCopy: false,
          otherDocuments: false
        },

        interviewDate: initialData.interviewDate || '',
        interviewedBy: initialData.interviewedBy || '',
        interviewScore: initialData.interviewScore || '',
        interviewRemarks: initialData.interviewRemarks || '',
        referenceSource: initialData.referenceSource || 'Walk-in',

        applicationStatus: initialData.applicationStatus || 'Applied',
        finalDecision: initialData.finalDecision || '',
        joiningDate: initialData.joiningDate || '',

        basicSalary: initialData.basicSalary || initialData.salary || '',
        allowances: initialData.allowances || '',
        probationPeriod: initialData.probationPeriod || '3 Months',
        contractStartDate: initialData.contractStartDate || '',
        contractEndDate: initialData.contractEndDate || '',
        workingHours: initialData.workingHours || '08:00 AM - 02:00 PM',
        salaryPaymentMethod: initialData.salaryPaymentMethod || 'Bank Transfer',
        remarks: initialData.remarks || ''
      });
    } else {
      // Completely blank mode for new blank forms
      setFormData({
        fullName: '',
        fatherName: '',
        gender: '',
        dob: '',
        cnic: '',
        mobileNumber: '',
        whatsappNumber: '',
        email: '',
        profilePicture: '',
        currentAddress: '',
        permanentAddress: '',

        positionTitle: '',
        department: '',
        employmentType: '',
        previousOrganization: '',
        previousDesignation: '',
        totalExperienceYears: '',
        expectedSalary: '',
        availableFromDate: '',

        qualifications: [
          { level: 'Matric', degree: '', institute: '', passingYear: '', marksGrade: '' },
          { level: 'Intermediate', degree: '', institute: '', passingYear: '', marksGrade: '' },
          { level: 'Graduation', degree: '', institute: '', passingYear: '', marksGrade: '' },
          { level: 'Other', degree: '', institute: '', passingYear: '', marksGrade: '' }
        ],
        skillsChecklist: {
          computerSkills: false,
          msOffice: false,
          accountingSoftware: false,
          drivingLicense: false,
          otherSkillsText: ''
        },

        employmentHistory: [
          { organization: '', designation: '', fromDate: '', toDate: '', reasonForLeaving: '' }
        ],

        documentsChecklist: {
          cnicCopy: false,
          educationalCertificates: false,
          experienceCertificate: false,
          cvResume: false,
          drivingLicenseCopy: false,
          otherDocuments: false
        },

        interviewDate: '',
        interviewedBy: '',
        interviewScore: '',
        interviewRemarks: '',
        referenceSource: '',

        applicationStatus: 'Applied',
        finalDecision: '',
        joiningDate: '',

        basicSalary: '',
        allowances: '',
        probationPeriod: '',
        contractStartDate: '',
        contractEndDate: '',
        workingHours: '',
        salaryPaymentMethod: '',
        remarks: ''
      });
    }

    if (mode === 'view_print') {
      setIsPrintView(true);
    } else {
      setIsPrintView(false);
    }
  }, [initialData, mode, isOpen]);

  if (!isOpen) return null;

  const handlePrint = () => {
    printDocument({
      targetId: 'staff-hiring-dossier-printable',
      documentTitle: `Staff_Hiring_Form_${formData.staffCode || 'Dossier'}`,
      pageSize: 'A4',
      orientation: 'portrait'
    });
  };

  const handleSave = async (scheduleInterview = false) => {
    if (scheduleInterview) {
      if (!formData.interviewDate) {
        setFormData(prev => ({
          ...prev,
          interviewDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
          applicationStatus: 'Interview'
        }));
      }
    }
    setSaving(true);
    try {
      await onSave(formData, scheduleInterview);
      try { confetti({ particleCount: 90, spread: 65, origin: { y: 0.6 } }); } catch (e) {}
      onClose();
    } catch (e) {
      alert('Failed to save staff application');
    } finally {
      setSaving(false);
    }
  };

  const addEmploymentRow = () => {
    setFormData(prev => ({
      ...prev,
      employmentHistory: [
        ...prev.employmentHistory,
        { organization: '', designation: '', fromDate: '', toDate: '', reasonForLeaving: '' }
      ]
    }));
  };

  const removeEmploymentRow = (index: number) => {
    setFormData(prev => ({
      ...prev,
      employmentHistory: prev.employmentHistory.filter((_, i) => i !== index)
    }));
  };

  const sectionsList = [
    { id: 1, title: '1. Personal Info', icon: User },
    { id: 2, title: '2. Job Info', icon: Briefcase },
    { id: 3, title: '3. Education & Skills', icon: GraduationCap },
    { id: 4, title: '4. Employment History', icon: Building2 },
    { id: 5, title: '5. Documents', icon: FileText },
    { id: 6, title: '6. Interview', icon: UserCheck },
    { id: 7, title: '7. Hiring Decision', icon: CheckCircle2 },
    { id: 8, title: '8. Salary & Terms', icon: DollarSign }
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-white/15 rounded-2xl w-full max-w-5xl my-auto shadow-2xl overflow-hidden flex flex-col max-h-[95vh]">
        {/* Header Toolbar */}
        <div className="p-4 bg-slate-900/90 border-b border-white/10 flex items-center justify-between gap-4 sticky top-0 z-20 print:hidden">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600/20 text-blue-400 border border-blue-500/30 rounded-xl">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <span>👤 Staff Hiring Form</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 uppercase">
                  HR Recruitment
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                8-Section Non-Teaching Staff Recruitment & Employment Dossier
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="download-staff-pdf-button"
              onClick={() => downloadElementAsPDF('staff-hiring-dossier-printable', `Staff_Hiring_Form_${formData.staffCode || 'Dossier'}.pdf`)}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-600/20 transition-all border border-blue-400/30"
            >
              <Download className="w-4 h-4" />
              <span>Download Form (PDF)</span>
            </button>

            <PrintButton
              id="print-staff-form-modal-button"
              targetId="staff-hiring-dossier-printable"
              documentTitle={`Staff_Hiring_Form_${formData.staffCode || 'Dossier'}`}
              pageSize="A4"
              orientation="portrait"
              label="Print Form (A4)"
              variant="emerald"
            />

            <button
              id="close-staff-form-modal-button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-md"
              title="Close Form"
            >
              <X className="w-4 h-4 text-rose-400" />
              <span>Close</span>
            </button>
          </div>
        </div>

        {/* PRINT / DOSSIER VIEW */}
        {isPrintView ? (
          <div className="p-4 sm:p-6 overflow-y-auto bg-slate-100 text-slate-900 font-sans print:p-0 print:bg-white print:overflow-visible">
            <PrintableDocument id="staff-hiring-dossier-printable" pageSize="A4" orientation="portrait" className="max-w-[210mm] mx-auto bg-white p-6 sm:p-8 border border-slate-300 shadow-xl print:border-none print:shadow-none print:p-0 text-slate-900 min-h-[297mm] flex flex-col justify-between">
              <div>
                {/* Header Branding */}
                <div className="flex items-center justify-between border-b-2 border-blue-900 pb-3 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 bg-white border border-slate-300 p-1 rounded-xl flex items-center justify-center shadow-sm shrink-0 overflow-hidden">
                      <img
                        src="/logo.jpg"
                        alt="Supreme Public School Logo"
                        className="w-full h-full object-contain rounded-lg"
                      />
                    </div>
                    <div>
                      <h1 className="text-xl font-black tracking-tight text-blue-950 uppercase leading-none">
                        Supreme Public School
                      </h1>
                      <p className="text-[10px] font-semibold text-slate-700 mt-1">Freoz Kay Nagra, Tehsil Pasrur, District Sialkot, Punjab, Pakistan</p>
                      <p className="text-[9px] text-slate-600 font-mono mt-0.5">📞 03471718129 | ✉️ sps.ferozkaynagra@gmail.com | Reg #: SPS-REG-2018-7821</p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="inline-block px-3 py-1 bg-blue-900 text-white font-bold text-xs uppercase tracking-wider rounded">
                      Staff Hiring Dossier
                    </span>
                    <div className="text-[9px] font-mono text-slate-600 mt-1">
                      Form Ref: {formData.staffCode || 'STF-HIRING-2025'}
                    </div>
                  </div>
                </div>

                {/* Job Info & Photo Box Header */}
                <div className="flex justify-between items-stretch mb-3 bg-blue-50/50 p-2.5 rounded-lg border border-blue-100">
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-slate-800 flex-1 pr-3">
                    <div><strong>Post Applied For:</strong> <span className="text-slate-900 font-semibold">{formData.positionTitle || '____________________'}</span></div>
                    <div><strong>Department:</strong> <span className="text-slate-900 font-semibold">{formData.department || '____________________'}</span></div>
                    <div><strong>Employment Type:</strong> {formData.employmentType ? formData.employmentType : 'Full Time [ ]  Part Time [ ]  Contract [ ]'}</div>
                    <div><strong>Expected Salary:</strong> {formData.expectedSalary ? `${formData.expectedSalary} PKR` : '________________ PKR'}</div>
                    <div><strong>Total Experience:</strong> {formData.totalExperienceYears ? `${formData.totalExperienceYears} Years` : '____ Years'}</div>
                    <div><strong>Available From:</strong> {formData.availableFromDate || '___ / ___ / ______'}</div>
                  </div>
                  <div className="w-20 h-24 border-2 border-dashed border-slate-400 rounded flex flex-col items-center justify-center text-[9px] text-slate-500 bg-white text-center shrink-0">
                    {formData.profilePicture && formData.fullName ? (
                      <img src={formData.profilePicture} alt="Staff" className="w-full h-full object-cover rounded" />
                    ) : (
                      <span>Passport Size Photo</span>
                    )}
                  </div>
                </div>

                {/* 1. Personal Information */}
                <div className="mb-3">
                  <h3 className="text-[11px] font-bold bg-slate-100 text-blue-950 px-2.5 py-0.5 border-l-4 border-blue-900 uppercase tracking-wider mb-1.5">
                    1. Personal Information
                  </h3>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 px-1 text-[10.5px]">
                    <div><strong>Full Name:</strong> {formData.fullName || '________________________________________'}</div>
                    <div><strong>Father / Husband Name:</strong> {formData.fatherName || '________________________________________'}</div>
                    <div>
                      <strong>Gender & DOB:</strong>{' '}
                      {formData.gender ? (
                        <>Male [{formData.gender.toLowerCase() === 'male' ? '✓' : ' '}] Female [{formData.gender.toLowerCase() === 'female' ? '✓' : ' '}] Other [{formData.gender.toLowerCase() === 'other' ? '✓' : ' '}]</>
                      ) : (
                        <>Male [ ] Female [ ] Other [ ]</>
                      )}{' '}
                      ({formData.dob || '___ / ___ / _____'})
                    </div>
                    <div><strong>CNIC / B-Form No:</strong> {formData.cnic || '_____-________-_'}</div>
                    <div><strong>Mobile Number:</strong> {formData.mobileNumber || '+92 3__ _________'}</div>
                    <div><strong>WhatsApp Number:</strong> {formData.whatsappNumber || '+92 3__ _________'}</div>
                    <div><strong>Email Address:</strong> {formData.email || '________________________________________'}</div>
                    <div><strong>Current Address:</strong> {formData.currentAddress || '____________________________________'}</div>
                  </div>
                </div>

                {/* 2. Educational Qualifications & Technical Skills */}
                <div className="mb-3">
                  <h3 className="text-[11px] font-bold bg-slate-100 text-blue-950 px-2.5 py-0.5 border-l-4 border-blue-900 uppercase tracking-wider mb-1.5">
                    2. Educational Qualifications & Skills
                  </h3>
                  <table className="w-full text-[10px] text-left border-collapse border border-slate-300 mb-1.5">
                    <thead>
                      <tr className="bg-slate-100 text-slate-900 font-bold">
                        <th className="border border-slate-300 px-1.5 py-0.5">Level</th>
                        <th className="border border-slate-300 px-1.5 py-0.5">Degree / Specialization</th>
                        <th className="border border-slate-300 px-1.5 py-0.5">Institute / Board</th>
                        <th className="border border-slate-300 px-1.5 py-0.5">Year</th>
                        <th className="border border-slate-300 px-1.5 py-0.5">Marks / CGPA</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(formData.qualifications && formData.qualifications.length > 0
                        ? formData.qualifications
                        : [
                            { level: 'Matric', degree: '', institute: '', passingYear: '', marksGrade: '' },
                            { level: 'Intermediate', degree: '', institute: '', passingYear: '', marksGrade: '' },
                            { level: 'Graduation', degree: '', institute: '', passingYear: '', marksGrade: '' },
                            { level: 'Master / Other', degree: '', institute: '', passingYear: '', marksGrade: '' }
                          ]
                      ).slice(0, 4).map((q, i) => (
                        <tr key={i}>
                          <td className="border border-slate-300 px-1.5 py-0.5 font-semibold">{q.level}</td>
                          <td className="border border-slate-300 px-1.5 py-0.5">{q.degree || '____________________'}</td>
                          <td className="border border-slate-300 px-1.5 py-0.5">{q.institute || '____________________'}</td>
                          <td className="border border-slate-300 px-1.5 py-0.5">{q.passingYear || '20__'}</td>
                          <td className="border border-slate-300 px-1.5 py-0.5">{q.marksGrade || '______'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div className="text-[9.5px] px-1 flex flex-wrap gap-x-4 gap-y-0.5 text-slate-800">
                    <span><strong>Computer Skills:</strong> [{formData.skillsChecklist.computerSkills ? '✓' : ' '}] Yes</span>
                    <span><strong>MS Office:</strong> [{formData.skillsChecklist.msOffice ? '✓' : ' '}] Yes</span>
                    <span><strong>Accounting Software:</strong> [{formData.skillsChecklist.accountingSoftware ? '✓' : ' '}] Yes</span>
                    <span><strong>Driving License:</strong> [{formData.skillsChecklist.drivingLicense ? '✓' : ' '}] Yes</span>
                    {formData.skillsChecklist.otherSkillsText && <span><strong>Other:</strong> {formData.skillsChecklist.otherSkillsText}</span>}
                  </div>
                </div>

                {/* 3. Experience & Documents Checklist (Side by Side) */}
                <div className="grid grid-cols-12 gap-3 mb-3">
                  <div className="col-span-7">
                    <h3 className="text-[11px] font-bold bg-slate-100 text-blue-950 px-2.5 py-0.5 border-l-4 border-blue-900 uppercase tracking-wider mb-1.5">
                      3. Previous Employment History
                    </h3>
                    <table className="w-full text-[9.5px] text-left border-collapse border border-slate-300">
                      <thead>
                        <tr className="bg-slate-100 text-slate-900 font-bold">
                          <th className="border border-slate-300 p-1">Organization</th>
                          <th className="border border-slate-300 p-1">Designation</th>
                          <th className="border border-slate-300 p-1">Period</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(formData.employmentHistory && formData.employmentHistory.length > 0
                          ? formData.employmentHistory
                          : [
                              { organization: '', designation: '', fromDate: '', toDate: '' },
                              { organization: '', designation: '', fromDate: '', toDate: '' }
                            ]
                        ).slice(0, 2).map((emp, i) => (
                          <tr key={i}>
                            <td className="border border-slate-300 p-1">{emp.organization || '__________________'}</td>
                            <td className="border border-slate-300 p-1">{emp.designation || '__________________'}</td>
                            <td className="border border-slate-300 p-1">{emp.fromDate ? `${emp.fromDate} - ${emp.toDate}` : '____ - ____'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="col-span-5">
                    <h3 className="text-[11px] font-bold bg-slate-100 text-blue-950 px-2.5 py-0.5 border-l-4 border-blue-900 uppercase tracking-wider mb-1.5">
                      4. Attached Documents
                    </h3>
                    <div className="grid grid-cols-2 gap-1 px-1 text-[9.5px] text-slate-800 border border-slate-200 p-1.5 rounded">
                      <div>[{formData.documentsChecklist.cnicCopy ? '✓' : ' '}] CNIC Copy</div>
                      <div>[{formData.documentsChecklist.educationalCertificates ? '✓' : ' '}] Degrees</div>
                      <div>[{formData.documentsChecklist.experienceCertificate ? '✓' : ' '}] Experience Certs</div>
                      <div>[{formData.documentsChecklist.cvResume ? '✓' : ' '}] CV / Resume</div>
                      <div>[{formData.documentsChecklist.drivingLicenseCopy ? '✓' : ' '}] License</div>
                      <div>[{formData.documentsChecklist.otherDocuments ? '✓' : ' '}] Other Docs</div>
                    </div>
                  </div>
                </div>

                {/* 5. Interview & Office Evaluation */}
                <div className="mb-3">
                  <h3 className="text-[11px] font-bold bg-slate-100 text-blue-950 px-2.5 py-0.5 border-l-4 border-blue-900 uppercase tracking-wider mb-1.5">
                    5. Interview Evaluation & Approval (Office Use Only)
                  </h3>
                  <div className="grid grid-cols-3 gap-x-4 gap-y-1 px-1 text-[10px] text-slate-800 border border-slate-200 p-2 rounded bg-slate-50/50">
                    <div><strong>Interview Date:</strong> {formData.interviewDate || '___ / ___ / ______'}</div>
                    <div><strong>Interviewed By:</strong> {formData.interviewedBy || '____________________'}</div>
                    <div><strong>Interview Score:</strong> {formData.interviewScore || '____ / 100'}</div>
                    <div><strong>Hiring Status:</strong> {formData.finalDecision || 'Approved / Pending'}</div>
                    <div><strong>Offered Basic Salary:</strong> {formData.basicSalary ? `${formData.basicSalary} PKR` : '________________ PKR'}</div>
                    <div><strong>Joining Date:</strong> {formData.joiningDate || '___ / ___ / ______'}</div>
                  </div>
                </div>
              </div>

              {/* Signatures */}
              <div className="pt-4 border-t border-slate-400 grid grid-cols-3 gap-4 text-center text-[10px] text-slate-800">
                <div>
                  <div className="border-b border-slate-400 pb-6"></div>
                  <p className="mt-1 font-bold">Applicant Signature</p>
                </div>
                <div>
                  <div className="border-b border-slate-400 pb-6"></div>
                  <p className="mt-1 font-bold">HR Incharge Signature</p>
                </div>
                <div>
                  <div className="border-b border-slate-400 pb-6"></div>
                  <p className="mt-1 font-bold">Principal Approval & Seal</p>
                </div>
              </div>
            </PrintableDocument>
          </div>
        ) : (
          /* MULTI-SECTION INTERACTIVE EDIT FORM */
          <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-200">
            {/* Step / Section Navigation Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 border-b border-white/10 pb-4">
              {sectionsList.map((sec) => {
                const Icon = sec.icon;
                const isActive = activeTab === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveTab(sec.id)}
                    className={`flex flex-col items-center justify-center p-2 rounded-xl text-[10px] font-semibold border transition-all ${
                      isActive
                        ? 'bg-blue-600 text-white border-blue-400 shadow-lg shadow-blue-600/30'
                        : 'bg-white/5 text-slate-400 border-white/10 hover:bg-white/10 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4 mb-1" />
                    <span className="text-center leading-tight">{sec.title}</span>
                  </button>
                );
              })}
            </div>

            {/* SECTION 1: Personal Information */}
            {activeTab === 1 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-white/10 pb-2">
                  <User className="w-4 h-4 text-blue-400" />
                  <span>1. Personal Information</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Full Name*</label>
                    <input
                      type="text"
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      required
                      placeholder="e.g. Muhammad Aslam"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Father / Husband Name</label>
                    <input
                      type="text"
                      value={formData.fatherName}
                      onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })}
                      placeholder="e.g. Abdul Rehman"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Gender*</label>
                    <div className="flex gap-4 pt-2">
                      {['Male', 'Female', 'Other'].map((g) => (
                        <label key={g} className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="radio"
                            name="gender"
                            value={g}
                            checked={formData.gender === g}
                            onChange={(e) => setFormData({ ...formData, gender: e.target.value as any })}
                            className="text-blue-500 focus:ring-blue-400"
                          />
                          <span className="text-slate-300 text-xs">{g}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Date of Birth</label>
                    <input
                      type="date"
                      value={formData.dob}
                      onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">CNIC / B-Form No.</label>
                    <input
                      type="text"
                      value={formData.cnic}
                      onChange={(e) => setFormData({ ...formData, cnic: e.target.value })}
                      placeholder="34603-XXXXXXX-X"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Mobile Number*</label>
                    <input
                      type="text"
                      value={formData.mobileNumber}
                      onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value })}
                      required
                      placeholder="0347-1718129"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">WhatsApp Number</label>
                    <input
                      type="text"
                      value={formData.whatsappNumber}
                      onChange={(e) => setFormData({ ...formData, whatsappNumber: e.target.value })}
                      placeholder="0347-1718129"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Email Address</label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="staff@example.com"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Profile Photo URL</label>
                    <input
                      type="text"
                      value={formData.profilePicture}
                      onChange={(e) => setFormData({ ...formData, profilePicture: e.target.value })}
                      placeholder="https://images.unsplash.com/..."
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Current Address</label>
                    <input
                      type="text"
                      value={formData.currentAddress}
                      onChange={(e) => setFormData({ ...formData, currentAddress: e.target.value })}
                      placeholder="House #, Street, City, Tehsil Pasrur, District Sialkot"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Permanent Address</label>
                    <input
                      type="text"
                      value={formData.permanentAddress}
                      onChange={(e) => setFormData({ ...formData, permanentAddress: e.target.value })}
                      placeholder="Same as current address"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 2: Job Information */}
            {activeTab === 2 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-white/10 pb-2">
                  <Briefcase className="w-4 h-4 text-blue-400" />
                  <span>2. Job Information & Position</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Position / Job Title*</label>
                    <select
                      value={formData.positionTitle}
                      onChange={(e) => setFormData({ ...formData, positionTitle: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-blue-400"
                    >
                      {['Accountant', 'Receptionist', 'Clerk', 'Office Assistant', 'Lab Assistant', 'Librarian', 'Driver', 'Security Guard', 'Aya / Helper', 'Peon', 'Other'].map((p) => (
                        <option key={p} value={p} className="bg-slate-900 text-white">{p}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Department*</label>
                    <select
                      value={formData.department}
                      onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-blue-400"
                    >
                      {['Administration', 'Accounts', 'Office', 'Security', 'Transport', 'Maintenance', 'Support Staff', 'Other'].map((d) => (
                        <option key={d} value={d} className="bg-slate-900 text-white">{d}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Employment Type*</label>
                    <select
                      value={formData.employmentType}
                      onChange={(e) => setFormData({ ...formData, employmentType: e.target.value as any })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-blue-400"
                    >
                      {['Full Time', 'Part Time', 'Contract', 'Temporary'].map((t) => (
                        <option key={t} value={t} className="bg-slate-900 text-white">{t}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Previous Organization</label>
                    <input
                      type="text"
                      value={formData.previousOrganization}
                      onChange={(e) => setFormData({ ...formData, previousOrganization: e.target.value })}
                      placeholder="e.g. Allied Public School"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Previous Designation</label>
                    <input
                      type="text"
                      value={formData.previousDesignation}
                      onChange={(e) => setFormData({ ...formData, previousDesignation: e.target.value })}
                      placeholder="e.g. Assistant Accountant"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Total Experience (Years)</label>
                    <input
                      type="number"
                      value={formData.totalExperienceYears}
                      onChange={(e) => setFormData({ ...formData, totalExperienceYears: e.target.value })}
                      placeholder="e.g. 3"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Expected Salary (PKR)*</label>
                    <input
                      type="number"
                      value={formData.expectedSalary}
                      onChange={(e) => setFormData({ ...formData, expectedSalary: e.target.value })}
                      required
                      placeholder="e.g. 45000"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Available From*</label>
                    <input
                      type="date"
                      value={formData.availableFromDate}
                      onChange={(e) => setFormData({ ...formData, availableFromDate: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 3: Education & Skills */}
            {activeTab === 3 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-white/10 pb-2">
                  <GraduationCap className="w-4 h-4 text-blue-400" />
                  <span>3. Education & Skills</span>
                </h3>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border border-white/10 rounded-xl overflow-hidden">
                    <thead className="bg-white/10 text-slate-300 uppercase text-[10px]">
                      <tr>
                        <th className="p-2">Qualification</th>
                        <th className="p-2">Institute / Board</th>
                        <th className="p-2">Passing Year</th>
                        <th className="p-2">Marks / Grade</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {formData.qualifications.map((q, idx) => (
                        <tr key={idx}>
                          <td className="p-2 font-semibold text-white">{q.level}</td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={q.institute}
                              onChange={(e) => {
                                const newQ = [...formData.qualifications];
                                newQ[idx].institute = e.target.value;
                                setFormData({ ...formData, qualifications: newQ });
                              }}
                              placeholder="e.g. BISE Gujranwala / Univ"
                              className="w-full px-2 py-1 text-xs bg-white/5 border border-white/10 rounded-lg text-white"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={q.passingYear}
                              onChange={(e) => {
                                const newQ = [...formData.qualifications];
                                newQ[idx].passingYear = e.target.value;
                                setFormData({ ...formData, qualifications: newQ });
                              }}
                              placeholder="2020"
                              className="w-full px-2 py-1 text-xs bg-white/5 border border-white/10 rounded-lg text-white"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={q.marksGrade}
                              onChange={(e) => {
                                const newQ = [...formData.qualifications];
                                newQ[idx].marksGrade = e.target.value;
                                setFormData({ ...formData, qualifications: newQ });
                              }}
                              placeholder="85% / Grade A"
                              className="w-full px-2 py-1 text-xs bg-white/5 border border-white/10 rounded-lg text-white"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="pt-2">
                  <h4 className="text-xs font-bold text-slate-300 mb-2">Skills / Certifications</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <label className="flex items-center gap-2 p-2.5 bg-white/5 rounded-xl border border-white/10 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.skillsChecklist.computerSkills}
                        onChange={(e) => setFormData({
                          ...formData,
                          skillsChecklist: { ...formData.skillsChecklist, computerSkills: e.target.checked }
                        })}
                        className="rounded text-blue-500 focus:ring-blue-400"
                      />
                      <span className="text-xs font-medium text-slate-200">Computer Skills</span>
                    </label>

                    <label className="flex items-center gap-2 p-2.5 bg-white/5 rounded-xl border border-white/10 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.skillsChecklist.msOffice}
                        onChange={(e) => setFormData({
                          ...formData,
                          skillsChecklist: { ...formData.skillsChecklist, msOffice: e.target.checked }
                        })}
                        className="rounded text-blue-500 focus:ring-blue-400"
                      />
                      <span className="text-xs font-medium text-slate-200">MS Office</span>
                    </label>

                    <label className="flex items-center gap-2 p-2.5 bg-white/5 rounded-xl border border-white/10 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.skillsChecklist.accountingSoftware}
                        onChange={(e) => setFormData({
                          ...formData,
                          skillsChecklist: { ...formData.skillsChecklist, accountingSoftware: e.target.checked }
                        })}
                        className="rounded text-blue-500 focus:ring-blue-400"
                      />
                      <span className="text-xs font-medium text-slate-200">Accounting Software</span>
                    </label>

                    <label className="flex items-center gap-2 p-2.5 bg-white/5 rounded-xl border border-white/10 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.skillsChecklist.drivingLicense}
                        onChange={(e) => setFormData({
                          ...formData,
                          skillsChecklist: { ...formData.skillsChecklist, drivingLicense: e.target.checked }
                        })}
                        className="rounded text-blue-500 focus:ring-blue-400"
                      />
                      <span className="text-xs font-medium text-slate-200">Driving License</span>
                    </label>
                  </div>

                  <div className="mt-3">
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Other Skills / Certifications</label>
                    <input
                      type="text"
                      value={formData.skillsChecklist.otherSkillsText}
                      onChange={(e) => setFormData({
                        ...formData,
                        skillsChecklist: { ...formData.skillsChecklist, otherSkillsText: e.target.value }
                      })}
                      placeholder="e.g. Hardware Maintenance, First Aid, Security Protocol"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 4: Previous Employment */}
            {activeTab === 4 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-blue-400" />
                    <span>4. Previous Employment History</span>
                  </h3>
                  <button
                    type="button"
                    onClick={addEmploymentRow}
                    className="flex items-center gap-1 px-3 py-1 bg-blue-600/20 hover:bg-blue-600/40 text-blue-300 border border-blue-500/30 rounded-xl text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Experience</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {formData.employmentHistory.map((emp, idx) => (
                    <div key={idx} className="p-3 bg-white/5 border border-white/10 rounded-xl grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
                      <div>
                        <label className="block text-[10px] text-slate-400">Organization</label>
                        <input
                          type="text"
                          value={emp.organization}
                          onChange={(e) => {
                            const list = [...formData.employmentHistory];
                            list[idx].organization = e.target.value;
                            setFormData({ ...formData, employmentHistory: list });
                          }}
                          placeholder="Org Name"
                          className="w-full px-2 py-1.5 text-xs bg-slate-900 border border-white/15 rounded-lg text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] text-slate-400">Designation</label>
                        <input
                          type="text"
                          value={emp.designation}
                          onChange={(e) => {
                            const list = [...formData.employmentHistory];
                            list[idx].designation = e.target.value;
                            setFormData({ ...formData, employmentHistory: list });
                          }}
                          placeholder="Designation"
                          className="w-full px-2 py-1.5 text-xs bg-slate-900 border border-white/15 rounded-lg text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] text-slate-400">From - To</label>
                        <div className="flex gap-1">
                          <input
                            type="text"
                            value={emp.fromDate}
                            onChange={(e) => {
                              const list = [...formData.employmentHistory];
                              list[idx].fromDate = e.target.value;
                              setFormData({ ...formData, employmentHistory: list });
                            }}
                            placeholder="2021"
                            className="w-1/2 px-2 py-1.5 text-xs bg-slate-900 border border-white/15 rounded-lg text-white"
                          />
                          <input
                            type="text"
                            value={emp.toDate}
                            onChange={(e) => {
                              const list = [...formData.employmentHistory];
                              list[idx].toDate = e.target.value;
                              setFormData({ ...formData, employmentHistory: list });
                            }}
                            placeholder="2023"
                            className="w-1/2 px-2 py-1.5 text-xs bg-slate-900 border border-white/15 rounded-lg text-white"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] text-slate-400">Reason for Leaving</label>
                        <input
                          type="text"
                          value={emp.reasonForLeaving}
                          onChange={(e) => {
                            const list = [...formData.employmentHistory];
                            list[idx].reasonForLeaving = e.target.value;
                            setFormData({ ...formData, employmentHistory: list });
                          }}
                          placeholder="e.g. Better Career"
                          className="w-full px-2 py-1.5 text-xs bg-slate-900 border border-white/15 rounded-lg text-white"
                        />
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => removeEmploymentRow(idx)}
                          className="p-2 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-lg"
                          title="Remove Row"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SECTION 5: Documents Attached */}
            {activeTab === 5 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-white/10 pb-2">
                  <FileText className="w-4 h-4 text-blue-400" />
                  <span>5. Attached Documents Checklist</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { key: 'cnicCopy', label: 'CNIC Copy' },
                    { key: 'educationalCertificates', label: 'Educational Certificates' },
                    { key: 'experienceCertificate', label: 'Experience Certificate' },
                    { key: 'cvResume', label: 'CV / Resume' },
                    { key: 'drivingLicenseCopy', label: 'Driving License (if applicable)' },
                    { key: 'otherDocuments', label: 'Other Documents / Testimonials' }
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center gap-3 p-3 bg-white/5 border border-white/10 rounded-xl cursor-pointer hover:bg-white/10 transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={(formData.documentsChecklist as any)[item.key]}
                        onChange={(e) => setFormData({
                          ...formData,
                          documentsChecklist: {
                            ...formData.documentsChecklist,
                            [item.key]: e.target.checked
                          }
                        })}
                        className="w-4 h-4 text-blue-500 focus:ring-blue-400 rounded"
                      />
                      <span className="text-xs font-medium text-slate-200">{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* SECTION 6: Interview Evaluation */}
            {activeTab === 6 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-white/10 pb-2">
                  <UserCheck className="w-4 h-4 text-blue-400" />
                  <span>6. Interview Evaluation & Reference</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Interview Date</label>
                    <input
                      type="date"
                      value={formData.interviewDate}
                      onChange={(e) => setFormData({ ...formData, interviewDate: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Interviewed By</label>
                    <input
                      type="text"
                      value={formData.interviewedBy}
                      onChange={(e) => setFormData({ ...formData, interviewedBy: e.target.value })}
                      placeholder="e.g. Principal / HR Manager"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Interview Score (out of 100)</label>
                    <input
                      type="text"
                      value={formData.interviewScore}
                      onChange={(e) => setFormData({ ...formData, interviewScore: e.target.value })}
                      placeholder="e.g. 88 / 100"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Reference / Source</label>
                    <select
                      value={formData.referenceSource}
                      onChange={(e) => setFormData({ ...formData, referenceSource: e.target.value as any })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-blue-400"
                    >
                      {['Walk-in', 'Website', 'Google', 'Facebook', 'Employee Reference', 'Other'].map((ref) => (
                        <option key={ref} value={ref} className="bg-slate-900 text-white">{ref}</option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Interview Remarks</label>
                    <input
                      type="text"
                      value={formData.interviewRemarks}
                      onChange={(e) => setFormData({ ...formData, interviewRemarks: e.target.value })}
                      placeholder="Candidate demonstrated great accounting knowledge..."
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 7: Hiring Decision */}
            {activeTab === 7 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-white/10 pb-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-400" />
                  <span>7. Hiring Decision & Status</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Application Status</label>
                    <select
                      value={formData.applicationStatus}
                      onChange={(e) => setFormData({ ...formData, applicationStatus: e.target.value as any })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-blue-400"
                    >
                      {['Applied', 'Shortlisted', 'Interview', 'Selected', 'Rejected', 'On Hold'].map((st) => (
                        <option key={st} value={st} className="bg-slate-900 text-white">{st}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Final Decision</label>
                    <select
                      value={formData.finalDecision}
                      onChange={(e) => setFormData({ ...formData, finalDecision: e.target.value as any })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-blue-400"
                    >
                      <option value="" className="bg-slate-900 text-white">Select Decision</option>
                      <option value="Hire" className="bg-slate-900 text-emerald-400 font-bold">Hire Candidate</option>
                      <option value="Hold" className="bg-slate-900 text-amber-400">Keep On Hold</option>
                      <option value="Reject" className="bg-slate-900 text-rose-400">Reject Application</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Joining Date</label>
                    <input
                      type="date"
                      value={formData.joiningDate}
                      onChange={(e) => setFormData({ ...formData, joiningDate: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 8: Salary & Employment Terms */}
            {activeTab === 8 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-white/10 pb-2">
                  <DollarSign className="w-4 h-4 text-emerald-400" />
                  <span>8. Salary & Employment Terms</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Basic Salary (PKR)*</label>
                    <input
                      type="number"
                      value={formData.basicSalary}
                      onChange={(e) => setFormData({ ...formData, basicSalary: e.target.value })}
                      required
                      placeholder="e.g. 50000"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Allowances (PKR)</label>
                    <input
                      type="number"
                      value={formData.allowances}
                      onChange={(e) => setFormData({ ...formData, allowances: e.target.value })}
                      placeholder="e.g. 5000"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Probation Period</label>
                    <input
                      type="text"
                      value={formData.probationPeriod}
                      onChange={(e) => setFormData({ ...formData, probationPeriod: e.target.value })}
                      placeholder="3 Months"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Contract Start Date</label>
                    <input
                      type="date"
                      value={formData.contractStartDate}
                      onChange={(e) => setFormData({ ...formData, contractStartDate: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Contract End Date</label>
                    <input
                      type="date"
                      value={formData.contractEndDate}
                      onChange={(e) => setFormData({ ...formData, contractEndDate: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Working Hours</label>
                    <input
                      type="text"
                      value={formData.workingHours}
                      onChange={(e) => setFormData({ ...formData, workingHours: e.target.value })}
                      placeholder="08:00 AM - 02:00 PM"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Salary Payment Method</label>
                    <select
                      value={formData.salaryPaymentMethod}
                      onChange={(e) => setFormData({ ...formData, salaryPaymentMethod: e.target.value as any })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-blue-400"
                    >
                      <option value="Bank Transfer" className="bg-slate-900 text-white">Bank Transfer</option>
                      <option value="Cash" className="bg-slate-900 text-white">Cash</option>
                      <option value="Cheque" className="bg-slate-900 text-white">Cheque</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">General Remarks</label>
                    <input
                      type="text"
                      value={formData.remarks}
                      onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                      placeholder="e.g. Recommended by Managing Director"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer Action Buttons (Only when in interactive edit mode) */}
        {!isPrintView && (
          <div className="p-4 bg-slate-900/90 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sticky bottom-0 z-20 print:hidden">
            <div className="text-xs text-slate-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-400" />
              <span>Supreme Public School HR Hiring Desk</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                id="cancel-staff-form-button"
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-xs border border-white/10 transition-colors"
              >
                Cancel
              </button>

              <button
                id="save-schedule-interview-staff-button"
                type="button"
                disabled={saving}
                onClick={() => handleSave(true)}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-purple-600/20 transition-all flex items-center gap-1.5"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Save & Schedule Interview</span>
              </button>

              <button
                id="save-staff-application-button"
                type="button"
                disabled={saving}
                onClick={() => handleSave(false)}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-blue-600/20 transition-all flex items-center gap-1.5"
              >
                <UserCheck className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save Application'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
