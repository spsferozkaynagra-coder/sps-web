import React, { useCallback, useEffect, useState } from 'react';
import {
  Mail,
  HardDrive,
  Send,
  CheckCircle2,
  AlertCircle,
  Monitor,
  FolderTree,
  Clock,
  FileBarChart2,
  RefreshCw,
  CalendarClock,
  Users,
  Settings2,
  AlertTriangle,
  DatabaseBackup,
  Download,
  Upload
} from 'lucide-react';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { offlineQueue } from '../../services/offlineQueue';
import { dispatchClassTeacherReports, dispatchDailySuperAdminReport, getKarachiTodayDate } from '../../services/dailyReportDispatcher';
import {
  BACKUP_COLLECTIONS,
  previewBackupJson,
  restoreBackupFromPreview,
  runFirestoreJsonBackup,
  type ParsedBackupPreview
} from '../../services/cloudBackupService';
import { isDesktopApp } from '../../utils/platformMode';
import type { AcademicSession, ClassItem, FeeVoucher, Section, Staff, Student, Teacher } from '../../types';
import { GmailComposeTab } from './gmail-hub/GmailComposeTab';
import { GmailLogsTab, type EmailLogEntry } from './gmail-hub/GmailLogsTab';
import { DriveArchiveTab, type DriveDocEntry } from './gmail-hub/DriveArchiveTab';
import { FeeDefaulterRemindersPanel } from './gmail-hub/FeeDefaulterRemindersPanel';

type HubTab = 'schedule' | 'compose' | 'defaulters' | 'logs' | 'drive' | 'setup';

export const DesktopMailDriveHub: React.FC = () => {
  const { currentUser, activeSchool } = useAuth();
  const desktop = isDesktopApp();

  const [activeTab, setActiveTab] = useState<HubTab>('schedule');
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [driveConfigured, setDriveConfigured] = useState(false);
  const [smtpEmail, setSmtpEmail] = useState(activeSchool?.email || 'sps.ferozkaynagra@gmail.com');
  const [superAdminEmail, setSuperAdminEmail] = useState(activeSchool?.email || 'sps.ferozkaynagra@gmail.com');
  const [smtpPass, setSmtpPass] = useState('');
  const [displayName, setDisplayName] = useState(activeSchool?.name || 'Supreme Public School');
  const [testToEmail, setTestToEmail] = useState('');
  const [serviceJson, setServiceJson] = useState('');
  const [rootFolderId, setRootFolderId] = useState('');

  // Auto-scheduler config (default 12:00 PM Asia/Karachi) + Nightly Backup (23:00 PKT)
  const [schedEnabled, setSchedEnabled] = useState(true);
  const [schedTime, setSchedTime] = useState('12:00');
  const [includeClassReports, setIncludeClassReports] = useState(true);
  const [lastSentDate, setLastSentDate] = useState('');
  const [backupEnabled, setBackupEnabled] = useState(true);
  const [backupTime, setBackupTime] = useState('23:00');
  const [lastBackupDate, setLastBackupDate] = useState('');
  const [karachiNow, setKarachiNow] = useState('');

  // Desktop System Tray & Launch on Startup
  const [openAtLogin, setOpenAtLogin] = useState(false);
  const [minimizeToTray, setMinimizeToTray] = useState(true);
  const [restorePreview, setRestorePreview] = useState<ParsedBackupPreview | null>(null);
  const [restoreProgress, setRestoreProgress] = useState('');

  // Manual daily & class reports
  const [reportDate, setReportDate] = useState(getKarachiTodayDate());
  const [targetClassId, setTargetClassId] = useState('');

  // Shared directory data for targeting, defaulters & Drive explorer
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [vouchers, setVouchers] = useState<FeeVoucher[]>([]);

  const [driveDocs, setDriveDocs] = useState<DriveDocEntry[]>([]);
  const [emailLogs, setEmailLogs] = useState<EmailLogEntry[]>([]);
  const [pendingCount, setPendingCount] = useState(() => offlineQueue.getState().totalPendingCount);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const activeSessionName = sessions.find((s) => s.isCurrent)?.name || '2026-2027';

  const loadIndexes = useCallback(async () => {
    try {
      const [dSnap, eSnap] = await Promise.all([
        getDocs(query(collection(db, 'drive_documents'), orderBy('createdAt', 'desc'), limit(120))).catch(() => null),
        getDocs(query(collection(db, 'email_logs'), orderBy('createdAt', 'desc'), limit(150))).catch(() => null)
      ]);
      if (dSnap) setDriveDocs(dSnap.docs.map((d) => ({ ...(d.data() as DriveDocEntry), id: d.id })));
      if (eSnap) setEmailLogs(eSnap.docs.map((d) => ({ ...(d.data() as EmailLogEntry), id: d.id })));
    } catch {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    void loadIndexes();
    void Promise.all([
      api.getAcademicSessions().catch(() => []),
      api.getClasses().catch(() => []),
      api.getSections().catch(() => []),
      api.getStudents().catch(() => []),
      api.getTeachers().catch(() => []),
      api.getStaff().catch(() => []),
      api.getFeeVouchers().catch(() => [])
    ]).then(([ses, cls, sec, stu, tch, stf, vch]) => {
      setSessions(ses);
      setClasses(cls);
      setSections(sec);
      setStudents(stu);
      setTeachers(tch);
      setStaff(stf);
      setVouchers(vch);
    });

    const unsub = offlineQueue.subscribe((st) => setPendingCount(st.totalPendingCount));
    if (desktop && window.spsDesktop) {
      void window.spsDesktop.getSettingsStatus().then((st) => {
        setSmtpConfigured(st.smtpConfigured);
        if (st.smtpEmail) setSmtpEmail(st.smtpEmail);
        if (st.superAdminEmail) setSuperAdminEmail(st.superAdminEmail);
        setDriveConfigured(st.driveConfigured);
        if (st.driveRootFolderId) setRootFolderId(st.driveRootFolderId);
      });
      void window.spsDesktop.getScheduleConfig?.().then((cfg) => {
        setSchedEnabled(cfg.enabled);
        setSchedTime(cfg.time || '12:00');
        setIncludeClassReports(cfg.includeClassTeacherReports);
        setLastSentDate(cfg.lastSentDate || '');
        if (typeof cfg.backupEnabled === 'boolean') setBackupEnabled(cfg.backupEnabled);
        if (cfg.backupTime) setBackupTime(cfg.backupTime);
        if (cfg.lastBackupDate) setLastBackupDate(cfg.lastBackupDate);
        if (cfg.currentKarachi) setKarachiNow(`${cfg.currentKarachi.date} ${cfg.currentKarachi.hhmm} PKT`);
      });
      void window.spsDesktop.getAutoStartConfig?.().then((cfg) => {
        setOpenAtLogin(cfg.openAtLogin);
        setMinimizeToTray(cfg.minimizeToTray);
      });
    } else {
      const nowStr = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Karachi',
        dateStyle: 'medium',
        timeStyle: 'short'
      }).format(new Date());
      setKarachiNow(`${nowStr} PKT`);
    }
    return () => unsub();
  }, [desktop, loadIndexes]);

  const handleSaveSchedule = async () => {
    if (!window.spsDesktop?.saveScheduleConfig) {
      setStatusMsg({ ok: false, text: 'Auto-scheduler & nightly backup timers run inside the SPS Desktop App.' });
      return;
    }
    setBusy(true);
    try {
      const res = await window.spsDesktop.saveScheduleConfig({
        enabled: schedEnabled,
        time: schedTime,
        includeClassTeacherReports: includeClassReports,
        backupEnabled,
        backupTime
      });
      setStatusMsg({ ok: res.ok, text: res.message });
    } finally {
      setBusy(false);
    }
  };

  const handleRunBackupNow = async (downloadLocalCopy: boolean) => {
    setBusy(true);
    try {
      const res = await runFirestoreJsonBackup({
        uploadedBy: currentUser?.name || 'Admin (Manual Backup)',
        downloadLocalCopy
      });
      if (res.driveStatus === 'synced') setLastBackupDate(getKarachiTodayDate());
      setStatusMsg({ ok: res.ok, text: res.message });
      void loadIndexes();
    } finally {
      setBusy(false);
    }
  };

  const handleSaveAutoStart = async () => {
    if (!window.spsDesktop?.setAutoStartConfig) return;
    setBusy(true);
    try {
      const res = await window.spsDesktop.setAutoStartConfig({ openAtLogin, minimizeToTray });
      setStatusMsg({ ok: res.ok, text: res.message });
    } finally {
      setBusy(false);
    }
  };

  const handleManualDailyReport = async () => {
    if (!superAdminEmail.trim().includes('@')) {
      setStatusMsg({ ok: false, text: 'Enter a valid Super Admin Gmail address first.' });
      return;
    }
    setBusy(true);
    try {
      const { res } = await dispatchDailySuperAdminReport({
        school: activeSchool,
        superAdminEmail,
        reportDate,
        uploadedBy: currentUser?.name || 'Admin (Manual)'
      });
      await window.spsDesktop?.markScheduleSent?.(reportDate);
      setLastSentDate(reportDate);
      setStatusMsg({
        ok: true,
        text: `Daily Super Admin Report processed — DB: ${res.dbStatus}, Drive: ${res.driveStatus}, Email: ${res.emailStatus}.`
      });
      void loadIndexes();
    } catch (e: any) {
      setStatusMsg({ ok: false, text: e?.message || 'Failed to send daily report.' });
    } finally {
      setBusy(false);
    }
  };

  const handleSendClassReports = async () => {
    setBusy(true);
    try {
      const r = await dispatchClassTeacherReports({
        school: activeSchool,
        reportDate,
        classIdFilter: targetClassId || undefined,
        uploadedBy: currentUser?.name || 'Admin (Manual)'
      });
      setStatusMsg({
        ok: true,
        text: `Class Incharge Reports processed (${r.dispatched} section(s)) — Sent: ${r.sentCount}, Queued: ${r.queuedCount}, Skipped: ${r.skippedNoTeacher}.`
      });
      void loadIndexes();
    } catch (e: any) {
      setStatusMsg({ ok: false, text: e?.message || 'Failed to send class incharge reports.' });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSmtp = async () => {
    if (!window.spsDesktop) return;
    setBusy(true);
    try {
      const res = await window.spsDesktop.saveSmtpConfig({
        email: smtpEmail.trim(),
        superAdminEmail: superAdminEmail.trim(),
        appPassword: smtpPass ? smtpPass.replace(/\s+/g, '') : undefined,
        displayName: displayName.trim()
      });
      setStatusMsg({ ok: res.ok, text: res.message });
      if (res.ok) {
        if (smtpPass) setSmtpConfigured(true);
        setSmtpPass('');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleTestSmtp = async () => {
    if (!window.spsDesktop) return;
    setBusy(true);
    try {
      const res = await window.spsDesktop.testSmtp(testToEmail.trim() || superAdminEmail.trim() || smtpEmail.trim());
      setStatusMsg({ ok: res.ok, text: res.message });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDrive = async () => {
    if (!window.spsDesktop || !serviceJson.trim()) return;
    setBusy(true);
    try {
      const res = await window.spsDesktop.saveDriveServiceAccount(serviceJson.trim(), rootFolderId.trim() || undefined);
      setStatusMsg({ ok: res.ok, text: res.message });
      if (res.ok) {
        setDriveConfigured(true);
        setServiceJson('');
      }
    } finally {
      setBusy(false);
    }
  };

  const unpaidCount = vouchers.filter((v) => (Number(v.dueAmount) || 0) > 0 && v.status !== 'paid').length;
  const tabs: { id: HubTab; label: string; icon: React.ReactNode }[] = [
    { id: 'schedule', label: 'Schedules & Backup', icon: <CalendarClock className="w-3.5 h-3.5" /> },
    { id: 'compose', label: 'Compose & Send', icon: <Send className="w-3.5 h-3.5" /> },
    { id: 'defaulters', label: `Defaulters (${unpaidCount})`, icon: <AlertTriangle className="w-3.5 h-3.5" /> },
    { id: 'logs', label: `Sent Logs (${emailLogs.length})`, icon: <Clock className="w-3.5 h-3.5" /> },
    { id: 'drive', label: `Drive Archive (${driveDocs.length})`, icon: <FolderTree className="w-3.5 h-3.5" /> },
    { id: 'setup', label: 'Desktop Setup', icon: <Settings2 className="w-3.5 h-3.5" /> }
  ];

  return (
    <div className="space-y-5">
      {/* Header Banner — Deep Dark Blue & Black */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-[#040812] via-[#09152c] to-[#050b18] border border-blue-500/25 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl shadow-black/40">
        <div>
          <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
            <Mail className="w-5 h-5 text-blue-400" />
            Gmail Center, Auto-Scheduler &amp; Drive Hub
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Category Gmail tracking, <strong>12:00 PM PKT</strong> reports, <strong>23:00 PKT</strong> private JSON backups, fee defaulter WhatsApp fallbacks &amp; structured Drive archive.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {karachiNow && (
            <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-blue-500/15 text-blue-300 border border-blue-500/30">
              {karachiNow}
            </span>
          )}
          <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-slate-900 text-slate-200 border border-blue-500/20">
            Queue: {pendingCount} (7d)
          </span>
          <button
            onClick={() => void offlineQueue.flush()}
            className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync Now
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 bg-[#060c19] p-1.5 rounded-2xl border border-blue-500/20">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === t.id
                ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md shadow-blue-600/30'
                : 'text-slate-300 hover:bg-blue-500/10 hover:text-white'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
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

      {activeTab === 'schedule' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Daily Attendance & Ratio Auto-Scheduler */}
            <div className="p-5 rounded-2xl bg-[#070d1b] border border-blue-500/20 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <FileBarChart2 className="w-4 h-4 text-blue-400" />
                  Daily Attendance &amp; Ratio PDF → Super Admin
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/15 text-blue-300 border border-blue-500/30">
                  Asia/Karachi
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#040812] border border-blue-500/15 space-y-3">
                <label className="flex items-center justify-between text-xs text-slate-200 cursor-pointer">
                  <span className="font-semibold">Auto-send daily report automatically</span>
                  <input type="checkbox" checked={schedEnabled} onChange={(e) => setSchedEnabled(e.target.checked)} className="w-4 h-4 accent-blue-500" />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] uppercase font-bold text-slate-400 block mb-1">Daily Send Time (PKT)</label>
                    <input type="time" value={schedTime} onChange={(e) => setSchedTime(e.target.value)} className="w-full px-3 py-1.5 text-xs rounded-lg bg-[#070d1b] border border-blue-500/20 text-white" />
                  </div>
                  <div>
                    <label className="text-[11px] uppercase font-bold text-slate-400 block mb-1">Last Auto-Sent Date</label>
                    <div className="px-3 py-1.5 text-xs rounded-lg bg-[#070d1b] border border-blue-500/20 text-blue-300 font-mono">
                      {lastSentDate || 'Not sent today'}
                    </div>
                  </div>
                </div>
                <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                  <input type="checkbox" checked={includeClassReports} onChange={(e) => setIncludeClassReports(e.target.checked)} className="w-3.5 h-3.5 accent-blue-500" />
                  <span>Also auto-email each Class Incharge their report at {schedTime} PKT</span>
                </label>
                <button type="button" disabled={busy} onClick={() => void handleSaveSchedule()} className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer">
                  Save PKT Schedules (Reports + Nightly Backup)
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input type="date" value={reportDate} onChange={(e) => setReportDate(e.target.value)} className="w-full px-3 py-2 text-xs rounded-xl bg-[#040812] border border-blue-500/20 text-white" />
                <input type="email" value={superAdminEmail} onChange={(e) => setSuperAdminEmail(e.target.value)} placeholder="Super Admin Gmail" className="w-full px-3 py-2 text-xs rounded-xl bg-[#040812] border border-blue-500/20 text-white" />
              </div>

              <button type="button" disabled={busy} onClick={() => void handleManualDailyReport()} className="w-full py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 disabled:opacity-50 text-white text-xs font-bold cursor-pointer">
                Send Now (Manual) — PDF to Drive &amp; Super Admin Gmail
              </button>
            </div>

            {/* Class Incharge Reports */}
            <div className="p-5 rounded-2xl bg-[#070d1b] border border-blue-500/20 space-y-3.5 flex flex-col justify-between">
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-sky-400" />
                  Class Incharge Teacher Reports (Drive + Gmail)
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Archives each class report to <code className="text-blue-300">Supreme Public School / Drive Data / Session / Class / Section / Class Reports</code> and emails the assigned Incharge teacher.
                </p>
                <div className="space-y-2">
                  <label className="text-[11px] uppercase font-bold text-slate-400 block">Select Target Class</label>
                  <select value={targetClassId} onChange={(e) => setTargetClassId(e.target.value)} className="w-full px-3 py-2 text-xs rounded-xl bg-[#040812] border border-blue-500/20 text-white">
                    <option value="">All Classes &amp; Assigned Incharge Teachers ({classes.length})</option>
                    {classes.map((c) => {
                      const t = teachers.find((x) => x.id === c.classTeacherId);
                      return (
                        <option key={c.id} value={c.id}>
                          {c.name} {t ? `— ${t.fullName} (${t.email || 'no email'})` : '— No incharge assigned'}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>
              <div className="space-y-2 pt-2">
                <button type="button" disabled={busy} onClick={() => void handleSendClassReports()} className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer">
                  Generate &amp; Email Class Incharge Report(s) Now
                </button>
                <button type="button" onClick={() => setActiveTab('defaulters')} className="w-full py-2 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/25 text-blue-200 text-xs font-semibold cursor-pointer">
                  Open Fee Defaulters &amp; WhatsApp Reminders →
                </button>
              </div>
            </div>
          </div>

          {/* Nightly Firestore JSON Backup & Safe Merge Restore */}
          <div className="p-5 rounded-2xl bg-[#070d1b] border border-blue-500/25 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5 flex-1">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <DatabaseBackup className="w-4 h-4 text-blue-400" />
                  Nightly Firestore JSON Backup → Private Google Drive
                </h3>
                <p className="text-xs text-slate-400">
                  Full disaster-recovery snapshot of all <strong className="text-blue-200">{BACKUP_COLLECTIONS.length} collections</strong> uploaded privately to <code className="text-blue-300">Supreme Public School / Drive Data / Database Backups</code>.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-300">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={backupEnabled} onChange={(e) => setBackupEnabled(e.target.checked)} className="w-3.5 h-3.5 accent-blue-500" />
                    <span>Auto-backup nightly</span>
                  </label>
                  <span className="flex items-center gap-1.5">
                    <span className="text-slate-400">Time (PKT):</span>
                    <input type="time" value={backupTime} onChange={(e) => setBackupTime(e.target.value)} className="px-2 py-1 text-xs rounded-lg bg-[#040812] border border-blue-500/20 text-white" />
                  </span>
                  <span className="font-mono text-[11px] text-blue-300">Last Backup: {lastBackupDate || 'Pending'}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <button type="button" disabled={busy} onClick={() => void handleRunBackupNow(false)} className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer">
                  Backup to Drive Now
                </button>
                <button type="button" disabled={busy} onClick={() => void handleRunBackupNow(true)} className="px-3.5 py-2 rounded-xl bg-[#040812] hover:bg-blue-500/15 border border-blue-500/30 text-blue-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                  <Download className="w-3.5 h-3.5" />
                  <span>Download JSON</span>
                </button>
                <label className="px-3.5 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Restore JSON</span>
                  <input
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        try {
                          const prev = previewBackupJson(String(reader.result || ''));
                          setRestorePreview(prev);
                          setRestoreProgress('');
                          setStatusMsg({ ok: true, text: `Backup preview ready: ${prev.totalDocs} documents found (no changes applied yet).` });
                        } catch (err: any) {
                          setRestorePreview(null);
                          setStatusMsg({ ok: false, text: err?.message || 'Invalid backup JSON file.' });
                        }
                      };
                      reader.readAsText(file);
                    }}
                  />
                </label>
              </div>
            </div>

            {restorePreview && (
              <div className="p-4 rounded-xl bg-[#040812] border border-amber-500/35 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-amber-200">
                      Dry-Run Restore Preview — {restorePreview.totalDocs} documents (exported {restorePreview.exportedAt.slice(0, 19).replace('T', ' ')})
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Merge-only restore: existing live records not present in this file will NOT be deleted.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setRestorePreview(null);
                        setRestoreProgress('');
                      }}
                      className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-slate-300 hover:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        if (!confirm(`Merge-restore ${restorePreview.totalDocs} documents into Firestore?`)) return;
                        setBusy(true);
                        try {
                          const res = await restoreBackupFromPreview(restorePreview, (done, total, col) => {
                            setRestoreProgress(`Restored ${done}/${total} (${col})...`);
                          });
                          setStatusMsg({
                            ok: res.skippedCols.length === 0,
                            text: `Merged ${res.restored} documents back into Firestore.` + (res.skippedCols.length ? ` Skipped: ${res.skippedCols.join(', ')}` : '')
                          });
                          setRestorePreview(null);
                          setRestoreProgress('');
                          void loadIndexes();
                        } catch (err: any) {
                          setStatusMsg({ ok: false, text: err?.message || 'Restore failed.' });
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer disabled:opacity-50"
                    >
                      Confirm Merge Restore
                    </button>
                  </div>
                </div>
                {restoreProgress && <p className="text-[11px] font-mono text-blue-300">{restoreProgress}</p>}
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {restorePreview.collectionCounts.filter((c) => c.count > 0).map((c) => (
                    <span key={c.name} className="text-[11px] px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-200 font-mono">
                      {c.name}: {c.count}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'compose' && (
        <GmailComposeTab
          sessions={sessions}
          classes={classes}
          sections={sections}
          students={students}
          teachers={teachers}
          staff={staff}
          superAdminEmail={superAdminEmail}
          senderName={currentUser?.name || 'Admin'}
          onStatus={setStatusMsg}
          onRefreshLogs={() => void loadIndexes()}
        />
      )}

      {activeTab === 'defaulters' && (
        <FeeDefaulterRemindersPanel
          vouchers={vouchers}
          students={students}
          classes={classes}
          sections={sections}
          activeSessionName={activeSessionName}
          senderName={currentUser?.name || 'Admin'}
          onStatus={setStatusMsg}
          onRefreshLogs={() => void loadIndexes()}
        />
      )}

      {activeTab === 'logs' && <GmailLogsTab logs={emailLogs} />}

      {activeTab === 'drive' && (
        <DriveArchiveTab
          docs={driveDocs}
          sessions={sessions}
          classes={classes}
          sections={sections}
          uploadedBy={currentUser?.name || 'Admin'}
          onStatus={setStatusMsg}
          onRefresh={() => void loadIndexes()}
        />
      )}

      {activeTab === 'setup' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {!desktop ? (
            <div className="lg:col-span-2 p-6 rounded-2xl bg-blue-950/30 border border-blue-500/30 text-xs text-blue-100 flex items-start gap-3">
              <Monitor className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold text-white">Encrypted SMTP, Drive API &amp; System Tray run inside the SPS Desktop App</p>
                <p className="text-slate-300">
                  Gmail App Passwords and Google Drive Service Account JSON keys remain strictly OS-encrypted inside the Desktop Admin Engine (.exe). Use <strong>Defaulters &amp; WhatsApp</strong> or <strong>Download JSON Backup</strong> right here on web anytime.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="p-5 rounded-2xl bg-[#070d1b] border border-blue-500/20 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2"><Mail className="w-4 h-4 text-blue-400" />Gmail SMTP Config (Encrypted · 500/day)</h3>
                  <span className="text-[11px] font-bold text-blue-300">{smtpConfigured ? 'Connected' : 'Not Set'}</span>
                </div>
                <input type="email" value={smtpEmail} onChange={(e) => setSmtpEmail(e.target.value)} placeholder="Sender Gmail" className="w-full px-3 py-2 text-xs rounded-xl bg-[#040812] border border-blue-500/20 text-white" />
                <input type="email" value={superAdminEmail} onChange={(e) => setSuperAdminEmail(e.target.value)} placeholder="Super Admin Gmail" className="w-full px-3 py-2 text-xs rounded-xl bg-[#040812] border border-blue-500/20 text-white" />
                <input type="password" value={smtpPass} onChange={(e) => setSmtpPass(e.target.value)} placeholder="16-char Google App Password (blank = keep saved)" className="w-full px-3 py-2 text-xs rounded-xl bg-[#040812] border border-blue-500/20 text-white" />
                <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Sender Display Name" className="w-full px-3 py-2 text-xs rounded-xl bg-[#040812] border border-blue-500/20 text-white" />
                <button disabled={busy} onClick={() => void handleSaveSmtp()} className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer">Save Encrypted SMTP</button>
                <div className="flex gap-2 pt-1">
                  <input type="email" value={testToEmail} onChange={(e) => setTestToEmail(e.target.value)} placeholder="Test recipient email" className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-[#040812] border border-blue-500/20 text-white" />
                  <button disabled={busy} onClick={() => void handleTestSmtp()} className="px-3 py-1.5 rounded-lg bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 text-xs font-bold text-blue-200 cursor-pointer">Test SMTP</button>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-[#070d1b] border border-blue-500/20 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2"><HardDrive className="w-4 h-4 text-sky-400" />Google Drive Service Account (Encrypted)</h3>
                  <span className="text-[11px] font-bold text-sky-300">{driveConfigured ? 'Connected' : 'Not Set'}</span>
                </div>
                <input type="text" value={rootFolderId} onChange={(e) => setRootFolderId(e.target.value)} placeholder="Optional Root Folder ID" className="w-full px-3 py-2 text-xs rounded-xl bg-[#040812] border border-blue-500/20 text-white" />
                <textarea rows={5} value={serviceJson} onChange={(e) => setServiceJson(e.target.value)} placeholder="Paste Service Account JSON key" className="w-full px-3 py-2 text-xs rounded-xl bg-[#040812] border border-blue-500/20 text-white font-mono" />
                <button disabled={busy} onClick={() => void handleSaveDrive()} className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer">Save Encrypted Drive Key</button>
              </div>

              {/* System Tray & Auto-Start Preferences */}
              <div className="lg:col-span-2 p-5 rounded-2xl bg-[#070d1b] border border-blue-500/25 space-y-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Monitor className="w-4 h-4 text-blue-400" />
                  Background System Tray &amp; Windows Auto-Start
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-200">
                  <label className="flex items-center justify-between p-3 rounded-xl bg-[#040812] border border-blue-500/15 cursor-pointer">
                    <span>Launch automatically when PC starts (hidden in tray)</span>
                    <input type="checkbox" checked={openAtLogin} onChange={(e) => setOpenAtLogin(e.target.checked)} className="w-4 h-4 accent-blue-500" />
                  </label>
                  <label className="flex items-center justify-between p-3 rounded-xl bg-[#040812] border border-blue-500/15 cursor-pointer">
                    <span>Minimize to System Tray on close (keeps 12 PM PKT active)</span>
                    <input type="checkbox" checked={minimizeToTray} onChange={(e) => setMinimizeToTray(e.target.checked)} className="w-4 h-4 accent-blue-500" />
                  </label>
                </div>
                <button type="button" disabled={busy} onClick={() => void handleSaveAutoStart()} className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer">
                  Save Startup &amp; Tray Preferences
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
