import React from 'react';
import { X, Printer, Download, CheckCircle2, ShieldCheck } from 'lucide-react';
import { SchoolOfficialHeader } from '../common/SchoolOfficialHeader';
import { printDocument } from '../../utils/printDocument';
import { PrintableDocument } from '../common/PrintableDocument';
import { PrintButton } from '../common/PrintButton';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  data: any[];
  columns: { key: string; label: string }[];
  schoolName?: string;
  academicSession?: string;
}

export const PrintableReportModal: React.FC<Props> = ({
  isOpen,
  onClose,
  title,
  data,
  columns,
  academicSession = '2025 - 2026'
}) => {
  if (!isOpen) return null;

  const handlePrint = () => {
    printDocument({
      targetId: 'official-analytical-dossier-printable',
      documentTitle: title.replace(/\s+/g, '_'),
      pageSize: 'A4',
      orientation: 'landscape'
    });
  };

  const handleDownloadCSV = () => {
    const headers = columns.map(c => `"${c.label}"`);
    const rows = data.map(row =>
      columns.map(col => `"${row[col.key] || ''}"`).join(',')
    );
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${title.toLowerCase().replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`);
    void import('../../utils/driveArchiveHelper').then(({ archiveCsvToDrive }) => archiveCsvToDrive({ fileName: `${title.toLowerCase().replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`, csvContent: csvContent, driveCategory: 'Executive Reports', scope: 'school' }));
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const refCode = `SPS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const dateFormatted = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-5xl rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Modal Controls Header */}
        <div className="p-4 bg-slate-800/80 border-b border-slate-700 flex items-center justify-between no-print">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">Official Printable Analytical Dossier</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs font-semibold rounded-xl transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              Download CSV
            </button>
            <PrintButton
              targetId="official-analytical-dossier-printable"
              documentTitle={title.replace(/\s+/g, '_')}
              pageSize="A4"
              orientation="landscape"
              label="Print / Save as PDF"
              variant="indigo"
            />
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded-xl transition-all ml-2"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Area (Styled clean for both screen & paper print) */}
        <PrintableDocument id="official-analytical-dossier-printable" pageSize="A4" orientation="landscape" className="p-8 overflow-y-auto bg-white text-slate-900 printable-document">
          {/* Official Letterhead matching the exact uploaded image header */}
          <SchoolOfficialHeader
            referenceNumber={refCode}
            dateStr={dateFormatted}
            showBorderBottom={false}
          />

          {/* Dossier Title & Metadata Bar */}
          <div className="border-t border-b-2 border-slate-900 py-3 mb-6 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-black text-slate-900 uppercase tracking-wide">
                {title}
              </h2>
              <p className="text-[11px] text-emerald-800 font-bold">
                Academic Session: {academicSession} • Confidential Institutional Analytics
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-3 py-1 rounded-lg border border-slate-200">
              Total Records: <strong className="text-slate-900">{data.length}</strong>
            </span>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse border border-slate-300">
              <thead>
                <tr className="bg-slate-100 text-slate-900 font-bold border-b border-slate-300">
                  <th className="p-2.5 border border-slate-300 w-12 text-center">#</th>
                  {columns.map((c) => (
                    <th key={c.key} className="p-2.5 border border-slate-300 whitespace-nowrap">
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {data.map((row, idx) => (
                  <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}>
                    <td className="p-2.5 border border-slate-300 text-center font-mono text-slate-500">
                      {idx + 1}
                    </td>
                    {columns.map((c) => (
                      <td key={c.key} className="p-2.5 border border-slate-300">
                        {row[c.key] || '-'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Signatures & Official Stamp Footer */}
          <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-3 gap-8 text-center text-xs">
            <div>
              <div className="border-b border-slate-400 w-36 mx-auto mb-2" />
              <p className="font-bold text-slate-900">Prepared By</p>
              <p className="text-[10px] text-slate-500">Academic / Accounts Dept</p>
            </div>
            <div>
              <div className="border-b border-slate-400 w-36 mx-auto mb-2" />
              <p className="font-bold text-slate-900">Verified By</p>
              <p className="text-[10px] text-slate-500">Controller of Examinations</p>
            </div>
            <div>
              <div className="border-b border-slate-400 w-36 mx-auto mb-2" />
              <p className="font-bold text-slate-900">Principal Authorization</p>
              <p className="text-[10px] text-slate-500">Supreme Public School Pasrur</p>
            </div>
          </div>
        </PrintableDocument>
      </div>
    </div>
  );
};
