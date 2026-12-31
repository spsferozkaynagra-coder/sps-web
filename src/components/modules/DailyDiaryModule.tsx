import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Camera,
  Upload,
  HardDrive,
  Download,
  Archive,
  Trash2,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Clock,
  Lock,
  Image as ImageIcon,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { cloudCenterService } from '../../services/cloudCenterService';
import { buildDriveFolderSegments, normalizeSessionLabel } from '../../utils/driveFolderPath';
import { dataUrlToBase64, utf8TextToBase64 } from '../../utils/driveArchiveHelper';
import type { AcademicSession, ClassItem, HomeworkDiaryEntry, Section, Student } from '../../types';

const THIRTY_DAYS_MS = 30 * 86400000;

export const DailyDiaryModule: React.FC = () => {
  const { role, currentUser } = useAuth();
  const isStudent = role === 'student';
  const canPost = role === 'teacher' || role === 'admin' || role === 'principal';
  const canManageBackups = role === 'admin' || role === 'principal' || role === 'staff';

  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [studentSelf, setStudentSelf] = useState<Student | null>(null);
  const [entries, setEntries] = useState<HomeworkDiaryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const [viewMode, setViewMode] = useState<'active_30d' | 'archive'>('active_30d');
  const [filterClassId, setFilterClassId] = useState('');
  const [filterSectionId, setFilterSectionId] = useState('');

  // Composer State
  const [showComposer, setShowComposer] = useState(false);
  const [postClassId, setPostClassId] = useState('');
  const [postSectionId, setPostSectionId] = useState('');
  const [postSubject, setPostSubject] = useState('All Subjects');
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postDueDate, setPostDueDate] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [photoFileName, setPhotoFileName] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeSessionName = useMemo(
    () => normalizeSessionLabel(sessions.find((s) => s.isCurrent)?.name || '2026-2027'),
    [sessions]
  );

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [ses, cls, sec, myStudent] = await Promise.all([
        api.getAcademicSessions().catch(() => []),
        api.getClasses().catch(() => []),
        api.getSections().catch(() => []),
        isStudent && currentUser?.linkedEntityId
          ? api.getStudent(currentUser.linkedEntityId).catch(() => null)
          : Promise.resolve(null)
      ]);
      if (!mountedRef.current) return;
      setSessions(ses);
      setClasses(cls);
      setSections(sec);
      if (cls.length > 0) setPostClassId((prev) => prev || cls[0].id);

      setStudentSelf(myStudent);

      // Strictly scope student reads to their enrolled classId (matches firestore.rules)
      if (isStudent && !myStudent?.classId) {
        setEntries([]);
      } else {
        const diaryList = await api.getDailyDiary(
          isStudent && myStudent?.classId ? { classId: myStudent.classId } : undefined
        );
        if (!mountedRef.current) return;
        setEntries(diaryList);
      }
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [isStudent, currentUser?.linkedEntityId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const isExpired30d = (d: HomeworkDiaryEntry) => {
    const exp = Date.parse(d.cloudinaryExpiresAt || '');
    if (Number.isFinite(exp)) return exp < Date.now();
    const assigned = Date.parse(d.assignedDate || '');
    if (Number.isFinite(assigned)) return Date.now() - assigned > THIRTY_DAYS_MS;
    return false;
  };

  const daysLeft = (d: HomeworkDiaryEntry) => {
    const exp = Date.parse(d.cloudinaryExpiresAt || '');
    if (!Number.isFinite(exp)) {
      const assigned = Date.parse(d.assignedDate || '');
      if (!Number.isFinite(assigned)) return 30;
      return Math.max(0, Math.ceil((assigned + THIRTY_DAYS_MS - Date.now()) / 86400000));
    }
    return Math.max(0, Math.ceil((exp - Date.now()) / 86400000));
  };

  const visibleEntries = useMemo(() => {
    return entries.filter((d) => {
      if (isStudent && studentSelf?.classId && d.classId !== studentSelf.classId) return false;
      if (!isStudent && filterClassId && d.classId !== filterClassId) return false;
      if (!isStudent && filterSectionId && d.sectionId !== filterSectionId) return false;
      const expired = d.status === 'archived_to_drive' || isExpired30d(d);
      return viewMode === 'active_30d' ? !expired : expired;
    });
  }, [entries, isStudent, studentSelf?.classId, filterClassId, filterSectionId, viewMode]);

  const activeCount = useMemo(
    () => entries.filter((d) => d.status !== 'archived_to_drive' && !isExpired30d(d)).length,
    [entries]
  );
  const archivedCount = entries.length - activeCount;

  const handlePhotoPick = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setStatusMsg({ ok: false, text: 'Please select or capture a valid image file (JPG/PNG/WebP).' });
      return;
    }
    setPhotoFileName(file.name || `DIARY_${Date.now()}.jpg`);
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        const maxDim = 1400;
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setPhotoDataUrl(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setPhotoDataUrl(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => setPhotoDataUrl(rawUrl);
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitDiary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postClassId) {
      setStatusMsg({ ok: false, text: 'Please select a target class.' });
      return;
    }
    if (!postTitle.trim() && !photoDataUrl) {
      setStatusMsg({ ok: false, text: 'Add a diary title/note or capture a diary photo.' });
      return;
    }

    setBusy(true);
    setStatusMsg(null);
    try {
      const clsName = classes.find((c) => c.id === postClassId)?.name || postClassId;
      const secName = sections.find((s) => s.id === postSectionId)?.name || 'All Sections';
      const todayDate = new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString().slice(0, 10);
      const monthFolder = todayDate.slice(0, 7); // YYYY-MM

      const diaryId = `diary-${Date.now()}`;
      let cloudUrl = '';
      let cloudPublicId = '';
      let driveUrl = '';

      // 1. Fast 30-day Hot Hosting on Cloudinary
      if (photoDataUrl) {
        try {
          const uploaded = await api.uploadToCloudinary(
            photoDataUrl,
            `supremepublicschool/daily_diaries_30d/${activeSessionName}/${postClassId}`
          );
          cloudUrl = uploaded.secure_url || uploaded.url || '';
          cloudPublicId = uploaded.public_id || '';
        } catch {
          // Graceful fallback: still save to Google Drive queue
          cloudUrl = '';
        }

        // 2. Permanent History Backup on Google Drive (Session/Class/Section/Daily Diaries/YYYY-MM)
        const { base64, mimeType } = dataUrlToBase64(photoDataUrl);
        const safeCls = clsName.replace(/[^a-zA-Z0-9_-]+/g, '_');
        const safeSec = secName.replace(/[^a-zA-Z0-9_-]+/g, '_');
        const ext = mimeType.includes('png') ? 'png' : 'jpg';
        const fileName = `DIARY_${todayDate}_${safeCls}_${safeSec}_${Date.now()}.${ext}`;
        const folderSegments = buildDriveFolderSegments({
          session: activeSessionName,
          className: clsName,
          sectionName: secName,
          category: 'Daily Diaries',
          subFolder: monthFolder,
          scope: 'class'
        });
        const syncRes = await cloudCenterService.syncArtifact({
          category: 'daily_diary',
          title: `Daily Diary — ${clsName} (${secName}) · ${todayDate}`,
          fileName,
          classId: postClassId,
          sessionName: activeSessionName,
          className: clsName,
          sectionName: secName,
          folderSegments,
          pdfBase64: base64,
          sourceUrl: cloudUrl || undefined,
          targetDocCollection: 'daily_diary',
          targetDocId: diaryId,
          mimeType,
          visibility: 'student',
          uploadedBy: currentUser?.name || 'Class Incharge',
          metadata: { assignedDate: todayDate, subject: postSubject, retentionDays: 30 }
        });
        driveUrl = syncRes.driveUrl || '';
      }

      const safeFallbackDataUrl =
        photoDataUrl && photoDataUrl.length <= 450_000 ? photoDataUrl : '';

      const saved = await api.saveDailyDiary({
        id: diaryId,
        classId: postClassId,
        sectionId: postSectionId || 'all',
        className: clsName,
        sectionName: secName,
        sessionName: activeSessionName,
        subject: postSubject.trim() || 'All Subjects',
        title: postTitle.trim() || `Class Diary — ${todayDate}`,
        content: postContent.trim() || (photoDataUrl ? 'Daily diary photo attached by Class Incharge.' : ''),
        assignedDate: todayDate,
        dueDate: postDueDate,
        teacherName: currentUser?.name || 'Class Incharge',
        teacherId: currentUser?.id,
        imageUrl: cloudUrl || safeFallbackDataUrl || undefined,
        imagePublicId: cloudPublicId || undefined,
        driveUrl: driveUrl || undefined,
        cloudinaryExpiresAt: new Date(Date.now() + THIRTY_DAYS_MS).toISOString(),
        archivedToDrive: Boolean(driveUrl),
        status: 'active'
      });

      setEntries((prev) => [saved, ...prev]);
      setPostTitle('');
      setPostContent('');
      setPhotoDataUrl('');
      setPhotoFileName('');
      setShowComposer(false);
      setStatusMsg({
        ok: true,
        text: `Diary pushed for ${clsName} (${secName})! ${cloudUrl ? 'Hosted on Cloudinary (30-day hot cache) + ' : ''}Archived/queued for Google Drive (${monthFolder}).`
      });
    } catch (err: any) {
      setStatusMsg({ ok: false, text: err?.message || 'Failed to publish daily diary.' });
    } finally {
      setBusy(false);
    }
  };

  const handleArchiveExpired = async () => {
    setBusy(true);
    try {
      let count = 0;
      let skippedPendingDrive = 0;
      for (const d of entries) {
        if (d.status !== 'archived_to_drive' && isExpired30d(d)) {
          // Safety guard: never drop a Cloudinary photo before Google Drive has its permanent copy!
          if (d.imageUrl && !d.driveUrl) {
            skippedPendingDrive += 1;
            continue;
          }
          await api.saveDailyDiary({
            ...d,
            // Clear expired Cloudinary hot-cache URL only once Drive permanent copy exists
            imageUrl: d.driveUrl ? undefined : d.imageUrl,
            imagePublicId: d.driveUrl ? undefined : d.imagePublicId,
            status: 'archived_to_drive',
            archivedToDrive: Boolean(d.driveUrl),
            archivedAt: new Date().toISOString()
          });
          count += 1;
        }
      }
      await loadData();
      if (count > 0 || skippedPendingDrive > 0) {
        setStatusMsg({
          ok: skippedPendingDrive === 0,
          text:
            (count > 0
              ? `Rolled over ${count} diary entry(ies) older than 30 days into Google Drive History Archive.`
              : 'No ready entries rolled over.') +
            (skippedPendingDrive > 0
              ? ` Skipped ${skippedPendingDrive} photo(s) still waiting for Google Drive upload (kept safe in active feed).`
              : '')
        });
      } else {
        setStatusMsg({ ok: true, text: 'All diaries are within the active 30-day window.' });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDiaryBackup = async (target: 'local' | 'drive') => {
    setBusy(true);
    try {
      const dateStr = new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString().slice(0, 10);
      const fileName = `SPS_DIARY_BACKUP_${activeSessionName}_${dateStr}.json`;
      const jsonText = JSON.stringify(
        {
          school: 'Supreme Public School',
          session: activeSessionName,
          exportedAt: new Date().toISOString(),
          totalDiaries: entries.length,
          retentionPolicy: '30 days hot cache (Cloudinary) + permanent Google Drive history',
          diaries: entries
        },
        null,
        2
      );

      if (target === 'local') {
        const blob = new Blob([jsonText], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
        setStatusMsg({ ok: true, text: `Local Diary Backup downloaded (${entries.length} entries): ${fileName}` });
      } else {
        const folderSegments = buildDriveFolderSegments({
          category: 'Diary Backups',
          scope: 'system',
          subFolder: activeSessionName
        });
        const res = await cloudCenterService.syncArtifact({
          category: 'daily_diary',
          title: `Diary JSON Backup (${entries.length} entries) — ${dateStr}`,
          fileName,
          sessionName: activeSessionName,
          folderSegments,
          pdfBase64: utf8TextToBase64(jsonText),
          mimeType: 'application/json',
          visibility: 'admin',
          uploadedBy: currentUser?.name || 'Admin'
        });
        setStatusMsg({
          ok: true,
          text: `Diary Backup synced to Google Drive — DB: ${res.dbStatus}, Drive: ${res.driveStatus} (${folderSegments.join(' / ')}).`
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this diary entry from the active feed? (Drive backup remains intact.)')) return;
    await api.deleteDailyDiary(id);
    setEntries((prev) => prev.filter((e) => e.id !== id));
  };

  return (
    <div className="space-y-5">
      {/* Header — Obsidian Dark Blue & Black */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-[#040812] via-[#09152c] to-[#050b18] border border-blue-500/25 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl shadow-black/40">
        <div>
          <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-400" />
            Daily Class Diary (Photo Push · 30-Day Hot + Drive History)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {isStudent
              ? `Showing diaries strictly for your enrolled class (${studentSelf?.classId || 'Assigned Class'}).`
              : 'Class Incharge snaps a diary photo → hosted fast on Cloudinary for 30 days → permanently backed up to Google Drive.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {canManageBackups && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDiaryBackup('local')}
                className="px-3 py-2 rounded-xl bg-[#040812] hover:bg-blue-500/15 border border-blue-500/25 text-blue-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Local Backup</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDiaryBackup('drive')}
                className="px-3 py-2 rounded-xl bg-[#040812] hover:bg-blue-500/15 border border-blue-500/25 text-sky-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <HardDrive className="w-3.5 h-3.5" />
                <span>Drive Backup</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleArchiveExpired()}
                className="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                title="Move entries older than 30 days to Archive view"
              >
                <Archive className="w-3.5 h-3.5" />
                <span>Rollover &gt;30d</span>
              </button>
            </>
          )}
          {canPost && (
            <button
              type="button"
              onClick={() => setShowComposer((p) => !p)}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-lg shadow-blue-600/25"
            >
              <Camera className="w-4 h-4" />
              <span>{showComposer ? 'Close Form' : 'Push Diary Photo'}</span>
            </button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
            statusMsg.ok
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {statusMsg.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Teacher / Admin Diary Photo Composer */}
      {canPost && showComposer && (
        <form
          onSubmit={handleSubmitDiary}
          className="p-5 rounded-2xl bg-[#070d1b] border border-blue-500/25 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <select
              value={postClassId}
              onChange={(e) => {
                setPostClassId(e.target.value);
                setPostSectionId('');
              }}
              className="px-3 py-2 text-xs rounded-xl bg-[#040812] border border-blue-500/20 text-white"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select
              value={postSectionId}
              onChange={(e) => setPostSectionId(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-[#040812] border border-blue-500/20 text-white"
            >
              <option value="">All Sections</option>
              {sections.filter((s) => s.classId === postClassId).map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <input
              value={postSubject}
              onChange={(e) => setPostSubject(e.target.value)}
              placeholder="Subject (or All Subjects)"
              className="px-3 py-2 text-xs rounded-xl bg-[#040812] border border-blue-500/20 text-white"
            />
            <input
              type="date"
              value={postDueDate}
              onChange={(e) => setPostDueDate(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-[#040812] border border-blue-500/20 text-white"
            />
          </div>

          <input
            value={postTitle}
            onChange={(e) => setPostTitle(e.target.value)}
            placeholder="Diary Title (e.g., Today's Class Diary — Grade 9)"
            className="w-full px-3 py-2 text-xs rounded-xl bg-[#040812] border border-blue-500/20 text-white"
          />
          <textarea
            rows={2}
            value={postContent}
            onChange={(e) => setPostContent(e.target.value)}
            placeholder="Optional written homework note..."
            className="w-full px-3 py-2 text-xs rounded-xl bg-[#040812] border border-blue-500/20 text-white"
          />

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-xl bg-[#040812] border border-dashed border-blue-500/35">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => handlePhotoPick(e.target.files?.[0])}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600 border border-blue-500/35 text-blue-200 hover:text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Take Photo / Upload Diary Image</span>
            </button>
            <span className="text-[11px] text-slate-400 truncate flex-1">
              {photoFileName || 'JPG / PNG / WebP — Fast 30-day Cloudinary + permanent Google Drive backup'}
            </span>
            {photoDataUrl && (
              <img src={photoDataUrl} alt="Diary preview" className="w-12 h-12 rounded-lg object-cover border border-blue-400/40" />
            )}
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
          >
            {busy ? 'Uploading to Cloudinary + Drive...' : 'Publish Daily Diary to Class'}
          </button>
        </form>
      )}

      {/* View Mode Tabs & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5 bg-[#060c19] p-1 rounded-xl border border-blue-500/20">
          <button
            type="button"
            onClick={() => setViewMode('active_30d')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              viewMode === 'active_30d' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Active 30 Days ({activeCount})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('archive')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              viewMode === 'archive' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Drive History Archive ({archivedCount})
          </button>
        </div>

        {!isStudent ? (
          <div className="flex flex-wrap gap-2">
            <select
              value={filterClassId}
              onChange={(e) => {
                setFilterClassId(e.target.value);
                setFilterSectionId('');
              }}
              className="px-3 py-1.5 text-xs rounded-xl bg-[#040812] border border-blue-500/20 text-white"
            >
              <option value="">All Classes</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select
              value={filterSectionId}
              onChange={(e) => setFilterSectionId(e.target.value)}
              disabled={!filterClassId}
              className="px-3 py-1.5 text-xs rounded-xl bg-[#040812] border border-blue-500/20 text-white disabled:opacity-50"
            >
              <option value="">All Sections</option>
              {sections.filter((s) => s.classId === filterClassId).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        ) : (
          <span className="text-[11px] text-blue-300 flex items-center gap-1.5 font-semibold">
            <Lock className="w-3.5 h-3.5" /> Restricted to your class only
          </span>
        )}
      </div>

      {/* Diary Cards Grid */}
      {loading ? (
        <div className="py-12 text-center text-xs text-slate-400">Loading daily diaries...</div>
      ) : visibleEntries.length === 0 ? (
        <div className="p-12 rounded-2xl bg-[#070d1b] border border-blue-500/15 text-center space-y-2">
          <ImageIcon className="w-8 h-8 text-blue-500/60 mx-auto" />
          <p className="text-sm font-bold text-white">
            {viewMode === 'active_30d' ? 'No active diaries in the last 30 days' : 'No archived diaries yet'}
          </p>
          <p className="text-xs text-slate-400">
            {viewMode === 'active_30d'
              ? 'Class Incharge can click Push Diary Photo to publish today’s class diary.'
              : 'Diaries older than 30 days roll over here with permanent Google Drive links.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleEntries.map((d) => {
            const clsLabel = d.className || classes.find((c) => c.id === d.classId)?.name || d.classId;
            const secLabel = d.sectionName || sections.find((s) => s.id === d.sectionId)?.name || '';
            const remaining = daysLeft(d);
            const displayUrl = d.status === 'archived_to_drive' ? d.driveUrl || d.imageUrl : d.imageUrl || d.driveUrl;
            return (
              <div key={d.id} className="rounded-2xl bg-[#070d1b] border border-blue-500/20 overflow-hidden flex flex-col">
                {d.imageUrl && d.status !== 'archived_to_drive' && (
                  <button type="button" onClick={() => setLightboxUrl(d.imageUrl || null)} className="block w-full h-44 bg-[#030712] overflow-hidden cursor-pointer">
                    <img src={d.imageUrl} alt={d.title} className="w-full h-full object-cover hover:scale-105 transition-transform" />
                  </button>
                )}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-300 border border-blue-500/30 font-bold">
                        {clsLabel}{secLabel ? ` · ${secLabel}` : ''}
                      </span>
                      <span className="text-slate-400 font-mono flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {d.status === 'archived_to_drive' ? 'Archived' : `${remaining}d left`}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-white">{d.title}</h4>
                    <p className="text-xs text-slate-300 whitespace-pre-line">{d.content}</p>
                    <p className="text-[11px] text-slate-500">
                      {d.subject} · {d.assignedDate} · By {d.teacherName}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-blue-500/15">
                    <div className="flex items-center gap-2">
                      {displayUrl && (
                        <a href={displayUrl} target="_blank" rel="noopener noreferrer" className="text-[11px] font-bold text-blue-300 hover:text-blue-200 inline-flex items-center gap-1">
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>{d.driveUrl ? 'Drive History' : 'Open Image'}</span>
                        </a>
                      )}
                    </div>
                    {canPost && (
                      <button type="button" onClick={() => void handleDelete(d.id)} className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 cursor-pointer" title="Delete">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {lightboxUrl && (
        <div onClick={() => setLightboxUrl(null)} className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4">
          <button onClick={() => setLightboxUrl(null)} className="absolute top-4 right-4 p-2 rounded-xl bg-white/10 text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
          <img src={lightboxUrl} alt="Diary Full View" className="max-w-full max-h-[90vh] rounded-xl border border-blue-500/30" />
        </div>
      )}
    </div>
  );
};
