import React, { useState, useEffect } from 'react';
import { Teacher, ClassItem, Subject } from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { checkUserPermission } from '../../utils/rbac';
import { Modal } from '../common/Modal';
import confetti from 'canvas-confetti';
import { downloadElementAsPDF } from '../../utils/pdfExport';
import { printDocument } from '../../utils/printDocument';
import { PrintableDocument } from '../common/PrintableDocument';
import { PrintButton } from '../common/PrintButton';
import {
  Users,
  Search,
  Plus,
  Mail,
  Phone,
  BookOpen,
  Edit2,
  Calendar,
  Briefcase,
  GraduationCap,
  Printer,
  Download,
  FileText,
  CheckCircle2,
  UserCheck,
  Lock
} from 'lucide-react';

export const TeachersModule: React.FC = () => {
  const { currentUser } = useAuth();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showA4PrintModal, setShowA4PrintModal] = useState(false);
  const [printTeacher, setPrintTeacher] = useState<any | null>(null);
  const [selectedTeacher, setSelectedTeacher] = useState<Partial<any> | null>(null);
  const [activeTab, setActiveTab] = useState<number>(1);
  const [loading, setLoading] = useState(true);

  const isPrincipal = currentUser?.role === 'principal';
  const canCreateTeacher = checkUserPermission(currentUser, 'teachers.create') && !isPrincipal;
  const canEditTeacher = checkUserPermission(currentUser, 'teachers.edit') && !isPrincipal;

  const loadData = async () => {
    try {
      const [tchs, cls, subs] = await Promise.all([
        api.getTeachers({
          department: selectedDept || undefined,
          search: searchQuery || undefined
        }),
        api.getClasses(),
        api.getSubjects()
      ]);
      setTeachers(tchs);
      setClasses(cls);
      setSubjects(subs);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedDept, searchQuery]);

  const handleSaveTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeacher) return;
    try {
      const saved = await api.saveTeacher(selectedTeacher);
      setShowAddModal(false);

      // Auto-open A4 print form modal immediately upon submission (like student enrollment!)
      setPrintTeacher(saved || selectedTeacher);
      setShowA4PrintModal(true);

      setSelectedTeacher(null);
      await loadData();
      try { confetti({ particleCount: 90, spread: 65, origin: { y: 0.6 } }); } catch (err) {}
    } catch (e) {
      alert('Failed to save teacher record');
    }
  };

  const handleOpenHiringForm = () => {
    setSelectedTeacher({
      fullName: '',
      fatherName: '',
      gender: 'Male',
      dateOfBirth: '',
      cnic: '',
      phone: '+92 300 ',
      whatsappNumber: '',
      email: '',
      currentAddress: '',
      permanentAddress: '',
      teacherCode: `TCH-${Math.floor(100 + Math.random() * 900)}`,
      department: 'Mathematics',
      designation: 'Senior Teacher',
      postApplyingFor: 'Secondary Teacher',
      experienceYears: 2,
      previousSchool: '',
      previousDesignation: '',
      previousSalary: '',
      expectedSalary: '',
      availableFrom: new Date().toISOString().split('T')[0],
      employmentType: 'Full Time',
      qualification: 'M.Sc. Mathematics',
      specialization: 'Pure Mathematics',
      joiningDate: new Date().toISOString().split('T')[0],
      status: 'active',
      applicationStatus: 'Applied',
      finalDecision: 'Hire',
      qualificationsList: [
        { level: 'Matric', degree: 'Science', institute: 'Govt High School', passingYear: '2015', marks: '85%' },
        { level: 'Intermediate', degree: 'F.Sc Pre-Engineering', institute: 'Govt College', passingYear: '2017', marks: '78%' },
        { level: 'Graduation', degree: 'B.Sc Math/Phys', institute: 'University', passingYear: '2020', marks: '3.4 CGPA' },
        { level: 'Masters', degree: 'M.Sc Mathematics', institute: 'University', passingYear: '2022', marks: '3.6 CGPA' },
        { level: 'B.Ed / M.Ed', degree: 'B.Ed', institute: 'College of Education', passingYear: '2023', marks: 'A Grade' }
      ],
      documentsList: {
        cnicCopy: true,
        eduCerts: true,
        expCerts: false,
        cvResume: true,
        passportPhoto: true,
        otherDocs: false
      },
      interviewDetails: {
        interviewDate: new Date().toISOString().split('T')[0],
        interviewedBy: 'Principal & Academic Incharge',
        interviewScore: '85/100',
        demoClassDate: new Date().toISOString().split('T')[0],
        demoClassScore: '90/100',
        interviewRemarks: 'Strong command over subject matter and excellent classroom delivery.'
      },
      salaryEmployment: {
        basicSalary: '45,000 PKR',
        allowances: '5,000 PKR',
        probationPeriod: '3 Months',
        contractType: 'Permanent',
        workingHours: '08:00 AM - 02:00 PM',
        salaryPaymentMethod: 'Bank Transfer'
      },
      assignedClasses: classes.length > 0 ? [classes[0].id] : ['cls-09'],
      assignedSubjects: subjects.length > 0 ? [subjects[0].id] : ['sub-mth-09']
    });
    setActiveTab(1);
    setShowAddModal(true);
  };

  const handlePrintBlankForm = () => {
    setPrintTeacher({
      teacherCode: `TCH-${Math.floor(100 + Math.random() * 900)}`,
      fullName: '________________________________________',
      fatherName: '________________________________________',
      gender: 'Male [  ]   Female [  ]   Other [  ]',
      dateOfBirth: 'DD / MM / YYYY',
      cnic: '_____-________-_',
      phone: '+92 3__ _________',
      email: '________________________________________',
      currentAddress: '____________________________________________________________________',
      postApplyingFor: '________________________________________',
      department: '________________________________________',
      designation: '________________________________________',
      experienceYears: '____',
      previousSchool: '________________________________________',
      expectedSalary: '________________ PKR',
      joiningDate: new Date().toISOString().split('T')[0],
      qualificationsList: [
        { level: 'Matric', degree: '______________________', institute: '______________________', passingYear: '20__', marks: '______' },
        { level: 'Intermediate', degree: '______________________', institute: '______________________', passingYear: '20__', marks: '______' },
        { level: 'Graduation', degree: '______________________', institute: '______________________', passingYear: '20__', marks: '______' },
        { level: 'Masters', degree: '______________________', institute: '______________________', passingYear: '20__', marks: '______' },
        { level: 'B.Ed / M.Ed', degree: '______________________', institute: '______________________', passingYear: '20__', marks: '______' },
      ],
      interviewDetails: {
        interviewScore: '_____ / 100',
        demoClassScore: '_____ / 100'
      },
      applicationStatus: 'Applied / Walk-In',
      finalDecision: 'Under Evaluation'
    });
    setShowA4PrintModal(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-400" />
            <span>Academic Faculty & Teacher Hiring Management</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            7-Section Teacher Application Form, Principal & Incharge roles, credentials, and A4 print export
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="print-blank-form-button"
            onClick={handlePrintBlankForm}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/20 font-semibold rounded-xl text-xs transition-all shadow-md cursor-pointer"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            <span>Download Blank Form (PDF)</span>
          </button>
          {canCreateTeacher ? (
            <button
              id="add-teacher-button"
              onClick={handleOpenHiringForm}
              className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-emerald-500/20 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>New Teacher Hiring Form</span>
            </button>
          ) : (
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/80 border border-white/10 rounded-xl text-[11px] text-slate-400">
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              <span>Hiring / Deletion: Super Admin Only</span>
            </div>
          )}
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 glass-panel p-4 rounded-2xl shadow-xl shadow-black/20">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search teachers by name, teacher code, specialization..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-400 backdrop-blur-sm"
          />
        </div>

        <div>
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-400"
          >
            <option value="" className="bg-slate-900 text-white">All Departments</option>
            <option value="Mathematics" className="bg-slate-900 text-white">Mathematics</option>
            <option value="Physical Sciences" className="bg-slate-900 text-white">Physical Sciences</option>
            <option value="Biological Sciences" className="bg-slate-900 text-white">Biological Sciences</option>
            <option value="Languages & Literature" className="bg-slate-900 text-white">Languages & Literature</option>
            <option value="Social Studies & History" className="bg-slate-900 text-white">Social Studies & History</option>
            <option value="Computer Science" className="bg-slate-900 text-white">Computer Science</option>
          </select>
        </div>
      </div>

      {/* Teacher Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {teachers.map((teacher) => (
          <div key={teacher.id} className="glass-panel rounded-2xl p-5 shadow-xl shadow-black/20 flex flex-col justify-between hover:border-emerald-500/30 transition-all">
            <div>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={teacher.profilePicture || teacher.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80'}
                    alt={teacher.fullName}
                    className="w-12 h-12 rounded-2xl object-cover border border-white/20 shadow-sm"
                  />
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <span>{teacher.fullName}</span>
                      {teacher.designation && (
                        <span className="text-[11px] px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 font-semibold">
                          {teacher.designation}
                        </span>
                      )}
                    </h3>
                    <p className="text-[11px] font-mono text-emerald-400 font-semibold">{teacher.teacherCode}</p>
                    <span className="text-[11px] text-slate-400">{teacher.department}</span>
                  </div>
                </div>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full font-semibold uppercase bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  {teacher.status || 'Active'}
                </span>
              </div>

              <div className="mt-4 space-y-1.5 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{teacher.qualification} — {teacher.specialization || teacher.department}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">
                    {isPrincipal ? (
                      <span className="text-slate-400 font-mono text-[11px] inline-flex items-center gap-1">
                        <Lock className="w-3 h-3 text-amber-400" /> Confidential
                      </span>
                    ) : (
                      teacher.email
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>
                    {isPrincipal ? (
                      <span className="text-slate-400 font-mono text-[11px] inline-flex items-center gap-1">
                        <Lock className="w-3 h-3 text-amber-400" /> Restricted
                      </span>
                    ) : (
                      teacher.phone
                    )}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-white/10">
                <span className="text-[11px] font-bold uppercase text-slate-400 block mb-1.5">Assigned Classes & Subjects</span>
                <div className="flex flex-wrap gap-1.5">
                  {teacher.assignedClasses && Array.isArray(teacher.assignedClasses) && teacher.assignedClasses.length > 0 ? (
                    teacher.assignedClasses.map((item, idx) => {
                      const isObj = typeof item === 'object' && item !== null;
                      const cId = isObj ? (item as any).classId : String(item);
                      const subId = isObj ? (item as any).subjectId : undefined;
                      const uniqueKey = isObj
                        ? ((item as any).id || `${cId}-${subId || ''}-${idx}`)
                        : `cls-${cId}-${idx}`;

                      const cls = classes.find((c) => c.id === cId);
                      const sub = subId ? subjects.find((s) => s.id === subId) : null;

                      const classNameText = cls ? cls.name : cId;
                      const displayText = sub ? `${classNameText} • ${sub.name || sub.code}` : classNameText;

                      return (
                        <span
                          key={uniqueKey}
                          className="text-[11px] bg-white/10 text-slate-200 font-medium px-2.5 py-0.5 rounded-lg border border-white/10"
                        >
                          {displayText}
                        </span>
                      );
                    })
                  ) : (
                    <span className="text-[11px] text-slate-500 italic">No assigned classes</span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
              {isPrincipal ? (
                <span className="inline-flex items-center gap-1.5 text-[11px] text-amber-300/90 font-semibold bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20">
                  <Lock className="w-3.5 h-3.5 text-amber-400" /> Details & Edit Restricted
                </span>
              ) : (
                <>
                  <button
                    onClick={() => {
                      setPrintTeacher(teacher);
                      setShowA4PrintModal(true);
                    }}
                    className="text-xs text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-1 transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>A4 Print View</span>
                  </button>
                  {canEditTeacher && (
                    <button
                      id={`edit-teacher-${teacher.id}-button`}
                      onClick={() => {
                        setSelectedTeacher(teacher);
                        setActiveTab(1);
                        setShowAddModal(true);
                      }}
                      className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1 transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit Profile</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* 7-Section Teacher Hiring Form Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title={selectedTeacher?.id ? 'Edit Faculty Record' : 'Teacher Hiring Application Form (7 Sections)'}
        subtitle="Complete hiring dossier: Personal, Professional, Qualifications, Documents, Interview, Decision & Salary"
        maxWidth="3xl"
      >
        {selectedTeacher && (
          <form onSubmit={handleSaveTeacher} className="space-y-6">
            {/* Tab Navigation for 7 Sections */}
            <div className="flex overflow-x-auto gap-1 pb-2 border-b border-white/10 scrollbar-none">
              {[
                { id: 1, label: '1. Personal' },
                { id: 2, label: '2. Professional' },
                { id: 3, label: '3. Education' },
                { id: 4, label: '4. Documents' },
                { id: 5, label: '5. Interview' },
                { id: 6, label: '6. Decision' },
                { id: 7, label: '7. Salary & Job' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                    activeTab === tab.id
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'bg-white/5 text-slate-400 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Section 1: Personal Information */}
            {activeTab === 1 && (
              <div className="space-y-4 animate-fadeIn">
                <h3 className="text-xs font-bold uppercase text-emerald-400 tracking-wider">1. Personal Information</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name*</label>
                    <input
                      type="text"
                      value={selectedTeacher.fullName || ''}
                      onChange={(e) => setSelectedTeacher({ ...selectedTeacher, fullName: e.target.value })}
                      required
                      placeholder="e.g. Sir Muhammad Ali"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Father / Husband Name</label>
                    <input
                      type="text"
                      value={selectedTeacher.fatherName || ''}
                      onChange={(e) => setSelectedTeacher({ ...selectedTeacher, fatherName: e.target.value })}
                      placeholder="e.g. Ahmed Ali"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Gender*</label>
                    <select
                      value={selectedTeacher.gender || 'Male'}
                      onChange={(e) => setSelectedTeacher({ ...selectedTeacher, gender: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                    >
                      <option value="Male" className="bg-slate-900 text-white">Male</option>
                      <option value="Female" className="bg-slate-900 text-white">Female</option>
                      <option value="Other" className="bg-slate-900 text-white">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Date of Birth*</label>
                    <input
                      type="date"
                      value={selectedTeacher.dateOfBirth || '1992-05-14'}
                      onChange={(e) => setSelectedTeacher({ ...selectedTeacher, dateOfBirth: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">CNIC / B-Form No.</label>
                    <input
                      type="text"
                      value={selectedTeacher.cnic || ''}
                      onChange={(e) => setSelectedTeacher({ ...selectedTeacher, cnic: e.target.value })}
                      placeholder="35202-1234567-1"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Contact Number*</label>
                    <input
                      type="text"
                      value={selectedTeacher.phone || ''}
                      onChange={(e) => setSelectedTeacher({ ...selectedTeacher, phone: e.target.value })}
                      placeholder="+92 300 5566778"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">WhatsApp Number</label>
                    <input
                      type="text"
                      value={selectedTeacher.whatsappNumber || ''}
                      onChange={(e) => setSelectedTeacher({ ...selectedTeacher, whatsappNumber: e.target.value })}
                      placeholder="+92 300 5566778"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Email Address</label>
                    <input
                      type="email"
                      value={selectedTeacher.email || ''}
                      onChange={(e) => setSelectedTeacher({ ...selectedTeacher, email: e.target.value })}
                      placeholder="teacher@school.edu.pk"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Current Address</label>
                    <textarea
                      rows={2}
                      value={selectedTeacher.currentAddress || ''}
                      onChange={(e) => setSelectedTeacher({ ...selectedTeacher, currentAddress: e.target.value })}
                      placeholder="House #12, Street #3, City..."
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Permanent Address</label>
                    <textarea
                      rows={2}
                      value={selectedTeacher.permanentAddress || ''}
                      onChange={(e) => setSelectedTeacher({ ...selectedTeacher, permanentAddress: e.target.value })}
                      placeholder="Hometown address..."
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Section 2: Professional Information */}
            {activeTab === 2 && (
              <div className="space-y-4 animate-fadeIn">
                <h3 className="text-xs font-bold uppercase text-emerald-400 tracking-wider">2. Professional Information</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Post Applying For*</label>
                    <select
                      value={selectedTeacher.postApplyingFor || 'Secondary Teacher'}
                      onChange={(e) => setSelectedTeacher({ ...selectedTeacher, postApplyingFor: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                    >
                      <option value="Montessori Teacher">Montessori Teacher</option>
                      <option value="Primary Teacher">Primary Teacher</option>
                      <option value="Elementary Teacher">Elementary Teacher</option>
                      <option value="Secondary Teacher">Secondary Teacher</option>
                      <option value="Subject Specialist">Subject Specialist</option>
                      <option value="Coordinator">Coordinator</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Department / Subject*</label>
                    <select
                      value={selectedTeacher.department || 'Mathematics'}
                      onChange={(e) => setSelectedTeacher({ ...selectedTeacher, department: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                    >
                      <option value="Mathematics">Mathematics</option>
                      <option value="Physical Sciences">Physical Sciences</option>
                      <option value="Biological Sciences">Biological Sciences</option>
                      <option value="Languages & Literature">Languages & Literature</option>
                      <option value="Social Studies & History">Social Studies & History</option>
                      <option value="Computer Science">Computer Science</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Teaching Experience*</label>
                    <select
                      value={selectedTeacher.experienceYears || 2}
                      onChange={(e) => setSelectedTeacher({ ...selectedTeacher, experienceYears: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                    >
                      <option value={0}>Fresher</option>
                      <option value={1}>1–2 Years</option>
                      <option value={3}>3–5 Years</option>
                      <option value={6}>5+ Years</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Previous School / Organization</label>
                    <input
                      type="text"
                      value={selectedTeacher.previousSchool || ''}
                      onChange={(e) => setSelectedTeacher({ ...selectedTeacher, previousSchool: e.target.value })}
                      placeholder="e.g. Beaconhouse / Public School"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Previous Designation</label>
                    <input
                      type="text"
                      value={selectedTeacher.previousDesignation || ''}
                      onChange={(e) => setSelectedTeacher({ ...selectedTeacher, previousDesignation: e.target.value })}
                      placeholder="e.g. Math Teacher"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Previous Salary</label>
                    <input
                      type="text"
                      value={selectedTeacher.previousSalary || ''}
                      onChange={(e) => setSelectedTeacher({ ...selectedTeacher, previousSalary: e.target.value })}
                      placeholder="e.g. 35,000 PKR"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Expected Salary*</label>
                    <input
                      type="text"
                      value={selectedTeacher.expectedSalary || ''}
                      onChange={(e) => setSelectedTeacher({ ...selectedTeacher, expectedSalary: e.target.value })}
                      placeholder="e.g. 45,000 PKR"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Employment Type*</label>
                    <select
                      value={selectedTeacher.employmentType || 'Full Time'}
                      onChange={(e) => setSelectedTeacher({ ...selectedTeacher, employmentType: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                    >
                      <option value="Full Time">Full Time</option>
                      <option value="Part Time">Part Time</option>
                      <option value="Visiting">Visiting</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Section 3: Education */}
            {activeTab === 3 && (
              <div className="space-y-4 animate-fadeIn">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase text-emerald-400 tracking-wider">3. Educational Qualifications</h3>
                  <button
                    type="button"
                    onClick={() => {
                      const list = selectedTeacher.qualificationsList || [];
                      setSelectedTeacher({
                        ...selectedTeacher,
                        qualificationsList: [...list, { level: 'Other', degree: '', institute: '', passingYear: '2024', marks: '' }]
                      });
                    }}
                    className="text-[11px] px-2.5 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-lg font-semibold hover:bg-emerald-500/30"
                  >
                    + Add Qualification
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead className="bg-white/5 text-slate-200 uppercase text-[11px]">
                      <tr>
                        <th className="p-2">Level</th>
                        <th className="p-2">Degree / Certificate</th>
                        <th className="p-2">Institute</th>
                        <th className="p-2">Year</th>
                        <th className="p-2">Marks / CGPA</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {selectedTeacher.qualificationsList?.map((q: any, idx: number) => (
                        <tr key={idx}>
                          <td className="p-2 font-semibold text-white">{q.level}</td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={q.degree}
                              onChange={(e) => {
                                const list = [...selectedTeacher.qualificationsList];
                                list[idx].degree = e.target.value;
                                setSelectedTeacher({ ...selectedTeacher, qualificationsList: list });
                              }}
                              className="w-full bg-slate-900 border border-white/15 rounded px-2 py-1 text-xs text-white"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={q.institute}
                              onChange={(e) => {
                                const list = [...selectedTeacher.qualificationsList];
                                list[idx].institute = e.target.value;
                                setSelectedTeacher({ ...selectedTeacher, qualificationsList: list });
                              }}
                              className="w-full bg-slate-900 border border-white/15 rounded px-2 py-1 text-xs text-white"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={q.passingYear}
                              onChange={(e) => {
                                const list = [...selectedTeacher.qualificationsList];
                                list[idx].passingYear = e.target.value;
                                setSelectedTeacher({ ...selectedTeacher, qualificationsList: list });
                              }}
                              className="w-20 bg-slate-900 border border-white/15 rounded px-2 py-1 text-xs text-white"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={q.marks}
                              onChange={(e) => {
                                const list = [...selectedTeacher.qualificationsList];
                                list[idx].marks = e.target.value;
                                setSelectedTeacher({ ...selectedTeacher, qualificationsList: list });
                              }}
                              className="w-24 bg-slate-900 border border-white/15 rounded px-2 py-1 text-xs text-white"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Section 4: Documents */}
            {activeTab === 4 && (
              <div className="space-y-4 animate-fadeIn">
                <h3 className="text-xs font-bold uppercase text-emerald-400 tracking-wider">4. Submitted Documents Checklist</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[
                    { key: 'cnicCopy', label: 'CNIC Copy' },
                    { key: 'eduCerts', label: 'Educational Certificates' },
                    { key: 'expCerts', label: 'Experience Certificates' },
                    { key: 'cvResume', label: 'CV / Resume' },
                    { key: 'passportPhoto', label: 'Passport Size Photo' },
                    { key: 'otherDocs', label: 'Other Documents' },
                  ].map((doc) => {
                    const checked = selectedTeacher.documentsList?.[doc.key] || false;
                    return (
                      <label
                        key={doc.key}
                        className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer transition-all ${
                          checked ? 'bg-emerald-500/10 border-emerald-500/30 text-white' : 'bg-white/5 border-white/10 text-slate-400'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const docs = { ...(selectedTeacher.documentsList || {}) };
                            docs[doc.key] = e.target.checked;
                            setSelectedTeacher({ ...selectedTeacher, documentsList: docs });
                          }}
                          className="rounded border-white/20 bg-slate-900 text-emerald-500 focus:ring-0"
                        />
                        <span className="text-xs font-medium">{doc.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Section 5: Interview Details */}
            {activeTab === 5 && (
              <div className="space-y-4 animate-fadeIn">
                <h3 className="text-xs font-bold uppercase text-emerald-400 tracking-wider">5. Interview & Demo Class Evaluation</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Interview Date</label>
                    <input
                      type="date"
                      value={selectedTeacher.interviewDetails?.interviewDate || ''}
                      onChange={(e) => {
                        const inv = { ...(selectedTeacher.interviewDetails || {}) };
                        inv.interviewDate = e.target.value;
                        setSelectedTeacher({ ...selectedTeacher, interviewDetails: inv });
                      }}
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Interviewed By</label>
                    <input
                      type="text"
                      value={selectedTeacher.interviewDetails?.interviewedBy || ''}
                      onChange={(e) => {
                        const inv = { ...(selectedTeacher.interviewDetails || {}) };
                        inv.interviewedBy = e.target.value;
                        setSelectedTeacher({ ...selectedTeacher, interviewDetails: inv });
                      }}
                      placeholder="Principal & Panel"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Interview Score</label>
                    <input
                      type="text"
                      value={selectedTeacher.interviewDetails?.interviewScore || ''}
                      onChange={(e) => {
                        const inv = { ...(selectedTeacher.interviewDetails || {}) };
                        inv.interviewScore = e.target.value;
                        setSelectedTeacher({ ...selectedTeacher, interviewDetails: inv });
                      }}
                      placeholder="85/100"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Demo Class Score</label>
                    <input
                      type="text"
                      value={selectedTeacher.interviewDetails?.demoClassScore || ''}
                      onChange={(e) => {
                        const inv = { ...(selectedTeacher.interviewDetails || {}) };
                        inv.demoClassScore = e.target.value;
                        setSelectedTeacher({ ...selectedTeacher, interviewDetails: inv });
                      }}
                      placeholder="90/100"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Interview Remarks</label>
                  <textarea
                    rows={3}
                    value={selectedTeacher.interviewDetails?.interviewRemarks || ''}
                    onChange={(e) => {
                      const inv = { ...(selectedTeacher.interviewDetails || {}) };
                      inv.interviewRemarks = e.target.value;
                      setSelectedTeacher({ ...selectedTeacher, interviewDetails: inv });
                    }}
                    placeholder="Candidate demonstrated great interactive teaching methods..."
                    className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* Section 6: Hiring Decision */}
            {activeTab === 6 && (
              <div className="space-y-4 animate-fadeIn">
                <h3 className="text-xs font-bold uppercase text-emerald-400 tracking-wider">6. Hiring Status & Final Decision</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Application Status</label>
                    <select
                      value={selectedTeacher.applicationStatus || 'Applied'}
                      onChange={(e) => setSelectedTeacher({ ...selectedTeacher, applicationStatus: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                    >
                      <option value="Applied">Applied</option>
                      <option value="Shortlisted">Shortlisted</option>
                      <option value="Interview">Interview</option>
                      <option value="Demo">Demo</option>
                      <option value="Selected">Selected</option>
                      <option value="Rejected">Rejected</option>
                      <option value="On Hold">On Hold</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Final Decision</label>
                    <select
                      value={selectedTeacher.finalDecision || 'Hire'}
                      onChange={(e) => setSelectedTeacher({ ...selectedTeacher, finalDecision: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                    >
                      <option value="Hire">Hire</option>
                      <option value="Reject">Reject</option>
                      <option value="Hold">Hold</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Joining Date</label>
                    <input
                      type="date"
                      value={selectedTeacher.joiningDate || ''}
                      onChange={(e) => setSelectedTeacher({ ...selectedTeacher, joiningDate: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Section 7: Salary & Employment */}
            {activeTab === 7 && (
              <div className="space-y-4 animate-fadeIn">
                <h3 className="text-xs font-bold uppercase text-emerald-400 tracking-wider">7. Salary & Employment Package</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Basic Salary</label>
                    <input
                      type="text"
                      value={selectedTeacher.salaryEmployment?.basicSalary || ''}
                      onChange={(e) => {
                        const sal = { ...(selectedTeacher.salaryEmployment || {}) };
                        sal.basicSalary = e.target.value;
                        setSelectedTeacher({ ...selectedTeacher, salaryEmployment: sal });
                      }}
                      placeholder="45,000 PKR"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Allowances</label>
                    <input
                      type="text"
                      value={selectedTeacher.salaryEmployment?.allowances || ''}
                      onChange={(e) => {
                        const sal = { ...(selectedTeacher.salaryEmployment || {}) };
                        sal.allowances = e.target.value;
                        setSelectedTeacher({ ...selectedTeacher, salaryEmployment: sal });
                      }}
                      placeholder="5,000 PKR"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Probation Period</label>
                    <input
                      type="text"
                      value={selectedTeacher.salaryEmployment?.probationPeriod || ''}
                      onChange={(e) => {
                        const sal = { ...(selectedTeacher.salaryEmployment || {}) };
                        sal.probationPeriod = e.target.value;
                        setSelectedTeacher({ ...selectedTeacher, salaryEmployment: sal });
                      }}
                      placeholder="3 Months"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Contract Type</label>
                    <input
                      type="text"
                      value={selectedTeacher.salaryEmployment?.contractType || ''}
                      onChange={(e) => {
                        const sal = { ...(selectedTeacher.salaryEmployment || {}) };
                        sal.contractType = e.target.value;
                        setSelectedTeacher({ ...selectedTeacher, salaryEmployment: sal });
                      }}
                      placeholder="Permanent"
                      className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 text-xs text-slate-300 hover:bg-white/10 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  id="print-form-in-modal-button"
                  onClick={() => {
                    setPrintTeacher(selectedTeacher);
                    setShowA4PrintModal(true);
                  }}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/20 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-md"
                >
                  <Printer className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Print Form (A4)</span>
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-purple-500/20 transition-all"
                >
                  Save & Schedule Interview
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-emerald-500/20 transition-all"
                >
                  Save Application
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>

      {/* A4 Print / PDF Preview Modal */}
      {showA4PrintModal && printTeacher && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/80 backdrop-blur-md p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white text-slate-900 w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden my-2 sm:my-6 flex flex-col relative">
            {/* Print Header Toolbar (Sticky at Top) */}
            <div className="bg-slate-900 text-white px-4 py-3 sm:px-6 sm:py-4 flex items-center justify-between sticky top-0 z-30 border-b border-slate-800 shadow-md">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/30">
                  <Printer className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-white">Teacher Application Form — A4 Print View</h3>
                  <p className="text-[11px] text-slate-400 hidden sm:block">Supreme Public School • Official Hiring Dossier</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  id="download-teacher-pdf-button"
                  onClick={() => downloadElementAsPDF('printable-teacher-a4-dossier', `Teacher_Hiring_Form_${printTeacher.teacherCode || 'Dossier'}.pdf`)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-600/20 flex items-center gap-2 transition-all border border-blue-400/30"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Form (PDF)</span>
                </button>
                <PrintButton
                  id="print-teacher-a4-button"
                  targetId="printable-teacher-a4-dossier"
                  documentTitle={`Teacher_Hiring_Form_${printTeacher.teacherCode || 'Dossier'}`}
                  pageSize="A4"
                  orientation="portrait"
                  label="Print A4 Page"
                  variant="emerald"
                />
                <button
                  onClick={() => setShowA4PrintModal(false)}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10 rounded-xl text-xs font-semibold transition-all"
                >
                  Close
                </button>
              </div>
            </div>

            {/* A4 Printable Sheet */}
            <PrintableDocument id="printable-teacher-a4-dossier" pageSize="A4" orientation="portrait" className="p-6 sm:p-8 space-y-3 font-sans text-xs bg-white text-slate-800 max-w-[210mm] mx-auto min-h-[297mm] w-full overflow-x-auto flex flex-col justify-between">
              <div>
                {/* School Header */}
                <div className="flex items-start justify-between border-b-2 border-blue-900 pb-3 mb-3">
                  <div className="flex gap-3 items-center">
                    <div className="w-14 h-14 bg-white border border-slate-300 p-1 rounded-xl flex items-center justify-center shadow-sm shrink-0 overflow-hidden">
                      <img
                        src="/logo.jpg"
                        alt="Supreme Public School Logo"
                        className="w-full h-full object-contain rounded-lg"
                      />
                    </div>
                    <div>
                      <h1 className="text-xl font-black uppercase tracking-tight text-blue-950 leading-none">SUPREME PUBLIC SCHOOL</h1>
                      <p className="text-slate-700 text-[11px] font-semibold mt-1">Freoz Kay Nagra, Tehsil Pasrur, District Sialkot, Punjab, Pakistan</p>
                      <p className="text-[11px] text-slate-600 font-mono mt-0.5">📞 03471718129 • ✉️ sps.ferozkaynagra@gmail.com • Reg #: SPS-REG-2018-7821</p>
                      <p className="text-[11px] text-slate-500 font-mono mt-0.5">Application Serial No: <span className="font-bold text-blue-900">{printTeacher.teacherCode}</span></p>
                    </div>
                  </div>
                  {/* Passport Photo Box */}
                  <div className="w-20 h-24 border-2 border-dashed border-slate-400 bg-slate-50 flex flex-col items-center justify-center text-center p-1 rounded-lg shrink-0">
                    {printTeacher.profilePicture || printTeacher.avatar ? (
                      <img
                        src={printTeacher.profilePicture || printTeacher.avatar}
                        alt="Passport Photo"
                        className="w-full h-full object-cover rounded"
                      />
                    ) : (
                      <span className="text-[11px] text-slate-400 font-medium">Passport Size Photo</span>
                    )}
                  </div>
                </div>

                {/* 1. Personal Section */}
                <div className="mb-3">
                  <h2 className="text-[11px] font-bold uppercase bg-slate-100 px-2.5 py-0.5 border-l-4 border-blue-900 text-blue-950 mb-1.5">
                    1. Personal Details
                  </h2>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 px-1 text-[10.5px]">
                    <div><strong>Full Name:</strong> {printTeacher.fullName || '________________________________________'}</div>
                    <div><strong>Father / Husband Name:</strong> {printTeacher.fatherName || '________________________________________'}</div>
                    <div>
                      <strong>Gender & DOB:</strong>{' '}
                      {printTeacher.gender ? (
                        <>Male [{printTeacher.gender.toLowerCase() === 'male' ? '✓' : ' '}] Female [{printTeacher.gender.toLowerCase() === 'female' ? '✓' : ' '}] Other [{printTeacher.gender.toLowerCase() === 'other' ? '✓' : ' '}]</>
                      ) : (
                        <>Male [ ] Female [ ] Other [ ]</>
                      )}{' '}
                      ({printTeacher.dateOfBirth || '___ / ___ / _____'})
                    </div>
                    <div><strong>CNIC / B-Form No:</strong> {printTeacher.cnic || '_____-________-_'}</div>
                    <div><strong>Contact Phone:</strong> {printTeacher.phone || '+92 3__ _________'}</div>
                    <div><strong>WhatsApp Number:</strong> {printTeacher.whatsappNumber || printTeacher.phone || '+92 3__ _________'}</div>
                    <div><strong>Email Address:</strong> {printTeacher.email || '________________________________________'}</div>
                    <div><strong>Current Address:</strong> {printTeacher.currentAddress || '____________________________________'}</div>
                  </div>
                </div>

                {/* 2. Professional Section */}
                <div className="mb-3">
                  <h2 className="text-[11px] font-bold uppercase bg-slate-100 px-2.5 py-0.5 border-l-4 border-blue-900 text-blue-950 mb-1.5">
                    2. Professional Information & Applied Post
                  </h2>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 px-1 text-[10.5px]">
                    <div><strong>Post Applying For:</strong> {printTeacher.postApplyingFor || '________________________________________'}</div>
                    <div><strong>Department / Subject:</strong> {printTeacher.department || '________________________________________'}</div>
                    <div><strong>Teaching Experience:</strong> {printTeacher.experienceYears ? `${printTeacher.experienceYears} Years` : '____ Years'}</div>
                    <div><strong>Previous School:</strong> {printTeacher.previousSchool || '________________________________________'}</div>
                    <div><strong>Previous Salary:</strong> {printTeacher.previousSalary || '________________ PKR'}</div>
                    <div><strong>Expected Salary:</strong> {printTeacher.expectedSalary || '________________ PKR'}</div>
                  </div>
                </div>

                {/* 3. Educational Qualifications */}
                <div className="mb-3">
                  <h2 className="text-[11px] font-bold uppercase bg-slate-100 px-2.5 py-0.5 border-l-4 border-blue-900 text-blue-950 mb-1.5">
                    3. Educational Qualifications
                  </h2>
                  <table className="w-full border-collapse border border-slate-300 text-left text-[11px] mb-1">
                    <thead>
                      <tr className="bg-slate-100 text-slate-800 font-bold">
                        <th className="border border-slate-300 p-1">Level</th>
                        <th className="border border-slate-300 p-1">Degree / Certificate</th>
                        <th className="border border-slate-300 p-1">Institute</th>
                        <th className="border border-slate-300 p-1">Year</th>
                        <th className="border border-slate-300 p-1">Marks / CGPA</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(printTeacher.qualificationsList && printTeacher.qualificationsList.length > 0
                        ? printTeacher.qualificationsList
                        : [
                            { level: 'Matric', degree: '', institute: '', passingYear: '', marks: '' },
                            { level: 'Intermediate', degree: '', institute: '', passingYear: '', marks: '' },
                            { level: 'Graduation', degree: '', institute: '', passingYear: '', marks: '' },
                            { level: 'Masters', degree: '', institute: '', passingYear: '', marks: '' },
                            { level: 'B.Ed / M.Ed', degree: '', institute: '', passingYear: '', marks: '' },
                          ]
                      ).slice(0, 4).map((q: any, i: number) => (
                        <tr key={i}>
                          <td className="border border-slate-300 p-1 font-semibold">{q.level}</td>
                          <td className="border border-slate-300 p-1">{q.degree || '____________________'}</td>
                          <td className="border border-slate-300 p-1">{q.institute || '____________________'}</td>
                          <td className="border border-slate-300 p-1">{q.passingYear || '20__'}</td>
                          <td className="border border-slate-300 p-1">{q.marks || '______'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* 4. Documents Checklist & 5. Interview Scores */}
                <div className="grid grid-cols-2 gap-3 mb-3">
                  <div>
                    <h2 className="text-[11px] font-bold uppercase bg-slate-100 px-2.5 py-0.5 border-l-4 border-blue-900 text-blue-950 mb-1">
                      4. Submitted Documents
                    </h2>
                    <div className="grid grid-cols-2 gap-1 px-1 text-[9.5px] text-slate-800 border border-slate-200 p-1.5 rounded">
                      <div>[ {printTeacher.documentsList?.cnicCopy ? '✓' : '  '} ] CNIC Copy</div>
                      <div>[ {printTeacher.documentsList?.eduCerts ? '✓' : '  '} ] Academic Degrees</div>
                      <div>[ {printTeacher.documentsList?.expCerts ? '✓' : '  '} ] Experience Certs</div>
                      <div>[ {printTeacher.documentsList?.cvResume ? '✓' : '  '} ] CV / Resume</div>
                      <div>[ {printTeacher.documentsList?.passportPhoto ? '✓' : '  '} ] Photos</div>
                      <div>[ {printTeacher.documentsList?.otherDocs ? '✓' : '  '} ] NOC / Other</div>
                    </div>
                  </div>

                  <div>
                    <h2 className="text-[11px] font-bold uppercase bg-slate-100 px-2.5 py-0.5 border-l-4 border-blue-900 text-blue-950 mb-1">
                      5. Interview Evaluation
                    </h2>
                    <div className="space-y-0.5 px-2 text-[11px] border border-slate-200 p-1.5 rounded bg-slate-50/50">
                      <div><strong>Interview Score:</strong> {printTeacher.interviewDetails?.interviewScore || '____ / 100'}</div>
                      <div><strong>Demo Class Score:</strong> {printTeacher.interviewDetails?.demoClassScore || '____ / 100'}</div>
                      <div><strong>Remarks:</strong> {printTeacher.interviewDetails?.interviewRemarks || '________________________________________'}</div>
                    </div>
                  </div>
                </div>

                {/* 6. Decision & 7. Salary Package */}
                <div className="mb-3">
                  <h2 className="text-[11px] font-bold uppercase bg-slate-100 px-2.5 py-0.5 border-l-4 border-blue-900 text-blue-950 mb-1">
                    6. Hiring Decision & Salary Package
                  </h2>
                  <div className="grid grid-cols-3 gap-x-4 gap-y-1 px-2 text-[11px] border border-slate-200 p-1.5 rounded">
                    <div><strong>Application Status:</strong> {printTeacher.applicationStatus || 'Under Evaluation'}</div>
                    <div><strong>Final Decision:</strong> <span className="font-bold text-blue-950">{printTeacher.finalDecision || 'Pending'}</span></div>
                    <div><strong>Joining Date:</strong> {printTeacher.joiningDate || 'DD / MM / YYYY'}</div>
                    <div><strong>Basic Salary:</strong> {printTeacher.salaryEmployment?.basicSalary || '________________ PKR'}</div>
                    <div><strong>Allowances:</strong> {printTeacher.salaryEmployment?.allowances || '________________ PKR'}</div>
                    <div><strong>Probation:</strong> {printTeacher.salaryEmployment?.probationPeriod || '____ Months'}</div>
                  </div>
                </div>
              </div>

              {/* Signatures & Official Stamp */}
              <div className="pt-6 border-t border-slate-400 flex justify-between items-end text-slate-800 text-[11px]">
                <div className="text-center">
                  <div className="w-36 border-b border-slate-400 mb-1"></div>
                  <span className="font-semibold">Applicant Signature</span>
                </div>

                <div className="text-center">
                  <div className="w-36 border-b border-slate-400 mb-1"></div>
                  <span className="font-semibold">Academic Incharge</span>
                </div>

                <div className="text-center">
                  <div className="w-40 border-b-2 border-blue-950 mb-1"></div>
                  <span className="font-bold text-blue-950">Principal / Director</span>
                  <div className="text-[8.5px] text-slate-500 mt-0.5">(Official Stamp & Sign)</div>
                </div>
              </div>
            </PrintableDocument>
          </div>
        </div>
      )}
    </div>
  );
};
