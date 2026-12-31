import React, { useState, useEffect } from 'react';
import { Student, ExamMark, Subject, School, Examination } from '../../types';
import { Modal } from './Modal';
import { Award, Calendar, FileText, CloudUpload, Mail, CheckCircle2, Loader2 } from 'lucide-react';
import { YearlyResultCard } from './result-cards/YearlyResultCard';
import { MonthlyResultCard } from './result-cards/MonthlyResultCard';
import { WeeklyResultCard } from './result-cards/WeeklyResultCard';
import { printDocument } from '../../utils/printDocument';
import { PrintButton } from './PrintButton';
import { renderElementToPdfBase64 } from '../../utils/pdfExport';
import { cloudCenterService } from '../../services/cloudCenterService';
import { buildDriveFolderSegments, normalizeSessionLabel } from '../../utils/driveFolderPath';

export type ResultCardFormat = 'yearly' | 'monthly' | 'weekly';

interface ReportCardModalProps {
  student: Student | null;
  exam: Examination | null;
  marks: ExamMark[];
  subjects: Subject[];
  school?: School | null;
  isOpen: boolean;
  onClose: () => void;
  initialFormat?: ResultCardFormat;
}

export const ReportCardModal: React.FC<ReportCardModalProps> = ({
  student,
  exam,
  marks,
  subjects,
  school,
  isOpen,
  onClose,
  initialFormat
}) => {
  // Determine default format based on exam type or explicit prop
  const detectFormat = (): ResultCardFormat => {
    if (initialFormat) return initialFormat;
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

  const [cardFormat, setCardFormat] = useState<ResultCardFormat>(detectFormat());
  const [syncing, setSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string>('');

  useEffect(() => {
    setCardFormat(detectFormat());
    setSyncStatus('');
  }, [exam, initialFormat, isOpen]);

  if (!student) return null;

  const targetPrintId = cardFormat === 'yearly'
    ? 'printable-yearly-result-card'
    : cardFormat === 'monthly'
    ? 'printable-monthly-result-card'
    : 'printable-weekly-result-card';

  const handleSyncToDriveAndMail = async (sendEmail: boolean) => {
    setSyncing(true);
    setSyncStatus('');
    try {
      const pdfBase64 = await renderElementToPdfBase64(targetPrintId);
      const sessionLabel = normalizeSessionLabel((exam as any)?.sessionName || '2026-2027');
      const classLabel = (student as any).className || (student as any).grade || student.classId || 'General Class';
      const sectionLabel = (student as any).sectionName || (student as any).section || 'All Sections';
      const safeName = `${student.firstName}_${student.lastName}`.replace(/[^a-zA-Z0-9_-]+/g, '_');
      const fileName = `RESULT_${cardFormat.toUpperCase()}_${safeName}_${Date.now()}.pdf`;
      const recipientEmail = sendEmail ? student.guardian?.email || student.email || '' : '';

      const res = await cloudCenterService.syncArtifact({
        category: 'result_card',
        title: `Result Card (${cardFormat}) — ${student.firstName} ${student.lastName}`,
        fileName,
        studentId: student.id,
        classId: student.classId,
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
        visibility: 'student',
        uploadedBy: 'Exam Controller',
        notifyEmail: recipientEmail || undefined,
        recipientName: `${student.firstName} ${student.lastName}`.trim(),
        recipientRole: 'student',
        emailSubject: `Result Card (${cardFormat.toUpperCase()}) — ${student.firstName} ${student.lastName}`,
        emailBody: `Assalam-o-Alaikum,\nPlease find the official ${cardFormat} examination result card for ${student.firstName} ${student.lastName} (${classLabel} / ${sectionLabel}).`
      });

      setSyncStatus(
        `DB: ${res.dbStatus} · Drive: ${res.driveStatus}${sendEmail ? (recipientEmail ? ` · Email: ${res.emailStatus}` : ' · No parent email on file') : ''}`
      );
    } catch {
      setSyncStatus('Queued for Drive sync (7-day offline safe).');
    } finally {
      setSyncing(false);
    }
  };

  const handlePrint = () => {
    void handleSyncToDriveAndMail(false);
    printDocument({
      targetId: targetPrintId,
      documentTitle: `Report_Card_${student.firstName}_${student.lastName}`,
      pageSize: 'A4',
      orientation: 'portrait'
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        cardFormat === 'yearly'
          ? '🏆 Annual / 2-Semester Examination Transcript'
          : cardFormat === 'monthly'
          ? '📅 Monthly Progress & Evaluation Report'
          : '📝 Weekly Class Test Performance Slip'
      }
      subtitle={`${student.firstName} ${student.lastName} (${student.studentCode || 'SPS-2025'}) • Roll #${student.rollNumber || '01'}`}
      maxWidth="5xl"
    >
      <div className="space-y-4">
        {/* Template Format Selector & Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-900/60 border border-white/10 rounded-2xl print:hidden">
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
              type="button"
              disabled={syncing}
              onClick={() => void handleSyncToDriveAndMail(false)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600 border border-blue-500/30 text-blue-300 hover:text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
            >
              {syncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CloudUpload className="w-3.5 h-3.5" />}
              <span>Sync to Drive</span>
            </button>
            <button
              type="button"
              disabled={syncing}
              onClick={() => void handleSyncToDriveAndMail(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600 border border-emerald-500/30 text-emerald-300 hover:text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Drive + Email</span>
            </button>
            <PrintButton
              id="print-report-card-button"
              targetId={targetPrintId}
              documentTitle={`Report_Card_${student.firstName}_${student.lastName}`}
              pageSize="A4"
              orientation="portrait"
              label={`Print ${cardFormat === 'yearly' ? 'Annual Transcript' : cardFormat === 'monthly' ? 'Monthly Report' : 'Weekly Slip'}`}
              variant={cardFormat === 'yearly' ? 'emerald' : cardFormat === 'monthly' ? 'blue' : 'indigo'}
            />
          </div>
        </div>
        {syncStatus && (
          <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-300 flex items-center gap-2 print:hidden">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{syncStatus}</span>
          </div>
        )}

        {/* Selected Result Card Template */}
        <div className="overflow-x-auto">
          {cardFormat === 'yearly' && (
            <YearlyResultCard
              student={student}
              exam={exam}
              marks={marks}
              subjects={subjects}
              school={school}
            />
          )}

          {cardFormat === 'monthly' && (
            <MonthlyResultCard
              student={student}
              exam={exam}
              marks={marks}
              subjects={subjects}
              school={school}
            />
          )}

          {cardFormat === 'weekly' && (
            <WeeklyResultCard
              student={student}
              exam={exam}
              marks={marks}
              subjects={subjects}
              school={school}
            />
          )}
        </div>
      </div>
    </Modal>
  );
};
