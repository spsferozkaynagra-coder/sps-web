import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Examination,
  ClassItem,
  Section,
  Subject,
  Student,
  ExamMark,
  School,
  AcademicSession,
  ExamSubjectSchedule
} from '../../types';
import { api } from '../../services/api';
import { ReportCardModal } from '../common/ReportCardModal';
import { BatchReportCardsModal } from '../common/BatchReportCardsModal';
import { printDocument } from '../../utils/printDocument';
import { PrintableDocument } from '../common/PrintableDocument';
import { PrintButton } from '../common/PrintButton';
import { Modal } from '../common/Modal';
import {
  Award,
  Calendar,
  Save,
  Printer,
  Search,
  CheckCircle2,
  TrendingUp,
  FileText,
  AlertCircle,
  Users,
  Sliders,
  Sparkles,
  RefreshCw,
  X,
  Keyboard,
  Layers,
  Trophy,
  Ticket,
  Plus,
  Trash2,
  Edit2,
  Clock,
  MapPin,
  Check,
  Download,
  BookOpen,
  HelpCircle,
  Target,
  Building2,
  CheckSquare,
  Square,
  Filter,
  UserCheck
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { ExamMarksTab } from './examinations/ExamMarksTab';
import { ExamDateSheetsTab } from './examinations/ExamDateSheetsTab';
import { ExamDirectoryTab } from './examinations/ExamDirectoryTab';
import { ExamMeritTab } from './examinations/ExamMeritTab';
import { ExamAdmitCardsTab } from './examinations/ExamAdmitCardsTab';
import { ExamModals } from './examinations/ExamModals';

export const ExaminationsModule: React.FC = () => {
  const { currentUser } = useAuth();
  const isTeacher = currentUser?.role === 'teacher';

  // Navigation Tabs (Ordered by Natural Exam Lifecycle Flow)
  const [activeTab, setActiveTab] = useState<'directory' | 'datesheets' | 'admitcards' | 'marks' | 'merit'>(isTeacher ? 'datesheets' : 'directory');

  // Core Data
  const [exams, setExams] = useState<Examination[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [existingMarks, setExistingMarks] = useState<ExamMark[]>([]);
  const [allMarks, setAllMarks] = useState<ExamMark[]>([]);
  const [schedules, setSchedules] = useState<ExamSubjectSchedule[]>([]);
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [school, setSchool] = useState<School | null>(null);

  // Real-time subjects state
  const [allSubjects, setAllSubjects] = useState<Subject[]>([]);
  const [dateSheetSubjects, setDateSheetSubjects] = useState<Subject[]>([]);
  const [isLoadingDateSheetSubjects, setIsLoadingDateSheetSubjects] = useState(false);

  // Directory Filters
  const [directoryScopeFilter, setDirectoryScopeFilter] = useState<'all' | 'school-wide' | 'class-specific'>('all');
  const [directorySearchQuery, setDirectorySearchQuery] = useState('');

  // Filter States for Marks Entry Tab
  const [selectedExamId, setSelectedExamId] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');

  // UI Controls for Marks Tab
  const [searchQuery, setSearchQuery] = useState('');
  const [showBulkPanel, setShowBulkPanel] = useState(false);
  const [maxMarksInput, setMaxMarksInput] = useState('100');
  const [isSaving, setIsSaving] = useState(false);

  // Spreadsheet state
  const [marksState, setMarksState] = useState<{ [studentId: string]: { obtained: number; total: number; remarks: string } }>({});

  // Student-wise Entry Mode States
  const [entryMode, setEntryMode] = useState<'subject' | 'student'>('subject');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [studentMarksState, setStudentMarksState] = useState<{ [subjectId: string]: { obtained: number; total: number; remarks: string } }>({});

  const loadStudentWiseData = async () => {
    if (!selectedClassId || !selectedStudentId) return;
    try {
      const [subsData, marksData] = await Promise.all([
        api.getSubjects(selectedClassId),
        api.getExamMarks({
          examId: selectedExamId || undefined,
          studentId: selectedStudentId
        })
      ]);
      setSubjects(subsData);

      const map: typeof studentMarksState = {};
      subsData.forEach(sub => {
        const found = marksData.find(m => m.subjectId === sub.id && m.examId === selectedExamId);
        map[sub.id] = {
          obtained: found ? found.obtainedMarks : 0,
          total: found ? found.totalMarks : (sub.totalMarks || 100),
          remarks: found?.remarks || ''
        };
      });
      setStudentMarksState(map);
    } catch (e) {
      console.error('Error loading student-wise marks:', e);
    }
  };

  useEffect(() => {
    if (entryMode === 'student' && students.length > 0) {
      if (!students.some(s => s.id === selectedStudentId)) {
        setSelectedStudentId(students[0].id);
      }
    }
  }, [entryMode, students, selectedStudentId]);

  useEffect(() => {
    if (entryMode === 'student' && selectedStudentId) {
      loadStudentWiseData();
    }
  }, [entryMode, selectedExamId, selectedStudentId, selectedSectionId]);

  const handleSaveStudentMarks = async () => {
    if (!selectedExamId || !selectedStudentId || !selectedClassId) {
      alert('Please select an Exam, Class, and Student before saving.');
      return;
    }

    setIsSaving(true);
    try {
      for (const sub of subjects) {
        const entry = studentMarksState[sub.id];
        if (entry) {
          const isAbsent = entry.remarks === 'ABSENT';
          const percentage = entry.total > 0 && !isAbsent ? Math.round((entry.obtained / entry.total) * 100) : 0;
          const grade = isAbsent ? 'F' : percentage >= 90 ? 'A+' : percentage >= 80 ? 'A' : percentage >= 70 ? 'B' : percentage >= 60 ? 'C' : percentage >= 50 ? 'D' : 'F';
          const passStatus = isAbsent ? 'fail' : percentage >= 40 ? 'pass' : 'fail';

          await api.saveExamMark({
            examId: selectedExamId,
            studentId: selectedStudentId,
            classId: selectedClassId,
            sectionId: selectedSectionId,
            subjectId: sub.id,
            totalMarks: entry.total,
            obtainedMarks: isAbsent ? 0 : entry.obtained,
            percentage,
            grade,
            passStatus,
            remarks: entry.remarks
          });
        }
      }
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
      alert('Student-wise examination marks saved successfully!');
      await loadStudentWiseData();
      await loadInitialData();
    } catch (e: any) {
      alert('Failed to save student marks: ' + e.message);
    } finally {
      setIsSaving(false);
    }
  };

  // Report Card Modals
  const [reportStudent, setReportStudent] = useState<Student | null>(null);
  const [studentMarksForReport, setStudentMarksForReport] = useState<ExamMark[]>([]);
  const [showReportCard, setShowReportCard] = useState(false);
  const [showBatchReportModal, setShowBatchReportModal] = useState(false);

  // Date Sheets Tab Modals & State
  const [selectedDateSheetExam, setSelectedDateSheetExam] = useState('');
  const [selectedDateSheetClass, setSelectedDateSheetClass] = useState('');
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<Partial<ExamSubjectSchedule> | null>(null);
  const [showPrintDateSheetModal, setShowPrintDateSheetModal] = useState(false);

  // Exams Directory Modals & State
  const [showExamModal, setShowExamModal] = useState(false);
  const [editingExam, setEditingExam] = useState<Partial<Examination> | null>(null);

  // Merit List Filters
  const [meritExamId, setMeritExamId] = useState('');
  const [meritClassId, setMeritClassId] = useState('');
  const [meritSectionId, setMeritSectionId] = useState('');
  const [meritScope, setMeritScope] = useState<'school' | 'class' | 'section'>('school');

  // Admit Cards Filters & Preview
  const [admitExamId, setAdmitExamId] = useState('');
  const [admitClassId, setAdmitClassId] = useState('');
  const [admitSectionId, setAdmitSectionId] = useState('');
  const [previewAdmitStudent, setPreviewAdmitStudent] = useState<Student | null>(null);
  const [showAdmitCardModal, setShowAdmitCardModal] = useState(false);

  // Load all foundational data
  const loadInitialData = async () => {
    try {
      const [examsData, clsData, secsData, allStdsData, allMarksData, schsData, sessData, schoolsData, allSubsData] = await Promise.all([
        api.getExaminations(),
        api.getClasses(),
        api.getSections(),
        api.getStudents(),
        api.getExamMarks({}),
        api.getExamSchedules(),
        api.getAcademicSessions(),
        api.getSchools(),
        api.getSubjects()
      ]);

      setExams(examsData);
      setClasses(clsData);
      setSections(secsData);
      setAllStudents(allStdsData);
      setAllMarks(allMarksData);
      setSchedules(schsData);
      setSessions(sessData);
      setSchool(schoolsData[0] || null);
      setAllSubjects(allSubsData || []);

      // Default selection if not already set
      if (!selectedExamId && examsData.length > 0) {
        setSelectedExamId(examsData[0].id);
        setSelectedDateSheetExam(examsData[0].id);
        setMeritExamId(examsData[0].id);
        setAdmitExamId(examsData[0].id);
      }
      if (!selectedClassId && clsData.length > 0) {
        setSelectedClassId(clsData[0].id);
        setSelectedDateSheetClass(clsData[0].id);
        setMeritClassId(clsData[0].id);
        setAdmitClassId(clsData[0].id);
      }
      if (!selectedSectionId && secsData.length > 0) {
        setSelectedSectionId(secsData[0].id);
      }
    } catch (e) {
      console.error('Error loading examination core data:', e);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  // Teacher's assigned class IDs if role is teacher
  const teacherAssignedClassIds = React.useMemo(() => {
    if (!isTeacher) return [];
    if (currentUser?.id === 'tch-01' || currentUser?.email?.includes('muhammad.ali')) {
      return ['cls-09', 'cls-10'];
    }
    return ['cls-09'];
  }, [isTeacher, currentUser]);

  // Helper to determine enrolled classes for a given exam
  const getExamEnrolledClasses = (examId: string): ClassItem[] => {
    const targetExam = exams.find(e => e.id === examId);
    let baseClasses = classes;
    if (!targetExam || !targetExam.classIds || targetExam.classIds.length === 0) {
      baseClasses = classes;
    } else {
      const matched = classes.filter(c => targetExam.classIds.includes(c.id));
      baseClasses = matched.length > 0 ? matched : classes;
    }

    if (isTeacher) {
      baseClasses = baseClasses.filter(c => teacherAssignedClassIds.includes(c.id));
    }
    return baseClasses;
  };

  const isExamSchoolWide = (exam: Examination): boolean => {
    if (!exam.classIds || exam.classIds.length === 0) return true;
    return exam.classIds.length >= classes.length;
  };

  // Auto-sync class selection when Exam changes across tabs to ensure we only select enrolled classes
  useEffect(() => {
    if (!selectedExamId || classes.length === 0) return;
    const enrolled = getExamEnrolledClasses(selectedExamId);
    if (enrolled.length > 0 && !enrolled.some(c => c.id === selectedClassId)) {
      setSelectedClassId(enrolled[0].id);
    }
  }, [selectedExamId, exams, classes]);

  useEffect(() => {
    if (!selectedDateSheetExam || classes.length === 0) return;
    const enrolled = getExamEnrolledClasses(selectedDateSheetExam);
    if (enrolled.length > 0 && !enrolled.some(c => c.id === selectedDateSheetClass)) {
      setSelectedDateSheetClass(enrolled[0].id);
    }
  }, [selectedDateSheetExam, exams, classes]);

  useEffect(() => {
    if (!admitExamId || classes.length === 0) return;
    const enrolled = getExamEnrolledClasses(admitExamId);
    if (enrolled.length > 0 && !enrolled.some(c => c.id === admitClassId)) {
      setAdmitClassId(enrolled[0].id);
    }
  }, [admitExamId, exams, classes]);

  useEffect(() => {
    if (!meritExamId || classes.length === 0) return;
    const enrolled = getExamEnrolledClasses(meritExamId);
    if (enrolled.length > 0 && !enrolled.some(c => c.id === meritClassId)) {
      setMeritClassId(enrolled[0].id);
    }
  }, [meritExamId, exams, classes]);

  // Helper to resolve any subject across date sheets, class scope, or global school catalogue
  const getSubjectById = (subjectId: string): Subject | undefined => {
    return dateSheetSubjects.find(s => s.id === subjectId) ||
           allSubjects.find(s => s.id === subjectId) ||
           subjects.find(s => s.id === subjectId);
  };

  // Load real-time subjects specifically for the active date sheet class
  const loadDateSheetSubjects = async (classId: string) => {
    if (!classId) return;
    setIsLoadingDateSheetSubjects(true);
    try {
      const subs = await api.getSubjects(classId);
      setDateSheetSubjects(subs);
    } catch (e) {
      console.error('Error loading date sheet subjects:', e);
    } finally {
      setIsLoadingDateSheetSubjects(false);
    }
  };

  useEffect(() => {
    if (selectedDateSheetClass) {
      loadDateSheetSubjects(selectedDateSheetClass);
    }
  }, [selectedDateSheetClass]);

  // Load class-specific subjects and marks whenever filters change
  const loadClassSubjectData = async () => {
    if (!selectedClassId) return;

    try {
      const [subsData, stdsData, marksData] = await Promise.all([
        api.getSubjects(selectedClassId),
        api.getStudents({ classId: selectedClassId, sectionId: selectedSectionId || undefined }),
        api.getExamMarks({
          examId: selectedExamId || undefined,
          classId: selectedClassId,
          subjectId: selectedSubjectId || undefined
        })
      ]);

      // Filter subjects by date sheet schedules for this exam & class if any exist
      const examSchedules = schedules.filter(s => s.examId === selectedExamId && s.classId === selectedClassId);
      let activeSubs = subsData;
      if (examSchedules.length > 0) {
        const scheduledSubIds = new Set(examSchedules.map(s => s.subjectId));
        activeSubs = subsData.filter(s => scheduledSubIds.has(s.id));
        examSchedules.forEach(sched => {
          if (!activeSubs.some(s => s.id === sched.subjectId)) {
            const foundGlobal = allSubjects.find(s => s.id === sched.subjectId) || {
              id: sched.subjectId,
              name: sched.subjectId,
              code: 'SUB',
              classId: selectedClassId,
              totalMarks: sched.totalMarks,
              passingMarks: sched.passingMarks
            };
            activeSubs.push(foundGlobal as Subject);
          }
        });
      }

      setSubjects(activeSubs);
      setStudents(stdsData);
      setExistingMarks(marksData);

      // Default subject selection if current not valid
      const curSub = activeSubs.find(s => s.id === selectedSubjectId);
      const activeSub = curSub || activeSubs[0];
      if (!curSub && activeSubs.length > 0) {
        setSelectedSubjectId(activeSubs[0].id);
      }

      const defaultTotal = activeSub?.totalMarks || 100;
      setMaxMarksInput(defaultTotal.toString());

      // Initialize spreadsheet state for active students
      const initialMap: typeof marksState = {};
      stdsData.forEach(s => {
        const found = marksData.find(m => m.studentId === s.id && m.subjectId === (activeSub?.id || selectedSubjectId));
        initialMap[s.id] = {
          obtained: found ? found.obtainedMarks : 0,
          total: found ? found.totalMarks : defaultTotal,
          remarks: found?.remarks || ''
        };
      });
      setMarksState(initialMap);
    } catch (e) {
      console.error('Error loading subject marks data:', e);
    }
  };

  useEffect(() => {
    if (selectedClassId) {
      loadClassSubjectData();
    }
  }, [selectedExamId, selectedClassId, selectedSectionId, selectedSubjectId]);

  // Keyboard navigation handler for rapid entry
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, currentIndex: number, type: 'obtained' | 'remarks') => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      const targetId = type === 'obtained' ? `obt-marks-${currentIndex + 1}` : `remarks-${currentIndex + 1}`;
      const nextInput = document.getElementById(targetId);
      if (nextInput) {
        (nextInput as HTMLInputElement).focus();
        (nextInput as HTMLInputElement).select();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const targetId = type === 'obtained' ? `obt-marks-${currentIndex - 1}` : `remarks-${currentIndex - 1}`;
      const prevInput = document.getElementById(targetId);
      if (prevInput) {
        (prevInput as HTMLInputElement).focus();
        (prevInput as HTMLInputElement).select();
      }
    }
  };

  // Bulk Actions
  const handleApplyMaxMarks = () => {
    const parsed = parseInt(maxMarksInput, 10);
    if (isNaN(parsed) || parsed <= 0) {
      alert('Please enter a valid positive number for Maximum Marks.');
      return;
    }
    const updated = { ...marksState };
    Object.keys(updated).forEach(studentId => {
      const currentObt = updated[studentId].obtained;
      updated[studentId] = {
        ...updated[studentId],
        total: parsed,
        obtained: Math.min(currentObt, parsed)
      };
    });
    setMarksState(updated);
  };

  const handleApplyGraceMarks = (grace: number) => {
    const updated = { ...marksState };
    Object.keys(updated).forEach(studentId => {
      const entry = updated[studentId];
      if (entry.remarks !== 'ABSENT') {
        const newObtained = Math.min(entry.obtained + grace, entry.total);
        updated[studentId] = {
          ...entry,
          obtained: newObtained
        };
      }
    });
    setMarksState(updated);
  };

  const handleResetSheet = () => {
    if (!confirm('Are you sure you want to reset all current unsaved marks in this sheet?')) return;
    const defaultTotal = parseInt(maxMarksInput, 10) || 100;
    const resetMap: typeof marksState = {};
    students.forEach(s => {
      resetMap[s.id] = { obtained: 0, total: defaultTotal, remarks: '' };
    });
    setMarksState(resetMap);
  };

  const handleExportCSV = () => {
    const headers = ['Roll No', 'Student Code', 'Student Name', 'Total Marks', 'Obtained Marks', 'Percentage', 'Grade', 'Status', 'Remarks'];
    const rows = filteredStudents.map(s => {
      const entry = marksState[s.id] || { obtained: 0, total: 100, remarks: '' };
      const isAbsent = entry.remarks === 'ABSENT';
      const pct = entry.total > 0 && !isAbsent ? Math.round((entry.obtained / entry.total) * 100) : 0;
      const grade = isAbsent ? 'F' : pct >= 90 ? 'A+' : pct >= 80 ? 'A' : pct >= 70 ? 'B' : pct >= 60 ? 'C' : pct >= 50 ? 'D' : 'F';
      const status = isAbsent ? 'ABSENT' : pct >= 40 ? 'PASS' : 'FAIL';
      return [
        s.rollNumber || '',
        s.studentCode,
        `"${s.firstName} ${s.lastName}"`,
        entry.total,
        isAbsent ? '0' : entry.obtained,
        `${pct}%`,
        grade,
        status,
        `"${entry.remarks}"`
      ];
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Marksheet_${activeExam?.name || 'Exam'}_${activeSubject?.name || 'Subject'}.csv`);
    void import('../../utils/driveArchiveHelper').then(({ archiveCsvToDrive }) => archiveCsvToDrive({ fileName: `Marksheet_${activeExam?.name || 'Exam'}_${activeSubject?.name || 'Subject'}.csv`, csvContent: csvContent, driveCategory: 'Result Cards', scope: 'class' }));
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSaveMarks = async () => {
    if (!selectedExamId || !selectedSubjectId || !selectedClassId) {
      alert('Please select an Exam, Class, and Subject before saving.');
      return;
    }

    setIsSaving(true);
    try {
      for (const std of students) {
        const entry = marksState[std.id];
        if (entry) {
          const isAbsent = entry.remarks === 'ABSENT';
          const percentage = entry.total > 0 && !isAbsent ? Math.round((entry.obtained / entry.total) * 100) : 0;
          const grade = isAbsent ? 'F' : percentage >= 90 ? 'A+' : percentage >= 80 ? 'A' : percentage >= 70 ? 'B' : percentage >= 60 ? 'C' : percentage >= 50 ? 'D' : 'F';
          const passStatus = isAbsent ? 'fail' : percentage >= 40 ? 'pass' : 'fail';

          await api.saveExamMark({
            examId: selectedExamId,
            studentId: std.id,
            classId: selectedClassId,
            sectionId: selectedSectionId,
            subjectId: selectedSubjectId,
            totalMarks: entry.total,
            obtainedMarks: isAbsent ? 0 : entry.obtained,
            percentage,
            grade,
            passStatus,
            remarks: entry.remarks
          });
        }
      }
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
      alert('Examination marks uploaded and grades published successfully!');
      await loadClassSubjectData();
      await loadInitialData();
    } catch (e: any) {
      alert('Failed to save marks: ' + e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenReportCard = async (std: Student) => {
    try {
      // Fetch all marks for this student so both Semester 1 & Semester 2, or monthly/weekly tests are populated
      const allStdMarks = await api.getExamMarks({ studentId: std.id });
      setStudentMarksForReport(allStdMarks.length > 0 ? allStdMarks : await api.getExamMarks({ examId: selectedExamId, studentId: std.id }));
      setReportStudent(std);
      setShowReportCard(true);
    } catch (e) {
      alert('Failed to load marks for report card');
    }
  };

  // Exam Management Handlers
  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExam?.name) {
      alert('Exam name is required');
      return;
    }
    try {
      await api.saveExamination({
        ...editingExam,
        schoolId: school?.id || 'school-01',
        academicSessionId: editingExam.academicSessionId || sessions[0]?.id || 'sess-2025-26',
        classIds: editingExam.classIds?.length ? editingExam.classIds : classes.map(c => c.id),
        status: editingExam.status || 'scheduled'
      });
      setShowExamModal(false);
      setEditingExam(null);
      await loadInitialData();
    } catch (err: any) {
      alert('Failed to save exam: ' + err.message);
    }
  };

  const handleDeleteExam = async (id: string) => {
    if (!confirm('Are you sure you want to delete this examination?')) return;
    try {
      await api.deleteExamination(id);
      await loadInitialData();
    } catch (err: any) {
      alert('Failed to delete exam: ' + err.message);
    }
  };

  // Date Sheet Schedule Handlers
  const handleSaveScheduleSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSchedule?.subjectId || !editingSchedule.examDate) {
      alert('Subject and Exam Date are required.');
      return;
    }
    try {
      await api.saveExamSchedule({
        ...editingSchedule,
        examId: selectedDateSheetExam,
        classId: selectedDateSheetClass,
        totalMarks: editingSchedule.totalMarks || 100,
        passingMarks: editingSchedule.passingMarks || 40,
        startTime: editingSchedule.startTime || '09:00 AM',
        endTime: editingSchedule.endTime || '12:00 PM',
        roomNumber: editingSchedule.roomNumber || 'Exam Hall 1'
      });
      setShowScheduleModal(false);
      setEditingSchedule(null);
      const updated = await api.getExamSchedules();
      setSchedules(updated);

      const assignedClassObj = classes.find(c => c.id === selectedDateSheetClass);
      const principalEmail = school?.email || '';
      const principalName = school?.principalName || 'Principal';
      const desktop = typeof window !== 'undefined' ? window.spsDesktop : undefined;
      if (desktop && principalEmail) {
        const subjectText = `New Date Sheet Scheduled for ${assignedClassObj?.name || 'Class'}`;
        const bodyText = `Dear ${principalName},\n\nA date sheet slot for ${editingSchedule.examDate} has been published/updated for ${assignedClassObj?.name || 'Class'} by ${currentUser?.name || 'Teacher'}.\n\nPlease review in the examination portal.`;
        const mailRes = await desktop.sendEmail({
          to: principalEmail,
          subject: subjectText,
          text: bodyText,
          html: `<p>${bodyText.replace(/\n/g, '<br/>')}</p>`
        });
        alert(
          mailRes?.ok
            ? `Date sheet slot saved and email delivered to ${principalEmail}!`
            : `Date sheet slot saved! (Email notification skipped/failed: ${mailRes?.message || 'configure SMTP in Desktop Hub'})`
        );
      } else {
        alert(
          `Date sheet slot saved for ${assignedClassObj?.name || 'Class'} on ${editingSchedule.examDate}!` +
            (principalEmail ? `\n(Tip: Direct SMTP email to ${principalEmail} runs from the SPS Desktop App.)` : '')
        );
      }
    } catch (err: any) {
      alert('Failed to save schedule slot: ' + err.message);
    }
  };

  const handleDeleteSchedule = async (id: string) => {
    if (!confirm('Are you sure you want to delete this date sheet slot?')) return;
    try {
      await api.deleteExamSchedule(id);
      const updated = await api.getExamSchedules();
      setSchedules(updated);
    } catch (err: any) {
      alert('Failed to delete schedule slot: ' + err.message);
    }
  };

  const activeSubject = subjects.find(s => s.id === selectedSubjectId);
  const activeExam = exams.find(e => e.id === selectedExamId);

  // Student Search Filtering for Marks tab
  const filteredStudents = students.filter(s => {
    const fullName = `${s.firstName} ${s.lastName}`.toLowerCase();
    const roll = s.rollNumber?.toString() || '';
    const code = s.studentCode?.toLowerCase() || '';
    const query = searchQuery.toLowerCase();
    return fullName.includes(query) || roll.includes(query) || code.includes(query);
  });

  // Real-time Dashboard Analytics Calculation for Marks Tab
  const scoredStudents = students.filter(s => marksState[s.id] !== undefined);
  let classAverage = 0;
  let passRate = 0;
  let highestPercentage = -1;
  let highestScorerName = '';
  const gradeCounts = { 'A+': 0, 'A': 0, 'B': 0, 'C': 0, 'D': 0, 'F': 0 };

  if (scoredStudents.length > 0) {
    let totalPctSum = 0;
    let passes = 0;
    let absentCount = 0;

    scoredStudents.forEach(s => {
      const entry = marksState[s.id];
      if (!entry) return;

      const isAbsent = entry.remarks === 'ABSENT';
      if (isAbsent) {
        gradeCounts['F']++;
        absentCount++;
        return;
      }

      const pct = entry.total > 0 ? Math.round((entry.obtained / entry.total) * 100) : 0;
      totalPctSum += pct;

      if (pct >= 40) passes++;

      const grade = pct >= 90 ? 'A+' : pct >= 80 ? 'A' : pct >= 70 ? 'B' : pct >= 60 ? 'C' : pct >= 50 ? 'D' : 'F';
      gradeCounts[grade]++;

      if (pct > highestPercentage) {
        highestPercentage = pct;
        highestScorerName = `${s.firstName} ${s.lastName}`;
      }
    });

    const activeScoredCount = scoredStudents.length - absentCount;
    classAverage = activeScoredCount > 0 ? Math.round(totalPctSum / activeScoredCount) : 0;
    passRate = activeScoredCount > 0 ? Math.round((passes / activeScoredCount) * 100) : 0;
  }

  // Active Date Sheet filter results
  const filteredSchedules = schedules.filter(
    s => s.examId === selectedDateSheetExam && s.classId === selectedDateSheetClass
  );

  // Merit List Calculation
  const meritStudentsList = allStudents
    .filter(std => {
      if (meritScope === 'school') return true;
      if (meritScope === 'class') return std.classId === meritClassId;
      if (meritScope === 'section') return std.classId === meritClassId && (!meritSectionId || std.sectionId === meritSectionId);
      return true;
    })
    .map(std => {
      const stdMarks = allMarks.filter(m => m.examId === meritExamId && m.studentId === std.id);
      const totalPossible = stdMarks.reduce((acc, m) => acc + m.totalMarks, 0);
      const totalObt = stdMarks.reduce((acc, m) => acc + m.obtainedMarks, 0);
      const percentage = totalPossible > 0 ? Math.round((totalObt / totalPossible) * 100) : 0;
      const grade = percentage >= 90 ? 'A+' : percentage >= 80 ? 'A' : percentage >= 70 ? 'B' : percentage >= 60 ? 'C' : percentage >= 50 ? 'D' : 'F';
      const hasFailedSubject = stdMarks.some(m => m.passStatus === 'fail' || m.remarks === 'ABSENT');
      const finalStatus = hasFailedSubject || (percentage < 40 && totalPossible > 0) ? 'FAIL' : totalPossible > 0 ? 'PASS' : 'PENDING';
      const clsObj = classes.find(c => c.id === std.classId);
      const secObj = sections.find(s => s.id === std.sectionId);
      return {
        student: std,
        className: clsObj?.name || 'Class',
        sectionName: secObj?.name || 'Sec',
        marksCount: stdMarks.length,
        totalPossible,
        totalObt,
        percentage,
        grade,
        finalStatus
      };
    })
    .filter(item => item.marksCount > 0)
    .sort((a, b) => b.percentage - a.percentage || b.totalObt - a.totalObt);

  // Admit Cards Filtered Students
  const admitStudentsList = allStudents.filter(
    s => s.classId === admitClassId && (!admitSectionId || s.sectionId === admitSectionId)
  );
  const activeAdmitExam = exams.find(e => e.id === admitExamId);
  const activeAdmitClass = classes.find(c => c.id === admitClassId);
  const admitClassSchedules = schedules.filter(
    s => s.examId === admitExamId && s.classId === admitClassId
  );

  return (
    <div className="space-y-6">
      {/* Header & Sub-module Tab Navigation */}
      <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20 print:hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-white/10">
          <div>
            <h1 className="text-base sm:text-lg font-bold text-white flex items-center gap-2.5">
              <Award className="w-5 h-5 text-emerald-400" />
              <span>Examination & Assessment Management</span>
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Dual-semester examination system, weekly & monthly tests, automated grade calculation, date sheets & transcripts
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="batch-result-cards-button"
              onClick={() => setShowBatchReportModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-xl transition-all shadow-sm"
            >
              <Printer className="w-4 h-4 text-emerald-400" />
              <span>Batch Result Cards</span>
            </button>
          </div>
        </div>

        {/* Tab Pills Ordered in Step-by-Step Exam Lifecycle Flow */}
        <div className="flex flex-wrap items-center gap-2 pt-4">
          {!isTeacher && (
            <button
              id="tab-directory"
              onClick={() => setActiveTab('directory')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeTab === 'directory'
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white border border-white/10'
              }`}
            >
              <span className={`w-4 h-4 rounded-full text-[11px] flex items-center justify-center font-bold ${activeTab === 'directory' ? 'bg-white text-emerald-700' : 'bg-white/15 text-slate-300'}`}>1</span>
              <Layers className="w-4 h-4" />
              <span>Exams & Tests Directory</span>
            </button>
          )}

          <button
            id="tab-datesheets"
            onClick={() => setActiveTab('datesheets')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'datesheets'
                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white border border-white/10'
            }`}
          >
            <span className={`w-4 h-4 rounded-full text-[11px] flex items-center justify-center font-bold ${activeTab === 'datesheets' ? 'bg-white text-emerald-700' : 'bg-white/15 text-slate-300'}`}>2</span>
            <Calendar className="w-4 h-4" />
            <span>Date Sheets & Timetables</span>
          </button>

          <button
            id="tab-admitcards"
            onClick={() => setActiveTab('admitcards')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'admitcards'
                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white border border-white/10'
            }`}
          >
            <span className={`w-4 h-4 rounded-full text-[11px] flex items-center justify-center font-bold ${activeTab === 'admitcards' ? 'bg-white text-emerald-700' : 'bg-white/15 text-slate-300'}`}>3</span>
            <Ticket className="w-4 h-4" />
            <span>Roll No. Slips / Admit Cards</span>
          </button>

          <button
            id="tab-marks-entry"
            onClick={() => setActiveTab('marks')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'marks'
                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white border border-white/10'
            }`}
          >
            <span className={`w-4 h-4 rounded-full text-[11px] flex items-center justify-center font-bold ${activeTab === 'marks' ? 'bg-white text-emerald-700' : 'bg-white/15 text-slate-300'}`}>4</span>
            <FileText className="w-4 h-4" />
            <span>Marks Entry & Marksheets</span>
          </button>

          <button
            id="tab-merit"
            onClick={() => setActiveTab('merit')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'merit'
                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white border border-white/10'
            }`}
          >
            <span className={`w-4 h-4 rounded-full text-[11px] flex items-center justify-center font-bold ${activeTab === 'merit' ? 'bg-white text-emerald-700' : 'bg-white/15 text-slate-300'}`}>5</span>
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>Merit Lists & Position Holders</span>
          </button>
        </div>
      </div>

      <ExamMarksTab ctx={{ activeExam, activeTab, classes, entryMode, exams, filteredStudents, getExamEnrolledClasses, gradeCounts, handleApplyGraceMarks, handleApplyMaxMarks, handleExportCSV, handleKeyDown, handleOpenReportCard, handleResetSheet, handleSaveMarks, handleSaveStudentMarks, isExamSchoolWide, isSaving, marksState, maxMarksInput, searchQuery, sections, selectedClassId, selectedExamId, selectedSectionId, selectedStudentId, selectedSubjectId, setEntryMode, setMarksState, setMaxMarksInput, setSearchQuery, setSelectedClassId, setSelectedExamId, setSelectedSectionId, setSelectedStudentId, setSelectedSubjectId, setShowBatchReportModal, setShowBulkPanel, setStudentMarksState, showBulkPanel, studentMarksState, students, subjects, classAverage, passRate, highestScorerName, highestPercentage }} />
      <ExamDateSheetsTab ctx={{ activeTab, allSubjects, classes, dateSheetSubjects, exams, filteredSchedules, getExamEnrolledClasses, getSubjectById, handleDeleteSchedule, isExamSchoolWide, isLoadingDateSheetSubjects, selectedDateSheetClass, selectedDateSheetExam, setDateSheetSubjects, setEditingSchedule, setSelectedDateSheetClass, setSelectedDateSheetExam, setShowPrintDateSheetModal, setShowScheduleModal, subjects }} />
      <ExamDirectoryTab ctx={{ activeTab, classes, directoryScopeFilter, directorySearchQuery, exams, getExamEnrolledClasses, handleDeleteExam, isExamSchoolWide, school, sessions, setActiveTab, setDirectoryScopeFilter, setDirectorySearchQuery, setEditingExam, setSelectedClassId, setSelectedDateSheetClass, setSelectedDateSheetExam, setSelectedExamId, setShowExamModal, status }} />
      <ExamMeritTab ctx={{ activeTab, exams, getExamEnrolledClasses, isExamSchoolWide, meritClassId, meritExamId, meritScope, meritSectionId, meritStudentsList, school, sections, setMeritClassId, setMeritExamId, setMeritScope, setMeritSectionId }} />
      <ExamAdmitCardsTab ctx={{ activeAdmitExam, activeTab, admitClassId, admitClassSchedules, admitExamId, admitSectionId, admitStudentsList, exams, getExamEnrolledClasses, isExamSchoolWide, sections, setAdmitClassId, setAdmitExamId, setAdmitSectionId, setPreviewAdmitStudent, setShowAdmitCardModal }} />
      <ExamModals ctx={{ activeAdmitClass, activeAdmitExam, activeExam, admitClassSchedules, allStudents, allSubjects, classes, dateSheetSubjects, editingExam, editingSchedule, exams, filteredSchedules, getSubjectById, handleSaveExam, handleSaveScheduleSlot, previewAdmitStudent, reportStudent, schedules, school, selectedClassId, selectedDateSheetClass, selectedDateSheetExam, selectedSectionId, sessions, setEditingExam, setEditingSchedule, setShowAdmitCardModal, setShowBatchReportModal, setShowExamModal, setShowPrintDateSheetModal, setShowReportCard, setShowScheduleModal, showAdmitCardModal, showBatchReportModal, showExamModal, showPrintDateSheetModal, showReportCard, showScheduleModal, status, studentMarksForReport, students, subjects }} />
    </div>
  );
};
