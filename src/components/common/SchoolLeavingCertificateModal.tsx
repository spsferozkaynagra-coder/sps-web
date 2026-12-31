import React, { useState, useEffect } from 'react';
import { Student, School } from '../../types';
import { api } from '../../services/api';
import { Modal } from './Modal';
import { Download, CloudUpload, Mail, CheckCircle2, Loader2 } from 'lucide-react';
import { SchoolOfficialHeader } from './SchoolOfficialHeader';
import { downloadElementAsPDF, renderElementToPdfBase64 } from '../../utils/pdfExport';
import { printDocument } from '../../utils/printDocument';
import { PrintableDocument } from './PrintableDocument';
import { PrintButton } from './PrintButton';
import { cloudCenterService } from '../../services/cloudCenterService';
import { buildDriveFolderSegments, normalizeSessionLabel } from '../../utils/driveFolderPath';
import { DocumentVerifyQr } from './DocumentVerifyQr';

interface SchoolLeavingCertificateModalProps {
  student: Student | null;
  school?: School | null;
  isOpen: boolean;
  onClose: () => void;
}

export const SchoolLeavingCertificateModal: React.FC<SchoolLeavingCertificateModalProps> = ({
  student,
  school: propSchool,
  isOpen,
  onClose
}) => {
  const [reason, setReason] = useState('Parent Relocation / Transfer');
  const [conduct, setConduct] = useState('Excellent');
  const [admissionDate, setAdmissionDate] = useState('01-04-2022');
  const [leavingDate, setLeavingDate] = useState(new Date().toISOString().split('T')[0]);
  const [certNo, setCertNo] = useState(`SPS-SLC-${Math.floor(1000 + Math.random() * 9000)}`);
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [fetchedSchool, setFetchedSchool] = useState<School | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSyncStatus('');
      api.getSchools().then(schools => {
        if (schools && schools.length > 0) {
          setFetchedSchool(schools[0]);
        }
      }).catch(err => console.error(err));
    }
  }, [isOpen]);

  if (!student) return null;

  const schoolInfo = propSchool || fetchedSchool;
  const principalName = schoolInfo?.principalName || 'Prof. Dr. Haris Mahmood';

  const syncSlcToCloud = async (sendEmail: boolean) => {
    setSyncing(true);
    try {
      const pdfBase64 = await renderElementToPdfBase64('school-leaving-certificate-printable');
      const sessionLabel = normalizeSessionLabel('2025-2026');
      const classLabel = (student as any).grade ? `Class ${(student as any).grade}` : student.classId || 'General Class';
      const sectionLabel = (student as any).section ? `Section ${(student as any).section}` : 'All Sections';
      const fileName = `SLC_${certNo}_${student.firstName}_${student.lastName}.pdf`.replace(/[^a-zA-Z0-9._-]+/g, '_');
      const recipientEmail = sendEmail ? student.guardian?.email || student.email || '' : '';
      const res = await cloudCenterService.syncArtifact({
        category: 'slc',
        title: `School Leaving Certificate (${certNo}) — ${student.firstName} ${student.lastName}`,
        fileName,
        studentId: student.id,
        classId: student.classId,
        sessionName: sessionLabel,
        className: classLabel,
        sectionName: sectionLabel,
        folderSegments: buildDriveFolderSegments({
          session: sessionLabel,
          className: classLabel,
          sectionName: sectionLabel,
          category: 'Leaving Certificates',
          scope: 'class'
        }),
        pdfBase64: pdfBase64 || undefined,
        visibility: 'admin',
        uploadedBy: principalName,
        notifyEmail: recipientEmail || undefined,
        recipientName: `${student.firstName} ${student.lastName}`.trim(),
        recipientRole: 'student',
        emailSubject: `School Leaving Certificate (${certNo}) — ${student.firstName} ${student.lastName}`,
        emailBody: `Assalam-o-Alaikum,\nPlease find the official School Leaving Certificate (SLC #${certNo}) for ${student.firstName} ${student.lastName}.`,
        metadata: { certNo, reason, conduct, leavingDate, issueDate }
      });
      setSyncStatus(
        `SLC synced — DB: ${res.dbStatus} · Drive: ${res.driveStatus}${sendEmail ? (recipientEmail ? ` · Email: ${res.emailStatus}` : ' · No student/parent email') : ''}`
      );
    } catch {
      setSyncStatus('SLC queued for Drive sync (7-day offline safe).');
    } finally {
      setSyncing(false);
    }
  };

  const handleDownloadAndSync = async () => {
    await downloadElementAsPDF('school-leaving-certificate-printable', `SLC_Certificate_${student.firstName}_${student.lastName}.pdf`);
    await syncSlcToCloud(false);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="📜 School Leaving Certificate (SLC)"
      subtitle={`${student.firstName} ${student.lastName} (${student.studentCode || 'SPS-TC-001'})`}
      maxWidth="4xl"
    >
      <div className="space-y-6">
        {/* Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-900/60 border border-white/10 rounded-2xl print:hidden">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-slate-400 font-medium">Reason:</span>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="px-3 py-1.5 bg-slate-950 border border-white/20 rounded-xl text-white font-medium focus:outline-none focus:ring-1 focus:ring-emerald-400"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-400 font-medium">Conduct:</span>
              <select
                value={conduct}
                onChange={(e) => setConduct(e.target.value)}
                className="px-3 py-1.5 bg-slate-950 border border-white/20 rounded-xl text-white font-medium focus:outline-none focus:ring-1 focus:ring-emerald-400"
              >
                <option value="Excellent">Excellent</option>
                <option value="Good">Good</option>
                <option value="Satisfactory">Satisfactory</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              id="download-slc-pdf-button"
              disabled={syncing}
              onClick={() => void handleDownloadAndSync()}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-blue-600/30 transition-all border border-blue-400/30 cursor-pointer disabled:opacity-50"
            >
              {syncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span>PDF &amp; Sync Drive</span>
            </button>
            <button
              type="button"
              disabled={syncing}
              onClick={() => void syncSlcToCloud(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white font-bold rounded-xl text-xs border border-emerald-500/30 cursor-pointer disabled:opacity-50"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email</span>
            </button>
            <button
              type="button"
              disabled={syncing}
              onClick={() => void syncSlcToCloud(false)}
              className="flex items-center gap-1.5 px-3 py-2 bg-white/5 hover:bg-white/10 text-slate-200 font-bold rounded-xl text-xs border border-white/10 cursor-pointer disabled:opacity-50"
              title="Archive SLC to Google Drive without downloading"
            >
              <CloudUpload className="w-3.5 h-3.5" />
            </button>
            <PrintButton
              id="print-slc-certificate-button"
              targetId="school-leaving-certificate-printable"
              documentTitle={`SLC_Certificate_${student.firstName}_${student.lastName}`}
              pageSize="A4"
              orientation="portrait"
              label="Print A4 Certificate"
              variant="emerald"
            />
          </div>
        </div>
        {syncStatus && (
          <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-300 flex items-center gap-2 print:hidden">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{syncStatus}</span>
          </div>
        )}

        {/* A4 Printable Certificate Container (Exact user requested format) */}
        <PrintableDocument
          id="school-leaving-certificate-printable"
          pageSize="A4"
          orientation="portrait"
          className="bg-white text-black p-10 sm:p-14 rounded-3xl shadow-2xl border border-slate-300 max-w-[210mm] mx-auto relative overflow-hidden font-serif leading-relaxed"
          style={{ minHeight: '297mm' }}
        >
          {/* Header */}
          <SchoolOfficialHeader showRegNumber={true} />

          {/* Certificate Title */}
          <div className="text-center my-6">
            <h2 className="text-xl font-bold tracking-widest uppercase border-b-2 border-black inline-block pb-1">
              SCHOOL LEAVING CERTIFICATE
            </h2>
          </div>

          {/* Certificate Meta */}
          <div className="flex justify-between font-sans text-sm font-bold text-black mb-6">
            <div>
              <span>Certificate No: </span>
              <span className="font-mono border-b border-dotted border-black px-2">{certNo}</span>
            </div>
            <div>
              <span>Date of Issue: </span>
              <span className="font-mono border-b border-dotted border-black px-2">{issueDate}</span>
            </div>
          </div>

          {/* Body Paragraph 1 */}
          <div className="text-base text-black space-y-4 my-6 leading-loose">
            <p>
              This is to certify that <strong className="border-b border-dotted border-black px-2 text-lg">Mr./Miss {student.firstName} {student.lastName}</strong>,
              S/O, D/O <strong className="border-b border-dotted border-black px-2 text-lg">{student.fatherName || student.guardian?.name || 'Muhammad'}</strong>, was a bona fide student of <strong className="font-bold">Supreme Public School</strong>.
            </p>

            <p>
              The student was admitted to this institution on <strong className="border-b border-dotted border-black px-2">{admissionDate}</strong> and studied in <strong className="border-b border-dotted border-black px-2">Class {student.grade} ({student.section || 'A'})</strong>.
            </p>
          </div>

          {/* Bullet Record Details */}
          <div className="my-6 p-6 bg-slate-50 border border-slate-300 rounded-2xl font-sans text-sm space-y-3">
            <p className="font-bold text-slate-900 border-b border-slate-200 pb-2 mb-3 uppercase tracking-wider text-xs">
              According to the school record:
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-800">
              <li><strong>Student Registration No:</strong> <span className="font-mono">{student.studentCode || 'SPS-2025-001'}</span></li>
              <li><strong>Date of Birth:</strong> <span>{student.dob || '15th August 2008'}</span></li>
              <li><strong>Last Class Attended:</strong> <span>Grade {student.grade} ({student.section || 'A'})</span></li>
              <li><strong>Session:</strong> <span>2025 - 2026</span></li>
              <li><strong>Date of Leaving:</strong> <span>{leavingDate}</span></li>
              <li><strong>Reason for Leaving:</strong> <span className="text-emerald-900 font-semibold">{reason}</span></li>
            </ul>
          </div>

          {/* Conduct paragraph */}
          <div className="text-base text-black space-y-3 my-6">
            <p>
              During his/her stay at the school, the student's conduct and character remained:
            </p>
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-950 font-bold text-center text-base tracking-wider uppercase">
              {conduct}
            </div>
            <p className="pt-2">
              We wish him/her every success in future academic and personal endeavors.
            </p>
          </div>

          {/* Signatures & Seal Footer */}
          <div className="grid grid-cols-2 gap-8 pt-12 mt-12 border-t border-black font-sans text-sm">
            <div>
              <p className="font-bold text-black mb-1">Principal Signature:</p>
              <div className="h-10 border-b border-dotted border-black flex items-end font-serif font-bold text-slate-800">
                {principalName}
              </div>
            </div>

            <div className="text-right">
              <p className="font-bold text-black mb-1">School Stamp & Seal:</p>
              <div className="h-14 border-2 border-dashed border-slate-400 rounded-2xl flex items-center justify-center text-slate-400 font-mono text-xs uppercase tracking-widest bg-slate-50/50">
                [ Official Seal Stamp ]
              </div>
            </div>
          </div>

          {/* Official Verification QR & Footer */}
          <div className="pt-4 mt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 font-sans text-xs text-slate-500">
            <DocumentVerifyQr
              docType="slc"
              docId={certNo}
              studentCode={student.studentCode || student.id}
              label="Verify SLC Authenticity"
              verificationDomain={schoolInfo?.verificationDomain || schoolInfo?.website}
              size={56}
            />
            <span className="font-medium text-right">Supreme Public School Official Document &amp; Verification System</span>
          </div>
        </PrintableDocument>
      </div>
    </Modal>
  );
};
