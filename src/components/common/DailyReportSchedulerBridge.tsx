import React, { useEffect, useRef } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../context/AuthContext';
import { isDesktopApp } from '../../utils/platformMode';
import {
  dispatchClassTeacherReports,
  dispatchDailySuperAdminReport,
  getKarachiTodayDate
} from '../../services/dailyReportDispatcher';
import { runFirestoreJsonBackup } from '../../services/cloudBackupService';
import { drainPendingDriveJobs } from '../../services/pendingDriveWorker';

/**
 * Invisible bridge mounted inside MainLayout so Electron's:
 * 1) 12:00 PM Asia/Karachi daily executive + class incharge reports
 * 2) 23:00 Asia/Karachi nightly private Firestore JSON backup (+ cross-day catch-up!)
 * 3) Shared Firestore `pending_drive_jobs` Web/Mobile -> Desktop Drive bridge (every 60s)
 * 4) System Tray manual actions
 * fire reliably regardless of which Admin tab is open.
 */
export const DailyReportSchedulerBridge: React.FC = () => {
  const { role, activeSchool, currentUser } = useAuth();
  const reportRunningRef = useRef(false);
  const backupRunningRef = useRef(false);
  const jobWorkerRunningRef = useRef(false);

  useEffect(() => {
    if (!isDesktopApp() || !window.spsDesktop) return;
    if (role !== 'admin' && role !== 'principal') return;

    const executeReports = async (dateStr: string, includeClasses: boolean, label: string) => {
      if (reportRunningRef.current) return;
      reportRunningRef.current = true;
      try {
        const status = await window.spsDesktop?.getSettingsStatus();
        const superAdminEmail = status?.superAdminEmail || activeSchool?.email || '';
        if (!superAdminEmail.includes('@')) return;

        await dispatchDailySuperAdminReport({
          school: activeSchool,
          superAdminEmail,
          reportDate: dateStr,
          uploadedBy: `${label} · ${currentUser?.name || 'Desktop'}`
        });

        if (includeClasses) {
          await dispatchClassTeacherReports({
            school: activeSchool,
            reportDate: dateStr,
            uploadedBy: label
          });
        }
        await window.spsDesktop?.markScheduleSent?.(dateStr);
        await setDoc(
          doc(db, 'system_jobs', 'scheduler'),
          { lastReportDate: dateStr, updatedAt: new Date().toISOString() },
          { merge: true }
        ).catch(() => {});
      } catch (err) {
        console.warn('Scheduled daily report dispatch failed:', err);
      } finally {
        reportRunningRef.current = false;
      }
    };

    const executeBackup = async (label: string) => {
      if (backupRunningRef.current) return;
      backupRunningRef.current = true;
      try {
        await runFirestoreJsonBackup({ uploadedBy: label, downloadLocalCopy: false });
      } catch (err) {
        console.warn('Nightly Drive JSON backup failed:', err);
      } finally {
        backupRunningRef.current = false;
      }
    };

    const runPendingDriveWorker = async () => {
      if (jobWorkerRunningRef.current) return;
      jobWorkerRunningRef.current = true;
      try {
        await drainPendingDriveJobs();
      } catch (err) {
        console.warn('Pending Drive worker error:', err);
      } finally {
        jobWorkerRunningRef.current = false;
      }
    };

    // Cross-day catch-up: if PC was off during last night's backup window, catch up on next startup!
    const checkCatchUp = async () => {
      try {
        const today = getKarachiTodayDate();
        const [cfg, jobSnap] = await Promise.all([
          window.spsDesktop?.getScheduleConfig?.().catch(() => null),
          getDoc(doc(db, 'system_jobs', 'scheduler')).catch(() => null)
        ]);
        const remote = jobSnap?.exists() ? jobSnap.data() : {};
        const lastBackup = String(remote?.lastBackupDate || cfg?.lastBackupDate || '');
        if (cfg?.backupEnabled !== false && lastBackup && lastBackup < today) {
          const daysGap = Math.floor((Date.parse(today) - Date.parse(lastBackup)) / 86400000);
          if (daysGap >= 2) {
            await executeBackup(`Startup Catch-Up Backup (missed since ${lastBackup})`);
          }
        }
      } catch {
        // Non-blocking startup catch-up check
      }
    };

    void runPendingDriveWorker();
    void checkCatchUp();
    const workerTimer = setInterval(() => void runPendingDriveWorker(), 60 * 1000);

    const unsubReport = window.spsDesktop.onDailyReportDue?.((payload) => {
      void executeReports(payload.date, payload.includeClassTeacherReports, `Auto Scheduler (${payload.scheduledTime} Asia/Karachi)`);
    });

    const unsubBackup = window.spsDesktop.onNightlyBackupDue?.((payload) => {
      void executeBackup(`Nightly Backup (${payload.time} Asia/Karachi)`);
    });

    const unsubTray = window.spsDesktop.onTrayManualAction?.((action) => {
      if (action === 'daily_report') {
        void executeReports(getKarachiTodayDate(), true, 'System Tray Manual');
      } else if (action === 'nightly_backup') {
        void executeBackup('System Tray Manual Backup');
      }
    });

    return () => {
      clearInterval(workerTimer);
      unsubReport?.();
      unsubBackup?.();
      unsubTray?.();
    };
  }, [role, activeSchool, currentUser?.name]);

  return null;
};
