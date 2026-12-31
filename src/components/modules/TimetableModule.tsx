import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  TimetableSlot,
  SchoolPeriod,
  ClassItem,
  Section,
  Subject,
  Teacher
} from '../../types';
import { api } from '../../services/api';
import { downloadElementAsPDF } from '../../utils/pdfExport';
import { PrintableDocument } from '../common/PrintableDocument';
import {
  CalendarDays,
  Clock,
  User,
  BookOpen,
  Building2,
  Printer,
  Download,
  Loader2,
  Plus,
  Trash2,
  Edit,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  Layers,
  Grid,
  Users,
  X,
  LayoutDashboard,
  Zap,
  ShieldAlert,
  Search,
  Wrench
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { TimetableConflictInspector } from './timetable/TimetableConflictInspector';
import { TimetableViews } from './timetable/TimetableViews';
import { TimetableEntryModals } from './timetable/TimetableEntryModals';
import { TimetablePrintModal } from './timetable/TimetablePrintModal';

export interface ConflictDetail {
  id: string;
  type: 'Teacher' | 'Class' | 'Room';
  day: string;
  periodNumber: number;
  periodName: string;
  slotA: TimetableSlot;
  slotB: TimetableSlot;
  description: string;
}

export const TimetableModule: React.FC = () => {
  const { currentUser, role } = useAuth();
  const isTeacher = role === 'teacher';
  const teacherAssignedClassIds = useMemo(() => {
    if (!isTeacher) return [];
    return ['cls-9', 'cls-10'];
  }, [isTeacher]);

  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<'dashboard' | 'weekly' | 'periods' | 'teacher' | 'class' | 'conflicts'>(isTeacher ? 'class' : 'weekly');

  // Landscape orientation state
  const [isLandscape, setIsLandscape] = useState<boolean>(true);

  // Helper to convert 24h format to 12h AM/PM
  const convert24hTo12h = (timeStr: string) => {
    if (!timeStr) return '';
    try {
      const [hourStr, minStr] = timeStr.split(':');
      const hours = parseInt(hourStr, 10);
      const minutes = parseInt(minStr, 10);
      const ampm = hours >= 12 ? 'PM' : 'AM';
      const displayHours = hours % 12 || 12;
      const formattedHours = displayHours < 10 ? `0${displayHours}` : displayHours;
      const formattedMinutes = minutes < 10 ? `0${minutes}` : minutes;
      return `${formattedHours}:${formattedMinutes} ${ampm}`;
    } catch (e) {
      return timeStr;
    }
  };

  // Master Data States
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [periods, setPeriods] = useState<SchoolPeriod[]>([]);
  const [slots, setSlots] = useState<TimetableSlot[]>([]);

  const filteredClasses = useMemo(() => {
    if (isTeacher) {
      const matched = classes.filter(c => teacherAssignedClassIds.includes(c.id));
      return matched.length > 0 ? matched : classes;
    }
    return classes;
  }, [classes, isTeacher, teacherAssignedClassIds]);

  // Filters & Selected States
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('');
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>('');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [statusBanner, setStatusBanner] = useState<{ ok: boolean; text: string } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Modal States
  const [showEntryModal, setShowEntryModal] = useState<boolean>(false);
  const [showPeriodModal, setShowPeriodModal] = useState<boolean>(false);
  const [showConflictModal, setShowConflictModal] = useState<boolean>(false);
  const [showA4Modal, setShowA4Modal] = useState<boolean>(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState<boolean>(false);
  const [activeSchool, setActiveSchool] = useState<any>(null);
  const [a4Orientation, setA4Orientation] = useState<'portrait' | 'landscape'>('landscape');
  const [a4Scale, setA4Scale] = useState<number>(100);
  const [a4ShowSignatures, setA4ShowSignatures] = useState<boolean>(true);
  const [a4Mode, setA4Mode] = useState<'class' | 'teacher' | 'subject'>('class');

  // Form States for Entry Modal
  const [editingSlot, setEditingSlot] = useState<TimetableSlot | null>(null);
  const [formDay, setFormDay] = useState<string>('Monday');
  const [formClassId, setFormClassId] = useState<string>('');
  const [formSectionId, setFormSectionId] = useState<string>('');
  const [formSubjectId, setFormSubjectId] = useState<string>('');
  const [formTeacherId, setFormTeacherId] = useState<string>('');
  const [formPeriodNumber, setFormPeriodNumber] = useState<number>(1);
  const [formRoom, setFormRoom] = useState<string>('');
  
  // Custom manual time states for Slot Entry Modal
  const [formCustomTime, setFormCustomTime] = useState<boolean>(false);
  const [formStartTime, setFormStartTime] = useState<string>('');
  const [formEndTime, setFormEndTime] = useState<string>('');

  // Form States for Period Modal
  const [editingPeriod, setEditingPeriod] = useState<SchoolPeriod | null>(null);
  const [periodNum, setPeriodNum] = useState<number>(1);
  const [periodName, setPeriodName] = useState<string>('1st Period');
  const [periodStart, setPeriodStart] = useState<string>('08:00 AM');
  const [periodEnd, setPeriodEnd] = useState<string>('08:40 AM');
  const [periodType, setPeriodType] = useState<'Lecture' | 'Break' | 'Assembly' | 'Library' | 'Sports' | 'Lab'>('Lecture');

  // Days list
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  // Default Periods if API has none
  const defaultPeriods: SchoolPeriod[] = [
    { id: 'prd-1', periodNumber: 1, name: '1st Period', startTime: '08:00 AM', endTime: '08:40 AM', type: 'Lecture' },
    { id: 'prd-2', periodNumber: 2, name: '2nd Period', startTime: '08:40 AM', endTime: '09:20 AM', type: 'Lecture' },
    { id: 'prd-3', periodNumber: 3, name: '3rd Period', startTime: '09:20 AM', endTime: '10:00 AM', type: 'Lecture' },
    { id: 'prd-break', periodNumber: 0, name: 'Break / Recess', startTime: '10:00 AM', endTime: '10:20 AM', type: 'Break' },
    { id: 'prd-4', periodNumber: 4, name: '4th Period', startTime: '10:20 AM', endTime: '11:00 AM', type: 'Lecture' },
    { id: 'prd-5', periodNumber: 5, name: '5th Period', startTime: '11:00 AM', endTime: '11:40 AM', type: 'Lecture' },
    { id: 'prd-6', periodNumber: 6, name: '6th Period', startTime: '11:40 AM', endTime: '12:20 PM', type: 'Lecture' },
    { id: 'prd-7', periodNumber: 7, name: '7th Period', startTime: '12:20 PM', endTime: '01:00 PM', type: 'Lecture' }
  ];

  // Load Initial Data (strictly real Firestore data — never inject fake demo rows that could overwrite production)
  const loadData = async () => {
    setLoadError(null);
    try {
      const [clsData, secsData, subsData, tchsData, prdData, schoolsData, cloudSlots] = await Promise.all([
        api.getClasses().catch(() => []),
        api.getSections().catch(() => []),
        api.getSubjects().catch(() => []),
        api.getTeachers().catch(() => []),
        api.getPeriods().catch(() => []),
        api.getSchools().catch(() => []),
        api.getTimetableSlots()
      ]);

      setClasses(clsData);
      setSections(secsData);
      setSubjects(subsData);

      const mappedTeachers = tchsData.map((t: any) => ({
        ...t,
        name: t.name || t.fullName || 'Faculty Member'
      }));
      setTeachers(mappedTeachers);
      setPeriods(prdData.length ? prdData : defaultPeriods);

      if (schoolsData && schoolsData.length > 0) {
        setActiveSchool(schoolsData[0]);
      }

      setSlots(cloudSlots);

      // Auto-select first real Firestore records so dropdowns never sit on dead demo IDs
      if (clsData.length > 0) {
        setSelectedClassId((prev) => {
          const nextCls = prev && clsData.some(c => c.id === prev) ? prev : clsData[0].id;
          const matchingSec = secsData.find(s => s.classId === nextCls);
          setSelectedSectionId((prevSec) =>
            prevSec && secsData.some(s => s.id === prevSec && s.classId === nextCls)
              ? prevSec
              : (matchingSec?.id || '')
          );
          return nextCls;
        });
      }
      if (subsData.length > 0) {
        setSelectedSubjectId((prev) => (prev && subsData.some(s => s.id === prev) ? prev : subsData[0].id));
      }
      if (mappedTeachers.length > 0) {
        setSelectedTeacherId((prev) => (prev && mappedTeachers.some(t => t.id === prev) ? prev : mappedTeachers[0].id));
      }
    } catch (e: any) {
      const msg = e?.message || 'Could not load timetable data from Firestore.';
      console.error(e);
      setLoadError(msg);
      setStatusBanner({ ok: false, text: msg });
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const isBreakPeriod = (periodNumber: number) => {
    const p = periods.find(pr => pr.periodNumber === periodNumber);
    return Boolean(p && p.type === 'Break');
  };

  // Sync full timetable list to Firestore (chunked safely at 400 ops/batch) with rollback on failure
  const updateSlots = async (newSlots: TimetableSlot[], okText?: string): Promise<boolean> => {
    const prevSlots = slots;
    setSlots(newSlots);
    try {
      const saved = await api.saveTimetableSlots(newSlots);
      setSlots(saved);
      if (okText) setStatusBanner({ ok: true, text: okText });
      return true;
    } catch (err: any) {
      console.error('Failed to persist timetable slots to Firestore:', err);
      setSlots(prevSlots);
      setStatusBanner({ ok: false, text: err?.message || 'Failed to save timetable changes to Firestore. Reverted.' });
      return false;
    }
  };

  // Conflict Checker Engine (skips breaks, ignores empty teacherId/roomNumber, trims room names)
  const checkConflicts = (testSlot: {
    id?: string;
    day: string;
    classId: string;
    sectionId: string;
    periodNumber: number;
    teacherId: string;
    roomNumber: string;
  }) => {
    const conflicts: string[] = [];
    if (isBreakPeriod(testSlot.periodNumber)) return [];

    const normRoom = (testSlot.roomNumber || '').trim().toLowerCase();

    slots.forEach(existing => {
      if (testSlot.id && existing.id === testSlot.id) return;
      if (existing.day !== testSlot.day || existing.periodNumber !== testSlot.periodNumber) return;

      // 1. Teacher Conflict (only when both have real teacherId)
      if (testSlot.teacherId && existing.teacherId && existing.teacherId === testSlot.teacherId) {
        const cls = classes.find(c => c.id === existing.classId)?.name || existing.classId;
        const sec = sections.find(s => s.id === existing.sectionId)?.name || existing.sectionId;
        conflicts.push(`Teacher Conflict: ${existing.teacherName} is already assigned to ${cls} (${sec}) in Period ${testSlot.periodNumber} on ${testSlot.day}.`);
      }

      // 2. Class / Section Conflict
      if (existing.classId === testSlot.classId && existing.sectionId === testSlot.sectionId) {
        const cls = classes.find(c => c.id === testSlot.classId)?.name || testSlot.classId;
        const sec = sections.find(s => s.id === testSlot.sectionId)?.name || testSlot.sectionId;
        conflicts.push(`Class Conflict: ${cls} (${sec}) already has ${existing.subjectName} scheduled in Period ${testSlot.periodNumber} on ${testSlot.day}.`);
      }

      // 3. Room / Lab Conflict
      const existRoom = (existing.roomNumber || '').trim().toLowerCase();
      if (normRoom && normRoom !== '—' && existRoom && existRoom === normRoom) {
        const cls = classes.find(c => c.id === existing.classId)?.name || existing.classId;
        conflicts.push(`Room Conflict: ${testSlot.roomNumber.trim()} is already occupied by ${cls} in Period ${testSlot.periodNumber} on ${testSlot.day}.`);
      }
    });

    return conflicts;
  };

  // Full Conflict Inspector List (skips breaks & guards empty teacherId/roomNumber)
  const allConflictsList = useMemo(() => {
    const list: ConflictDetail[] = [];
    for (let i = 0; i < slots.length; i++) {
      const a = slots[i];
      if (isBreakPeriod(a.periodNumber)) continue;

      for (let j = i + 1; j < slots.length; j++) {
        const b = slots[j];
        if (a.day !== b.day || a.periodNumber !== b.periodNumber) continue;

        const prd = periods.find(p => p.periodNumber === a.periodNumber);
        const periodName = prd ? `${prd.name} (${prd.startTime} - ${prd.endTime})` : `Period ${a.periodNumber}`;

        const clsA = classes.find(c => c.id === a.classId)?.name || a.classId;
        const secA = sections.find(s => s.id === a.sectionId)?.name || a.sectionId;
        const clsB = classes.find(c => c.id === b.classId)?.name || b.classId;
        const secB = sections.find(s => s.id === b.sectionId)?.name || b.sectionId;

        // 1. Teacher Conflict
        if (a.teacherId && b.teacherId && a.teacherId === b.teacherId) {
          list.push({
            id: `cf-tch-${a.id}-${b.id}`,
            type: 'Teacher',
            day: a.day,
            periodNumber: a.periodNumber,
            periodName,
            slotA: a,
            slotB: b,
            description: `Teacher ${a.teacherName} is double-booked: assigned to ${clsA} (${secA}) - ${a.subjectName} AND ${clsB} (${secB}) - ${b.subjectName} at the exact same time.`
          });
        }

        // 2. Class Conflict
        if (a.classId === b.classId && a.sectionId === b.sectionId) {
          list.push({
            id: `cf-cls-${a.id}-${b.id}`,
            type: 'Class',
            day: a.day,
            periodNumber: a.periodNumber,
            periodName,
            slotA: a,
            slotB: b,
            description: `${clsA} (${secA}) has two subjects scheduled (${a.subjectName} and ${b.subjectName}) at the exact same time.`
          });
        }

        // 3. Room Conflict
        const roomA = (a.roomNumber || '').trim().toLowerCase();
        const roomB = (b.roomNumber || '').trim().toLowerCase();
        if (roomA && roomA !== '—' && roomB && roomA === roomB) {
          list.push({
            id: `cf-rm-${a.id}-${b.id}`,
            type: 'Room',
            day: a.day,
            periodNumber: a.periodNumber,
            periodName,
            slotA: a,
            slotB: b,
            description: `Room/Lab "${a.roomNumber.trim()}" is occupied by both ${clsA} (${secA}) and ${clsB} (${secB}) at the exact same time.`
          });
        }
      }
    }
    return list;
  }, [slots, periods, classes, sections]);

  // Total Conflicts Count in entire timetable
  const totalConflictsCount = allConflictsList.length;

  // Auto-Fix Single Conflict (atomic delete of overlapping slotB)
  const handleAutoFixSingleConflict = async (conflict: ConflictDetail) => {
    if (!conflict.slotB.id) return;
    if (!confirm(`Do you want to auto-remove the overlapping slot (${conflict.slotB.subjectName} for ${classes.find(c => c.id === conflict.slotB.classId)?.name || conflict.slotB.classId}) to resolve this conflict?`)) return;

    const prevSlots = slots;
    setSlots(slots.filter(s => s.id !== conflict.slotB.id));
    try {
      await api.deleteTimetableSlot(conflict.slotB.id);
      setStatusBanner({ ok: true, text: `Resolved ${conflict.type} conflict on ${conflict.day} (Period ${conflict.periodNumber}).` });
      confetti({ particleCount: 40, spread: 50 });
    } catch (err: any) {
      setSlots(prevSlots);
      setStatusBanner({ ok: false, text: err?.message || 'Failed to remove conflicting slot.' });
    }
  };

  // Auto-Fix All Conflicts across Timetable
  const handleAutoFixAllConflicts = async () => {
    if (!confirm('Run Intelligent Auto-Fix All Conflicts?\n\nThis will remove duplicate overlapping entries and resolve all teacher double-bookings, class collisions, and room overlaps!')) return;

    const resolved: TimetableSlot[] = [];
    slots.forEach((s) => {
      if (isBreakPeriod(s.periodNumber)) {
        resolved.push(s);
        return;
      }
      const sRoom = (s.roomNumber || '').trim().toLowerCase();
      const isConflicting = resolved.some(r => {
        if (r.day !== s.day || r.periodNumber !== s.periodNumber) return false;
        const rRoom = (r.roomNumber || '').trim().toLowerCase();
        const teacherClash = Boolean(r.teacherId && s.teacherId && r.teacherId === s.teacherId);
        const classClash = r.classId === s.classId && r.sectionId === s.sectionId;
        const roomClash = Boolean(rRoom && rRoom !== '—' && sRoom && rRoom === sRoom);
        return teacherClash || classClash || roomClash;
      });
      if (!isConflicting) {
        resolved.push(s);
      }
    });

    const ok = await updateSlots(resolved, 'All timetable conflicts have been resolved and saved to Firestore!');
    if (ok) confetti({ particleCount: 90, spread: 70 });
  };

  // Dashboard Metrics (accurate for all configured days: Mon–Sat)
  const lecturePeriods = periods.filter(p => p.type !== 'Break');
  const totalClassesCount = classes.length;
  const totalSectionsCount = sections.length;
  const totalTeachersCount = teachers.length;
  const totalSubjectsCount = subjects.length;
  const totalPeriodsCount = lecturePeriods.length;

  const totalRequiredSlots = Math.max(totalSectionsCount, totalClassesCount > 0 ? totalClassesCount : 0) * days.length * totalPeriodsCount;
  const allocatedSlotsCount = slots.length;
  const completionPercentage = totalRequiredSlots > 0 ? Math.min(100, Math.round((allocatedSlotsCount / totalRequiredSlots) * 100)) : 0;
  const emptyPeriodsCount = Math.max(0, totalRequiredSlots - allocatedSlotsCount);

  // Active Class and Section object
  const activeClass = classes.find(c => c.id === selectedClassId);
  const activeSection = sections.find(s => s.id === selectedSectionId);
  const activeTeacher = teachers.find(t => t.id === selectedTeacherId);

  // Open Add/Edit Slot Modal
  const handleOpenSlotModal = (slot?: TimetableSlot, dayName?: string, prdNum?: number) => {
    if (slot) {
      setEditingSlot(slot);
      setFormDay(slot.day);
      setFormClassId(slot.classId);
      setFormSectionId(slot.sectionId);
      setFormSubjectId(slot.subjectId);
      setFormTeacherId(slot.teacherId);
      setFormPeriodNumber(slot.periodNumber);
      setFormRoom(slot.roomNumber);
      setFormCustomTime(!!(slot.customStartTime || slot.customEndTime));
      setFormStartTime(slot.customStartTime || '');
      setFormEndTime(slot.customEndTime || '');
    } else {
      setEditingSlot(null);
      setFormDay(dayName || 'Monday');
      const defaultClsId = selectedClassId || classes[0]?.id || '';
      setFormClassId(defaultClsId);

      const defaultSecId =
        (selectedSectionId && sections.some(s => s.id === selectedSectionId && s.classId === defaultClsId)
          ? selectedSectionId
          : sections.find(s => s.classId === defaultClsId)?.id) || 'all';
      setFormSectionId(defaultSecId);

      setFormSubjectId(selectedSubjectId || subjects[0]?.id || '');
      setFormTeacherId(activeTab === 'teacher' ? (selectedTeacherId || teachers[0]?.id || '') : (teachers[0]?.id || ''));
      setFormPeriodNumber(prdNum || lecturePeriods[0]?.periodNumber || 1);
      setFormRoom(activeSection?.roomNumber ? `Room ${activeSection.roomNumber}` : '');
      setFormCustomTime(false);
      setFormStartTime('');
      setFormEndTime('');
    }
    setShowEntryModal(true);
  };

  // Save Timetable Entry (atomic 1-doc write — prevents overwriting other devices' edits!)
  const handleSaveSlot = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formClassId) {
      setStatusBanner({ ok: false, text: 'Please create and select a Class first before saving a slot.' });
      return;
    }

    const sub = subjects.find(s => s.id === formSubjectId);
    const tch = teachers.find(t => t.id === formTeacherId);
    const safeSectionId = formSectionId || 'all';

    const testSlot = {
      id: editingSlot?.id,
      day: formDay,
      classId: formClassId,
      sectionId: safeSectionId,
      periodNumber: formPeriodNumber,
      teacherId: formTeacherId,
      roomNumber: formRoom
    };

    const conflicts = checkConflicts(testSlot);
    if (conflicts.length > 0) {
      if (!confirm(`Warning! The following conflicts were detected:\n\n${conflicts.join('\n')}\n\nDo you still want to proceed and save?`)) {
        return;
      }
    }

    const newSlot: TimetableSlot = {
      id: editingSlot?.id || `tt-${Date.now()}`,
      day: formDay,
      classId: formClassId,
      sectionId: safeSectionId,
      periodNumber: formPeriodNumber,
      subjectId: formSubjectId,
      subjectName: sub?.name || 'Subject',
      teacherId: formTeacherId,
      teacherName: tch?.name || 'Faculty',
      roomNumber: formRoom.trim(),
      customStartTime: formCustomTime ? formStartTime : undefined,
      customEndTime: formCustomTime ? formEndTime : undefined
    };

    const displaced = !editingSlot?.id
      ? slots.filter(s => s.id !== newSlot.id && s.day === formDay && s.classId === formClassId && s.sectionId === safeSectionId && s.periodNumber === formPeriodNumber)
      : [];

    const prevSlots = slots;
    const nextSlots = [
      ...slots.filter(s => {
        if (editingSlot?.id) return s.id !== editingSlot.id;
        return !(s.day === formDay && s.classId === formClassId && s.sectionId === safeSectionId && s.periodNumber === formPeriodNumber);
      }),
      newSlot
    ];

    setSlots(nextSlots);
    try {
      const saved = await api.saveTimetableSlot(newSlot);
      for (const old of displaced) {
        if (old.id) await api.deleteTimetableSlot(old.id).catch(() => {});
      }
      setSlots(nextSlots.map(s => (s.id === newSlot.id ? saved : s)));
      setShowEntryModal(false);
      setStatusBanner({ ok: true, text: `Saved ${saved.subjectName} on ${saved.day} (Period ${saved.periodNumber}) to Firestore.` });
      confetti({ particleCount: 50, spread: 50, origin: { y: 0.6 } });
    } catch (err: any) {
      setSlots(prevSlots);
      setStatusBanner({ ok: false, text: err?.message || 'Failed to save timetable slot to Firestore.' });
    }
  };

  // Delete Timetable Entry (atomic 1-doc delete + rollback on error)
  const handleDeleteSlot = async (id: string) => {
    if (!id) return;
    if (!confirm('Are you sure you want to delete this timetable entry?')) return;
    const prevSlots = slots;
    setSlots(slots.filter(s => s.id !== id));
    try {
      await api.deleteTimetableSlot(id);
      setStatusBanner({ ok: true, text: 'Timetable slot deleted from Firestore.' });
    } catch (err: any) {
      setSlots(prevSlots);
      setStatusBanner({ ok: false, text: err?.message || 'Failed to delete timetable slot.' });
    }
  };

  // Handle Save Period (awaited with rollback & visible error)
  const handleSavePeriod = async (e: React.FormEvent) => {
    e.preventDefault();
    const newPrd: SchoolPeriod = {
      id: editingPeriod?.id || `prd-${Date.now()}`,
      periodNumber: periodNum,
      name: periodName.trim() || `Period ${periodNum}`,
      startTime: periodStart.trim(),
      endTime: periodEnd.trim(),
      type: periodType
    };

    const prevPeriods = periods;
    const existingIdx = periods.findIndex(p => p.id === newPrd.id || p.periodNumber === newPrd.periodNumber);
    const updated = [...periods];
    if (existingIdx !== -1) {
      updated[existingIdx] = newPrd;
    } else {
      updated.push(newPrd);
    }
    updated.sort((a, b) => a.periodNumber - b.periodNumber);
    setPeriods(updated);
    try {
      await api.savePeriod(newPrd);
      setShowPeriodModal(false);
      setStatusBanner({ ok: true, text: `Period "${newPrd.name}" saved to Firestore.` });
    } catch (err: any) {
      setPeriods(prevPeriods);
      setStatusBanner({ ok: false, text: err?.message || 'Failed to save period to Firestore.' });
    }
  };

  // Handle Delete Period (awaited with rollback & visible error)
  const handleDeletePeriod = async (id: string) => {
    if (!confirm('Are you sure you want to delete this period?')) return;
    const prevPeriods = periods;
    setPeriods(periods.filter(p => p.id !== id));
    try {
      await api.deletePeriod(id);
      setStatusBanner({ ok: true, text: 'Period deleted from Firestore.' });
    } catch (err: any) {
      setPeriods(prevPeriods);
      setStatusBanner({ ok: false, text: err?.message || 'Failed to delete period from Firestore.' });
    }
  };

  // Handle PDF Generation & Download (PKT filename + Drive auto-archive via pdfExport.ts)
  const handleDownloadPDF = async () => {
    if (isGeneratingPDF) return;
    setIsGeneratingPDF(true);
    try {
      let docName = 'SPS_Timetable';
      if (a4Mode === 'teacher') {
        const t = teachers.find(tch => tch.id === selectedTeacherId);
        docName = `SPS_Teacher_Schedule_${t ? t.name.replace(/\s+/g, '_') : 'Faculty'}`;
      } else if (a4Mode === 'subject') {
        const s = subjects.find(sub => sub.id === selectedSubjectId);
        docName = `SPS_Subject_Timetable_${s ? s.name.replace(/\s+/g, '_') : 'Subject'}`;
      } else {
        const c = classes.find(cls => cls.id === selectedClassId);
        const sec = sections.find(sc => sc.id === selectedSectionId);
        docName = `SPS_Class_Timetable_${c ? c.name.replace(/\s+/g, '_') : 'Class'}_${sec ? sec.name : 'All'}`;
      }

      const pktDate = new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString().slice(0, 10);
      const filename = `${docName}_${pktDate}.pdf`;

      if (!showA4Modal) {
        setShowA4Modal(true);
        await new Promise((r) => setTimeout(r, 320));
      }

      if (document.fonts?.ready) {
        await document.fonts.ready;
      }

      const ok = await downloadElementAsPDF('a4-timetable-sheet', filename);
      if (ok) {
        setStatusBanner({ ok: true, text: `Exported ${filename} (and queued for Google Drive archive).` });
      } else {
        setStatusBanner({ ok: false, text: 'Could not render timetable PDF. Try A4 Paper Print preview.' });
      }
    } catch (err: any) {
      console.error('Timetable PDF download error:', err);
      setStatusBanner({ ok: false, text: err?.message || 'Timetable PDF export failed.' });
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  // Render Conflict Inspector Component
  const renderConflictInspector = (isModal = false) => <TimetableConflictInspector isModal={isModal} ctx={{ allConflictsList, classes, handleAutoFixAllConflicts, handleAutoFixSingleConflict, handleDeleteSlot, handleOpenSlotModal, sections, setShowConflictModal, slots, subjects }} />;

  return (
    <div className="space-y-6 text-xs text-slate-100">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-indigo-400" />
            <span>📅 Timetable & Routine Management</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Classroom scheduling matrix, periods management, conflict detection, and teacher timetables
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowConflictModal(true)}
            className={`flex items-center gap-1.5 px-3.5 py-2 font-bold rounded-xl text-xs shadow-lg transition-all border ${
              totalConflictsCount > 0
                ? 'bg-rose-600 hover:bg-rose-500 text-white border-rose-400/50 animate-pulse shadow-rose-600/30'
                : 'bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border-emerald-500/30 shadow-emerald-600/10'
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            <span>🔍 Check Conflicts</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[11px] font-mono ${
              totalConflictsCount > 0 ? 'bg-white text-rose-700 font-extrabold' : 'bg-emerald-500/30 text-emerald-200'
            }`}>
              {totalConflictsCount}
            </span>
          </button>

          <button
            onClick={() => {
              if (activeTab === 'teacher') {
                setA4Mode('teacher');
                if (!selectedTeacherId && teachers.length > 0) {
                  setSelectedTeacherId(teachers[0].id);
                }
              } else if (activeTab === 'weekly') {
                setA4Mode('subject');
              } else {
                setA4Mode('class');
                setSelectedTeacherId('');
              }
              setA4Orientation(isLandscape ? 'landscape' : 'portrait');
              setShowA4Modal(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white font-bold rounded-xl text-xs border border-amber-400/30 transition-all shadow-md shadow-amber-600/10 cursor-pointer"
            title="Open printable A4 paper view"
          >
            <Printer className="w-4 h-4 text-amber-100" />
            <span>📄 A4 Paper Print</span>
          </button>

          <button
            id="download-timetable-pdf-header-button"
            type="button"
            disabled={isGeneratingPDF}
            onClick={handleDownloadPDF}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all shadow-md cursor-pointer ${
              isGeneratingPDF
                ? 'bg-blue-700 text-blue-200 border-blue-500/40 cursor-wait'
                : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white border-blue-400/30 shadow-blue-600/20'
            }`}
            title="Generate and download official PDF format"
          >
            {isGeneratingPDF ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-blue-200" />
                <span>Generating PDF...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 text-blue-100" />
                <span>📄 Export PDF</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Status / Error Feedback Banner */}
      {statusBanner && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-3 ${
            statusBanner.ok
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            {statusBanner.ok ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span className="break-words">{statusBanner.text}</span>
          </span>
          <div className="flex items-center gap-2 shrink-0">
            {loadError && !statusBanner.ok && (
              <button
                type="button"
                onClick={() => void loadData()}
                className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 text-[11px] font-bold cursor-pointer"
              >
                Retry
              </button>
            )}
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
              aria-label="Dismiss message"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-1 bg-white/5 p-1.5 rounded-2xl border border-white/10 overflow-x-auto">
        {!isTeacher && (
          <>
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all whitespace-nowrap ${
                activeTab === 'dashboard'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard</span>
            </button>

            <button
              onClick={() => setActiveTab('conflicts')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all whitespace-nowrap ${
                activeTab === 'conflicts'
                  ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/30'
                  : totalConflictsCount > 0
                  ? 'text-rose-400 hover:text-white hover:bg-rose-500/10'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              <span>🔍 Conflict Inspector</span>
              {totalConflictsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[11px] bg-rose-500 text-white font-extrabold font-mono">
                  {totalConflictsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('periods')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all whitespace-nowrap ${
                activeTab === 'periods'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>Periods ({periods.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('weekly')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all whitespace-nowrap ${
                activeTab === 'weekly'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Grid className="w-4 h-4" />
              <span>Subject Timetable</span>
            </button>
          </>
        )}

        <button
          onClick={() => setActiveTab('teacher')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all whitespace-nowrap ${
            activeTab === 'teacher'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <User className="w-4 h-4" />
          <span>👨‍🏫 Teacher Timetable</span>
        </button>

        <button
          onClick={() => setActiveTab('class')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all whitespace-nowrap ${
            activeTab === 'class'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>🏫 Class Timetable</span>
        </button>
      </div>

      {/* ----------------- 1. DASHBOARD TAB ----------------- */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          {/* Key Metrics Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
            <div className="glass-panel p-3.5 rounded-2xl border border-white/10 space-y-1">
              <span className="text-[11px] text-slate-400 uppercase font-bold block truncate">Total Classes</span>
              <p className="text-xl font-extrabold text-white font-mono">{totalClassesCount}</p>
              <span className="text-[11px] text-indigo-400 flex items-center gap-1 font-semibold">
                <Building2 className="w-3 h-3" /> Configured
              </span>
            </div>

            <div className="glass-panel p-3.5 rounded-2xl border border-white/10 space-y-1">
              <span className="text-[11px] text-slate-400 uppercase font-bold block truncate">Total Sections</span>
              <p className="text-xl font-extrabold text-white font-mono">{totalSectionsCount}</p>
              <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-semibold">
                <Layers className="w-3 h-3" /> Active Rooms
              </span>
            </div>

            <div className="glass-panel p-3.5 rounded-2xl border border-white/10 space-y-1">
              <span className="text-[11px] text-slate-400 uppercase font-bold block truncate">Total Teachers</span>
              <p className="text-xl font-extrabold text-white font-mono">{totalTeachersCount}</p>
              <span className="text-[11px] text-purple-400 flex items-center gap-1 font-semibold">
                <Users className="w-3 h-3" /> Faculty
              </span>
            </div>

            <div className="glass-panel p-3.5 rounded-2xl border border-white/10 space-y-1">
              <span className="text-[11px] text-slate-400 uppercase font-bold block truncate">Total Subjects</span>
              <p className="text-xl font-extrabold text-white font-mono">{totalSubjectsCount}</p>
              <span className="text-[11px] text-cyan-400 flex items-center gap-1 font-semibold">
                <BookOpen className="w-3 h-3" /> Courses
              </span>
            </div>

            <div className="glass-panel p-3.5 rounded-2xl border border-white/10 space-y-1">
              <span className="text-[11px] text-slate-400 uppercase font-bold block truncate">Total Periods</span>
              <p className="text-xl font-extrabold text-white font-mono">{totalPeriodsCount}</p>
              <span className="text-[11px] text-amber-400 flex items-center gap-1 font-semibold">
                <Clock className="w-3 h-3" /> Daily Lectures
              </span>
            </div>

            <div className="glass-panel p-3.5 rounded-2xl border border-white/10 space-y-1">
              <span className="text-[11px] text-slate-400 uppercase font-bold block truncate">Completion %</span>
              <p className="text-xl font-extrabold text-emerald-400 font-mono">{completionPercentage}%</p>
              <div className="w-full bg-slate-800 rounded-full h-1.5 mt-1 overflow-hidden">
                <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${completionPercentage}%` }}></div>
              </div>
            </div>

            <div className={`glass-panel p-3.5 rounded-2xl border space-y-1 ${totalConflictsCount > 0 ? 'border-rose-500/50 bg-rose-950/20' : 'border-white/10'}`}>
              <span className="text-[11px] text-slate-400 uppercase font-bold block truncate">Conflicts</span>
              <p className={`text-xl font-extrabold font-mono ${totalConflictsCount > 0 ? 'text-rose-400' : 'text-slate-300'}`}>
                {totalConflictsCount}
              </p>
              <span className={`text-[11px] flex items-center gap-1 font-semibold ${totalConflictsCount > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {totalConflictsCount > 0 ? <AlertTriangle className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                {totalConflictsCount > 0 ? 'Requires Action' : 'Zero Conflicts'}
              </span>
            </div>

            <div className="glass-panel p-3.5 rounded-2xl border border-white/10 space-y-1">
              <span className="text-[11px] text-slate-400 uppercase font-bold block truncate">Empty Periods</span>
              <p className="text-xl font-extrabold text-amber-300 font-mono">{emptyPeriodsCount}</p>
              <span className="text-[11px] text-slate-400 flex items-center gap-1 font-semibold">
                Unallocated
              </span>
            </div>
          </div>

          {/* Quick Actions & Status Banner */}
          <div className="glass-panel p-5 rounded-2xl border border-white/10 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Timetable Matrix Status & Health</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Allocated {allocatedSlotsCount} period slots out of {totalRequiredSlots} weekly required slots across {totalSectionsCount} sections.
                </p>
              </div>
            </div>

            {totalConflictsCount > 0 ? (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-center justify-between gap-3 text-rose-200 flex-wrap">
                <div className="flex items-center gap-3">
                  <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
                  <div className="text-xs">
                    <span className="font-bold block">Double Booking / Room Conflict Alert!</span>
                    <span>{totalConflictsCount} slot conflict(s) detected in the timetable. View conflict details to resolve.</span>
                  </div>
                </div>
                <button
                  onClick={() => setShowConflictModal(true)}
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl text-xs shadow-md shadow-rose-600/30 flex items-center gap-1.5"
                >
                  <ShieldAlert className="w-4 h-4" />
                  <span>Inspect & Fix Conflicts</span>
                </button>
              </div>
            ) : (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-between gap-3 text-emerald-200 flex-wrap">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  <div className="text-xs">
                    <span className="font-bold block">All Timetables Clear & Validated!</span>
                    <span>No faculty double-booking, class overlap, or room collisions detected.</span>
                  </div>
                </div>
                <button
                  onClick={() => setShowConflictModal(true)}
                  className="px-3 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 font-bold rounded-xl text-xs border border-emerald-500/30 flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Run Inspector Check</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ----------------- CONFLICT INSPECTOR TAB ----------------- */}
      {activeTab === 'conflicts' && renderConflictInspector(false)}

      <TimetableViews ctx={{ activeTab, activeTeacher, classes, days, filteredClasses, handleDeletePeriod, handleDeleteSlot, handleOpenSlotModal, isLandscape, periods, sections, selectedClassId, selectedSectionId, selectedSubjectId, selectedTeacherId, setEditingPeriod, setPeriodEnd, setPeriodName, setPeriodNum, setPeriodStart, setPeriodType, setSelectedClassId, setSelectedSectionId, setSelectedSubjectId, setSelectedTeacherId, setShowPeriodModal, slots, subjects, teachers }} />

      <TimetableEntryModals ctx={{ classes, convert24hTo12h, days, editingPeriod, editingSlot, formClassId, formCustomTime, formDay, formEndTime, formPeriodNumber, formRoom, formSectionId, formStartTime, formSubjectId, formTeacherId, handleSavePeriod, handleSaveSlot, periodEnd, periodName, periodNum, periodStart, periodType, periods, sections, setFormClassId, setFormCustomTime, setFormDay, setFormEndTime, setFormPeriodNumber, setFormRoom, setFormSectionId, setFormStartTime, setFormSubjectId, setFormTeacherId, setPeriodEnd, setPeriodName, setPeriodNum, setPeriodStart, setPeriodType, setShowConflictModal, setShowEntryModal, setShowPeriodModal, showConflictModal, showEntryModal, showPeriodModal, subjects, teachers, renderConflictInspector }} />

      <TimetablePrintModal ctx={{ a4Mode, a4Orientation, a4Scale, a4ShowSignatures, activeSchool, classes, days, handleDownloadPDF, isGeneratingPDF, periods, sections, selectedClassId, selectedSectionId, selectedSubjectId, selectedTeacherId, setA4Mode, setA4Orientation, setA4Scale, setA4ShowSignatures, setSelectedClassId, setSelectedSectionId, setSelectedSubjectId, setSelectedTeacherId, setShowA4Modal, showA4Modal, slots, subjects, teachers }} />
    </div>
  );
};
