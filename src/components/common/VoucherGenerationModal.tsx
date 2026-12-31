import React, { useState, useEffect } from 'react';
import { ClassItem, Section, Student } from '../../types';
import { api } from '../../services/api';
import {
  Sparkles,
  Calendar,
  Users,
  User,
  Search,
  CheckCircle2,
  X,
  Layers,
  ArrowRight,
  Calculator,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface VoucherGenerationModalProps {
  onClose: () => void;
  onSuccess: () => void;
  onOpenIndividualForm?: (studentId?: string) => void;
}

export const VoucherGenerationModal: React.FC<VoucherGenerationModalProps> = ({
  onClose,
  onSuccess,
  onOpenIndividualForm
}) => {
  // Mode selection: 'monthly' | 'class' | 'individual'
  const [mode, setMode] = useState<'monthly' | 'class' | 'individual'>('class');

  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [students, setStudents] = useState<Student[]>([]);

  // Selections
  const [billingMonth, setBillingMonth] = useState('August 2026');
  const [dueDate, setDueDate] = useState('2026-08-15');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState('all');

  // Student Search for Mode ③
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [cls, secs, stus] = await Promise.all([
        api.getClasses(),
        api.getSections(),
        api.getStudents()
      ]);
      setClasses(Array.isArray(cls) ? cls : []);
      setSections(Array.isArray(secs) ? secs : []);
      setStudents(Array.isArray(stus) ? stus : []);

      if (Array.isArray(cls) && cls.length > 0) {
        // default select Class 8 if exists, or first class
        const c8 = cls.find(c => (c.name || '').toLowerCase().includes('class 8') || (c.name || '').includes('8'));
        setSelectedClassId(c8 ? c8.id : cls[0].id);
      }
    } catch (e) {
      console.error('Error loading data for voucher generation modal:', e);
    }
  };

  const filteredSections = selectedClassId
    ? (sections || []).filter(s => s.classId === selectedClassId)
    : (sections || []);

  const filteredStudents = (students || []).filter(
    s => (s.fullName || '').toLowerCase().includes(studentSearch.toLowerCase()) ||
         (s.studentCode || '').toLowerCase().includes(studentSearch.toLowerCase()) ||
         (s.rollNumber || '').includes(studentSearch) ||
         (s.fatherName || '').toLowerCase().includes(studentSearch.toLowerCase())
  );

  // Target count estimate
  let targetCountEstimate = 0;
  if (mode === 'monthly') {
    targetCountEstimate = students.length || 350;
  } else if (mode === 'class') {
    let list = students.filter(s => s.classId === selectedClassId);
    if (selectedSectionId && selectedSectionId !== 'all') {
      list = list.filter(s => s.sectionId === selectedSectionId);
    }
    targetCountEstimate = list.length;
  } else if (mode === 'individual') {
    targetCountEstimate = selectedStudent ? 1 : 0;
  }

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();

    if (mode === 'individual' && !selectedStudent) {
      alert('Please select a student for Individual Voucher generation!');
      return;
    }

    setIsGenerating(true);
    try {
      const res = await api.generateBatchFeeVouchers({
        mode,
        classId: mode === 'class' ? selectedClassId : undefined,
        sectionId: mode === 'class' ? selectedSectionId : undefined,
        studentId: mode === 'individual' && selectedStudent ? selectedStudent.id : undefined,
        billingMonth,
        dueDate
      });

      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
      alert(`Success! Generated ${res.generatedCount} fee voucher(s) for ${billingMonth}!`);
      onSuccess();
      onClose();
    } catch (err: any) {
      alert('Failed to generate fee vouchers: ' + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const selectedClassName = classes.find(c => c.id === selectedClassId)?.name || 'Class 8';
  const selectedSectionName = selectedSectionId === 'all'
    ? 'All Sections'
    : sections.find(s => s.id === selectedSectionId)?.name || 'Section A';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-slate-900 border border-white/15 rounded-2xl w-full max-w-3xl my-auto shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="p-4 sm:p-5 bg-slate-900/90 border-b border-white/10 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-rose-600/20 text-rose-400 border border-rose-500/30 rounded-xl">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <span>Voucher Generation Center</span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-rose-500/20 text-rose-300 border border-rose-500/30">
                  AUTOMATED BURSAR
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Select generation mode (Monthly, Class-Based, or Individual Student)
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form Body */}
        <form onSubmit={handleGenerate} className="p-4 sm:p-6 space-y-6 overflow-y-auto text-slate-200">
          
          {/* 1. Voucher Generate Mode Selector (3 Cards) */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2.5">
              Select Voucher Generate Mode *
            </label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              
              {/* Option ①: Monthly Voucher */}
              <button
                type="button"
                onClick={() => setMode('monthly')}
                className={`p-4 rounded-2xl border text-left transition-all relative flex flex-col justify-between ${
                  mode === 'monthly'
                    ? 'bg-rose-950/40 border-rose-500/60 shadow-lg shadow-rose-600/10'
                    : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="p-2 rounded-xl bg-rose-500/20 text-rose-400 font-bold text-xs">
                      ① Monthly
                    </span>
                    {mode === 'monthly' && <CheckCircle2 className="w-4 h-4 text-rose-400" />}
                  </div>
                  <h3 className="text-sm font-bold text-white">Monthly Voucher</h3>
                  <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                    Pura month select karein → system eligible students ke vouchers generate kare.
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-white/10 text-[11px] font-mono text-rose-300">
                  All School Active Students
                </div>
              </button>

              {/* Option ②: Class Based Voucher */}
              <button
                type="button"
                onClick={() => setMode('class')}
                className={`p-4 rounded-2xl border text-left transition-all relative flex flex-col justify-between ${
                  mode === 'class'
                    ? 'bg-rose-950/40 border-rose-500/60 shadow-lg shadow-rose-600/10'
                    : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="p-2 rounded-xl bg-purple-500/20 text-purple-400 font-bold text-xs">
                      ② Class Based
                    </span>
                    {mode === 'class' && <CheckCircle2 className="w-4 h-4 text-purple-400" />}
                  </div>
                  <h3 className="text-sm font-bold text-white">Class Based Voucher</h3>
                  <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                    Class + Section select karein → us class ke tamam students ke vouchers generate hon.
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-white/10 text-[11px] font-mono text-purple-300">
                  Class + Section Filter
                </div>
              </button>

              {/* Option ③: Individual Voucher */}
              <button
                type="button"
                onClick={() => setMode('individual')}
                className={`p-4 rounded-2xl border text-left transition-all relative flex flex-col justify-between ${
                  mode === 'individual'
                    ? 'bg-rose-950/40 border-rose-500/60 shadow-lg shadow-rose-600/10'
                    : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 font-bold text-xs">
                      ③ Individual
                    </span>
                    {mode === 'individual' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                  </div>
                  <h3 className="text-sm font-bold text-white">Individual Voucher</h3>
                  <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                    Student search karein → sirf us student ka voucher generate karein.
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-white/10 text-[11px] font-mono text-emerald-300">
                  Single Student Lookup
                </div>
              </button>

            </div>
          </div>

          {/* 2. Common Inputs: Billing Month & Due Date */}
          <div className="glass-panel p-4 rounded-2xl border border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-rose-400" />
                <span>Month / Fee Period *</span>
              </label>
              <select
                value={billingMonth}
                onChange={(e) => setBillingMonth(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-800 border border-white/15 rounded-xl text-white font-medium focus:outline-none focus:ring-1 focus:ring-rose-400"
              >
                <option value="January 2026">January 2026</option>
                <option value="February 2026">February 2026</option>
                <option value="March 2026">March 2026</option>
                <option value="April 2026">April 2026</option>
                <option value="May 2026">May 2026</option>
                <option value="June 2026">June 2026</option>
                <option value="July 2026">July 2026</option>
                <option value="August 2026">August 2026</option>
                <option value="September 2026">September 2026</option>
                <option value="October 2026">October 2026</option>
                <option value="November 2026">November 2026</option>
                <option value="December 2026">December 2026</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-amber-400" />
                <span>Payment Due Date *</span>
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs bg-slate-800 border border-white/15 rounded-xl text-white font-medium focus:outline-none focus:ring-1 focus:ring-rose-400"
              />
            </div>
          </div>

          {/* 3. Mode-Specific Controls */}
          {/* MODE ①: MONTHLY VOUCHER */}
          {mode === 'monthly' && (
            <div className="glass-panel p-4 rounded-2xl border border-rose-500/30 bg-rose-950/20 space-y-3">
              <div className="flex items-center gap-2 text-rose-300 font-bold text-xs">
                <ShieldCheck className="w-4 h-4 text-rose-400" />
                <span>Option ①: School-Wide Monthly Fee Generation</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                This will generate individual fee vouchers for <strong>ALL active enrolled students</strong> across Playgroup to Class 10th for <strong>{billingMonth}</strong> based on their class fee schedules.
              </p>
              <div className="p-3 bg-white/5 rounded-xl border border-white/10 flex items-center justify-between text-xs">
                <span className="text-slate-400">Total Eligible School Enrolment:</span>
                <span className="font-mono font-bold text-emerald-300 text-sm">
                  {students.length} Students
                </span>
              </div>
            </div>
          )}

          {/* MODE ②: CLASS BASED VOUCHER */}
          {mode === 'class' && (
            <div className="glass-panel p-4 rounded-2xl border border-purple-500/30 bg-purple-950/20 space-y-4">
              <div className="flex items-center gap-2 text-purple-300 font-bold text-xs">
                <Layers className="w-4 h-4 text-purple-400" />
                <span>Option ②: Class & Section Targeted Generation</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Class */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Select Class *
                  </label>
                  <select
                    value={selectedClassId}
                    onChange={(e) => setSelectedClassId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-800 border border-white/15 rounded-xl text-white font-medium focus:outline-none focus:ring-1 focus:ring-purple-400"
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Section */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Select Section *
                  </label>
                  <select
                    value={selectedSectionId}
                    onChange={(e) => setSelectedSectionId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-800 border border-white/15 rounded-xl text-white font-medium focus:outline-none focus:ring-1 focus:ring-purple-400"
                  >
                    <option value="all">All Sections</option>
                    {filteredSections.map((sec) => (
                      <option key={sec.id} value={sec.id}>
                        {sec.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Example Badge */}
              <div className="p-3 bg-white/5 rounded-xl border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <ArrowRight className="w-3.5 h-3.5 text-purple-400" />
                  <span>Configured Target:</span>
                </span>
                <span className="font-mono font-bold text-purple-300 bg-purple-500/20 px-2.5 py-1 rounded-lg border border-purple-500/30">
                  {billingMonth} → {selectedClassName} → {selectedSectionName}
                </span>
              </div>
            </div>
          )}

          {/* MODE ③: INDIVIDUAL VOUCHER */}
          {mode === 'individual' && (
            <div className="glass-panel p-4 rounded-2xl border border-emerald-500/30 bg-emerald-950/20 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-300 font-bold text-xs">
                  <User className="w-4 h-4 text-emerald-400" />
                  <span>Option ③: Single Student Individual Voucher</span>
                </div>

                {onOpenIndividualForm && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenIndividualForm(selectedStudent?.id);
                    }}
                    className="text-[11px] font-semibold text-emerald-300 hover:underline flex items-center gap-1"
                  >
                    <span>Open Full Custom Form</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Search Box */}
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search student by Name, Roll #, or ID (e.g. STD-001)..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-slate-800 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                />
              </div>

              {/* Student Results List */}
              <div className="max-h-48 overflow-y-auto space-y-1.5 border border-white/10 rounded-xl p-2 bg-slate-900/80">
                {filteredStudents.length === 0 ? (
                  <div className="p-3 text-center text-slate-400 text-xs">No student found matching query</div>
                ) : (
                  filteredStudents.slice(0, 10).map((stu) => {
                    const isSelected = selectedStudent?.id === stu.id;
                    return (
                      <button
                        key={stu.id}
                        type="button"
                        onClick={() => setSelectedStudent(stu)}
                        className={`w-full p-2.5 text-left rounded-xl transition-all flex items-center justify-between border ${
                          isSelected
                            ? 'bg-emerald-600/30 border-emerald-500/60 text-white font-bold'
                            : 'bg-white/5 border-white/5 hover:bg-white/10 text-slate-300'
                        }`}
                      >
                        <div>
                          <span className="block text-xs">{stu.fullName}</span>
                          <span className="text-[11px] text-slate-400">
                            Roll #{stu.rollNumber} | ID: {stu.studentCode} | Father: {stu.fatherName}
                          </span>
                        </div>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>

              {selectedStudent && (
                <div className="p-3 bg-emerald-500/20 rounded-xl border border-emerald-500/30 text-xs flex items-center justify-between text-emerald-200">
                  <span>Selected Student: <strong>{selectedStudent.fullName}</strong> ({selectedStudent.studentCode})</span>
                  <span className="font-mono text-[11px] text-emerald-300">{billingMonth}</span>
                </div>
              )}
            </div>
          )}

          {/* Action Footer */}
          <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-400 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-rose-400" />
              <span>
                Target: <strong>{targetCountEstimate}</strong> Voucher(s) to be generated
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-xs border border-white/10 transition-colors"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isGenerating || (mode === 'individual' && !selectedStudent)}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-rose-600/20 transition-all flex items-center gap-1.5 disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isGenerating ? 'Generating Vouchers...' : 'Generate Vouchers'}</span>
              </button>
            </div>
          </div>

        </form>

      </div>
    </div>
  );
};
