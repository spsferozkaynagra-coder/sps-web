import { cloudCenterService, type CloudCenterCategory } from '../services/cloudCenterService';
import { buildDriveFolderSegments, normalizeSessionLabel, type DriveFolderCategory } from './driveFolderPath';

export function utf8TextToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function dataUrlToBase64(dataUrl: string): { base64: string; mimeType: string } {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (match) {
    return { mimeType: match[1], base64: match[2] };
  }
  return { mimeType: 'application/octet-stream', base64: dataUrl };
}

/**
 * Non-blocking helper that archives any exported CSV/Excel spreadsheet to the
 * canonical Google Drive hierarchy (and queues for 7 days if offline).
 */
export function archiveCsvToDrive(params: {
  fileName: string;
  csvContent: string;
  driveCategory: DriveFolderCategory;
  scope?: 'class' | 'school' | 'staff' | 'system';
  session?: string;
  className?: string;
  sectionName?: string;
  uploadedBy?: string;
  category?: CloudCenterCategory;
}): void {
  const rawCsv = params.csvContent.startsWith('data:')
    ? decodeURIComponent(params.csvContent.split(',').slice(1).join(','))
    : params.csvContent;
  const sessionName = normalizeSessionLabel(params.session || '2026-2027');
  const folderSegments = buildDriveFolderSegments({
    session: sessionName,
    className: params.className,
    sectionName: params.sectionName,
    category: params.driveCategory,
    scope: params.scope || 'school'
  });

  void cloudCenterService
    .syncArtifact({
      category: params.category || 'csv_export',
      title: params.fileName,
      fileName: params.fileName.endsWith('.csv') ? params.fileName : `${params.fileName}.csv`,
      sessionName,
      className: params.className || '',
      sectionName: params.sectionName || '',
      folderSegments,
      pdfBase64: utf8TextToBase64(rawCsv),
      mimeType: 'text/csv',
      visibility: params.scope === 'staff' || params.driveCategory === 'Audit Logs' ? 'admin' : 'staff',
      uploadedBy: params.uploadedBy || 'ERP Export Engine'
    })
    .catch(() => {});
}

/**
 * Non-blocking helper that archives a generated PDF base64 file into Google Drive.
 */
export function archivePdfToDrive(params: {
  fileName: string;
  pdfBase64: string;
  category: CloudCenterCategory;
  driveCategory: DriveFolderCategory;
  scope?: 'class' | 'school' | 'staff' | 'system';
  session?: string;
  className?: string;
  sectionName?: string;
  studentId?: string;
  classId?: string;
  visibility?: 'admin' | 'staff' | 'student';
  uploadedBy?: string;
}): void {
  const sessionName = normalizeSessionLabel(params.session || '2026-2027');
  const folderSegments = buildDriveFolderSegments({
    session: sessionName,
    className: params.className,
    sectionName: params.sectionName,
    category: params.driveCategory,
    scope: params.scope || 'class'
  });

  void cloudCenterService
    .syncArtifact({
      category: params.category,
      title: params.fileName,
      fileName: params.fileName.endsWith('.pdf') ? params.fileName : `${params.fileName}.pdf`,
      studentId: params.studentId,
      classId: params.classId,
      sessionName,
      className: params.className || '',
      sectionName: params.sectionName || '',
      folderSegments,
      pdfBase64: params.pdfBase64,
      mimeType: 'application/pdf',
      visibility: params.visibility || 'staff',
      uploadedBy: params.uploadedBy || 'ERP Export Engine'
    })
    .catch(() => {});
}
