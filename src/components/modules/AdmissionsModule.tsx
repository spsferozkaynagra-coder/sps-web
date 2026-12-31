import React, { useState, useEffect } from 'react';
import { AdmissionApplication, ClassItem, Section, Student, StudentCredentials } from '../../types';
import { api } from '../../services/api';
import { Modal } from '../common/Modal';
import { StudentAdmissionFormModal } from '../common/StudentAdmissionFormModal';
import { StudentCredentialsModal } from '../common/StudentCredentialsModal';
import { useAuth } from '../../context/AuthContext';
import {
  FileCheck,
  Search,
  Plus,
  CheckCircle2,
  Clock,
  UserCheck,
  Building2,
  FileText,
  AlertCircle,
  Sparkles,
  ArrowRight,
  Printer,
  Download,
  Eye,
  Edit2,
  Key
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { generateRandomPassword } from '../../utils/passwordGenerator';

export const AdmissionsModule: React.FC = () => {
  const { activeSchool, switchRole } = useAuth();
  const [admissions, setAdmissions] = useState<AdmissionApplication[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [showAdmissionFormModal, setShowAdmissionFormModal] = useState(false);
  const [admissionFormMode, setAdmissionFormMode] = useState<'create' | 'edit' | 'view_print'>('create');
  const [activeAdmissionForModal, setActiveAdmissionForModal] = useState<Partial<AdmissionApplication> | null>(null);

  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [selectedAdmission, setSelectedAdmission] = useState<AdmissionApplication | null>(null);

  // Student Credentials Modal State
  const [showCredentialsModal, setShowCredentialsModal] = useState(false);
  const [credentialsStudent, setCredentialsStudent] = useState<Student | null>(null);
  const [credentialsAdmission, setCredentialsAdmission] = useState<AdmissionApplication | null>(null);
  const [credentialsData, setCredentialsData] = useState<StudentCredentials | null>(null);

  // Enroll Wizard Form
  const [enrollClassId, setEnrollClassId] = useState('cls-09');
  const [enrollSectionId, setEnrollSectionId] = useState('sec-09-a');
  const [enrollRollNumber, setEnrollRollNumber] = useState('08');
  const [isEnrolling, setIsEnrolling] = useState(false);

  const loadData = async () => {
    try {
      const [adms, cls, secs] = await Promise.all([
        api.getAdmissions(statusFilter || undefined),
        api.getClasses(),
        api.getSections()
      ]);
      setAdmissions(adms);
      setClasses(cls);
      setSections(secs);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const handleUpdateStatus = async (adm: AdmissionApplication, newStatus: AdmissionApplication['status']) => {
    try {
      await api.saveAdmission({ ...adm, status: newStatus });
      await loadData();
      confetti({ particleCount: 50, spread: 50, origin: { y: 0.6 } });
    } catch (e) {
      alert('Failed to update admission status');
    }
  };

  const handleSaveAdmissionForm = async (data: Partial<AdmissionApplication>) => {
    try {
      const saved = await api.saveAdmission(data);
      await loadData();
      confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
      setShowAdmissionFormModal(false);
      
      // Open credentials modal immediately so admin can see/copy/print username & password
      setCredentialsAdmission(saved);
      setCredentialsStudent(null);
      const randPass = saved.portalCredentials?.password || generateRandomPassword();
      setCredentialsData(saved.portalCredentials || {
        username: `student_${saved.studentName.split(' ')[0].toLowerCase().replace(/[^a-z0-9]/g, '')}`,
        password: randPass,
        defaultPassword: randPass,
        applicationNumber: saved.applicationNumber,
        studentName: saved.studentName,
        fatherName: saved.fatherName,
        className: classes.find(c => c.id === saved.appliedClassId)?.name || 'Class',
        portalUrl: 'https://www.supremepublicschool.online'
      });
      setShowCredentialsModal(true);
    } catch (e) {
      alert('Failed to submit admission application');
    }
  };

  const handleEnrollStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAdmission) return;
    setIsEnrolling(true);
    try {
      const res = await api.approveAdmissionAndEnroll(selectedAdmission.id, {
        assignedClassId: enrollClassId,
        assignedSectionId: enrollSectionId,
        assignedRollNumber: enrollRollNumber
      });
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
      setShowEnrollModal(false);
      setSelectedAdmission(null);
      await loadData();

      // Open credentials card with the newly created student record
      const enrolledStudent = res.student;
      setCredentialsStudent(enrolledStudent);
      setCredentialsAdmission(res.admission);
      const enrollPass = enrolledStudent.portalCredentials?.password || generateRandomPassword();
      setCredentialsData(enrolledStudent.portalCredentials || {
        username: `student_${enrolledStudent.firstName.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
        password: enrollPass,
        defaultPassword: enrollPass,
        studentCode: enrolledStudent.studentCode,
        registrationNumber: enrolledStudent.registrationNumber,
        studentName: `${enrolledStudent.firstName} ${enrolledStudent.lastName}`,
        fatherName: enrolledStudent.fatherName,
        className: classes.find(c => c.id === enrollClassId)?.name || 'Class',
        sectionName: sections.find(s => s.id === enrollSectionId)?.name || 'Section A',
        rollNumber: enrolledStudent.rollNumber,
        portalUrl: 'https://www.supremepublicschool.online'
      });
      setShowCredentialsModal(true);
    } catch (err: any) {
      alert(err.message || 'Failed to complete enrollment');
    } finally {
      setIsEnrolling(false);
    }
  };

  const handleViewCredentials = (adm: AdmissionApplication) => {
    setCredentialsAdmission(adm);
    setCredentialsStudent(null);
    const viewPass = adm.portalCredentials?.password || generateRandomPassword();
    setCredentialsData(adm.portalCredentials || {
      username: `student_${adm.studentName.split(' ')[0].toLowerCase().replace(/[^a-z0-9]/g, '')}`,
      password: viewPass,
      defaultPassword: viewPass,
      applicationNumber: adm.applicationNumber,
      studentName: adm.studentName,
      fatherName: adm.fatherName,
      className: classes.find(c => c.id === adm.appliedClassId)?.name || 'Class',
      portalUrl: 'https://www.supremepublicschool.online'
    });
    setShowCredentialsModal(true);
  };

  const filteredAdmissions = admissions.filter((a) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      (a.studentName || '').toLowerCase().includes(q) ||
      (a.fatherName || '').toLowerCase().includes(q) ||
      (a.applicationNumber || '').toLowerCase().includes(q) ||
      (a.phone && a.phone.includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <FileCheck className="w-5 h-5 text-purple-400" />
            <span>Admissions & Student Registration Pipeline</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            7-Section Student Information Form, candidate evaluations, B-Form verification, and official enrollment
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="print-blank-admission-form-button"
            onClick={() => {
              setActiveAdmissionForModal(null);
              setAdmissionFormMode('view_print');
              setShowAdmissionFormModal(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/20 font-semibold rounded-xl text-xs transition-all shadow-md cursor-pointer"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            <span>Download Blank Form (PDF)</span>
          </button>
          <button
            id="new-admission-application-button"
            onClick={() => {
              setActiveAdmissionForModal(null);
              setAdmissionFormMode('create');
              setShowAdmissionFormModal(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-purple-500/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>New 7-Section Admission Form</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 glass-panel p-4 rounded-2xl shadow-xl shadow-black/20">
        <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl text-xs font-semibold border border-white/10 overflow-x-auto">
          <button
            onClick={() => setStatusFilter('')}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${!statusFilter ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' : 'text-slate-400 hover:text-slate-200'}`}
          >
            All Applications ({admissions.length})
          </button>
          <button
            onClick={() => setStatusFilter('pending')}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${statusFilter === 'pending' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Pending Review
          </button>
          <button
            onClick={() => setStatusFilter('under_review')}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${statusFilter === 'under_review' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Under Review
          </button>
          <button
            onClick={() => setStatusFilter('completed')}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${statusFilter === 'completed' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Enrolled Students
          </button>
          <button
            onClick={() => setStatusFilter('approved')}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${statusFilter === 'approved' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Approved
          </button>
          <button
            onClick={() => setStatusFilter('rejected')}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${statusFilter === 'rejected' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Rejected
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search candidate, father name, or app #..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-purple-400 backdrop-blur-sm"
          />
        </div>
      </div>

      {/* Admissions Pipeline Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredAdmissions.map((adm) => {
          const targetClass = classes.find(c => c.id === adm.appliedClassId);
          return (
            <div key={adm.id} className="glass-panel rounded-2xl border border-white/10 p-5 shadow-xl shadow-black/20 flex flex-col justify-between hover:border-purple-500/30 transition-all">
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[11px] font-mono font-bold text-purple-400 block">{adm.applicationNumber}</span>
                    <h3 className="text-sm font-bold text-white mt-0.5">{adm.studentName}</h3>
                  </div>
                  <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold uppercase border ${
                    adm.status === 'pending' ? 'bg-amber-500/15 border-amber-500/30 text-amber-300' :
                    adm.status === 'under_review' ? 'bg-blue-500/15 border-blue-500/30 text-blue-300' :
                    adm.status === 'approved' ? 'bg-purple-500/15 border-purple-500/30 text-purple-300' :
                    'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                  }`}>
                    {adm.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="mt-3.5 space-y-1.5 text-xs text-slate-300">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Target Grade:</span>
                    <span className="font-semibold text-white">{targetClass?.name || adm.appliedClassId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Father's Name:</span>
                    <span className="font-medium text-slate-200">{adm.fatherName || '—'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Contact #:</span>
                    <span className="font-mono text-slate-300">{adm.phone || '03456868698'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Previous School:</span>
                    <span className="text-slate-200 truncate max-w-[150px]">{adm.previousSchool || 'Govt School'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Previous Score:</span>
                    <span className="font-bold text-emerald-400">{adm.previousMarksPercent || 85}% ({adm.previousGradeScore || 'A'})</span>
                  </div>
                </div>

                {/* Status Update Quick Bar */}
                <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-300">Application Status:</span>
                  <select
                    value={adm.status || 'pending'}
                    onChange={(e) => handleUpdateStatus(adm, e.target.value as AdmissionApplication['status'])}
                    className="px-2.5 py-1 text-[11px] bg-slate-900 border border-white/20 rounded-lg text-white font-medium focus:outline-none focus:ring-1 focus:ring-purple-400"
                  >
                    <option value="pending">Pending Review</option>
                    <option value="under_review">Under Review</option>
                    <option value="approved">Approved / Test Cleared</option>
                    <option value="rejected">Rejected / Hold</option>
                    {adm.status === 'completed' && <option value="completed">Enrolled (Done)</option>}
                  </select>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-white/10 flex flex-col gap-2">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Applied: {adm.applicationDate}</span>
                  <span className="text-purple-300 font-medium">{adm.documentsChecklist ? '6 Docs Verified' : 'Standard'}</span>
                </div>

                <div className="flex items-center gap-1.5 pt-1">
                  <button
                    onClick={() => {
                      setActiveAdmissionForModal(adm);
                      setAdmissionFormMode('view_print');
                      setShowAdmissionFormModal(true);
                    }}
                    className="flex-1 py-1.5 px-2 bg-white/5 hover:bg-white/10 text-slate-200 rounded-xl text-[11px] font-semibold border border-white/10 transition-all flex items-center justify-center gap-1"
                    title="Print A4 Form"
                  >
                    <Printer className="w-3.5 h-3.5 text-purple-400" />
                    <span>Print</span>
                  </button>

                  <button
                    onClick={() => handleViewCredentials(adm)}
                    className="flex-1 py-1.5 px-2 bg-blue-500/15 hover:bg-blue-500/25 text-blue-300 rounded-xl text-[11px] font-semibold border border-blue-500/30 transition-all flex items-center justify-center gap-1"
                    title="View Student Portal Login Username & Password"
                  >
                    <Key className="w-3.5 h-3.5" />
                    <span>Login Pass</span>
                  </button>

                  {adm.status !== 'completed' ? (
                    <button
                      id={`enroll-admission-${adm.id}-button`}
                      onClick={() => {
                        setSelectedAdmission(adm);
                        setEnrollClassId(adm.appliedClassId || 'cls-09');
                        setShowEnrollModal(true);
                      }}
                      className="flex-1 py-1.5 px-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-[11px] font-semibold shadow-lg shadow-purple-500/20 transition-all flex items-center justify-center gap-1"
                    >
                      <span>Enroll</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  ) : (
                    <span className="flex-1 py-1.5 px-2 bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-300 font-bold rounded-xl flex items-center justify-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Done
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 7-Section Comprehensive Student Admission Form Modal */}
      <StudentAdmissionFormModal
        isOpen={showAdmissionFormModal}
        onClose={() => {
          setShowAdmissionFormModal(false);
          setActiveAdmissionForModal(null);
        }}
        onSubmit={handleSaveAdmissionForm}
        initialData={activeAdmissionForModal}
        classes={classes}
        sections={sections}
        activeSchool={activeSchool}
        mode={admissionFormMode}
        title={admissionFormMode === 'view_print' ? 'Official Student Admission Form (Printable)' : 'New Student Admission Application'}
      />

      {/* 1-Click Formal Enrollment Wizard Modal */}
      <Modal
        isOpen={showEnrollModal}
        onClose={() => setShowEnrollModal(false)}
        title="Approve & Complete Formal Student Enrollment"
        subtitle={`Applicant: ${selectedAdmission?.studentName} (#${selectedAdmission?.applicationNumber})`}
        maxWidth="md"
      >
        <form onSubmit={handleEnrollStudent} className="space-y-4">
          <div className="p-3.5 bg-purple-500/10 rounded-xl border border-purple-500/20 text-xs space-y-1">
            <span className="font-bold text-purple-300 block">Enrollment Automation Actions:</span>
            <p className="text-slate-300">1. Transfers all 7 sections of student data into the permanent Academic Roster.</p>
            <p className="text-slate-300">2. Issues the initial School Fee & Admission Voucher automatically.</p>
            <p className="text-slate-300">3. Generates Student Portal credentials for online result and timetable viewing.</p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Enrolled Class</label>
            <select
              value={enrollClassId}
              onChange={(e) => setEnrollClassId(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-purple-400"
            >
              {classes.map(c => (
                <option key={c.id} value={c.id} className="bg-slate-900 text-white">{c.name}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Enrolled Section</label>
              <select
                value={enrollSectionId}
                onChange={(e) => setEnrollSectionId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-purple-400"
              >
                {sections.filter(s => s.classId === enrollClassId).map(s => (
                  <option key={s.id} value={s.id} className="bg-slate-900 text-white">{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Assign Roll Number</label>
              <input
                type="text"
                value={enrollRollNumber}
                onChange={(e) => setEnrollRollNumber(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-purple-400 backdrop-blur-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={() => setShowEnrollModal(false)}
              className="px-4 py-2 text-xs text-slate-300 hover:bg-white/10 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isEnrolling}
              className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-purple-500/20 transition-all"
            >
              {isEnrolling ? 'Enrolling...' : 'Confirm Admission & Enroll'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Student Portal Credentials & Login Pass Modal */}
      <StudentCredentialsModal
        isOpen={showCredentialsModal}
        onClose={() => {
          setShowCredentialsModal(false);
          setCredentialsStudent(null);
          setCredentialsAdmission(null);
          setCredentialsData(null);
        }}
        student={credentialsStudent}
        admission={credentialsAdmission}
        credentials={credentialsData}
        onLoginAsStudent={(username) => {
          switchRole('student', username);
        }}
      />
    </div>
  );
};
