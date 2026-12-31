/**
 * Canonical Google Drive folder hierarchy for Supreme Public School.
 *
 * Class-Scoped:
 *   Supreme Public School / Drive Data / {Session} / {Class} / {Section} / {Category} [/ {SubFolder}]
 *
 * School-Wide Reports:
 *   Supreme Public School / Drive Data / {Session} / School Reports / {Category}
 *
 * Staff / Faculty Records:
 *   Supreme Public School / Drive Data / {Session} / Staff Records / {Category}
 *
 * System / Backups:
 *   Supreme Public School / Drive Data / {Category} [/ {SubFolder}]
 */

export const DRIVE_ROOT_NAME = 'Supreme Public School';
export const DRIVE_DATA_FOLDER = 'Drive Data';

export type DriveFolderCategory =
  | 'Fee Vouchers'
  | 'ID Cards'
  | 'Result Cards'
  | 'Leaving Certificates'
  | 'Class Reports'
  | 'Daily Diaries'
  | 'Admissions'
  | 'Credentials'
  | 'Timetables'
  | 'Attendance Reports'
  | 'Executive Reports'
  | 'Fee Reports'
  | 'Audit Logs'
  | 'Exports'
  | 'Salary Slips'
  | 'Hiring Forms'
  | 'Staff Reports'
  | 'Resignation Certificates'
  | 'Announcements & Policies'
  | 'Database Backups'
  | 'Diary Backups'
  | 'General Documents';

export interface DriveFolderPathInput {
  session?: string | null;
  className?: string | null;
  sectionName?: string | null;
  category: DriveFolderCategory | string;
  subFolder?: string | null;
  scope?: 'class' | 'school' | 'staff' | 'system';
}

export function sanitizeFolderSegment(raw: string | null | undefined, fallback: string): string {
  const cleaned = String(raw || '')
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || fallback;
}

export function normalizeSessionLabel(raw?: string | null): string {
  const s = String(raw || '').trim();
  if (!s) {
    const yr = new Date().getFullYear();
    return `${yr}-${yr + 1}`;
  }
  return sanitizeFolderSegment(s.replace(/[–—]/g, '-'), '2026-2027');
}

export function buildDriveFolderSegments(input: DriveFolderPathInput): string[] {
  const session = normalizeSessionLabel(input.session);
  const category = sanitizeFolderSegment(input.category, 'General Documents');
  const scope = input.scope || 'class';
  const sub = input.subFolder ? sanitizeFolderSegment(input.subFolder, '') : '';

  let segs: string[];
  if (scope === 'school') {
    segs = [DRIVE_ROOT_NAME, DRIVE_DATA_FOLDER, session, 'School Reports', category];
  } else if (scope === 'staff') {
    segs = [DRIVE_ROOT_NAME, DRIVE_DATA_FOLDER, session, 'Staff Records', category];
  } else if (scope === 'system') {
    segs = [DRIVE_ROOT_NAME, DRIVE_DATA_FOLDER, category];
  } else {
    const classSeg = sanitizeFolderSegment(input.className, 'General Class');
    const sectionSeg = sanitizeFolderSegment(input.sectionName, 'All Sections');
    segs = [DRIVE_ROOT_NAME, DRIVE_DATA_FOLDER, session, classSeg, sectionSeg, category];
  }

  if (sub) segs.push(sub);
  return segs;
}

export function formatDriveFolderPath(input: DriveFolderPathInput): string {
  return buildDriveFolderSegments(input).join(' / ');
}

export const DRIVE_FOLDER_PRESETS: {
  key: string;
  label: string;
  category: DriveFolderCategory;
  scope: 'class' | 'school' | 'staff' | 'system';
}[] = [
  { key: 'fee_vouchers', label: 'Session / Class / Section / Fee Vouchers', category: 'Fee Vouchers', scope: 'class' },
  { key: 'id_cards', label: 'Session / Class / Section / ID Cards', category: 'ID Cards', scope: 'class' },
  { key: 'result_cards', label: 'Session / Class / Section / Result Cards', category: 'Result Cards', scope: 'class' },
  { key: 'daily_diaries', label: 'Session / Class / Section / Daily Diaries', category: 'Daily Diaries', scope: 'class' },
  { key: 'slc', label: 'Session / Class / Section / Leaving Certificates', category: 'Leaving Certificates', scope: 'class' },
  { key: 'class_reports', label: 'Session / Class / Section / Class Reports', category: 'Class Reports', scope: 'class' },
  { key: 'admissions', label: 'Session / Class / Section / Admissions', category: 'Admissions', scope: 'class' },
  { key: 'credentials', label: 'Session / Class / Section / Credentials', category: 'Credentials', scope: 'class' },
  { key: 'timetables', label: 'Session / Class / Section / Timetables', category: 'Timetables', scope: 'class' },
  { key: 'attendance_reports', label: 'Session / School Reports / Attendance Reports', category: 'Attendance Reports', scope: 'school' },
  { key: 'executive_reports', label: 'Session / School Reports / Executive Reports', category: 'Executive Reports', scope: 'school' },
  { key: 'fee_reports', label: 'Session / School Reports / Fee Reports', category: 'Fee Reports', scope: 'school' },
  { key: 'audit_logs', label: 'Session / School Reports / Audit Logs', category: 'Audit Logs', scope: 'school' },
  { key: 'exports', label: 'Session / School Reports / Exports', category: 'Exports', scope: 'school' },
  { key: 'staff_cards', label: 'Session / Staff Records / ID Cards', category: 'ID Cards', scope: 'staff' },
  { key: 'hiring_forms', label: 'Session / Staff Records / Hiring Forms', category: 'Hiring Forms', scope: 'staff' },
  { key: 'staff_reports', label: 'Session / Staff Records / Staff Reports', category: 'Staff Reports', scope: 'staff' },
  { key: 'salary_slips', label: 'Session / Staff Records / Salary Slips', category: 'Salary Slips', scope: 'staff' },
  { key: 'staff_resign', label: 'Session / Staff Records / Resignation Certificates', category: 'Resignation Certificates', scope: 'staff' },
  { key: 'announcements', label: 'Announcements & Policies', category: 'Announcements & Policies', scope: 'system' },
  { key: 'diary_backups', label: 'Diary Backups / {Session}', category: 'Diary Backups', scope: 'system' },
  { key: 'backups', label: 'Database Backups (Private)', category: 'Database Backups', scope: 'system' }
];
