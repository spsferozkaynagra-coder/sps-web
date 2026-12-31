import React, { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  Upload,
  Folder,
  Printer,
  Plus,
  CheckCircle,
  ExternalLink,
  ShieldCheck,
  UserCheck,
  Users,
  BookOpen
} from 'lucide-react';
import { api } from '../../services/api';
import { ClassItem, Section, School, AdmissionApplication } from '../../types';
import { StudentAdmissionFormModal } from '../common/StudentAdmissionFormModal';
import { StaffHiringFormModal, StaffHiringData } from '../common/StaffHiringFormModal';
import { SchoolLeavingCertificateModal } from '../common/SchoolLeavingCertificateModal';
import { ProjectManualModal } from '../common/ProjectManualModal';
import { LiveDriveDocumentsPanel } from '../common/LiveDriveDocumentsPanel';
import confetti from 'canvas-confetti';
import { Student } from '../../types';

interface InstitutionalDoc {
  id: string;
  name: string;
  category: 'Official Forms' | 'Curriculum' | 'Policies' | 'Financial' | 'Academic Calendar';
  size: string;
  lastUpdated: string;
  author: string;
  version: string;
  isForm?: boolean;
  isManual?: boolean;
  formType?: 'student_admission' | 'staff_hiring' | 'teacher_hiring';
  driveUrl?: string;
}

export const DocumentsModule: React.FC = () => {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [activeSchool, setActiveSchool] = useState<School | null>(null);

  // Modals state
  const [showStudentForm, setShowStudentForm] = useState(false);
  const [showStaffForm, setShowStaffForm] = useState(false);
  const [showTeacherForm, setShowTeacherForm] = useState(false);
  const [showSlcForm, setShowSlcForm] = useState(false);
  const [showManualModal, setShowManualModal] = useState(false);
  const [sampleStudent, setSampleStudent] = useState<Student | null>(null);

  const [showDriveModal, setShowDriveModal] = useState(false);
  const [viewingDoc, setViewingDoc] = useState<InstitutionalDoc | null>(null);
  const [newDocName, setNewDocName] = useState('');
  const [newDocCategory, setNewDocCategory] = useState<'Official Forms' | 'Curriculum' | 'Policies' | 'Financial' | 'Academic Calendar'>('Policies');
  const [newDocUrl, setNewDocUrl] = useState('');

  const [docs, setDocs] = useState<InstitutionalDoc[]>([
    {
      id: 'manual-supreme-erp',
      name: 'Supreme Public School - Complete A to Z Project & ERP Manual',
      category: 'Policies',
      size: 'Comprehensive',
      lastUpdated: new Date().toISOString().split('T')[0],
      author: 'Supreme Public School Academic & Administrative Directorate',
      version: 'v3.5',
      isManual: true
    },
    {
      id: 'form-1',
      name: 'Official Student Admission Form (2025–2026)',
      category: 'Official Forms',
      size: '1.8 MB',
      lastUpdated: '2025-09-01',
      author: 'Admissions Office',
      version: 'v2.5',
      isForm: true,
      formType: 'student_admission'
    },
    {
      id: 'form-2',
      name: 'Staff Hiring & Employment Application Form',
      category: 'Official Forms',
      size: '1.2 MB',
      lastUpdated: '2025-08-20',
      author: 'HR & Administration',
      version: 'v2.0',
      isForm: true,
      formType: 'staff_hiring'
    },
    {
      id: 'form-3',
      name: 'Teacher Recruitment & Faculty Application Form',
      category: 'Official Forms',
      size: '1.5 MB',
      lastUpdated: '2025-08-25',
      author: 'Academic Board',
      version: 'v3.1',
      isForm: true,
      formType: 'teacher_hiring'
    },
    {
      id: 'form-4',
      name: 'Official School Leaving Certificate (SLC) & Transfer Form',
      category: 'Official Forms',
      size: '1.4 MB',
      lastUpdated: '2025-08-30',
      author: 'Examination & Admissions Office',
      version: 'v2.8',
      isForm: true,
      formType: 'school_leaving'
    }
  ]);

  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  useEffect(() => {
    loadMetaData();
  }, []);

  const loadMetaData = async () => {
    try {
      const [cls, secs, schools, stds, savedDocs] = await Promise.all([
        api.getClasses().catch(() => []),
        api.getSections().catch(() => []),
        api.getSchools().catch(() => []),
        api.getStudents().catch(() => []),
        api.getDocuments().catch(() => [])
      ]);
      setClasses(cls);
      setSections(secs);
      if (schools && schools.length > 0) {
        setActiveSchool(schools[0]);
      }
      if (savedDocs.length > 0) {
        const mapped: InstitutionalDoc[] = savedDocs.map((d) => ({
          id: d.id,
          name: d.title || d.fileName,
          category: (
            d.category === 'policy'
              ? 'Policies'
              : d.category === 'admission'
              ? 'Official Forms'
              : 'Curriculum'
          ) as InstitutionalDoc['category'],
          size: d.fileSize || 'Cloud Link',
          lastUpdated: d.uploadedAt || new Date().toISOString().split('T')[0],
          author: d.uploadedBy || 'Admin',
          version: 'Cloud',
          driveUrl: d.fileUrl
        }));
        setDocs((prev) => {
          const builtIns = prev.filter((p) => p.isManual || p.isForm);
          return [...mapped, ...builtIns];
        });
      }
      if (stds && stds.length > 0) {
        setSampleStudent(stds[0]);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteDoc = async (id: string) => {
    const target = docs.find((d) => d.id === id);
    if (target?.isManual || target?.isForm) {
      alert('Built-in official forms cannot be deleted.');
      return;
    }
    if (!confirm('Are you sure you want to delete this cloud document link?')) return;
    try {
      await api.deleteDocument(id);
      setDocs((prev) => prev.filter((d) => d.id !== id));
      confetti({ particleCount: 25, spread: 40, origin: { y: 0.7 } });
    } catch (err: any) {
      alert(err?.message || 'Failed to delete document from Firestore.');
    }
  };

  const handleAddDriveDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocName.trim() || !newDocUrl.trim()) {
      alert('Please provide document title and Google Drive link');
      return;
    }
    const cleanUrl = newDocUrl.trim();
    if (!/^https?:\/\//i.test(cleanUrl)) {
      alert('Please enter a valid https:// Google Drive or Cloudinary link.');
      return;
    }
    try {
      const saved = await api.saveDocument({
        title: newDocName.trim(),
        fileName: newDocName.trim(),
        fileType: 'PDF/Link',
        fileSize: 'Cloud Link',
        fileUrl: cleanUrl,
        category: newDocCategory === 'Policies' ? 'policy' : newDocCategory === 'Official Forms' ? 'admission' : 'institutional',
        accessRoles: ['admin', 'principal', 'teacher', 'staff', 'student']
      });
      const newDoc: InstitutionalDoc = {
        id: saved.id,
        name: saved.title,
        category: newDocCategory,
        size: 'Cloud Link',
        lastUpdated: saved.uploadedAt || new Date().toISOString().split('T')[0],
        author: saved.uploadedBy || 'Principal / Admin',
        version: 'Cloud',
        driveUrl: cleanUrl
      };
      setDocs((prev) => [newDoc, ...prev]);
      setNewDocName('');
      setNewDocUrl('');
      setShowDriveModal(false);
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
      alert('Google Drive PDF link saved to Firestore & synced across Web and Mobile!');
    } catch (err: any) {
      alert(err?.message || 'Failed to save document link to Firestore.');
    }
  };

  const handleDownload = (doc: InstitutionalDoc & { driveUrl?: string; isForm?: boolean; formType?: string }) => {
    if (doc.isManual) {
      setShowManualModal(true);
    } else if (doc.isForm) {
      handleOpenForm(doc.formType);
    } else if (doc.driveUrl && /^https?:\/\//i.test(doc.driveUrl)) {
      window.open(doc.driveUrl, '_blank', 'noopener,noreferrer');
    } else {
      alert(`No external file link is attached to "${doc.name}" yet.`);
    }
  };

  const filteredDocs = selectedCategory === 'all'
    ? docs
    : docs.filter(d => d.category === selectedCategory);

  const handleOpenForm = (formType?: string) => {
    if (formType === 'student_admission') {
      setShowStudentForm(true);
    } else if (formType === 'staff_hiring') {
      setShowStaffForm(true);
    } else if (formType === 'teacher_hiring') {
      setShowTeacherForm(true);
    } else if (formType === 'school_leaving') {
      setShowSlcForm(true);
    }
  };

  const handleSaveStudentAdmission = async (data: Partial<AdmissionApplication>) => {
    try {
      await api.saveAdmission(data);
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
      setShowStudentForm(false);
      alert('Student Admission Application successfully submitted and recorded!');
    } catch (e) {
      alert('Failed to submit student admission form');
    }
  };

  const handleSaveStaffHiring = async (data: StaffHiringData) => {
    try {
      await api.saveStaff({
        id: data.id || `stf-${Date.now()}`,
        staffCode: data.staffCode || `STF-${Math.floor(1000 + Math.random() * 9000)}`,
        fullName: data.fullName,
        fatherName: data.fatherName,
        gender: data.gender || 'Other',
        dob: data.dob,
        cnic: data.cnic,
        mobileNumber: data.mobileNumber,
        email: data.email,
        profilePicture: data.profilePicture,
        positionTitle: data.positionTitle,
        department: data.department,
        employmentType: data.employmentType || 'Full Time',
        joiningDate: data.availableFromDate || new Date().toISOString().split('T')[0],
        salary: Number(data.expectedSalary) || 45000,
        status: 'Active',
        address: data.currentAddress || data.permanentAddress || ''
      } as any);
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
      setShowStaffForm(false);
      setShowTeacherForm(false);
      alert('Staff / Teacher Hiring Application successfully submitted and saved!');
    } catch (e) {
      alert('Failed to submit hiring application');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-400" />
            <span>Official Documents, Printable Forms & Institutional Policies</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Access, fill, print, and download official student admission forms, staff/teacher hiring forms, and policy handbooks
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowDriveModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-indigo-500/20 transition-all"
          >
            <Upload className="w-4 h-4" />
            <span>Add Google Drive PDF</span>
          </button>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        {['all', 'Official Forms', 'Curriculum', 'Policies', 'Academic Calendar', 'Financial'].map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all ${
              selectedCategory === cat
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20'
                : 'glass-panel text-slate-300 hover:text-white hover:bg-white/10'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Documents & Forms Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredDocs.map((doc) => (
          <div key={doc.id} className="glass-panel rounded-2xl p-5 shadow-xl shadow-black/20 flex flex-col justify-between hover:border-indigo-500/30 transition-all">
            <div>
              <div className="flex items-start justify-between">
                <div className={`p-2.5 rounded-xl border ${doc.isForm ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' : 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30'}`}>
                  <FileText className="w-6 h-6" />
                </div>
                <div className="flex items-center gap-1.5">
                  {doc.isForm && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">
                      Printable Form
                    </span>
                  )}
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/10 text-slate-300 font-mono font-bold border border-white/10">
                    {doc.version}
                  </span>
                </div>
              </div>

              <h3 className="text-sm font-bold text-white mt-3.5 line-clamp-2">{doc.name}</h3>

              <div className="mt-4 space-y-1.5 text-[11px] text-slate-400">
                <div className="flex justify-between">
                  <span>Category:</span>
                  <span className="font-semibold text-slate-200">{doc.category}</span>
                </div>
                <div className="flex justify-between">
                  <span>Size:</span>
                  <span className="font-mono text-slate-300">{doc.size}</span>
                </div>
                <div className="flex justify-between">
                  <span>Author:</span>
                  <span className="text-slate-300">{doc.author}</span>
                </div>
              </div>
            </div>

              <div className="mt-5 pt-3 border-t border-white/10 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">Updated: {doc.lastUpdated}</span>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => handleDownload(doc)}
                  className="text-xs text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>View Document</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Live Google Drive Archive synced from SPS Desktop App */}
      <LiveDriveDocumentsPanel />

      {/* Student Admission Form Modal */}
      {showStudentForm && (
        <StudentAdmissionFormModal
          isOpen={showStudentForm}
          onClose={() => setShowStudentForm(false)}
          onSubmit={handleSaveStudentAdmission}
          classes={classes}
          sections={sections}
          activeSchool={activeSchool}
          mode="create"
          title="Official Student Admission & Enrollment Form"
        />
      )}

      {/* Staff Hiring Form Modal */}
      {showStaffForm && (
        <StaffHiringFormModal
          isOpen={showStaffForm}
          onClose={() => setShowStaffForm(false)}
          onSubmit={handleSaveStaffHiring}
        />
      )}

      {/* Teacher Hiring Form Modal */}
      {showTeacherForm && (
        <StaffHiringFormModal
          isOpen={showTeacherForm}
          onClose={() => setShowTeacherForm(false)}
          onSubmit={handleSaveStaffHiring}
        />
      )}

      {/* School Leaving Certificate (SLC) Modal */}
      {showSlcForm && (
        <SchoolLeavingCertificateModal
          isOpen={showSlcForm}
          onClose={() => setShowSlcForm(false)}
          student={sampleStudent}
          school={activeSchool}
        />
      )}

      {/* Google Drive PDF Link Modal */}
      {showDriveModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-md rounded-2xl p-6 shadow-2xl border border-white/10 space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-400" />
                <span>Add Google Drive PDF Link</span>
              </h3>
              <button
                onClick={() => setShowDriveModal(false)}
                className="text-slate-400 hover:text-white text-sm font-bold px-2 py-1 rounded-lg bg-white/5"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddDriveDoc} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Document Title</label>
                <input
                  type="text"
                  required
                  value={newDocName}
                  onChange={(e) => setNewDocName(e.target.value)}
                  placeholder="e.g. Annual Syllabus 2025–2026"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Category</label>
                <select
                  value={newDocCategory}
                  onChange={(e) => setNewDocCategory(e.target.value as any)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="Official Forms">Official Forms</option>
                  <option value="Curriculum">Curriculum</option>
                  <option value="Policies">Policies</option>
                  <option value="Financial">Financial</option>
                  <option value="Academic Calendar">Academic Calendar</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Google Drive Shareable Link (URL)</label>
                <input
                  type="url"
                  required
                  value={newDocUrl}
                  onChange={(e) => setNewDocUrl(e.target.value)}
                  placeholder="https://drive.google.com/file/d/.../view"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
                />
                <p className="text-[11px] text-slate-400 mt-1">Make sure the Google Drive link sharing permission is set to "Anyone with the link can view".</p>
              </div>

              <div className="flex justify-end gap-2.5 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowDriveModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-xs transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-indigo-500/20 transition-all"
                >
                  Save & Link PDF
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Project Manual Modal */}
      {showManualModal && (
        <ProjectManualModal
          isOpen={showManualModal}
          onClose={() => setShowManualModal(false)}
          activeSchool={activeSchool}
        />
      )}
    </div>
  );
};
