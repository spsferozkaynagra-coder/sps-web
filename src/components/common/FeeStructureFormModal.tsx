import React, { useState, useEffect } from 'react';
import { FeeStructure, ClassItem } from '../../types';
import { api } from '../../services/api';
import { Modal } from './Modal';
import { Layers, Save, Trash2, X, Plus, Calculator } from 'lucide-react';
import confetti from 'canvas-confetti';

interface FeeStructureFormModalProps {
  existingStructure?: FeeStructure | null;
  classes: ClassItem[];
  onClose: () => void;
  onSaved: () => void;
}

export const FeeStructureFormModal: React.FC<FeeStructureFormModalProps> = ({
  existingStructure,
  classes,
  onClose,
  onSaved
}) => {
  const [selectedClassId, setSelectedClassId] = useState<string>(
    existingStructure?.classId || (classes[0]?.id || 'cls-1')
  );
  const [tuitionFee, setTuitionFee] = useState<number>(
    existingStructure?.breakdown?.tuitionFee ?? 3500
  );
  const [admissionFee, setAdmissionFee] = useState<number>(
    existingStructure?.breakdown?.admissionFee ?? 2000
  );
  const [examFee, setExamFee] = useState<number>(
    existingStructure?.breakdown?.examFee ?? 500
  );
  const [transportFee, setTransportFee] = useState<number>(
    existingStructure?.breakdown?.transportFee ?? 0
  );
  const [labFee, setLabFee] = useState<number>(
    existingStructure?.breakdown?.labFee ?? 300
  );
  const [libraryFee, setLibraryFee] = useState<number>(
    existingStructure?.breakdown?.libraryFee ?? 200
  );
  const [otherCharges, setOtherCharges] = useState<number>(
    existingStructure?.breakdown?.otherCharges ?? 250
  );
  const [lateFinePerDay, setLateFinePerDay] = useState<number>(
    existingStructure?.breakdown?.lateFinePerDay ?? 50
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (existingStructure) {
      setSelectedClassId(existingStructure.classId);
      setTuitionFee(existingStructure.breakdown?.tuitionFee ?? 3500);
      setAdmissionFee(existingStructure.breakdown?.admissionFee ?? 0);
      setExamFee(existingStructure.breakdown?.examFee ?? 500);
      setTransportFee(existingStructure.breakdown?.transportFee ?? 0);
      setLabFee(existingStructure.breakdown?.labFee ?? 0);
      setLibraryFee(existingStructure.breakdown?.libraryFee ?? 0);
      setOtherCharges(existingStructure.breakdown?.otherCharges ?? 0);
      setLateFinePerDay(existingStructure.breakdown?.lateFinePerDay ?? 50);
    }
  }, [existingStructure]);

  const totalMonthlyFee = tuitionFee + examFee + transportFee + labFee + libraryFee + otherCharges;
  const grandTotalWithAdmission = totalMonthlyFee + admissionFee;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassId) {
      alert('Please select a Class.');
      return;
    }

    setIsSubmitting(true);
    try {
      const selectedClass = classes.find(c => c.id === selectedClassId);
      const className = selectedClass ? selectedClass.name : selectedClassId;

      await api.saveFeeStructure({
        id: existingStructure?.id,
        name: `${className} Official Fee Schedule`,
        classId: selectedClassId,
        academicSessionId: 'ses-2025-2026',
        schoolId: 'sch-01',
        totalMonthlyAmount: totalMonthlyFee,
        breakdown: {
          tuitionFee,
          admissionFee,
          examFee,
          transportFee,
          labFee,
          libraryFee,
          otherCharges,
          lateFinePerDay
        }
      });

      confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
      onSaved();
    } catch (err: any) {
      alert('Failed to save fee schedule: ' + (err.message || 'Unknown error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!existingStructure?.id) return;
    if (!confirm('Are you sure you want to delete this fee schedule?')) return;

    setIsDeleting(true);
    try {
      await api.deleteFeeStructure(existingStructure.id);
      onSaved();
    } catch (err: any) {
      alert('Failed to delete fee schedule: ' + err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={existingStructure ? "✏️ Edit Class Fee Schedule" : "➕ Define New Class Fee Schedule"}
      subtitle="Configure monthly tuition breakdown, admission charges, and late surcharge policy"
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5 text-xs">
        {/* Class Selection & Title */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white/5 p-4 rounded-xl border border-white/10">
          <div>
            <label className="block text-slate-300 font-bold mb-1 uppercase tracking-wider text-[11px]">
              Target Class *
            </label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-900 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-rose-500 font-medium"
              required
            >
              {(classes || []).map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} ({cls.sectionCount || 1} Sections)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-300 font-bold mb-1 uppercase tracking-wider text-[11px]">
              Late Payment Fine / Day (PKR)
            </label>
            <input
              type="number"
              min="0"
              value={lateFinePerDay}
              onChange={(e) => setLateFinePerDay(Number(e.target.value))}
              className="w-full px-3 py-2 bg-slate-900 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-rose-500 font-mono"
            />
          </div>
        </div>

        {/* Fee Particulars Breakdown Grid */}
        <div className="space-y-3">
          <h4 className="font-bold text-rose-300 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
            <Calculator className="w-4 h-4" />
            <span>Monthly & One-Time Fee Heads Particulars</span>
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Monthly Tuition Fee */}
            <div className="bg-white/5 p-3 rounded-xl border border-white/10 space-y-1">
              <label className="block text-slate-300 font-semibold text-[11px]">
                Monthly Tuition Fee (PKR) *
              </label>
              <input
                type="number"
                min="0"
                value={tuitionFee}
                onChange={(e) => setTuitionFee(Number(e.target.value))}
                className="w-full px-3 py-1.5 bg-slate-900 border border-white/20 rounded-lg text-white font-mono font-bold focus:ring-1 focus:ring-rose-500"
                required
              />
            </div>

            {/* Admission Fee */}
            <div className="bg-white/5 p-3 rounded-xl border border-white/10 space-y-1">
              <label className="block text-slate-300 font-semibold text-[11px]">
                One-Time Admission Fee (PKR)
              </label>
              <input
                type="number"
                min="0"
                value={admissionFee}
                onChange={(e) => setAdmissionFee(Number(e.target.value))}
                className="w-full px-3 py-1.5 bg-slate-900 border border-white/20 rounded-lg text-white font-mono focus:ring-1 focus:ring-rose-500"
              />
            </div>

            {/* Exam & Paper Fee */}
            <div className="bg-white/5 p-3 rounded-xl border border-white/10 space-y-1">
              <label className="block text-slate-300 font-semibold text-[11px]">
                Exam & Printing Charges (PKR)
              </label>
              <input
                type="number"
                min="0"
                value={examFee}
                onChange={(e) => setExamFee(Number(e.target.value))}
                className="w-full px-3 py-1.5 bg-slate-900 border border-white/20 rounded-lg text-white font-mono focus:ring-1 focus:ring-rose-500"
              />
            </div>

            {/* Science / Computer Lab Fee */}
            <div className="bg-white/5 p-3 rounded-xl border border-white/10 space-y-1">
              <label className="block text-slate-300 font-semibold text-[11px]">
                Science & Computer Lab Fee (PKR)
              </label>
              <input
                type="number"
                min="0"
                value={labFee}
                onChange={(e) => setLabFee(Number(e.target.value))}
                className="w-full px-3 py-1.5 bg-slate-900 border border-white/20 rounded-lg text-white font-mono focus:ring-1 focus:ring-rose-500"
              />
            </div>

            {/* Transport Fee */}
            <div className="bg-white/5 p-3 rounded-xl border border-white/10 space-y-1">
              <label className="block text-slate-300 font-semibold text-[11px]">
                School Transport Charges (PKR)
              </label>
              <input
                type="number"
                min="0"
                value={transportFee}
                onChange={(e) => setTransportFee(Number(e.target.value))}
                className="w-full px-3 py-1.5 bg-slate-900 border border-white/20 rounded-lg text-white font-mono focus:ring-1 focus:ring-rose-500"
              />
            </div>

            {/* Library Fee */}
            <div className="bg-white/5 p-3 rounded-xl border border-white/10 space-y-1">
              <label className="block text-slate-300 font-semibold text-[11px]">
                Library & Digital Fee (PKR)
              </label>
              <input
                type="number"
                min="0"
                value={libraryFee}
                onChange={(e) => setLibraryFee(Number(e.target.value))}
                className="w-full px-3 py-1.5 bg-slate-900 border border-white/20 rounded-lg text-white font-mono focus:ring-1 focus:ring-rose-500"
              />
            </div>
          </div>

          {/* Other / Utility Charges */}
          <div className="bg-white/5 p-3 rounded-xl border border-white/10 space-y-1">
            <label className="block text-slate-300 font-semibold text-[11px]">
              Co-Curricular / Utility / Misc Charges (PKR)
            </label>
            <input
              type="number"
              min="0"
              value={otherCharges}
              onChange={(e) => setOtherCharges(Number(e.target.value))}
              className="w-full px-3 py-1.5 bg-slate-900 border border-white/20 rounded-lg text-white font-mono focus:ring-1 focus:ring-rose-500"
            />
          </div>
        </div>

        {/* Total Summary Box */}
        <div className="p-4 bg-gradient-to-r from-rose-950/60 to-slate-900 rounded-xl border border-rose-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-white">
          <div>
            <span className="text-[11px] uppercase font-bold text-rose-300 block">Total Recurring Monthly Fee</span>
            <p className="text-xl font-extrabold font-mono text-emerald-400">
              PKR {(totalMonthlyFee || 0).toLocaleString()} <span className="text-xs font-normal text-slate-300">/ month</span>
            </p>
          </div>
          {admissionFee > 0 && (
            <div className="text-right border-t sm:border-t-0 sm:border-l border-white/10 pt-2 sm:pt-0 sm:pl-4">
              <span className="text-[11px] uppercase font-bold text-slate-400 block">+ First Month Admission Total</span>
              <p className="text-sm font-bold font-mono text-amber-300">
                PKR {(grandTotalWithAdmission || 0).toLocaleString()}
              </p>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
          <div>
            {existingStructure?.id && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="px-3 py-2 bg-rose-900/40 hover:bg-rose-600 text-rose-200 rounded-xl font-semibold border border-rose-500/30 transition-all flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4 text-rose-400" />
                <span>{isDeleting ? 'Deleting...' : 'Delete Schedule'}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-300 rounded-xl font-semibold border border-white/10 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-bold shadow-lg shadow-rose-600/20 transition-all flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" />
              <span>{isSubmitting ? 'Saving...' : existingStructure ? 'Update Fee Schedule' : 'Save Fee Schedule'}</span>
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
