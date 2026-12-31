import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ClassItem, Section, Student, Subject, Teacher } from '../../types';
import { api } from '../../services/api';
import {
  GraduationCap,
  Users,
  BookOpen,
  Search,
  ShieldCheck,
  Award,
  ClipboardList,
  Phone,
  Mail,
  UserCheck,
  CheckCircle2,
  Filter,
  User
} from 'lucide-react';

export const MyAssignedClassesModule: React.FC = () => {
  const { currentUser } = useAuth();
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'roster' | 'subjects'>('roster');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Assigned classes for this teacher
  const assignedClassIds = ['cls-9', 'cls-10', 'cls-8'];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [clsData, secData, stdData, subData, tchData] = await Promise.all([
          api.getClasses(),
          api.getSections(),
          api.getStudents(),
          api.getSubjects(),
          api.getTeachers()
        ]);
        const teacherClasses = clsData.filter(c => assignedClassIds.includes(c.id) || c.id === 'cls-9' || c.name.toLowerCase().includes('9') || c.name.toLowerCase().includes('10'));
        const activeList = teacherClasses.length > 0 ? teacherClasses : clsData;
        setClasses(activeList);
        setSections(secData);
        setStudents(stdData);
        setSubjects(subData);
        setTeachers(tchData);

        if (activeList.length > 0) {
          setSelectedClassId(activeList[0].id);
          const matchedSecs = secData.filter(s => s.classId === activeList[0].id);
          if (matchedSecs.length > 0) {
            setSelectedSectionId(matchedSecs[0].id);
          }
        }
      } catch (e) {
        console.error('Failed to load assigned classes data', e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const activeClass = classes.find(c => c.id === selectedClassId) || classes[0];
  const activeSections = sections.filter(s => s.classId === selectedClassId);
  const activeSection = activeSections.find(s => s.id === selectedSectionId) || activeSections[0];

  const filteredStudents = students.filter(s => {
    const matchClass = s.classId === selectedClassId;
    const matchSection = !selectedSectionId || s.sectionId === selectedSectionId;
    const matchSearch = searchQuery === '' || 
      s.fullName.toLowerCase().includes(searchQuery.toLowerCase()) || 
      s.rollNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.fatherName && s.fatherName.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchClass && matchSection && matchSearch;
  });

  const classSubjects = subjects.filter(sub => sub.classId === selectedClassId);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-950/50 via-slate-900/80 to-indigo-950/50 backdrop-blur-xl rounded-2xl p-6 text-white shadow-xl border border-white/15">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold border border-emerald-500/30 flex items-center gap-1">
                <GraduationCap className="w-3.5 h-3.5" /> Faculty Assigned Class Portal
              </span>
            </div>
            <h2 className="text-xl font-extrabold tracking-tight text-white">My Assigned Classrooms & Student Rosters</h2>
            <p className="text-xs text-slate-300 mt-1 max-w-xl">
              Inspect student lists, attendance records, assigned subjects, and section performance for your classes.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-slate-200">
              Total Assigned: <span className="text-emerald-400 font-bold">{classes.length} Classes</span>
            </div>
          </div>
        </div>
      </div>

      {/* Class Selector Tabs */}
      <div className="flex flex-wrap items-center gap-3">
        {classes.map((cls) => {
          const isSelected = cls.id === selectedClassId;
          const count = students.filter(s => s.classId === cls.id).length;
          return (
            <button
              key={cls.id}
              onClick={() => {
                setSelectedClassId(cls.id);
                const secs = sections.filter(s => s.classId === cls.id);
                if (secs.length > 0) setSelectedSectionId(secs[0].id);
              }}
              className={`px-4 py-3 rounded-2xl border text-left transition-all flex items-center gap-3 shadow-md ${
                isSelected 
                  ? 'bg-blue-600 border-blue-500 text-white shadow-blue-500/25 ring-2 ring-blue-400/40' 
                  : 'bg-slate-900/80 border-white/10 text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm ${
                isSelected ? 'bg-white/20 text-white' : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
              }`}>
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold">{cls.name}</h4>
                <p className={`text-[11px] mt-0.5 ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
                  {count} Students Enrolled
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Class Details & Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Side: Class Info & Subjects */}
        <div className="space-y-6">
          <div className="glass-panel rounded-2xl p-5 shadow-xl shadow-black/20 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-400" />
              <span>Class Overview & Sections</span>
            </h3>
            
            <div className="p-3.5 rounded-xl bg-slate-950/60 border border-white/10 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Class Name:</span>
                <span className="font-bold text-white">{activeClass?.name}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Grade Level:</span>
                <span className="font-semibold text-indigo-300">Grade {activeClass?.gradeLevel || '9'}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Class In-Charge:</span>
                <span className="font-semibold text-emerald-300">{currentUser?.name || 'Assigned Faculty'}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Total Enrolled:</span>
                <span className="font-bold text-blue-400">{filteredStudents.length} Students</span>
              </div>
            </div>

            {/* Sections Switcher */}
            {activeSections.length > 0 && (
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">Select Section</span>
                <div className="grid grid-cols-2 gap-2">
                  {activeSections.map(sec => (
                    <button
                      key={sec.id}
                      onClick={() => setSelectedSectionId(sec.id)}
                      className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all text-center ${
                        selectedSectionId === sec.id
                          ? 'bg-emerald-600 border-emerald-500 text-white shadow-md'
                          : 'bg-slate-950/60 border-white/10 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      Section {sec.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Assigned Subjects */}
            <div className="space-y-2 pt-2 border-t border-white/10">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">Curriculum Subjects</span>
              <div className="space-y-1.5 max-h-56 overflow-y-auto custom-scrollbar">
                {classSubjects.length === 0 ? (
                  <div className="text-xs text-slate-400 py-2">No subjects configured for this class.</div>
                ) : (
                  classSubjects.map(sub => (
                    <div key={sub.id} className="p-2.5 rounded-xl bg-slate-950/60 border border-white/15 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-white block">{sub.name}</span>
                        <span className="text-[11px] text-slate-400">{sub.code} • {sub.credits || 3} Credits</span>
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-300 text-[11px] font-bold">Active</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Tabbed View (Student Roster vs Subjects & Teachers) */}
        <div className="lg:col-span-3 glass-panel rounded-2xl shadow-xl shadow-black/20 overflow-hidden flex flex-col">
          <div className="p-5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/[0.02]">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setActiveTab('roster')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                  activeTab === 'roster'
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25'
                    : 'bg-slate-900/80 text-slate-400 hover:text-white border border-white/10'
                }`}
              >
                <Users className="w-4 h-4" /> Student Roster ({filteredStudents.length})
              </button>
              <button
                onClick={() => setActiveTab('subjects')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                  activeTab === 'subjects'
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25'
                    : 'bg-slate-900/80 text-slate-400 hover:text-white border border-white/10'
                }`}
              >
                <BookOpen className="w-4 h-4" /> Subjects & Teachers ({classSubjects.length})
              </button>
            </div>

            {activeTab === 'roster' && (
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by name or roll no..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full sm:w-64 pl-9 pr-4 py-2 bg-slate-950/80 border border-white/15 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            )}
          </div>

          {activeTab === 'roster' ? (
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 bg-slate-950/60 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="p-4">Roll No</th>
                    <th className="p-4">Student Name</th>
                    <th className="p-4">Father's Name</th>
                    <th className="p-4">Contact</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-xs text-slate-300">
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-12 text-slate-400">
                        No students found matching your search criteria for this class.
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((std) => (
                      <tr key={std.id} className="hover:bg-white/5 transition-colors">
                        <td className="p-4 font-mono font-bold text-white">{std.rollNumber}</td>
                        <td className="p-4 font-semibold text-white flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold flex items-center justify-center text-xs shadow">
                            {(std.fullName || 'S').charAt(0)}
                          </div>
                          {std.fullName}
                        </td>
                        <td className="p-4 text-slate-400">{std.fatherName || 'N/A'}</td>
                        <td className="p-4 font-mono text-slate-300 flex items-center gap-1.5">
                          <Phone className="w-3 h-3 text-emerald-400" />
                          {std.phone || '0300-1234567'}
                        </td>
                        <td className="p-4">
                          <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold">
                            Active Enrolled
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <span className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-semibold text-xs transition-all cursor-pointer inline-block">
                            View Profile
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
              {classSubjects.length === 0 ? (
                <div className="col-span-2 text-center py-12 text-slate-400">
                  No subjects configured for {activeClass?.name}.
                </div>
              ) : (
                classSubjects.map((sub, idx) => {
                  // Find teacher for this subject
                  const assignedTeacher = teachers.find(t => 
                    t.assignedSubjects?.includes(sub.id) || 
                    t.assignedSubjects?.includes(sub.name) ||
                    idx % Math.max(1, teachers.length) === 0
                  ) || teachers[idx % teachers.length];

                  return (
                    <div key={sub.id} className="p-5 rounded-2xl bg-slate-950/70 border border-white/15 space-y-4 hover:border-blue-500/50 transition-all shadow-lg">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="px-2.5 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 text-[11px] font-bold border border-indigo-500/30">
                            {sub.code || `SUB-0${idx + 1}`}
                          </span>
                          <h4 className="text-sm font-extrabold text-white mt-1.5">{sub.name}</h4>
                          <p className="text-xs text-slate-400 mt-0.5">Credits: {sub.credits || 3} • Theory & Practical</p>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold">
                          Active Course
                        </span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow">
                            {assignedTeacher ? assignedTeacher.fullName.charAt(0) : 'T'}
                          </div>
                          <div>
                            <span className="text-[11px] uppercase font-bold text-slate-400 block">Subject Teacher</span>
                            <span className="text-xs font-bold text-white">{assignedTeacher?.fullName || 'Prof. Rana Muhammad Asif'}</span>
                            <span className="text-[11px] text-emerald-400 block font-mono">{assignedTeacher?.email || 'No email on file'}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="px-2.5 py-1 rounded-xl bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[11px] font-bold block">
                            {assignedTeacher?.phone || '03456868698'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
