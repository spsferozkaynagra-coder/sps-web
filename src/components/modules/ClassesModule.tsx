import React, { useState, useEffect, useMemo } from 'react';
import { ClassItem, Section, Subject, Student, Teacher } from '../../types';
import { api } from '../../services/api';
import { Modal } from '../common/Modal';
import {
  Layers,
  BookOpen,
  Plus,
  Edit2,
  Users,
  Award,
  GraduationCap,
  UserCheck,
  MapPin,
  CheckCircle2,
  Search,
  Filter,
  SlidersHorizontal,
  X,
  Briefcase,
  Sparkles,
  RefreshCw,
  Check,
  User
} from 'lucide-react';

export const ClassesModule: React.FC = () => {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [activeTab, setActiveTab] = useState<'classes' | 'sections' | 'subjects'>('classes');

  // Filtration state for Subjects Curriculum tab
  const [subjectSearch, setSubjectSearch] = useState('');
  const [selectedClassFilter, setSelectedClassFilter] = useState('all');
  const [selectedTeacherFilter, setSelectedTeacherFilter] = useState('all');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<'all' | 'core' | 'elective'>('all');

  const [showClassModal, setShowClassModal] = useState(false);
  const [selectedClass, setSelectedClass] = useState<Partial<ClassItem> | null>(null);

  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState<Partial<Subject> | null>(null);

  const [showSectionModal, setShowSectionModal] = useState(false);
  const [selectedSection, setSelectedSection] = useState<Partial<Section> | null>(null);

  const loadData = async () => {
    try {
      const [cls, secs, subs, stds, tchs] = await Promise.all([
        api.getClasses(),
        api.getSections(),
        api.getSubjects(),
        api.getStudents(),
        api.getTeachers()
      ]);
      setClasses(cls);
      setSections(secs);
      setSubjects(subs);
      setStudents(stds);
      setTeachers(tchs);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClass) return;
    await api.saveClass(selectedClass);
    setShowClassModal(false);
    await loadData();
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubject) return;
    await api.saveSubject(selectedSubject);
    setShowSubjectModal(false);
    await loadData();
  };

  const handleSaveSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSection) return;
    await api.saveSection(selectedSection);
    setShowSectionModal(false);
    await loadData();
  };

  // Helper: Find assigned teacher for a given subject
  const getSubjectTeacher = (sub: Subject): Teacher | undefined => {
    if (sub.defaultTeacherId) {
      const t = teachers.find(tch => tch.id === sub.defaultTeacherId);
      if (t) return t;
    }
    if (sub.assignedTeacherIds && sub.assignedTeacherIds.length > 0) {
      const t = teachers.find(tch => sub.assignedTeacherIds!.includes(tch.id));
      if (t) return t;
    }
    return teachers.find(t =>
      t.assignedSubjects?.includes(sub.id) ||
      t.assignedClasses?.some(a => typeof a === 'object' && a.subjectId === sub.id)
    );
  };

  // Helper: Get all subjects taught by a specific teacher (demonstrating 1 teacher -> multiple subjects)
  const getTeacherSubjects = (teacherId: string): Subject[] => {
    return subjects.filter(sub => {
      if (sub.defaultTeacherId === teacherId) return true;
      if (sub.assignedTeacherIds?.includes(teacherId)) return true;
      const t = teachers.find(tch => tch.id === teacherId);
      if (t?.assignedSubjects?.includes(sub.id)) return true;
      if (t?.assignedClasses?.some(a => typeof a === 'object' && a.subjectId === sub.id)) return true;
      return false;
    });
  };

  // Filtered subjects list based on active filters
  const filteredSubjects = useMemo(() => {
    return subjects.filter(sub => {
      // 1. Class filter
      if (selectedClassFilter !== 'all') {
        if (sub.classId !== selectedClassFilter) return false;
      }

      // 2. Teacher filter (supports multiple subjects taught by one teacher)
      if (selectedTeacherFilter !== 'all') {
        if (selectedTeacherFilter === 'unassigned') {
          const tch = getSubjectTeacher(sub);
          if (tch) return false;
        } else {
          const isAssigned =
            sub.defaultTeacherId === selectedTeacherFilter ||
            sub.assignedTeacherIds?.includes(selectedTeacherFilter) ||
            teachers.find(t => t.id === selectedTeacherFilter)?.assignedSubjects?.includes(sub.id) ||
            teachers.find(t => t.id === selectedTeacherFilter)?.assignedClasses?.some(a => typeof a === 'object' && a.subjectId === sub.id);

          if (!isAssigned) return false;
        }
      }

      // 3. Subject Type filter
      if (selectedTypeFilter !== 'all') {
        if ((sub.type || 'core') !== selectedTypeFilter) return false;
      }

      // 4. Keyword Search filter
      if (subjectSearch.trim()) {
        const q = subjectSearch.toLowerCase().trim();
        const cls = classes.find(c => c.id === sub.classId);
        const tch = getSubjectTeacher(sub);
        const matchName = sub.name.toLowerCase().includes(q);
        const matchCode = sub.code.toLowerCase().includes(q);
        const matchClass = cls?.name.toLowerCase().includes(q);
        const matchTeacher = tch?.fullName.toLowerCase().includes(q) || tch?.specialization?.toLowerCase().includes(q);
        const matchBook = sub.bookNote?.toLowerCase().includes(q);
        if (!matchName && !matchCode && !matchClass && !matchTeacher && !matchBook) return false;
      }

      return true;
    });
  }, [subjects, selectedClassFilter, selectedTeacherFilter, selectedTypeFilter, subjectSearch, classes, teachers]);

  // Quick reset all filters
  const resetSubjectFilters = () => {
    setSubjectSearch('');
    setSelectedClassFilter('all');
    setSelectedTeacherFilter('all');
    setSelectedTypeFilter('all');
  };

  const hasActiveSubjectFilters =
    subjectSearch.trim() !== '' ||
    selectedClassFilter !== 'all' ||
    selectedTeacherFilter !== 'all' ||
    selectedTypeFilter !== 'all';

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-400" />
            <span>Academic Classes, Sections & Subject Curriculum</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure institutional grade structures, section rooms, assigned in-charges, and student seats
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'classes' && (
            <button
              onClick={() => {
                setSelectedClass({ name: '', numericGrade: 11, capacity: 40, roomNumber: 'Room 301', status: 'active' });
                setShowClassModal(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-indigo-500/20 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Class</span>
            </button>
          )}

          {activeTab === 'sections' && (
            <button
              onClick={() => {
                setSelectedSection({ name: 'Section A', classId: classes[0]?.id || '', maxCapacity: 40, roomNumber: 'Room 101' });
                setShowSectionModal(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-indigo-500/20 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Add Section</span>
            </button>
          )}

          {activeTab === 'subjects' && (
            <button
              onClick={() => {
                const firstClsId = classes[0]?.id || '';
                const firstSecId = sections.find(s => s.classId === firstClsId)?.id || '';
                setSelectedSubject({ 
                  name: '', 
                  code: 'SUB-101', 
                  classId: firstClsId, 
                  sectionId: firstSecId,
                  type: 'core', 
                  totalMarks: 100, 
                  passingMarks: 40,
                  bookNote: ''
                });
                setShowSubjectModal(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-indigo-500/20 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Add Subject</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/10 glass-panel px-4 rounded-2xl shadow-xl shadow-black/20">
        <button
          onClick={() => setActiveTab('classes')}
          className={`py-3.5 px-4 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'classes' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Classes & Grades ({classes.length})
        </button>
        <button
          onClick={() => setActiveTab('sections')}
          className={`py-3.5 px-4 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'sections' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Sections ({sections.length})
        </button>
        <button
          onClick={() => setActiveTab('subjects')}
          className={`py-3.5 px-4 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'subjects' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Subjects Curriculum ({subjects.length})
        </button>
      </div>

      {/* Content */}
      {activeTab === 'classes' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {classes.map((cls) => {
            const classSections = sections.filter(s => s.classId === cls.id);
            const classSubjects = subjects.filter(s => s.classId === cls.id);
            const classStudents = students.filter(st => st.classId === cls.id && st.status === 'active');
            const totalCapacity = cls.capacity || 40;
            const currentStudentsCount = classStudents.length;
            const remainingSeats = Math.max(0, totalCapacity - currentStudentsCount);

            return (
              <div key={cls.id} className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20 flex flex-col justify-between hover:border-indigo-500/30 transition-all">
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-base font-bold text-white flex items-center gap-2">
                        <span>{cls.name}</span>
                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 font-mono">
                          Grade {cls.numericGrade || cls.gradeLevel || 1}
                        </span>
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-500" />
                        <span>{cls.roomNumber || 'Room Assigned'}</span>
                      </p>
                    </div>
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full font-bold uppercase bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      {cls.status || 'Active'}
                    </span>
                  </div>

                  {/* Class Stats Summary */}
                  <div className="grid grid-cols-3 gap-2 my-4 p-3 rounded-xl bg-white/5 border border-white/10 text-center">
                    <div>
                      <span className="text-[11px] text-slate-400 block">Capacity</span>
                      <span className="text-sm font-bold text-white font-mono">{totalCapacity}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">Students</span>
                      <span className="text-sm font-bold text-emerald-400 font-mono">{currentStudentsCount}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">Available</span>
                      <span className={`text-sm font-bold font-mono ${remainingSeats > 0 ? 'text-indigo-300' : 'text-rose-400'}`}>
                        {remainingSeats}
                      </span>
                    </div>
                  </div>

                  {/* Sections Breakdown List */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-slate-300 font-semibold border-b border-white/10 pb-1.5">
                      <span className="flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Sections & In-Charges ({classSections.length})</span>
                      </span>
                      <button
                        onClick={() => {
                          setSelectedSection({ name: `Section ${String.fromCharCode(65 + classSections.length)}`, classId: cls.id, maxCapacity: Math.floor(totalCapacity / Math.max(1, classSections.length + 1)), roomNumber: cls.roomNumber });
                          setShowSectionModal(true);
                        }}
                        className="text-[11px] text-indigo-400 hover:text-indigo-300 font-bold flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" /> Add Section
                      </button>
                    </div>

                    {classSections.length === 0 ? (
                      <p className="text-[11px] text-slate-500 italic py-1">No sections created yet for this class.</p>
                    ) : (
                      <div className="space-y-2">
                        {classSections.map(sec => {
                          const secStudents = classStudents.filter(st => st.sectionId === sec.id);
                          const secCap = sec.maxCapacity || Math.floor(totalCapacity / Math.max(1, classSections.length));
                          const secRem = Math.max(0, secCap - secStudents.length);
                          const inchargeName = teachers.find(t => t.id === sec.classTeacherId)?.fullName || sec.classTeacherName || 'Not Assigned';

                          return (
                            <div key={sec.id} className="p-2.5 rounded-xl bg-slate-900/60 border border-white/10 flex items-center justify-between">
                              <div className="space-y-0.5">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-white text-xs">{sec.name}</span>
                                  <span className="text-[11px] text-slate-400 font-mono">({sec.roomNumber || 'Room'})</span>
                                </div>
                                <div className="text-[11px] text-indigo-300 flex items-center gap-1">
                                  <UserCheck className="w-3 h-3 text-indigo-400" />
                                  <span>In-Charge: <strong className="text-white font-medium">{inchargeName}</strong></span>
                                </div>
                              </div>
                              <div className="text-right">
                                <span className="text-xs font-bold text-emerald-400 font-mono">{secStudents.length}</span>
                                <span className="text-[11px] text-slate-400 block">/ {secCap} seats ({secRem} left)</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400 flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                    <span>{classSubjects.length} Curriculum Subjects</span>
                  </span>
                  <button
                    onClick={() => {
                      setSelectedClass(cls);
                      setShowClassModal(true);
                    }}
                    className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold transition-colors flex items-center gap-1"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Edit Class
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'sections' && (
        <div className="glass-panel rounded-2xl shadow-xl shadow-black/20 overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-white/5 text-slate-300 uppercase text-[11px] font-bold border-b border-white/10">
              <tr>
                <th className="py-3 px-4">Section Name</th>
                <th className="py-3 px-4">Class</th>
                <th className="py-3 px-4">Room Location</th>
                <th className="py-3 px-4">Class Teacher / In-Charge</th>
                <th className="py-3 px-4 text-center">Enrolled Students</th>
                <th className="py-3 px-4 text-center">Max Capacity & Remaining</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-200">
              {sections.map((sec) => {
                const cls = classes.find(c => c.id === sec.classId);
                const secStudents = students.filter(st => st.sectionId === sec.id && st.status === 'active');
                const secCap = sec.maxCapacity || 40;
                const secRem = Math.max(0, secCap - secStudents.length);
                const inchargeName = teachers.find(t => t.id === sec.classTeacherId)?.fullName || sec.classTeacherName || 'Not Assigned';

                return (
                  <tr key={sec.id} className="hover:bg-white/5 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-white">{sec.name}</td>
                    <td className="py-3.5 px-4 font-semibold text-indigo-400">{cls?.name || sec.classId}</td>
                    <td className="py-3.5 px-4 text-slate-300">{sec.roomNumber}</td>
                    <td className="py-3.5 px-4 font-medium text-indigo-300 flex items-center gap-1.5 pt-4">
                      <UserCheck className="w-3.5 h-3.5 text-indigo-400" />
                      <span>{inchargeName}</span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-bold text-emerald-400">{secStudents.length}</td>
                    <td className="py-3.5 px-4 text-center font-mono">
                      <span className="font-bold text-white">{secCap}</span>
                      <span className="text-[11px] text-slate-400 block">({secRem} seats left)</span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedSection(sec);
                          setShowSectionModal(true);
                        }}
                        className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold transition-colors"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'subjects' && (
        <div className="space-y-4">
          {/* Filtration Control Panel */}
          <div className="glass-panel p-4 rounded-2xl shadow-xl shadow-black/20 border border-white/10 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Search Box */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={subjectSearch}
                  onChange={(e) => setSubjectSearch(e.target.value)}
                  placeholder="Search subject or code..."
                  className="w-full pl-9 pr-8 py-2 bg-slate-900/90 border border-white/15 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-400 backdrop-blur-sm"
                />
                {subjectSearch && (
                  <button
                    onClick={() => setSubjectSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Class Filter */}
              <div>
                <select
                  value={selectedClassFilter}
                  onChange={(e) => setSelectedClassFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-white/15 rounded-xl text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-400"
                >
                  <option value="all" className="bg-slate-900 text-white">All Classes ({classes.length})</option>
                  {classes.map(c => {
                    const count = subjects.filter(s => s.classId === c.id).length;
                    return (
                      <option key={c.id} value={c.id} className="bg-slate-900 text-white">
                        {c.name} ({count} subjects)
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Teacher Filter Dropdown */}
              <div>
                <select
                  value={selectedTeacherFilter}
                  onChange={(e) => setSelectedTeacherFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-white/15 rounded-xl text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-400"
                >
                  <option value="all" className="bg-slate-900 text-white">All Teachers / In-Charges</option>
                  <option value="unassigned" className="bg-slate-900 text-amber-300">Unassigned Subjects Only</option>
                  {teachers.map(t => {
                    const count = getTeacherSubjects(t.id).length;
                    return (
                      <option key={t.id} value={t.id} className="bg-slate-900 text-white">
                        {t.fullName} ({count} {count === 1 ? 'subject' : 'subjects'})
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Subject Type Filter */}
              <div>
                <select
                  value={selectedTypeFilter}
                  onChange={(e) => setSelectedTypeFilter(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-900 border border-white/15 rounded-xl text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-400"
                >
                  <option value="all" className="bg-slate-900 text-white">All Subject Types</option>
                  <option value="core" className="bg-slate-900 text-indigo-300">Core Requirement</option>
                  <option value="elective" className="bg-slate-900 text-amber-300">Elective / Optional</option>
                </select>
              </div>
            </div>

            {/* Active Filter Chips & Results Count Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/5 text-xs">
              <div className="flex flex-wrap items-center gap-1.5 text-slate-400">
                <span className="text-[11px] font-medium text-slate-300">
                  Showing <strong className="text-white font-mono">{filteredSubjects.length}</strong> of{' '}
                  <span className="text-slate-400 font-mono">{subjects.length}</span> subjects
                </span>

                {selectedClassFilter !== 'all' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-indigo-500/20 text-indigo-300 text-[11px] font-medium border border-indigo-500/30">
                    Class: {classes.find(c => c.id === selectedClassFilter)?.name || selectedClassFilter}
                    <button onClick={() => setSelectedClassFilter('all')} className="hover:text-white">
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </span>
                )}

                {selectedTeacherFilter !== 'all' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-indigo-500/20 text-indigo-300 text-[11px] font-medium border border-indigo-500/30">
                    Teacher: {selectedTeacherFilter === 'unassigned' ? 'Unassigned' : teachers.find(t => t.id === selectedTeacherFilter)?.fullName || selectedTeacherFilter}
                    <button onClick={() => setSelectedTeacherFilter('all')} className="hover:text-white">
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </span>
                )}

                {selectedTypeFilter !== 'all' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-indigo-500/20 text-indigo-300 text-[11px] font-medium border border-indigo-500/30">
                    Type: {selectedTypeFilter.toUpperCase()}
                    <button onClick={() => setSelectedTypeFilter('all')} className="hover:text-white">
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </span>
                )}

                {subjectSearch.trim() && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-indigo-500/20 text-indigo-300 text-[11px] font-medium border border-indigo-500/30">
                    "{subjectSearch}"
                    <button onClick={() => setSubjectSearch('')} className="hover:text-white">
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </span>
                )}
              </div>

              {hasActiveSubjectFilters && (
                <button
                  onClick={resetSubjectFilters}
                  className="text-[11px] text-rose-400 hover:text-rose-300 font-semibold flex items-center gap-1 px-2 py-0.5 rounded-lg hover:bg-rose-500/10 transition-colors"
                >
                  <RefreshCw className="w-3 h-3" /> Reset All Filters
                </button>
              )}
            </div>
          </div>

          {/* Subjects Table */}
          <div className="glass-panel rounded-2xl shadow-xl shadow-black/20 overflow-hidden border border-white/10">
            {filteredSubjects.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mx-auto text-indigo-400">
                  <BookOpen className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">No Subjects Match Your Filter</h4>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                    Try clearing your class, teacher, or search filters to view the full academic curriculum.
                  </p>
                </div>
                {hasActiveSubjectFilters && (
                  <button
                    onClick={resetSubjectFilters}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-500/20 transition-all"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Reset Filters
                  </button>
                )}
              </div>
            ) : (
              <table className="w-full text-xs text-left">
                <thead className="bg-white/5 text-slate-300 uppercase text-[11px] font-bold border-b border-white/10">
                  <tr>
                    <th className="py-3 px-4">Subject Name & Code</th>
                    <th className="py-3 px-4">Class Level</th>
                    <th className="py-3 px-4">Assigned Teacher (Multiple Subs)</th>
                    <th className="py-3 px-4">Subject Type</th>
                    <th className="py-3 px-4 text-center">Marks Scheme</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-slate-200">
                  {filteredSubjects.map((sub) => {
                    const cls = classes.find(c => c.id === sub.classId);
                    const teacher = getSubjectTeacher(sub);
                    const teacherTotalSubjects = teacher ? getTeacherSubjects(teacher.id).length : 0;
                    const passPercent = sub.totalMarks > 0 ? Math.round((sub.passingMarks / sub.totalMarks) * 100) : 40;

                    return (
                      <tr key={sub.id} className="hover:bg-white/5 transition-colors">
                        {/* Subject Name & Book Note */}
                        <td className="py-3.5 px-4">
                          <div className="space-y-0.5">
                            <span className="font-bold text-white text-xs block">{sub.name}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-mono px-1.5 py-0.2 rounded bg-white/5 text-slate-300 border border-white/10">
                                {sub.code}
                              </span>
                              {sub.bookNote && (
                                <span className="text-[11px] text-slate-400 flex items-center gap-1 truncate max-w-[200px]" title={sub.bookNote}>
                                  <BookOpen className="w-3 h-3 text-slate-500 shrink-0" />
                                  <span className="truncate">{sub.bookNote}</span>
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Class */}
                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-indigo-400 block">{cls?.name || sub.classId}</span>
                          <span className="text-[11px] text-slate-400 font-mono">
                            Grade {cls?.gradeLevel || cls?.numericGrade || '-'}
                          </span>
                        </td>

                        {/* Assigned Teacher */}
                        <td className="py-3.5 px-4">
                          {teacher ? (
                            <div className="flex items-center gap-2.5">
                              <img
                                src={teacher.profilePicture || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'}
                                alt={teacher.fullName}
                                className="w-7 h-7 rounded-full object-cover border border-white/20 shrink-0"
                              />
                              <div className="space-y-0.5 min-w-0">
                                <span className="font-medium text-white block text-xs truncate">
                                  {teacher.fullName}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[11px] text-slate-400 truncate">
                                    {teacher.department || 'Faculty'}
                                  </span>
                                  {teacherTotalSubjects > 1 && (
                                    <button
                                      onClick={() => setSelectedTeacherFilter(teacher.id)}
                                      title={`Click to view all ${teacherTotalSubjects} subjects taught by ${teacher.fullName}`}
                                      className="text-[11px] px-1.5 py-0.2 rounded-md bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 font-semibold border border-indigo-500/30 transition-colors"
                                    >
                                      Teaches {teacherTotalSubjects} subjects
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 text-amber-400/80">
                              <span className="text-[11px] italic">Not Assigned</span>
                              <button
                                onClick={() => {
                                  setSelectedSubject(sub);
                                  setShowSubjectModal(true);
                                }}
                                className="text-[11px] text-indigo-400 hover:text-indigo-300 font-semibold underline"
                              >
                                Assign
                              </button>
                            </div>
                          )}
                        </td>

                        {/* Subject Type */}
                        <td className="py-3.5 px-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase border ${
                            sub.type === 'core' || !sub.type
                              ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-300'
                              : 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                          }`}>
                            {sub.type || 'core'}
                          </span>
                        </td>

                        {/* Marks Scheme */}
                        <td className="py-3.5 px-4 text-center font-mono">
                          <div className="space-y-0.5">
                            <span className="font-bold text-white">{sub.totalMarks} Total</span>
                            <span className="text-[11px] text-slate-400 block">
                              Pass: {sub.passingMarks} ({passPercent}%)
                            </span>
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => {
                              setSelectedSubject(sub);
                              setShowSubjectModal(true);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 rounded-lg transition-colors"
                          >
                            <Edit2 className="w-3 h-3" /> Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Class Modal */}
      <Modal
        isOpen={showClassModal}
        onClose={() => setShowClassModal(false)}
        title={selectedClass?.id ? 'Edit Class Structure' : 'Add New Class'}
        subtitle="Manage grade level, capacity, and room allocations"
        maxWidth="md"
      >
        {selectedClass && (
          <form onSubmit={handleSaveClass} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Class Name</label>
              <input
                type="text"
                value={selectedClass.name || ''}
                onChange={(e) => setSelectedClass({ ...selectedClass, name: e.target.value })}
                required
                placeholder="Class 11 (HSSC-I)"
                className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-400 backdrop-blur-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Grade Level (Numeric)</label>
                <input
                  type="number"
                  value={selectedClass.numericGrade || 11}
                  onChange={(e) => setSelectedClass({ ...selectedClass, numericGrade: Number(e.target.value) })}
                  required
                  className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-400 backdrop-blur-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Capacity</label>
                <input
                  type="number"
                  value={selectedClass.capacity || 40}
                  onChange={(e) => setSelectedClass({ ...selectedClass, capacity: Number(e.target.value) })}
                  required
                  className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-400 backdrop-blur-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Room Number</label>
              <input
                type="text"
                value={selectedClass.roomNumber || ''}
                onChange={(e) => setSelectedClass({ ...selectedClass, roomNumber: e.target.value })}
                placeholder="Room 304"
                className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-400 backdrop-blur-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowClassModal(false)}
                className="px-4 py-2 text-xs text-slate-300 hover:bg-white/10 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-500/20 transition-all"
              >
                Save Class
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Subject Modal */}
      <Modal
        isOpen={showSubjectModal}
        onClose={() => setShowSubjectModal(false)}
        title={selectedSubject?.id ? 'Edit Subject Curriculum' : 'Add Subject to Curriculum'}
        subtitle="Configure syllabus particulars, class & teacher assignment, and textbook notes"
        maxWidth="md"
      >
        {selectedSubject && (
          <form onSubmit={handleSaveSubject} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Subject Name</label>
              <input
                type="text"
                value={selectedSubject.name || ''}
                onChange={(e) => setSelectedSubject({ ...selectedSubject, name: e.target.value })}
                required
                placeholder="e.g. Advanced Mathematics"
                className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-400 backdrop-blur-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Assign Class</label>
                <select
                  value={selectedSubject.classId || ''}
                  onChange={(e) => {
                    const cId = e.target.value;
                    const firstSec = sections.find(s => s.classId === cId);
                    setSelectedSubject({ 
                      ...selectedSubject, 
                      classId: cId,
                      sectionId: firstSec ? firstSec.id : ''
                    });
                  }}
                  required
                  className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-400"
                >
                  <option value="" className="bg-slate-900 text-slate-400">Select Class</option>
                  {classes.map(c => (
                    <option key={c.id} value={c.id} className="bg-slate-900 text-white">
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Assign Section</label>
                <select
                  value={selectedSubject.sectionId || ''}
                  onChange={(e) => setSelectedSubject({ ...selectedSubject, sectionId: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-400"
                >
                  <option value="" className="bg-slate-900 text-slate-400">All Sections / General</option>
                  {sections
                    .filter(s => s.classId === selectedSubject.classId)
                    .map(s => (
                      <option key={s.id} value={s.id} className="bg-slate-900 text-white">
                        {s.name} ({s.roomNumber || 'Room'})
                      </option>
                    ))}
                </select>
              </div>
            </div>

            {/* Assigned Faculty / Subject Teacher */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-300">
                  Assigned Faculty / Subject Teacher
                </label>
                <span className="text-[11px] text-indigo-300 bg-indigo-500/10 px-1.5 py-0.2 rounded border border-indigo-500/20">
                  1 Teacher can teach multiple subjects
                </span>
              </div>
              <select
                value={selectedSubject.defaultTeacherId || ''}
                onChange={(e) => {
                  const tId = e.target.value;
                  setSelectedSubject({
                    ...selectedSubject,
                    defaultTeacherId: tId,
                    assignedTeacherIds: tId ? [tId] : []
                  });
                }}
                className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-400"
              >
                <option value="" className="bg-slate-900 text-slate-400">Select Subject Teacher (Optional)</option>
                {teachers.map(t => {
                  const currentSubjectsCount = getTeacherSubjects(t.id).length;
                  return (
                    <option key={t.id} value={t.id} className="bg-slate-900 text-white">
                      {t.fullName} ({t.department || 'Faculty'}) - Currently teaches {currentSubjectsCount} subjects
                    </option>
                  );
                })}
              </select>
              <p className="text-[11px] text-slate-400 mt-1">
                Tip: Assigning a teacher here allows them to view this syllabus, record student grades, and manage tests.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Subject Code</label>
                <input
                  type="text"
                  value={selectedSubject.code || ''}
                  onChange={(e) => setSelectedSubject({ ...selectedSubject, code: e.target.value })}
                  required
                  placeholder="MTH-101"
                  className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-400 backdrop-blur-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Subject Type</label>
                <select
                  value={selectedSubject.type || 'core'}
                  onChange={(e) => setSelectedSubject({ ...selectedSubject, type: e.target.value as any })}
                  className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-400"
                >
                  <option value="core" className="bg-slate-900 text-white">Core Requirement</option>
                  <option value="elective" className="bg-slate-900 text-white">Elective / Optional</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Prescribed Book / Notes Note</label>
              <input
                type="text"
                value={selectedSubject.bookNote || ''}
                onChange={(e) => setSelectedSubject({ ...selectedSubject, bookNote: e.target.value })}
                placeholder="e.g. Punjab Textbook Board + Key Notes"
                className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-400 backdrop-blur-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Total Marks</label>
                <input
                  type="number"
                  value={selectedSubject.totalMarks || 100}
                  onChange={(e) => setSelectedSubject({ ...selectedSubject, totalMarks: Number(e.target.value) })}
                  required
                  className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-400 backdrop-blur-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Passing Marks</label>
                <input
                  type="number"
                  value={selectedSubject.passingMarks || 40}
                  onChange={(e) => setSelectedSubject({ ...selectedSubject, passingMarks: Number(e.target.value) })}
                  required
                  className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-400 backdrop-blur-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowSubjectModal(false)}
                className="px-4 py-2 text-xs text-slate-300 hover:bg-white/10 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-500/20 transition-all"
              >
                Save Subject
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Section Modal */}
      <Modal
        isOpen={showSectionModal}
        onClose={() => setShowSectionModal(false)}
        title={selectedSection?.id ? 'Edit Section' : 'Add New Section'}
        subtitle="Configure section name, class assignment, in-charge teacher, and capacity"
        maxWidth="md"
      >
        {selectedSection && (
          <form onSubmit={handleSaveSection} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Section Name</label>
              <input
                type="text"
                value={selectedSection.name || ''}
                onChange={(e) => setSelectedSection({ ...selectedSection, name: e.target.value })}
                required
                placeholder="Section A"
                className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-400 backdrop-blur-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Assign Class</label>
              <select
                value={selectedSection.classId || ''}
                onChange={(e) => setSelectedSection({ ...selectedSection, classId: e.target.value })}
                required
                className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-400"
              >
                {classes.map(c => (
                  <option key={c.id} value={c.id} className="bg-slate-900 text-white">
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Assigned Teacher In-Charge</label>
              <select
                value={selectedSection.classTeacherId || ''}
                onChange={(e) => {
                  const tId = e.target.value;
                  const tObj = teachers.find(t => t.id === tId);
                  setSelectedSection({
                    ...selectedSection,
                    classTeacherId: tId,
                    classTeacherName: tObj ? tObj.fullName : ''
                  });
                }}
                className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-400"
              >
                <option value="" className="bg-slate-900 text-slate-400">Select Section In-Charge</option>
                {teachers.map(t => (
                  <option key={t.id} value={t.id} className="bg-slate-900 text-white">
                    {t.fullName} ({t.department || 'Faculty'})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Room Location</label>
                <input
                  type="text"
                  value={selectedSection.roomNumber || ''}
                  onChange={(e) => setSelectedSection({ ...selectedSection, roomNumber: e.target.value })}
                  placeholder="Room 101"
                  className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-400 backdrop-blur-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Max Capacity</label>
                <input
                  type="number"
                  value={selectedSection.maxCapacity || 40}
                  onChange={(e) => setSelectedSection({ ...selectedSection, maxCapacity: Number(e.target.value) })}
                  required
                  className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-400 backdrop-blur-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowSectionModal(false)}
                className="px-4 py-2 text-xs text-slate-300 hover:bg-white/10 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-500/20 transition-all"
              >
                Save Section
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

