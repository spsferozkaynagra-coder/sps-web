import React, { useMemo, useState } from 'react';
import { FolderTree, ExternalLink, Upload } from 'lucide-react';
import type { AcademicSession, ClassItem, Section } from '../../../types';
import { DRIVE_FOLDER_PRESETS, buildDriveFolderSegments, normalizeSessionLabel } from '../../../utils/driveFolderPath';
import { cloudCenterService } from '../../../services/cloudCenterService';

export interface DriveDocEntry {
  id: string;
  fileName: string;
  folderPath: string;
  category: string;
  sessionName?: string;
  className?: string;
  sectionName?: string;
  viewUrl?: string;
  createdAt: string;
}

interface DriveArchiveTabProps {
  docs: DriveDocEntry[];
  sessions: AcademicSession[];
  classes: ClassItem[];
  sections: Section[];
  uploadedBy: string;
  onStatus: (msg: { ok: boolean; text: string }) => void;
  onRefresh: () => void;
}

export const DriveArchiveTab: React.FC<DriveArchiveTabProps> = ({
  docs,
  sessions,
  classes,
  sections,
  uploadedBy,
  onStatus,
  onRefresh
}) => {
  const defaultSession = normalizeSessionLabel(sessions.find((s) => s.isCurrent)?.name || '2026-2027');
  const [presetKey, setPresetKey] = useState('fee_vouchers');
  const [uploadSession, setUploadSession] = useState(defaultSession);
  const [uploadClassId, setUploadClassId] = useState('');
  const [uploadSectionId, setUploadSectionId] = useState('');
  const [driveFile, setDriveFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const [filterSession, setFilterSession] = useState('all');
  const [filterClass, setFilterClass] = useState('all');
  const [filterSection, setFilterSection] = useState('all');

  const preset = DRIVE_FOLDER_PRESETS.find((p) => p.key === presetKey) || DRIVE_FOLDER_PRESETS[0];
  const uploadClass = classes.find((c) => c.id === uploadClassId);
  const uploadSection = sections.find((s) => s.id === uploadSectionId);
  const targetSegments = buildDriveFolderSegments({
    session: uploadSession,
    className: uploadClass?.name || 'General Class',
    sectionName: uploadSection?.name || 'All Sections',
    category: preset.category,
    scope: preset.scope
  });

  const uniqueSessions = useMemo(
    () => Array.from(new Set(docs.map((d) => d.sessionName).filter(Boolean) as string[])),
    [docs]
  );
  const uniqueClasses = useMemo(
    () => Array.from(new Set(docs.map((d) => d.className).filter(Boolean) as string[])),
    [docs]
  );
  const uniqueSections = useMemo(
    () => Array.from(new Set(docs.map((d) => d.sectionName).filter(Boolean) as string[])),
    [docs]
  );

  const filteredDocs = useMemo(() => {
    return docs.filter((d) => {
      if (filterSession !== 'all' && d.sessionName !== filterSession) return false;
      if (filterClass !== 'all' && d.className !== filterClass) return false;
      if (filterSection !== 'all' && d.sectionName !== filterSection) return false;
      return true;
    });
  }, [docs, filterSession, filterClass, filterSection]);

  const handleUpload = async () => {
    if (!driveFile) return;
    setUploading(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => {
          const s = String(r.result || '');
          resolve(s.includes(',') ? s.split(',')[1] : s);
        };
        r.onerror = () => reject(new Error('Could not read file.'));
        r.readAsDataURL(driveFile);
      });
      const res = await cloudCenterService.syncArtifact({
        category: presetKey === 'result_cards' ? 'result_card' : presetKey === 'slc' ? 'slc' : presetKey === 'id_cards' ? 'student_card' : 'fee_voucher',
        title: driveFile.name,
        fileName: driveFile.name,
        sessionName: uploadSession,
        classId: uploadClass?.id,
        className: uploadClass?.name || '',
        sectionName: uploadSection?.name || '',
        folderSegments: targetSegments,
        pdfBase64: base64,
        visibility: presetKey === 'backups' || presetKey === 'attendance_reports' ? 'admin' : 'staff',
        uploadedBy
      });
      onStatus({ ok: true, text: `Archived to Drive — DB: ${res.dbStatus}, Drive: ${res.driveStatus}` });
      setDriveFile(null);
      onRefresh();
    } catch (e: any) {
      onStatus({ ok: false, text: e?.message || 'Drive upload failed.' });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-5 rounded-2xl bg-slate-900 border border-white/10 space-y-3">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Upload className="w-4 h-4 text-blue-400" />
          Upload PDF into Structured Google Drive Hierarchy
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <select value={presetKey} onChange={(e) => setPresetKey(e.target.value)} className="px-3 py-2 text-xs rounded-xl bg-slate-950 border border-white/10 text-white">
            {DRIVE_FOLDER_PRESETS.map((p) => (
              <option key={p.key} value={p.key}>{p.label}</option>
            ))}
          </select>
          <input value={uploadSession} onChange={(e) => setUploadSession(e.target.value)} placeholder="Session (e.g. 2026-2027)" className="px-3 py-2 text-xs rounded-xl bg-slate-950 border border-white/10 text-white" />
          <select value={uploadClassId} onChange={(e) => { setUploadClassId(e.target.value); setUploadSectionId(''); }} disabled={preset.scope !== 'class'} className="px-3 py-2 text-xs rounded-xl bg-slate-950 border border-white/10 text-white disabled:opacity-50">
            <option value="">General Class</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={uploadSectionId} onChange={(e) => setUploadSectionId(e.target.value)} disabled={preset.scope !== 'class' || !uploadClassId} className="px-3 py-2 text-xs rounded-xl bg-slate-950 border border-white/10 text-white disabled:opacity-50">
            <option value="">All Sections</option>
            {sections.filter((s) => s.classId === uploadClassId).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="p-2.5 rounded-xl bg-slate-950 border border-white/10 font-mono text-[11px] text-blue-300 truncate">
          {targetSegments.join(' / ')}
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input type="file" accept="application/pdf" onChange={(e) => setDriveFile(e.target.files?.[0] || null)} className="flex-1 text-xs text-slate-400" />
          <button disabled={uploading || !driveFile} onClick={() => void handleUpload()} className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer">
            {uploading ? 'Uploading...' : 'Archive to Drive'}
          </button>
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-slate-900 border border-white/10 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <FolderTree className="w-4 h-4 text-emerald-400" />
            Supreme Public School / Drive Data ({filteredDocs.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            <select value={filterSession} onChange={(e) => setFilterSession(e.target.value)} className="px-2.5 py-1 text-[11px] rounded-lg bg-slate-950 border border-white/10 text-slate-300">
              <option value="all">All Sessions</option>
              {uniqueSessions.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={filterClass} onChange={(e) => setFilterClass(e.target.value)} className="px-2.5 py-1 text-[11px] rounded-lg bg-slate-950 border border-white/10 text-slate-300">
              <option value="all">All Classes</option>
              {uniqueClasses.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={filterSection} onChange={(e) => setFilterSection(e.target.value)} className="px-2.5 py-1 text-[11px] rounded-lg bg-slate-950 border border-white/10 text-slate-300">
              <option value="all">All Sections</option>
              {uniqueSections.map((sec) => <option key={sec} value={sec}>{sec}</option>)}
            </select>
          </div>
        </div>

        {filteredDocs.length === 0 ? (
          <p className="text-xs text-slate-400 py-8 text-center">No Drive files match the selected Session / Class / Section filter.</p>
        ) : (
          <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
            {filteredDocs.map((d) => (
              <div key={d.id} className="p-3 rounded-xl bg-slate-950 border border-white/10 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-white truncate">{d.fileName}</p>
                  <p className="text-[11px] text-slate-400 truncate font-mono">{d.folderPath}</p>
                </div>
                {d.viewUrl ? (
                  <a href={d.viewUrl} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white shrink-0">
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <span className="text-[11px] font-bold text-amber-300 shrink-0">Queued (7d)</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
