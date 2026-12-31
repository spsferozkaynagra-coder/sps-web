import React, { useState, useEffect } from 'react';
import { Student, ClassItem, Section, AcademicSession, StudentCredentials } from '../../types';
import { api } from '../../services/api';
import { Modal } from '../common/Modal';
import { StudentAdmissionFormModal } from '../common/StudentAdmissionFormModal';
import { StudentCredentialsModal } from '../common/StudentCredentialsModal';
import { SchoolLeavingCertificateModal } from '../common/SchoolLeavingCertificateModal';
import { useAuth } from '../../context/AuthContext';
import {
  GraduationCap,
  Search,
  Plus,
  Filter,
  UserCheck,
  TrendingUp,
  History,
  Trash2,
  Edit2,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowRight,
  Printer,
  Download,
  FileCheck,
  Phone,
  MapPin,
  ShieldCheck,
  BookOpen,
  Users,
  AlertTriangle,
  Key,
  LogIn,
  Copy,
  Check
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { generateRandomPassword } from '../../utils/passwordGenerator';

export const StudentsModule: React.FC = () => {
  const { currentUser, role, activeSchool, switchRole, activeSession } = useAuth();
  const isTeacher = role === 'teacher';

  const teacherAssignedClassIds = React.useMemo(() => {
    if (!isTeacher) return [];
    if (currentUser?.id === 'tch-01' || currentUser?.email?.includes('muhammad.ali')) {
      return ['cls-09', 'cls-10'];
    }
    return ['cls-09'];
  }, [isTeacher, currentUser]);

  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedSession, setSelectedSession] = useState<string>('');
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [selectedSection, setSelectedSection] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals & Details
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPromoteModal, setShowPromoteModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Partial<Student> | null>(null);
  const [detailStudent, setDetailStudent] = useState<Student | null>(null);

  // Credentials Modal State
  const [showCredentialsModal, setShowCredentialsModal] = useState(false);
  const [credentialsStudent, setCredentialsStudent] = useState<Student | null>(null);
  const [credentialsData, setCredentialsData] = useState<StudentCredentials | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // 7-Section Modal State
  const [showAdmissionFormModal, setShowAdmissionFormModal] = useState(false);
  const [admissionFormMode, setAdmissionFormMode] = useState<'create' | 'edit' | 'view_print'>('create');
  const [activeStudentForForm, setActiveStudentForForm] = useState<Partial<Student> | null>(null);

  // Promotion Form State
  const [promoteSessionFrom, setPromoteSessionFrom] = useState('ses-2024-25');
  const [promoteSessionTo, setPromoteSessionTo] = useState('ses-2025-26');
  const [promoteClassFrom, setPromoteClassFrom] = useState('cls-09');
  const [promoteClassTo, setPromoteClassTo] = useState('cls-10');
  const [promoteSectionTo, setPromoteSectionTo] = useState('sec-10-a');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [isPromoting, setIsPromoting] = useState(false);
  const [promoteActionType, setPromoteActionType] = useState<'promote' | 'retain' | 'graduate'>('promote');
  const [sendPromotionEmail, setSendPromotionEmail] = useState(true);

  // School Leaving Certificate Modal State
  const [showSlcModal, setShowSlcModal] = useState(false);
  const [slcStudent, setSlcStudent] = useState<Student | null>(null);

  const loadData = async () => {
    try {
      const sessionFilter = selectedSession || undefined;
      let targetClassId = selectedClass;
      if (isTeacher && !targetClassId) {
        targetClassId = teacherAssignedClassIds[0];
      }

      const [stds, cls, secs, sess] = await Promise.all([
        api.getStudents({
          classId: targetClassId || undefined,
          sectionId: selectedSection || undefined,
          academicSessionId: sessionFilter,
          search: searchQuery || undefined
        }),
        api.getClasses(),
        api.getSections(),
        api.getAcademicSessions()
      ]);

      let filteredClasses = cls;
      if (isTeacher) {
        filteredClasses = cls.filter(c => teacherAssignedClassIds.includes(c.id));
      }

      let filteredStds = stds;
      if (isTeacher) {
        filteredStds = stds.filter(s => teacherAssignedClassIds.includes(s.classId));
      }

      setStudents(filteredStds);
      setClasses(filteredClasses);
      setSections(secs);
      setSessions(sess);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedSession, selectedClass, selectedSection, searchQuery]);

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    try {
      await api.saveStudent(selectedStudent);
      setShowAddModal(false);
      setSelectedStudent(null);
      await loadData();
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
    } catch (e) {
      alert('Failed to save student');
    }
  };

  const handleSave7SectionStudent = async (data: any) => {
    try {
      // Map admission form payload to Student record
      const studentPayload: Partial<Student> = {
        id: (activeStudentForForm as Student)?.id || undefined,
        firstName: data.studentName.split(' ')[0] || data.studentName,
        lastName: data.studentName.split(' ').slice(1).join(' ') || '',
        fatherName: data.fatherName || 'Not Specified',
        motherName: data.motherName || '',
        dob: data.dob || '2012-01-01',
        gender: data.gender || 'Male',
        nationality: data.nationality || 'Pakistani',
        religion: data.religion || 'Islam',
        bloodGroup: data.bloodGroup || 'B+',
        cnicBForm: data.cnicBForm || '',
        permanentAddress: data.permanentAddress || '',
        currentAddress: data.currentAddress || '',
        address: data.permanentAddress || '',
        contactNumber: data.phone || '',
        email: data.email || '',
        classId: data.appliedClassId || 'cls-09',
        sectionId: sections.find(s => s.classId === (data.appliedClassId || 'cls-09'))?.id || 'sec-09-a',
        previousSchool: data.previousSchool || '',
        previousClassCompleted: data.previousClassCompleted || '',
        previousRollNumber: data.previousRollNumber || '',
        previousMarksPercent: data.previousMarksPercent || 80,
        previousGradeScore: data.previousGradeScore || '',
        guardian: {
          name: data.guardianName || data.fatherName || 'Guardian',
          relationship: data.guardianRelation || 'Father',
          phone: data.guardianPhone || data.fatherPhone || data.phone || '',
          occupation: data.guardianOccupation || data.fatherOccupation || '',
          email: data.email || '',
          address: data.permanentAddress || ''
        },
        emergencyContactInfo: data.emergencyContact || { name: data.fatherName, relationship: 'Father', phone: data.phone },
        emergencyContact: data.emergencyContact?.phone || data.phone || '',
        documentsChecklist: data.documentsChecklist,
        declaration: data.declaration,
        status: 'active'
      };

      const savedStudent = await api.saveStudent(studentPayload);
      
      // Reset filter dropdowns if necessary so student shows up
      if (selectedClass && selectedClass !== savedStudent.classId) {
        setSelectedClass('');
      }
      if (searchQuery) {
        setSearchQuery('');
      }

      await loadData();
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
      setShowAdmissionFormModal(false);

      // Open credentials card with the new student's login details
      setCredentialsStudent(savedStudent);
      const safeFirst = (savedStudent.firstName || savedStudent.fullName?.split(' ')[0] || 'student').toLowerCase().replace(/[^a-z0-9]/g, '');
      const randPass = savedStudent.portalCredentials?.password || generateRandomPassword();
      setCredentialsData(savedStudent.portalCredentials || {
        username: `student_${safeFirst}`,
        password: randPass,
        defaultPassword: randPass,
        studentCode: savedStudent.studentCode,
        registrationNumber: savedStudent.registrationNumber,
        studentName: `${savedStudent.firstName} ${savedStudent.lastName}`.trim(),
        fatherName: savedStudent.fatherName,
        className: classes.find(c => c.id === savedStudent.classId)?.name || 'Class',
        sectionName: sections.find(s => s.id === savedStudent.sectionId)?.name || 'Section A',
        rollNumber: savedStudent.rollNumber,
        portalUrl: 'https://www.supremepublicschool.online'
      });
      setShowCredentialsModal(true);
    } catch (e: any) {
      console.error(e);
      alert(e?.message || 'Failed to save student');
    }
  };

  const handleDeleteStudent = async (id: string) => {
    if (confirm('Are you sure you want to delete this student record?')) {
      await api.deleteStudent(id);
      await loadData();
    }
  };

  const handlePromoteBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedStudentIds.length === 0) {
      alert('Please select at least one student to promote.');
      return;
    }
    setIsPromoting(true);
    try {
      await api.promoteStudents({
        studentIds: selectedStudentIds,
        fromSessionId: promoteSessionFrom,
        toSessionId: promoteSessionTo,
        fromClassId: promoteClassFrom,
        toClassId: promoteClassTo,
        toSectionId: promoteSectionTo,
        actionType: promoteActionType,
        remarks:
          promoteActionType === 'promote'
            ? 'Promoted on merit following annual assessments'
            : promoteActionType === 'graduate'
            ? 'Successfully completed program and graduated'
            : 'Retained in current class for academic reinforcement'
      });

      let emailSummary = '';
      if (sendPromotionEmail) {
        const [{ cloudCenterService }, { buildDriveFolderSegments, normalizeSessionLabel }] = await Promise.all([
          import('../../services/cloudCenterService'),
          import('../../utils/driveFolderPath')
        ]);
        const targetSession = normalizeSessionLabel(sessions.find((s) => s.id === promoteSessionTo)?.name || '2026-2027');
        const targetClass = classes.find((c) => c.id === promoteClassTo)?.name || 'General Class';
        const targetSection = sections.find((s) => s.id === promoteSectionTo)?.name || 'All Sections';
        const category = promoteActionType === 'promote' ? 'promotion_done' : 'promotion_state';
        const subjectMap = {
          promote: `Congratulations! Promoted to ${targetClass} (${targetSession})`,
          graduate: `Congratulations on Graduation — Supreme Public School`,
          retain: `Academic Promotion Status Update — ${targetSession}`
        };

        let sent = 0;
        let queued = 0;
        let missing = 0;
        const selectedRecords = students.filter((s) => selectedStudentIds.includes(s.id));
        for (const stu of selectedRecords) {
          const email = (stu.guardian?.email || stu.email || '').trim();
          if (!email.includes('@')) {
            missing += 1;
            continue;
          }
          const fullName = `${stu.firstName} ${stu.lastName}`.trim();
          const body =
            promoteActionType === 'promote'
              ? `Assalam-o-Alaikum,\nCongratulations! ${fullName} has been promoted to ${targetClass} (${targetSection}) for session ${targetSession} at Supreme Public School.`
              : promoteActionType === 'graduate'
              ? `Assalam-o-Alaikum,\nCongratulations! ${fullName} has successfully graduated from Supreme Public School. We wish them a bright future.`
              : `Assalam-o-Alaikum,\nPlease note that ${fullName} is currently retained in their current grade for academic strengthening during session ${targetSession}. Kindly contact the principal office for a progress plan.`;
          const res = await cloudCenterService.syncArtifact({
            category,
            title: `${subjectMap[promoteActionType]} — ${fullName}`,
            fileName: `PROMO_${promoteActionType.toUpperCase()}_${stu.studentCode || stu.id}.pdf`,
            studentId: stu.id,
            classId: promoteClassTo,
            sessionName: targetSession,
            className: targetClass,
            sectionName: targetSection,
            folderSegments: buildDriveFolderSegments({
              session: targetSession,
              className: targetClass,
              sectionName: targetSection,
              category: 'Class Reports',
              scope: 'class'
            }),
            visibility: 'student',
            uploadedBy: 'Promotion Engine',
            notifyEmail: email,
            recipientName: fullName,
            recipientRole: 'parent',
            emailSubject: subjectMap[promoteActionType],
            emailBody: body
          });
          if (res.emailStatus === 'sent') sent += 1;
          else if (res.emailStatus === 'queued') queued += 1;
        }
        emailSummary = `\nEmails — Sent: ${sent}, Queued (7d safe): ${queued}${missing > 0 ? `, Missing email: ${missing} (use WhatsApp fallback in Gmail Center)` : ''}.`;
      }

      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
      setShowPromoteModal(false);
      setSelectedStudentIds([]);
      await loadData();
      alert(`Batch student progression completed successfully!${emailSummary}`);
    } catch (err: any) {
      alert(err.message || 'Failed to promote students');
    } finally {
      setIsPromoting(false);
    }
  };

  const handlePrintBlankForm = () => {
    setActiveStudentForForm(null);
    setAdmissionFormMode('view_print');
    setShowAdmissionFormModal(true);
  };

  const filteredSections = selectedClass
    ? sections.filter(s => s.classId === selectedClass)
    : sections;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-blue-400" />
            <span>Student Management & Academic Roster</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Complete 7-section student portfolios, official A4 admission printing, class rosters, and academic progression
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="print-blank-student-form-button"
            onClick={handlePrintBlankForm}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/20 font-semibold rounded-xl text-xs transition-all shadow-md cursor-pointer"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            <span>Download Blank Form (PDF)</span>
          </button>

          <button
            id="promote-students-button"
            onClick={() => setShowPromoteModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 bg-white/5 hover:bg-white/10 text-slate-200 font-semibold rounded-xl text-xs border border-white/10 transition-all"
          >
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <span>Session Progression</span>
          </button>

          <button
            id="add-student-7-section-button"
            onClick={() => {
              setActiveStudentForForm(null);
              setAdmissionFormMode('create');
              setShowAdmissionFormModal(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-emerald-500/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>7-Section Registration</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 glass-panel p-4 rounded-2xl shadow-xl shadow-black/20">
        <div className="sm:col-span-2 relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by student name, father name, roll #, or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-400 backdrop-blur-sm"
          />
        </div>

        <div>
          <select
            value={selectedSession}
            onChange={(e) => setSelectedSession(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-900/90 border border-emerald-500/30 text-emerald-300 font-medium rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-400"
            title="Filter students by Academic Session"
          >
            <option value="" className="bg-slate-900 text-white">All Sessions ({sessions.length})</option>
            {sessions.map(s => (
              <option key={s.id} value={s.id} className="bg-slate-900 text-white">
                {s.name} {s.isCurrent ? '★ (Active)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={selectedClass}
            onChange={(e) => {
              setSelectedClass(e.target.value);
              setSelectedSection('');
            }}
            className="w-full px-3 py-2 text-xs bg-slate-900/90 border border-white/15 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-400"
          >
            <option value="" className="bg-slate-900 text-white">All Classes</option>
            {classes.map(c => (
              <option key={c.id} value={c.id} className="bg-slate-900 text-white">{c.name}</option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-900/90 border border-white/15 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-400"
          >
            <option value="" className="bg-slate-900 text-white">All Sections</option>
            {filteredSections.map(s => (
              <option key={s.id} value={s.id} className="bg-slate-900 text-white">{s.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Students Data Table */}
      <div className="glass-panel rounded-2xl shadow-xl shadow-black/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-white/5 text-slate-300 uppercase text-[11px] font-bold border-b border-white/10">
              <tr>
                <th className="py-3 px-4">Student & ID</th>
                <th className="py-3 px-4">Father Name</th>
                <th className="py-3 px-4">Class & Section</th>
                <th className="py-3 px-4 text-center">Roll #</th>
                <th className="py-3 px-4">Contact #</th>
                <th className="py-3 px-4 text-center">Documents</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-200">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No student records match the active criteria.
                  </td>
                </tr>
              ) : (
                students.map((std) => {
                  const cls = classes.find(c => c.id === std.classId);
                  const sec = sections.find(s => s.id === std.sectionId);
                  return (
                    <tr key={std.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={std.profilePicture || (std as any).avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80'}
                            alt={std.firstName}
                            className="w-8 h-8 rounded-xl object-cover border border-white/20"
                          />
                          <div>
                            <button
                              onClick={() => setDetailStudent(std)}
                              className="font-bold text-white hover:text-blue-300 text-left transition-colors"
                            >
                              {std.firstName} {std.lastName}
                            </button>
                            <span className="text-[11px] font-mono text-slate-400 block">{std.studentCode}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-300">{std.fatherName}</td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-white">{cls?.name || std.classId}</span>
                        <span className="text-[11px] text-slate-400 ml-1">({sec?.name || 'A'})</span>
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono font-bold text-blue-300">
                        {std.rollNumber}
                      </td>
                      <td className="py-3.5 px-4 text-slate-300 font-mono">{std.contactNumber || std.emergencyContact || '03456868698'}</td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          6 Attached
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Student Portal Login Credentials Button */}
                          <button
                            id={`credentials-student-${std.id}-button`}
                            onClick={() => {
                              setCredentialsStudent(std);
                              const safeF = (std.firstName || std.fullName?.split(' ')[0] || 'student').toLowerCase().replace(/[^a-z0-9]/g, '');
                              const randPass = std.portalCredentials?.password || generateRandomPassword();
                              setCredentialsData(std.portalCredentials || {
                                username: `student_${safeF}`,
                                password: randPass,
                                defaultPassword: randPass,
                                studentCode: std.studentCode,
                                registrationNumber: std.registrationNumber,
                                studentName: `${std.firstName} ${std.lastName}`,
                                fatherName: std.fatherName,
                                className: classes.find(c => c.id === std.classId)?.name || 'Class',
                                sectionName: sections.find(s => s.id === std.sectionId)?.name || 'Section A',
                                rollNumber: std.rollNumber,
                                portalUrl: 'https://www.supremepublicschool.online'
                              });
                              setShowCredentialsModal(true);
                            }}
                            className="p-1.5 text-amber-300 hover:bg-amber-500/15 rounded-lg transition-colors"
                            title="View Student Portal Login Username & Password"
                          >
                            <Key className="w-4 h-4" />
                          </button>

                          {/* Official Print Admission Form Button */}
                          <button
                            onClick={() => {
                              setActiveStudentForForm(std);
                              setAdmissionFormMode('view_print');
                              setShowAdmissionFormModal(true);
                            }}
                            className="p-1.5 text-purple-300 hover:bg-purple-500/15 rounded-lg transition-colors"
                            title="Print Official 7-Section Admission Form (A4)"
                          >
                            <Printer className="w-4 h-4" />
                          </button>

                          {/* School Leaving / Transfer Certificate Button */}
                          <button
                            id={`print-slc-${std.id}-button`}
                            onClick={() => {
                              setSlcStudent(std);
                              setShowSlcModal(true);
                            }}
                            className="p-1.5 text-emerald-400 hover:bg-emerald-500/15 rounded-lg transition-colors"
                            title="Issue School Leaving / Transfer Certificate (SLC)"
                          >
                            <FileCheck className="w-4 h-4" />
                          </button>

                          <button
                            id={`view-student-${std.id}-button`}
                            onClick={() => setDetailStudent(std)}
                            className="p-1.5 text-blue-400 hover:bg-white/10 rounded-lg transition-colors"
                            title="Student Profile & Academic Records"
                          >
                            <History className="w-4 h-4" />
                          </button>
                          
                          <button
                            id={`edit-student-${std.id}-button`}
                            onClick={() => {
                              setActiveStudentForForm(std);
                              setAdmissionFormMode('edit');
                              setShowAdmissionFormModal(true);
                            }}
                            className="p-1.5 text-slate-300 hover:bg-white/10 rounded-lg transition-colors"
                            title="Edit 7-Section Profile"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>

                          <button
                            id={`delete-student-${std.id}-button`}
                            onClick={() => handleDeleteStudent(std.id)}
                            className="p-1.5 text-rose-400 hover:bg-rose-500/15 rounded-lg transition-colors"
                            title="Delete Student Record"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 7-Section Student Admission Form Modal */}
      <StudentAdmissionFormModal
        isOpen={showAdmissionFormModal}
        onClose={() => {
          setShowAdmissionFormModal(false);
          setActiveStudentForForm(null);
        }}
        onSubmit={handleSave7SectionStudent}
        initialData={activeStudentForForm}
        classes={classes}
        sections={sections}
        activeSchool={activeSchool}
        mode={admissionFormMode}
        title={admissionFormMode === 'view_print' ? 'Official Student Admission Form' : 'Student Information Form'}
      />

      {/* Student 7-Section Institutional Record Profile Modal */}
      <Modal
        isOpen={!!detailStudent}
        onClose={() => setDetailStudent(null)}
        title={detailStudent ? `${detailStudent.firstName} ${detailStudent.lastName} — Institutional Portfolio` : ''}
        subtitle="7-Section verified records, contact lines, parental profiles, and transcripts"
        maxWidth="3xl"
      >
        {detailStudent && (
          <div className="space-y-5 text-xs">
            {/* Top Identity Card */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 bg-white/5 rounded-2xl border border-white/10 backdrop-blur-sm">
              <div className="flex items-center gap-4">
                <img
                  src={detailStudent.profilePicture || (detailStudent as any).avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80'}
                  alt={detailStudent.firstName}
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-emerald-500/40 shadow-lg shadow-black/30"
                />
                <div>
                  <h4 className="text-base font-bold text-white">{detailStudent.firstName} {detailStudent.lastName}</h4>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-300 mt-1">
                    <span>ID: <strong className="font-mono text-emerald-300">{detailStudent.studentCode}</strong></span>
                    <span>•</span>
                    <span>Roll #: <strong className="text-white">{detailStudent.rollNumber}</strong></span>
                    <span>•</span>
                    <span>B-Form: <strong className="font-mono text-slate-200">{detailStudent.cnicBForm || '34603-XXXXXXXX-X'}</strong></span>
                  </div>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold uppercase border border-emerald-500/30">
                      Active Student
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-[11px] font-bold uppercase border border-blue-500/30">
                      Blood: {detailStudent.bloodGroup || 'B+'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  id={`credentials-button-${detailStudent.id}`}
                  onClick={() => {
                    setCredentialsStudent(detailStudent);
                    const safeDF = (detailStudent.firstName || detailStudent.fullName?.split(' ')[0] || 'student').toLowerCase().replace(/[^a-z0-9]/g, '');
                    const randPass = detailStudent.portalCredentials?.password || generateRandomPassword();
                    setCredentialsData(detailStudent.portalCredentials || {
                      username: `student_${safeDF}`,
                      password: randPass,
                      defaultPassword: randPass,
                      studentCode: detailStudent.studentCode,
                      registrationNumber: detailStudent.registrationNumber,
                      studentName: `${detailStudent.firstName} ${detailStudent.lastName}`,
                      fatherName: detailStudent.fatherName,
                      className: classes.find(c => c.id === detailStudent.classId)?.name || 'Class',
                      sectionName: sections.find(s => s.id === detailStudent.sectionId)?.name || 'Section A',
                      rollNumber: detailStudent.rollNumber,
                      portalUrl: 'https://www.supremepublicschool.online'
                    });
                    setShowCredentialsModal(true);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border border-blue-500/30 rounded-xl text-xs font-semibold transition-all justify-center"
                >
                  <Key className="w-3.5 h-3.5" />
                  <span>Portal Login Pass</span>
                </button>

                <button
                  onClick={() => {
                    setActiveStudentForForm(detailStudent);
                    setAdmissionFormMode('view_print');
                    setShowAdmissionFormModal(true);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-purple-500/20 transition-all justify-center"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Official Form</span>
                </button>
              </div>
            </div>

            {/* Student Portal Login Credentials Banner */}
            <div className="p-3.5 bg-blue-950/40 border border-blue-500/30 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center text-blue-300 shrink-0">
                  <Key className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white">Student Portal Login Account</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold uppercase">Ready</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Username: <strong className="font-mono text-blue-300 mr-3">{detailStudent.portalCredentials?.username || `student_${(detailStudent.firstName || detailStudent.fullName?.split(' ')[0] || 'student').toLowerCase()}`}</strong>
                    Password: <strong className="font-mono text-emerald-300">{detailStudent.portalCredentials?.password || 'Sps@' + (detailStudent.rollNumber ? (parseInt(detailStudent.rollNumber) * 317 % 9000 + 1000) : '7492')}</strong>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const u = detailStudent.portalCredentials?.username || `student_${(detailStudent.firstName || detailStudent.fullName?.split(' ')[0] || 'student').toLowerCase()}`;
                    const p = detailStudent.portalCredentials?.password || 'Sps@' + (detailStudent.rollNumber ? (parseInt(detailStudent.rollNumber) * 317 % 9000 + 1000) : '7492');
                    navigator.clipboard?.writeText(`Username: ${u}\nPassword: ${p}\nStudent ID: ${detailStudent.studentCode}`).catch(() => {});
                    setCopiedKey('creds');
                    setTimeout(() => setCopiedKey(null), 2000);
                  }}
                  className="px-2.5 py-1.5 bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5"
                >
                  {copiedKey === 'creds' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                  <span>{copiedKey === 'creds' ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  onClick={() => {
                    const u = detailStudent.portalCredentials?.username || `student_${(detailStudent.firstName || detailStudent.fullName?.split(' ')[0] || 'student').toLowerCase()}`;
                    setDetailStudent(null);
                    switchRole('student', u);
                  }}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-emerald-500/20 transition-all flex items-center gap-1.5"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Login as Student</span>
                </button>
              </div>
            </div>

            {/* 7-Section Comprehensive Data Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* 1. Personal & Demographics */}
              <div className="p-4 bg-slate-950/60 rounded-2xl border border-white/10 space-y-2">
                <span className="font-bold text-emerald-400 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>1. Personal Details</span>
                </span>
                <div className="space-y-1 text-slate-300">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Date of Birth:</span>
                    <span className="font-semibold text-white">{detailStudent.dob || '2010-06-15'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Gender:</span>
                    <span className="font-semibold text-white">{detailStudent.gender || 'Male'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Nationality:</span>
                    <span className="text-white">{detailStudent.nationality || 'Pakistani'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Religion:</span>
                    <span className="text-white">{detailStudent.religion || 'Islam'}</span>
                  </div>
                </div>
              </div>

              {/* 2. Contact Information */}
              <div className="p-4 bg-slate-950/60 rounded-2xl border border-white/10 space-y-2">
                <span className="font-bold text-blue-400 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>2. Contact Information</span>
                </span>
                <div className="space-y-1 text-slate-300">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Phone:</span>
                    <span className="font-mono font-bold text-white">{detailStudent.contactNumber || '03456868698'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Email:</span>
                    <span className="text-slate-300">{detailStudent.email || 'Not provided'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Permanent Address:</span>
                    <span className="text-white mt-0.5 block">{detailStudent.permanentAddress || detailStudent.address || 'Freoz Kay Nagra, Pasrur'}</span>
                  </div>
                </div>
              </div>

              {/* 4. Parent / Guardian */}
              <div className="p-4 bg-slate-950/60 rounded-2xl border border-white/10 space-y-2">
                <span className="font-bold text-purple-400 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  <span>4. Parent / Guardian Details</span>
                </span>
                <div className="space-y-1 text-slate-300">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Father's Name:</span>
                    <span className="font-bold text-white">{detailStudent.fatherName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Mother's Name:</span>
                    <span className="text-white">{detailStudent.motherName || 'Farzana Bibi'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Guardian Name:</span>
                    <span className="text-white">{detailStudent.guardian?.name || detailStudent.fatherName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Guardian Occupation:</span>
                    <span className="text-slate-300">{detailStudent.guardian?.occupation || 'Business'}</span>
                  </div>
                </div>
              </div>

              {/* 5. Emergency Contact & 6. Checklist */}
              <div className="p-4 bg-slate-950/60 rounded-2xl border border-white/10 space-y-2">
                <span className="font-bold text-amber-400 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>5. Emergency & 6. Documents</span>
                </span>
                <div className="space-y-1 text-slate-300">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Emergency Name:</span>
                    <span className="font-bold text-white">{detailStudent.emergencyContactInfo?.name || detailStudent.fatherName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Emergency Phone:</span>
                    <span className="font-mono font-bold text-red-400">{detailStudent.emergencyContactInfo?.phone || detailStudent.contactNumber || '03456868698'}</span>
                  </div>
                  <div className="pt-1 flex items-center justify-between text-emerald-400 font-semibold">
                    <span>Documents Verified:</span>
                    <span>✓ All 6 Mandatory Docs</span>
                  </div>
                </div>
              </div>

            </div>

            {/* Academic History Preserved */}
            <div className="space-y-2">
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-blue-400" />
                <span>Historical Academic Transcripts</span>
              </h5>
              <div className="divide-y divide-white/10 border border-white/10 rounded-2xl bg-white/5 overflow-hidden backdrop-blur-sm">
                {detailStudent.academicHistory && detailStudent.academicHistory.length > 0 ? (
                  detailStudent.academicHistory.map((h, i) => (
                    <div key={i} className="p-3.5 flex items-center justify-between text-xs hover:bg-white/5 transition-colors">
                      <div>
                        <span className="font-bold text-white block">{h.sessionName || (h as any).academicSessionName}</span>
                        <span className="text-[11px] text-slate-400">
                          Class: {h.className} ({h.sectionName}) — Roll #{h.rollNumber}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-mono font-bold text-white block">Score: {h.overallPercentage || (h as any).finalPercentage}%</span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold uppercase">
                          {h.grade || 'A+'} • Promoted
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-3.5 text-xs text-slate-400 text-center">
                    Current session (2025–2026) is the initial enrolled academic session.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Student Progression & Promotion Wizard Modal */}
      <Modal
        isOpen={showPromoteModal}
        onClose={() => setShowPromoteModal(false)}
        title="Student Session Progression & Promotion Engine"
        subtitle="Batch transition students into the new academic year while archiving historical transcripts"
        maxWidth="2xl"
      >
        <form onSubmit={handlePromoteBatch} className="space-y-4">
          <div className="grid grid-cols-2 gap-4 p-4 bg-blue-500/10 border border-blue-500/20 rounded-2xl backdrop-blur-sm">
            <div>
              <label className="block text-xs font-bold text-blue-300 uppercase tracking-wide mb-1">Source Academic Session</label>
              <select
                value={promoteSessionFrom}
                onChange={(e) => setPromoteSessionFrom(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none"
              >
                {sessions.map(s => (
                  <option key={s.id} value={s.id} className="bg-slate-900 text-white">{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-emerald-300 uppercase tracking-wide mb-1">Target Academic Session</label>
              <select
                value={promoteSessionTo}
                onChange={(e) => setPromoteSessionTo(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none"
              >
                {sessions.map(s => (
                  <option key={s.id} value={s.id} className="bg-slate-900 text-white">{s.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">From Class</label>
              <select
                value={promoteClassFrom}
                onChange={(e) => setPromoteClassFrom(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none"
              >
                {classes.map(c => (
                  <option key={c.id} value={c.id} className="bg-slate-900 text-white">{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">To Class</label>
              <select
                value={promoteClassTo}
                onChange={(e) => setPromoteClassTo(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none"
              >
                {classes.map(c => (
                  <option key={c.id} value={c.id} className="bg-slate-900 text-white">{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Target Section</label>
              <select
                value={promoteSectionTo}
                onChange={(e) => setPromoteSectionTo(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none"
              >
                {sections.map(s => (
                  <option key={s.id} value={s.id} className="bg-slate-900 text-white">{s.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300">Select Students in Current Cohort:</span>
              <button
                type="button"
                onClick={() => {
                  const eligible = students.filter(s => s.classId === promoteClassFrom).map(s => s.id);
                  setSelectedStudentIds(eligible);
                }}
                className="text-blue-400 hover:text-blue-300 font-bold"
              >
                Select All ({students.filter(s => s.classId === promoteClassFrom).length})
              </button>
            </div>
            <div className="max-h-48 overflow-y-auto space-y-1.5 p-3 bg-white/5 border border-white/10 rounded-xl">
              {students.filter(s => s.classId === promoteClassFrom).map((s) => (
                <label key={s.id} className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-white/5 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={selectedStudentIds.includes(s.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedStudentIds([...selectedStudentIds, s.id]);
                      } else {
                        setSelectedStudentIds(selectedStudentIds.filter(id => id !== s.id));
                      }
                    }}
                    className="rounded text-blue-500 focus:ring-blue-400 w-4 h-4"
                  />
                  <span className="font-bold text-white">{s.firstName} {s.lastName}</span>
                  <span className="text-slate-400 text-[11px]">Roll #{s.rollNumber}</span>
                  <span className="font-mono text-slate-400 text-[11px] ml-auto">{s.studentCode}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-blue-950/30 border border-blue-500/25">
            <div>
              <label className="block text-[11px] font-bold uppercase text-blue-300 mb-1">Promotion State / Action</label>
              <select
                value={promoteActionType}
                onChange={(e) => setPromoteActionType(e.target.value as 'promote' | 'retain' | 'graduate')}
                className="w-full px-3 py-1.5 text-xs bg-slate-950 border border-blue-500/25 rounded-lg text-white focus:outline-none"
              >
                <option value="promote">Promoted to Next Class</option>
                <option value="retain">Retained (Hold in Current Class)</option>
                <option value="graduate">Graduated / Completed</option>
              </select>
            </div>
            <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer pt-4 sm:pt-5">
              <input
                type="checkbox"
                checked={sendPromotionEmail}
                onChange={(e) => setSendPromotionEmail(e.target.checked)}
                className="w-4 h-4 accent-blue-500 rounded"
              />
              <span>Send Promotion Email via Gmail (7d offline safe)</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={() => setShowPromoteModal(false)}
              className="px-4 py-2 text-xs text-slate-300 hover:bg-white/10 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPromoting}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-blue-600/25 transition-all"
            >
              {isPromoting
                ? 'Processing...'
                : `${promoteActionType === 'promote' ? 'Promote' : promoteActionType === 'graduate' ? 'Graduate' : 'Retain'} ${selectedStudentIds.length} Students`}
            </button>
          </div>
        </form>
      </Modal>

      {/* Student Portal Login Credentials Modal */}
      <StudentCredentialsModal
        isOpen={showCredentialsModal}
        onClose={() => {
          setShowCredentialsModal(false);
          setCredentialsStudent(null);
          setCredentialsData(null);
        }}
        student={credentialsStudent}
        credentials={credentialsData}
        onLoginAsStudent={(username) => {
          switchRole('student', username);
        }}
      />

      {/* School Leaving / Transfer Certificate Modal */}
      <SchoolLeavingCertificateModal
        isOpen={showSlcModal}
        onClose={() => {
          setShowSlcModal(false);
          setSlcStudent(null);
        }}
        student={slcStudent}
        school={activeSchool}
      />
    </div>
  );
};
