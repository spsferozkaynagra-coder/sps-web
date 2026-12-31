import React, { useState, useEffect } from 'react';
import { Staff, School } from '../../types';
import { api } from '../../services/api';
import { Modal } from './Modal';
import { Printer, Download } from 'lucide-react';
import { SchoolOfficialHeader } from './SchoolOfficialHeader';
import { downloadElementAsPDF } from '../../utils/pdfExport';
import { printDocument } from '../../utils/printDocument';
import { PrintableDocument } from './PrintableDocument';
import { PrintButton } from './PrintButton';

interface StaffResignationCertificateModalProps {
  staff: Staff | null;
  school?: School | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateStatus?: (staffId: string, newStatus: 'resigned' | 'active' | 'terminated') => void;
}

export const StaffResignationCertificateModal: React.FC<StaffResignationCertificateModalProps> = ({
  staff,
  school: propSchool,
  isOpen,
  onClose,
  onUpdateStatus
}) => {
  const [conduct, setConduct] = useState('Excellent');
  const [joiningDate, setJoiningDate] = useState(staff?.joiningDate || '01-09-2022');
  const [relievingDate, setRelievingDate] = useState(new Date().toISOString().split('T')[0]);
  const [certNo, setCertNo] = useState(`SPS-EXP-${Math.floor(1000 + Math.random() * 9000)}`);
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [statusAction, setStatusAction] = useState<'resigned' | 'active'>('resigned');
  const [fetchedSchool, setFetchedSchool] = useState<School | null>(null);

  useEffect(() => {
    if (isOpen) {
      api.getSchools().then(schools => {
        if (schools && schools.length > 0) {
          setFetchedSchool(schools[0]);
        }
      }).catch(err => console.error(err));
    }
  }, [isOpen]);

  if (!staff) return null;

  const schoolInfo = propSchool || fetchedSchool;
  const principalName = schoolInfo?.principalName || 'Prof. Dr. Haris Mahmood';

  const handlePrint = () => {
    printDocument({
      targetId: 'staff-resignation-certificate-printable',
      documentTitle: `Staff_Service_Certificate_${staff.fullName.replace(/\s+/g, '_')}`,
      pageSize: 'A4',
      orientation: 'portrait'
    });
  };

  const handleConfirmResignation = () => {
    if (onUpdateStatus) {
      onUpdateStatus(staff.id, statusAction);
    }
    alert(`Staff record updated to "${statusAction}" successfully!`);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="📜 Teacher & Staff Service / Leaving Certificate"
      subtitle={`${staff.fullName} (${staff.staffCode || 'STF-001'}) • ${staff.designation}`}
      maxWidth="4xl"
    >
      <div className="space-y-6">
        {/* Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-900/60 border border-white/10 rounded-2xl print:hidden">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-slate-400 font-medium">Conduct:</span>
              <select
                value={conduct}
                onChange={(e) => setConduct(e.target.value)}
                className="px-3 py-1.5 bg-slate-950 border border-white/20 rounded-xl text-white font-medium focus:outline-none focus:ring-1 focus:ring-blue-400"
              >
                <option value="Excellent">Excellent</option>
                <option value="Very Good">Very Good</option>
                <option value="Good">Good</option>
                <option value="Satisfactory">Satisfactory</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-400 font-medium">Status:</span>
              <select
                value={statusAction}
                onChange={(e) => setStatusAction(e.target.value as any)}
                className="px-3 py-1.5 bg-slate-950 border border-white/20 rounded-xl text-white font-bold focus:outline-none focus:ring-1 focus:ring-blue-400"
              >
                <option value="resigned" className="bg-slate-950 text-amber-400">Resigned / Relieved</option>
                <option value="active" className="bg-slate-950 text-white">Active Service</option>
              </select>
            </div>
            <button
              onClick={handleConfirmResignation}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-all shadow-md shadow-blue-600/20"
            >
              Update Status
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="download-staff-cert-pdf-button"
              onClick={() => downloadElementAsPDF('staff-resignation-certificate-printable', `Staff_Service_Certificate_${staff.fullName.replace(/\s+/g, '_')}.pdf`)}
              className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-emerald-600/30 transition-all border border-emerald-400/30"
            >
              <Download className="w-4 h-4" />
              <span>Download PDF</span>
            </button>
            <PrintButton
              id="print-staff-certificate-button"
              targetId="staff-resignation-certificate-printable"
              documentTitle={`Staff_Service_Certificate_${staff.fullName.replace(/\s+/g, '_')}`}
              pageSize="A4"
              orientation="portrait"
              label="Print A4 Certificate"
              variant="blue"
            />
          </div>
        </div>

        {/* A4 Printable Certificate Container (Exact user requested format) */}
        <PrintableDocument
          id="staff-resignation-certificate-printable"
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
              STAFF SERVICE / LEAVING CERTIFICATE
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
              This is to certify that <strong className="border-b border-dotted border-black px-2 text-lg">Mr./Ms. {staff.fullName}</strong>,
              S/O, D/O <strong className="border-b border-dotted border-black px-2 text-lg">Muhammad {staff.fullName.split(' ').pop()}</strong>, worked at <strong className="font-bold">Supreme Public School</strong> as <strong className="border-b border-dotted border-black px-2">{staff.designation} ({staff.department})</strong>.
            </p>

            <p>
              He/She remained employed with the institution from <strong className="border-b border-dotted border-black px-2">{joiningDate}</strong> to <strong className="border-b border-dotted border-black px-2">{relievingDate}</strong>.
            </p>
          </div>

          {/* Conduct paragraph */}
          <div className="text-base text-black space-y-3 my-6 leading-loose">
            <p>
              During his/her employment, he/she performed assigned responsibilities sincerely and professionally. His/Her conduct, discipline, and behavior remained:
            </p>
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-blue-950 font-bold text-center text-base tracking-wider uppercase">
              {conduct}
            </div>
            <p className="pt-2">
              We appreciate his/her services and contribution to the institution.
            </p>
            <p className="pt-1 italic text-sm text-slate-700">
              This certificate is issued upon the request of the employee for official purposes.
            </p>
            <p className="pt-1">
              We wish him/her success in future endeavors.
            </p>
          </div>

          {/* Signatures & Seal Footer */}
          <div className="grid grid-cols-3 gap-6 pt-12 mt-12 border-t border-black font-sans text-xs">
            <div>
              <p className="font-bold text-black mb-1">Authorized Signature:</p>
              <div className="h-10 border-b border-dotted border-black flex items-end font-serif font-bold text-slate-800">
                M. Usman (Admin)
              </div>
            </div>

            <div>
              <p className="font-bold text-black mb-1">Principal / Director:</p>
              <div className="h-10 border-b border-dotted border-black flex items-end font-serif font-bold text-blue-900">
                {principalName}
              </div>
            </div>

            <div className="text-right">
              <p className="font-bold text-black mb-1">School Stamp & Seal:</p>
              <div className="h-14 border-2 border-dashed border-slate-400 rounded-2xl flex items-center justify-center text-slate-400 font-mono text-[10px] uppercase tracking-widest bg-slate-50/50">
                [ Official Stamp ]
              </div>
            </div>
          </div>

          {/* Official Footer */}
          <div className="pt-4 mt-4 border-t border-slate-200 text-center font-sans text-xs text-slate-500">
            <span className="font-medium">Supreme Public School Official Document & Verification System</span>
          </div>
        </PrintableDocument>
      </div>
    </Modal>
  );
};
