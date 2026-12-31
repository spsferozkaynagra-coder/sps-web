import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import {
  Cloud,
  Download,
  ExternalLink,
  FileText,
  FolderTree,
  RefreshCw,
  Search,
  Clock
} from 'lucide-react';
import { db } from '../../lib/firebase';
import { useAuth } from '../../context/AuthContext';

export interface LiveDriveDoc {
  id: string;
  category?: string;
  title?: string;
  fileName?: string;
  studentId?: string;
  classId?: string;
  sessionName?: string;
  className?: string;
  sectionName?: string;
  folderPath?: string;
  visibility?: string;
  uploadedBy?: string;
  viewUrl?: string;
  downloadUrl?: string;
  createdAt?: string;
}

interface LiveDriveDocumentsPanelProps {
  studentIdOverride?: string;
  compactTitle?: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  all: 'All Files',
  fee_voucher: 'Fee Vouchers',
  id_card: 'ID Cards',
  result_card: 'Result Cards',
  slc: 'Leaving Certs',
  daily_diary: 'Daily Diaries',
  class_report: 'Class Reports',
  admission: 'Admissions',
  hiring_form: 'Hiring Forms',
  credentials_slip: 'Credentials',
  timetable_pdf: 'Timetables',
  csv_export: 'CSV Reports',
  executive_report: 'Executive',
  backup_json: 'DB Backups'
};

export const LiveDriveDocumentsPanel: React.FC<LiveDriveDocumentsPanelProps> = ({
  studentIdOverride,
  compactTitle
}) => {
  const { role, currentUser } = useAuth();
  const isStudent = role === 'student';
  const targetStudentId = studentIdOverride || currentUser?.linkedEntityId || '';

  const [docs, setDocs] = useState<LiveDriveDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');

  const loadDriveDocs = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      let snap;
      if (isStudent) {
        if (!targetStudentId) {
          setDocs([]);
          return;
        }
        // Matches firestore.rules: visibility == 'student' && studentId == linkedEntityId (no composite index needed)
        snap = await getDocs(
          query(
            collection(db, 'drive_documents'),
            where('visibility', '==', 'student'),
            where('studentId', '==', targetStudentId),
            limit(120)
          )
        );
      } else {
        snap = await getDocs(query(collection(db, 'drive_documents'), limit(150)));
      }
      const list = snap.docs
        .map((d) => ({ ...(d.data() as LiveDriveDoc), id: d.id }))
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      setDocs(list);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load Cloud Drive records.');
      setDocs([]);
    } finally {
      setLoading(false);
    }
  }, [isStudent, targetStudentId]);

  useEffect(() => {
    void loadDriveDocs();
  }, [loadDriveDocs]);

  const categories = useMemo(() => {
    const present = Array.from(new Set(docs.map((d) => d.category).filter(Boolean) as string[]));
    return ['all', ...present];
  }, [docs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return docs.filter((d) => {
      if (category !== 'all' && d.category !== category) return false;
      if (!q) return true;
      return `${d.title || ''} ${d.fileName || ''} ${d.folderPath || ''} ${d.className || ''} ${d.sessionName || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [docs, category, search]);

  return (
    <div className="p-5 sm:p-6 rounded-2xl bg-[#070e1e] border border-blue-500/25 shadow-xl space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-blue-500/15 pb-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Cloud className="w-5 h-5 text-blue-400" />
            <span>{compactTitle || 'Cloud Drive Archive (Live Sync)'}</span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-500/15 border border-blue-500/30 text-blue-300">
              {filtered.length} files
            </span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {isStudent
              ? 'Your official Fee Vouchers, Result Cards, ID Cards & Leaving Certificates synced from SPS Desktop.'
              : 'Live Google Drive index synced from SPS Desktop App across sessions, classes & sections.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadDriveDocs()}
          className="self-start sm:self-auto px-3 py-1.5 rounded-xl bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 text-xs font-bold text-blue-200 flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Search + Category Pills */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by file name, class, session, or folder..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#030712] border border-blue-500/20 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap border cursor-pointer transition-colors ${
                category === cat
                  ? 'bg-blue-600/30 border-blue-400/50 text-blue-100'
                  : 'bg-[#030712] border-blue-500/15 text-slate-400 hover:text-white'
              }`}
            >
              {CATEGORY_LABELS[cat] || cat.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="py-10 text-center text-xs text-slate-400">Loading Cloud Drive records...</div>
      ) : filtered.length === 0 ? (
        <div className="py-10 text-center space-y-2 border border-dashed border-blue-500/20 rounded-xl bg-[#030712]/50">
          <FolderTree className="w-7 h-7 text-blue-400/50 mx-auto" />
          <p className="text-xs font-semibold text-slate-300">No Drive-archived files found yet.</p>
          <p className="text-[11px] text-slate-500 max-w-md mx-auto">
            {isStudent
              ? 'When Admin generates your voucher, result card, or ID card in the SPS Desktop App, it appears here automatically.'
              : 'PDFs, diary photos, CSV reports & backups archived from SPS Desktop appear here instantly.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filtered.map((d) => {
            const hasLink = Boolean(d.viewUrl && /^https?:\/\//i.test(d.viewUrl));
            const dlLink = d.downloadUrl && /^https?:\/\//i.test(d.downloadUrl) ? d.downloadUrl : d.viewUrl;
            return (
              <div
                key={d.id}
                className="p-4 rounded-xl bg-[#030712] border border-blue-500/20 hover:border-blue-400/45 transition-all flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="p-2 rounded-lg bg-blue-500/15 border border-blue-500/25 text-blue-300">
                      <FileText className="w-4 h-4" />
                    </div>
                    <span className="text-[11px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-300 border border-blue-500/20">
                      {CATEGORY_LABELS[d.category || ''] || d.category || 'Document'}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-white line-clamp-2">{d.title || d.fileName}</h4>
                  <p className="text-[11px] text-slate-400 font-mono line-clamp-1" title={d.folderPath}>
                    {d.folderPath || 'Supreme Public School / Drive Data'}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>{d.className || d.sessionName || 'General'}</span>
                    <span>{(d.createdAt || '').slice(0, 10)}</span>
                  </div>
                </div>

                {hasLink ? (
                  <div className="flex items-center gap-2 pt-2 border-t border-blue-500/10">
                    <a
                      href={d.viewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-1.5 px-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold flex items-center justify-center gap-1"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>View</span>
                    </a>
                    {dlLink && (
                      <a
                        href={dlLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-1.5 px-2.5 rounded-lg bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 text-blue-200 text-[11px] font-bold flex items-center justify-center gap-1"
                      >
                        <Download className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ) : (
                  <div className="pt-2 border-t border-blue-500/10 flex items-center gap-1.5 text-[11px] text-amber-300/90 font-semibold">
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>Queued for Drive upload via SPS Desktop</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
