import { doc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { localCache } from './localCache';
import { offlineQueue } from './offlineQueue';

export type CloudCenterCategory =
  | 'id_card'
  | 'student_card'
  | 'fee_voucher'
  | 'report_card'
  | 'result_card'
  | 'salary_card'
  | 'attendance_report'
  | 'class_report'
  | 'daily_diary'
  | 'slc'
  | 'admission_form'
  | 'hiring_form'
  | 'credentials_slip'
  | 'timetable_pdf'
  | 'csv_export'
  | 'announcement_pdf'
  | 'announcement'
  | 'promotion_done'
  | 'promotion_stage'
  | 'promotion_state'
  | 'elevation';

export const EMAIL_CATEGORY_LABELS: Record<string, string> = {
  promotion_done: 'Promotion Completed',
  promotion_stage: 'Promotion Stage / Review',
  promotion_state: 'Promotion State (Hold/Grad)',
  elevation: 'Class Elevation',
  fee_voucher: 'Fee Voucher',
  student_card: 'Student ID Card',
  id_card: 'ID Card',
  result_card: 'Result Card',
  report_card: 'Result Card',
  salary_card: 'Salary / Staff Card',
  slc: 'Leaving Certificate (SLC)',
  class_report: 'Class Incharge Report',
  daily_diary: 'Daily Class Diary',
  hiring_form: 'Hiring Form',
  credentials_slip: 'Portal Credentials Slip',
  timetable_pdf: 'Timetable PDF',
  csv_export: 'Excel / CSV Export',
  attendance_report: 'Daily Attendance Report',
  announcement: 'Announcement',
  announcement_pdf: 'Announcement',
  admission_form: 'Admission Form'
};

export interface CloudCenterSyncInput {
  category: CloudCenterCategory;
  title: string;
  fileName: string;
  studentId?: string;
  classId?: string;
  sessionName?: string;
  className?: string;
  sectionName?: string;
  folderSegments: string[];
  pdfBase64?: string;
  sourceUrl?: string;
  targetDocCollection?: string;
  targetDocId?: string;
  mimeType?: string;
  metadata?: Record<string, any>;
  visibility?: 'admin' | 'staff' | 'student';
  uploadedBy?: string;
  notifyEmail?: string;
  recipientName?: string;
  recipientRole?: string;
  emailSubject?: string;
  emailBody?: string;
  skipDriveIfNoPdf?: boolean;
}

export interface CloudCenterSyncResult {
  dbStatus: 'synced' | 'queued';
  driveStatus: 'synced' | 'queued' | 'skipped';
  emailStatus: 'sent' | 'queued' | 'skipped';
  driveUrl?: string;
  indexDocId: string;
}

/**
 * Unified 3-target Cloud Center Sync pipeline:
 * 1. Firestore Database (metadata + drive_documents index)
 * 2. Google Drive (PDF artifact via Desktop Engine IPC — auto-queued for 7 days if offline)
 * 3. Gmail SMTP (optional delivery to Super Admin / Student / Teacher / Staff — auto-queued for 7 days if offline)
 */
export const cloudCenterService = {
  async syncArtifact(input: CloudCenterSyncInput): Promise<CloudCenterSyncResult> {
    const indexDocId = `cc_${input.category}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const nowIso = new Date().toISOString();
    const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
    const desktop = typeof window !== 'undefined' ? window.spsDesktop : undefined;

    const indexRecord = {
      id: indexDocId,
      category: input.category,
      title: input.title,
      fileName: input.fileName,
      studentId: input.studentId || '',
      classId: input.classId || '',
      sessionName: input.sessionName || '',
      className: input.className || '',
      sectionName: input.sectionName || '',
      folderPath: input.folderSegments.join('/'),
      visibility: input.visibility || 'staff',
      uploadedBy: input.uploadedBy || 'Admin',
      viewUrl: '',
      downloadUrl: '',
      metadata: input.metadata || {},
      createdAt: nowIso,
      updatedAt: nowIso
    };

    // Always cache locally immediately for instant first-open reload
    await localCache.set(`cc_artifact_${indexDocId}`, indexRecord);

    // 1. Database Sync (or 7-day offline queue)
    let dbStatus: 'synced' | 'queued' = 'queued';
    if (isOnline) {
      try {
        await setDoc(doc(db, 'drive_documents', indexDocId), indexRecord, { merge: true });
        dbStatus = 'synced';
      } catch {
        await offlineQueue.enqueueTask('firestore_set', `DB: ${input.title}`, {
          collectionName: 'drive_documents',
          docId: indexDocId,
          data: indexRecord
        });
      }
    } else {
      await offlineQueue.enqueueTask('firestore_set', `DB: ${input.title}`, {
        collectionName: 'drive_documents',
        docId: indexDocId,
        data: indexRecord
      });
    }

    // 2. Google Drive PDF Sync (or 7-day offline queue)
    let driveStatus: 'synced' | 'queued' | 'skipped' = 'skipped';
    let driveUrl = '';
    if (input.pdfBase64) {
      if (isOnline && desktop?.uploadPdfToDrive) {
        try {
          const res = await desktop.uploadPdfToDrive({
            fileName: input.fileName,
            base64: input.pdfBase64,
            folderSegments: input.folderSegments,
            makeLinkReadable: input.visibility !== 'admin',
            mimeType: input.mimeType || 'application/pdf'
          });
          if (res.ok && res.viewUrl) {
            driveStatus = 'synced';
            driveUrl = res.viewUrl;
            const merged = {
              ...indexRecord,
              driveFileId: res.fileId || '',
              viewUrl: res.viewUrl,
              downloadUrl: res.downloadUrl || res.viewUrl,
              folderPath: res.folderPath || indexRecord.folderPath,
              updatedAt: new Date().toISOString()
            };
            await localCache.set(`cc_artifact_${indexDocId}`, merged);
            await setDoc(doc(db, 'drive_documents', indexDocId), merged, { merge: true }).catch(() => {});
          } else {
            throw new Error(res.message || 'Drive upload queued');
          }
        } catch {
          driveStatus = 'queued';
          await offlineQueue.enqueueTask('drive_upload', `Drive: ${input.fileName}`, {
            fileName: input.fileName,
            base64: input.pdfBase64,
            folderSegments: input.folderSegments,
            makeLinkReadable: input.visibility !== 'admin',
            mimeType: input.mimeType || 'application/pdf',
            indexDocId,
            category: input.category,
            studentId: input.studentId || '',
            sessionName: input.sessionName || '',
            className: input.className || '',
            sectionName: input.sectionName || '',
            visibility: input.visibility || 'staff',
            uploadedBy: input.uploadedBy || 'Desktop Engine'
          });
        }
      } else if (isOnline && input.sourceUrl && /^https:\/\/res\.cloudinary\.com\//i.test(input.sourceUrl)) {
        // Shared Web/Mobile -> Desktop Drive bridge (never trapped inside one browser's IndexedDB!)
        driveStatus = 'queued';
        const jobId = `pdj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        await setDoc(
          doc(db, 'pending_drive_jobs', jobId),
          {
            id: jobId,
            status: 'pending',
            fileName: input.fileName,
            sourceUrl: input.sourceUrl,
            folderSegments: input.folderSegments,
            mimeType: input.mimeType || 'image/jpeg',
            makeLinkReadable: input.visibility !== 'admin',
            indexDocId,
            targetDocCollection: input.targetDocCollection || '',
            targetDocId: input.targetDocId || '',
            attempts: 0,
            createdAt: new Date().toISOString()
          },
          { merge: true }
        ).catch(() => {});
      } else {
        driveStatus = 'queued';
        await offlineQueue.enqueueTask('drive_upload', `Drive: ${input.fileName}`, {
          fileName: input.fileName,
          base64: input.pdfBase64,
          folderSegments: input.folderSegments,
          makeLinkReadable: input.visibility !== 'admin',
          mimeType: input.mimeType || 'application/pdf',
          indexDocId,
          category: input.category,
          studentId: input.studentId || '',
          sessionName: input.sessionName || '',
          className: input.className || '',
          sectionName: input.sectionName || '',
          visibility: input.visibility || 'staff',
          uploadedBy: input.uploadedBy || 'Admin'
        });
      }
    }

    // 3. Optional Gmail SMTP Dispatch (or 7-day offline queue)
    let emailStatus: 'sent' | 'queued' | 'skipped' = 'skipped';
    if (input.notifyEmail && input.notifyEmail.includes('@')) {
      const logId = `eml-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const catLabel = EMAIL_CATEGORY_LABELS[input.category] || input.category;
      const mailPayload = {
        logId,
        category: input.category,
        to: input.notifyEmail.trim(),
        recipientName: input.recipientName || '',
        recipientRole: input.recipientRole || '',
        subject: input.emailSubject || `Supreme Public School — ${input.title}`,
        html: `<div style="font-family:Inter,Arial,sans-serif;line-height:1.6;color:#0f172a;max-width:600px;margin:0 auto">
          <div style="background:#065f46;color:#fff;padding:14px 18px;border-radius:10px 10px 0 0">
            <h2 style="margin:0;font-size:17px">Supreme Public School</h2>
            <p style="margin:2px 0 0;font-size:11px;opacity:.9">${catLabel}</p>
          </div>
          <div style="border:1px solid #e2e8f0;border-top:none;padding:18px;border-radius:0 0 10px 10px">
            <p style="margin:0 0 12px">${(input.emailBody || input.title).replace(/\n/g, '<br/>')}</p>
            ${driveUrl ? `<p><a href="${driveUrl}" style="display:inline-block;background:#059669;color:#fff;padding:9px 16px;border-radius:7px;text-decoration:none;font-weight:700;font-size:13px">Open PDF on Google Drive</a></p>` : ''}
            <hr style="border:none;border-top:1px solid #e2e8f0;margin:16px 0" />
            <p style="margin:0;font-size:11px;color:#64748b">Feroz Kay Nagra, Tehsil Pasrur, District Sialkot · Automated ERP Dispatch</p>
          </div>
        </div>`,
        text: `${input.emailBody || input.title}${driveUrl ? `\n\nLink: ${driveUrl}` : ''}`,
        attachment: input.pdfBase64
          ? { filename: input.fileName, base64: input.pdfBase64, contentType: 'application/pdf' }
          : undefined,
        sentBy: input.uploadedBy || 'Desktop Engine'
      };

      const writeLog = async (status: 'sent' | 'queued' | 'failed', message?: string) => {
        await setDoc(
          doc(db, 'email_logs', logId),
          {
            to: mailPayload.to,
            recipientName: mailPayload.recipientName,
            recipientRole: mailPayload.recipientRole,
            category: input.category,
            className: input.className || '',
            sectionName: input.sectionName || '',
            sessionName: input.sessionName || '',
            subject: mailPayload.subject,
            status,
            message: message || '',
            driveUrl: driveUrl || '',
            sentBy: mailPayload.sentBy,
            createdAt: new Date().toISOString()
          },
          { merge: true }
        ).catch(() => {});
      };

      if (isOnline && desktop?.sendEmail) {
        try {
          const res = await desktop.sendEmail(mailPayload);
          if (res.ok) {
            emailStatus = 'sent';
            await writeLog('sent', 'Delivered via Gmail SMTP');
          } else {
            throw new Error(res.message || 'SMTP send queued');
          }
        } catch (err: any) {
          emailStatus = 'queued';
          await writeLog('queued', err?.message || 'Queued for retry (7-day offline safe)');
          await offlineQueue.enqueueTask('smtp_email', `Email (${catLabel}): ${mailPayload.to}`, mailPayload);
        }
      } else {
        emailStatus = 'queued';
        await writeLog('queued', 'Queued offline — will send from Desktop Engine within 7 days');
        await offlineQueue.enqueueTask('smtp_email', `Email (${catLabel}): ${mailPayload.to}`, mailPayload);
      }
    }

    return { dbStatus, driveStatus, emailStatus, driveUrl, indexDocId };
  }
};
