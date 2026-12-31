import { collection, doc, getDocs, setDoc, writeBatch } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { buildDriveFolderSegments } from '../utils/driveFolderPath';
import { getKarachiTodayDate } from './dailyReportDispatcher';

export const BACKUP_COLLECTIONS = [
  'schools',
  'school_profile',
  'academic_sessions',
  'users',
  'students',
  'teachers',
  'staff',
  'classes',
  'sections',
  'subjects',
  'periods',
  'admissions',
  'attendance',
  'attendance_summaries',
  'teacher_attendance',
  'examinations',
  'exam_schedules',
  'exam_marks',
  'fee_structures',
  'fee_vouchers',
  'timetables',
  'timetable_slots',
  'daily_diary',
  'teacher_lectures',
  'student_progress',
  'announcements',
  'documents',
  'drive_documents',
  'id_card_registry',
  'id_card_scans',
  'public_card_verifications',
  'email_logs',
  'audit_logs',
  'pending_drive_jobs',
  'system_jobs'
] as const;

export interface ParsedBackupPreview {
  exportedAt: string;
  school: string;
  totalDocs: number;
  collectionCounts: Array<{ name: string; count: number }>;
  rawCollections: Record<string, Array<Record<string, any>>>;
}

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

/**
 * Exports all canonical Firestore collections into a single JSON backup snapshot,
 * uploads privately to Google Drive (`Database Backups`), and records `lastBackupDate`
 * in Firestore `system_jobs/scheduler` for cross-day catch-up reliability.
 */
export async function runFirestoreJsonBackup(options?: {
  uploadedBy?: string;
  downloadLocalCopy?: boolean;
}): Promise<{
  ok: boolean;
  fileName: string;
  totalDocs: number;
  collectionCount: number;
  driveStatus: 'synced' | 'downloaded' | 'failed';
  driveUrl?: string;
  message: string;
}> {
  const dateStr = getKarachiTodayDate();
  const snapshotMap: Record<string, Array<Record<string, any>>> = {};
  let totalDocs = 0;

  for (const colName of BACKUP_COLLECTIONS) {
    try {
      const snap = await getDocs(collection(db, colName));
      const rows = snap.docs.map((d) => ({ ...d.data(), id: d.id }));
      snapshotMap[colName] = rows;
      totalDocs += rows.length;
    } catch {
      snapshotMap[colName] = [];
    }
  }

  const payloadJson = JSON.stringify(
    {
      school: 'Supreme Public School',
      projectId: 'sps-ferozkaynagra',
      exportedAt: new Date().toISOString(),
      karachiDate: dateStr,
      totalCollections: BACKUP_COLLECTIONS.length,
      totalDocs,
      collections: snapshotMap
    },
    null,
    2
  );
  const fileName = `SPS_Firestore_Backup_${dateStr}.json`;

  if (options?.downloadLocalCopy && typeof document !== 'undefined') {
    const blob = new Blob([payloadJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  }

  const desktop = typeof window !== 'undefined' ? window.spsDesktop : undefined;
  if (desktop?.uploadPdfToDrive) {
    try {
      const folderSegments = buildDriveFolderSegments({
        category: 'Database Backups',
        scope: 'system'
      });
      const res = await desktop.uploadPdfToDrive({
        fileName,
        base64: utf8ToBase64(payloadJson),
        folderSegments,
        makeLinkReadable: false,
        mimeType: 'application/json'
      });
      if (res.ok) {
        const indexId = `cc_backup_${Date.now()}`;
        await setDoc(
          doc(db, 'drive_documents', indexId),
          {
            id: indexId,
            category: 'database_backup',
            title: `Nightly Firestore JSON Backup (${dateStr})`,
            fileName,
            folderPath: res.folderPath || folderSegments.join('/'),
            visibility: 'admin',
            uploadedBy: options?.uploadedBy || 'Auto Backup (PKT)',
            driveFileId: res.fileId || '',
            viewUrl: res.viewUrl || '',
            downloadUrl: res.downloadUrl || '',
            metadata: { totalDocs, totalCollections: BACKUP_COLLECTIONS.length, karachiDate: dateStr },
            createdAt: new Date().toISOString()
          },
          { merge: true }
        ).catch(() => {});

        await setDoc(
          doc(db, 'system_jobs', 'scheduler'),
          { lastBackupDate: dateStr, lastBackupDocs: totalDocs, updatedAt: new Date().toISOString() },
          { merge: true }
        ).catch(() => {});

        await desktop.markBackupDone?.(dateStr);
        return {
          ok: true,
          fileName,
          totalDocs,
          collectionCount: BACKUP_COLLECTIONS.length,
          driveStatus: 'synced',
          driveUrl: res.viewUrl,
          message: `Backed up ${totalDocs} docs across ${BACKUP_COLLECTIONS.length} collections privately to Google Drive (${folderSegments.join('/')}).`
        };
      }
      return {
        ok: false,
        fileName,
        totalDocs,
        collectionCount: BACKUP_COLLECTIONS.length,
        driveStatus: 'failed',
        message: res.message || 'Drive upload failed.'
      };
    } catch (e: any) {
      return {
        ok: false,
        fileName,
        totalDocs,
        collectionCount: BACKUP_COLLECTIONS.length,
        driveStatus: 'failed',
        message: e?.message || 'Backup upload error.'
      };
    }
  }

  return {
    ok: true,
    fileName,
    totalDocs,
    collectionCount: BACKUP_COLLECTIONS.length,
    driveStatus: 'downloaded',
    message: `Downloaded JSON backup (${totalDocs} records across ${BACKUP_COLLECTIONS.length} collections). Configure SPS Desktop App for automated private Drive uploads.`
  };
}

/** Validates and summarizes a JSON backup file before restoring (dry-run preview). */
export function previewBackupJson(jsonText: string): ParsedBackupPreview {
  const parsed = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== 'object' || !parsed.collections || typeof parsed.collections !== 'object') {
    throw new Error('Invalid backup format: missing "collections" object.');
  }
  const allowedSet = new Set<string>(BACKUP_COLLECTIONS);
  const collectionCounts: Array<{ name: string; count: number }> = [];
  const rawCollections: Record<string, Array<Record<string, any>>> = {};
  let totalDocs = 0;

  for (const [name, rows] of Object.entries(parsed.collections as Record<string, unknown>)) {
    if (!allowedSet.has(name) || !Array.isArray(rows)) continue;
    const validRows = rows.filter((r): r is Record<string, any> => Boolean(r && typeof r === 'object' && r.id));
    rawCollections[name] = validRows;
    collectionCounts.push({ name, count: validRows.length });
    totalDocs += validRows.length;
  }

  collectionCounts.sort((a, b) => b.count - a.count);
  return {
    exportedAt: String(parsed.exportedAt || 'Unknown'),
    school: String(parsed.school || 'Supreme Public School'),
    totalDocs,
    collectionCounts,
    rawCollections
  };
}

/** Safely merge-restores validated backup records in batches of 400 (never deletes live data). */
export async function restoreBackupFromPreview(
  preview: ParsedBackupPreview,
  onProgress?: (done: number, total: number, currentCol: string) => void
): Promise<{ restored: number; skippedCols: string[] }> {
  let restored = 0;
  const skippedCols: string[] = [];
  const entries = Object.entries(preview.rawCollections);

  for (const [colName, rows] of entries) {
    if (rows.length === 0) continue;
    try {
      for (let i = 0; i < rows.length; i += 400) {
        const chunk = rows.slice(i, i + 400);
        const batch = writeBatch(db);
        for (const r of chunk) {
          const id = String(r.id).trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
          if (!id) continue;
          const payload = { ...r };
          delete payload.password;
          batch.set(doc(db, colName, id), payload, { merge: true });
        }
        await batch.commit();
        restored += chunk.length;
        onProgress?.(restored, preview.totalDocs, colName);
      }
    } catch {
      skippedCols.push(colName);
    }
  }

  return { restored, skippedCols };
}
