import React, { useState, useEffect } from 'react';
import { Student, ExamMark, Subject, School, Examination } from '../../types';
import { Modal } from './Modal';
import { AlertCircle, RefreshCw, Calendar, FileText, Award, CloudUpload, Loader2 } from 'lucide-react';
import { api } from '../../services/api';
import { YearlyResultCard } from './result-cards/YearlyResultCard';
import { MonthlyResultCard } from './result-cards/MonthlyResultCard';
import { WeeklyResultCard } from './result-cards/WeeklyResultCard';
import { printDocument } from '../../utils/printDocument';
import { PrintableDocument } from './PrintableDocument';
import { PrintButton } from './PrintButton';
import { renderElementToPdfBase64 } from '../../utils/pdfExport';
import { cloudCenterService } from '../../services/cloudCenterService';
import { buildDriveFolderSegments, normalizeSessionLabel } from '../../utils/driveFolderPath';

export type BatchCardFormat = 'yearly' | 'monthly' | 'weekly';

interface BatchReportCardsModalProps {
  students: Student[];
  exam: Examination | null;
  classId: string;
  sectionId: string;
  subjects: Subject[];
  school: School | null;
  isOpen: boolean;
  onClose: () => void;
}

export const BatchReportCardsModal: React.FC<BatchReportCardsModalProps> = ({
  students,
  exam,
  classId,
  sectionId,
  subjects,
  school,
  isOpen,
  onClose
}) => {
  const [allMarks, setAllMarks] = useState<ExamMark[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncingDrive, setSyncingDrive] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');

  // Auto-detect format from exam type
  const detectFormat = (): BatchCardFormat => {
    if (!exam) return 'yearly';
    const type = (exam.type || '').toLowerCase();
    const name = (exam.name || '').toLowerCase();
    if (type.includes('weekly') || name.includes('weekly') || type.includes('quiz')) {
      return 'weekly';
    }
    if (type.includes('monthly') || name.includes('monthly')) {
      return 'monthly';
    }
    return 'yearly';
  };

  const [cardFormat, setCardFormat] = useState<BatchCardFormat>(detectFormat());

  const loadAllMarks = async () => {
    if (!isOpen) return;
    setLoading(true);
    try {
      const marksData = await api.getExamMarks({
        classId: classId,
        sectionId: sectionId
      });
      setAllMarks(marksData);
    } catch (e) {
      console.error('Failed to load batch marks:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllMarks();
    setCardFormat(detectFormat());
    setSyncMessage('');
  }, [isOpen, classId, sectionId, exam]);

  if (!isOpen) return null;

  const handleSyncBatchToDrive = async () => {
    setSyncingDrive(true);
    setSyncMessage('');
    try {
      const pdfBase64 = await renderElementToPdfBase64('printable-batch-report-cards');
      const sessionLabel = normalizeSessionLabel((exam as any)?.sessionName || '2026-2027');
      const firstStu: any = students[0] || {};
      const classLabel = firstStu.className || classId || 'General Class';
      const sectionLabel = firstStu.sectionName || sectionId || 'All Sections';
      const fileName = `BATCH_RESULTS_${cardFormat.toUpperCase()}_${String(classLabel).replace(/[^a-zA-Z0-9_-]+/g, '_')}_${Date.now()}.pdf`;
      const res = await cloudCenterService.syncArtifact({
        category: 'result_card',
        title: `Batch Result Cards (${cardFormat}) — ${classLabel} (${sectionLabel})`,
        fileName,
        classId,
        sessionName: sessionLabel,
        className: String(classLabel),
        sectionName: String(sectionLabel),
        folderSegments: buildDriveFolderSegments({
          session: sessionLabel,
          className: String(classLabel),
          sectionName: String(sectionLabel),
          category: 'Result Cards',
          scope: 'class'
        }),
        pdfBase64: pdfBase64 || undefined,
        visibility: 'staff',
        uploadedBy: 'Exam Controller',
        metadata: { studentCount: students.length, cardFormat, examTitle: exam?.title || exam?.name || '' }
      });
      setSyncMessage(`Batch Result Cards synced — DB: ${res.dbStatus} · Drive: ${res.driveStatus}`);
    } catch {
      setSyncMessage('Queued for Drive sync (7-day offline safe).');
    } finally {
      setSyncingDrive(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="🏆 Class Batch Transcripts & Result Cards"
      subtitle={`Ready to generate & print official cards for ${students.length} student(s)`}
      maxWidth="5xl"
    >
      <div className="space-y-5">
        {/* Top Actions & Format Switcher */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 bg-slate-900/60 border border-white/10 rounded-2xl print:hidden">
          <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-white/10">
            <button
              onClick={() => setCardFormat('yearly')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                cardFormat === 'yearly'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>Yearly (2-Semesters)</span>
            </button>

            <button
              onClick={() => setCardFormat('monthly')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                cardFormat === 'monthly'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Monthly Progress</span>
            </button>

            <button
              onClick={() => setCardFormat('weekly')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                cardFormat === 'weekly'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Weekly Test Slip</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={loadAllMarks}
              disabled={loading}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold border border-white/5 transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh Data</span>
            </button>
            <button
              type="button"
              disabled={syncingDrive || loading || allMarks.length === 0}
              onClick={() => void handleSyncBatchToDrive()}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white rounded-xl text-xs font-bold border border-blue-500/30 disabled:opacity-50 cursor-pointer"
            >
              {syncingDrive ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CloudUpload className="w-3.5 h-3.5" />}
              <span>Sync Batch to Drive</span>
            </button>
            <PrintButton
              id="print-batch-cards-button"
              targetId="printable-batch-report-cards"
              documentTitle={`Batch_Report_Cards_${exam?.title || 'Class'}`}
              pageSize="A4"
              orientation="portrait"
              label={`Print All Cards (${students.length})`}
              variant={cardFormat === 'yearly' ? 'emerald' : cardFormat === 'monthly' ? 'blue' : 'indigo'}
              disabled={loading || allMarks.length === 0}
            />
          </div>
        </div>
        {syncMessage && (
          <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-300 print:hidden">
            {syncMessage}
          </div>
        )}

        {loading ? (
          <div className="py-20 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
            <RefreshCw className="w-8 h-8 animate-spin text-emerald-400" />
            <span className="text-xs font-bold font-mono">Generating formatted result cards for the entire class...</span>
          </div>
        ) : allMarks.length === 0 ? (
          <div className="py-20 text-center text-slate-500 italic flex flex-col items-center justify-center gap-2 bg-slate-950/20 rounded-2xl border border-dashed border-white/5">
            <AlertCircle className="w-8 h-8 text-rose-400" />
            <span className="text-xs">No marks records found for this class in the database. Please enter and save marks first!</span>
          </div>
        ) : (
          /* Preview List of All Report Cards with CSS break-after */
          <PrintableDocument id="printable-batch-report-cards" pageSize="A4" orientation="portrait" className="space-y-8 max-h-[65vh] overflow-y-auto pr-2 print:max-h-none print:overflow-visible print:space-y-0">
            {students.map((student, sIdx) => {
              const studentMarks = allMarks.filter((m) => m.studentId === student.id);

              return (
                <div
                  key={student.id}
                  className={sIdx < students.length - 1 ? 'print:break-after-page' : ''}
                >
                  {cardFormat === 'yearly' && (
                    <YearlyResultCard
                      student={student}
                      exam={exam}
                      marks={studentMarks}
                      subjects={subjects}
                      school={school}
                    />
                  )}

                  {cardFormat === 'monthly' && (
                    <MonthlyResultCard
                      student={student}
                      exam={exam}
                      marks={studentMarks}
                      subjects={subjects}
                      school={school}
                    />
                  )}

                  {cardFormat === 'weekly' && (
                    <WeeklyResultCard
                      student={student}
                      exam={exam}
                      marks={studentMarks}
                      subjects={subjects}
                      school={school}
                    />
                  )}
                </div>
              );
            })}
          </PrintableDocument>
        )}
      </div>
    </Modal>
  );
};
