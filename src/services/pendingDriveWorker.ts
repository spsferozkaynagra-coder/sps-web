import { collection, doc, getDocs, limit, query, setDoc, where } from 'firebase/firestore';
import { db } from '../lib/firebase';

export interface PendingDriveJob {
  id: string;
  status: 'pending' | 'completed' | 'failed';
  fileName: string;
  sourceUrl: string;
  folderSegments: string[];
  mimeType?: string;
  makeLinkReadable?: boolean;
  indexDocId?: string;
  targetDocCollection?: string;
  targetDocId?: string;
  attempts?: number;
  lastError?: string;
  createdAt: string;
  updatedAt?: string;
}

const MAX_ATTEMPTS = 5;

/**
 * Drains shared Firestore `pending_drive_jobs` created by Web/Mobile teachers
 * so files hosted temporarily on Cloudinary reach Google Drive automatically
 * whenever the Admin Desktop App is running online.
 */
export async function drainPendingDriveJobs(): Promise<{ processed: number; succeeded: number; failed: number }> {
  const desktop = typeof window !== 'undefined' ? window.spsDesktop : undefined;
  if (!desktop?.uploadUrlToDrive) return { processed: 0, succeeded: 0, failed: 0 };

  const status = await desktop.getSettingsStatus().catch(() => null);
  if (!status?.driveConfigured) return { processed: 0, succeeded: 0, failed: 0 };

  const snap = await getDocs(
    query(collection(db, 'pending_drive_jobs'), where('status', '==', 'pending'), limit(20))
  ).catch(() => null);
  if (!snap || snap.empty) return { processed: 0, succeeded: 0, failed: 0 };

  let processed = 0;
  let succeeded = 0;
  let failed = 0;

  for (const jobDoc of snap.docs) {
    const job = { ...(jobDoc.data() as PendingDriveJob), id: jobDoc.id };
    if (!job.sourceUrl || !job.fileName) continue;
    processed += 1;
    const nowIso = new Date().toISOString();

    try {
      const res = await desktop.uploadUrlToDrive({
        fileName: job.fileName,
        sourceUrl: job.sourceUrl,
        folderSegments: Array.isArray(job.folderSegments) ? job.folderSegments : ['Supreme Public School', 'Drive Data'],
        makeLinkReadable: job.makeLinkReadable !== false,
        mimeType: job.mimeType || 'image/jpeg'
      });

      if (!res.ok || !res.viewUrl) {
        throw new Error(res.message || 'Drive upload returned no URL.');
      }

      if (job.indexDocId) {
        await setDoc(
          doc(db, 'drive_documents', job.indexDocId),
          {
            driveFileId: res.fileId || '',
            viewUrl: res.viewUrl,
            downloadUrl: res.downloadUrl || res.viewUrl,
            folderPath: res.folderPath || (job.folderSegments || []).join('/'),
            updatedAt: nowIso
          },
          { merge: true }
        ).catch(() => {});
      }

      if (job.targetDocCollection && job.targetDocId) {
        await setDoc(
          doc(db, job.targetDocCollection, job.targetDocId),
          {
            driveUrl: res.viewUrl,
            driveFileId: res.fileId || '',
            archivedToDrive: true,
            updatedAt: nowIso
          },
          { merge: true }
        ).catch(() => {});
      }

      await setDoc(
        doc(db, 'pending_drive_jobs', job.id),
        {
          status: 'completed',
          viewUrl: res.viewUrl,
          driveFileId: res.fileId || '',
          updatedAt: nowIso
        },
        { merge: true }
      );
      succeeded += 1;
    } catch (err: any) {
      failed += 1;
      const attempts = (Number(job.attempts) || 0) + 1;
      await setDoc(
        doc(db, 'pending_drive_jobs', job.id),
        {
          status: attempts >= MAX_ATTEMPTS ? 'failed' : 'pending',
          attempts,
          lastError: err?.message || 'Upload error',
          updatedAt: nowIso
        },
        { merge: true }
      ).catch(() => {});
    }
  }

  return { processed, succeeded, failed };
}
