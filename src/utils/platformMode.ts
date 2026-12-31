import type { UserRole } from '../types';

export interface SpsDesktopBridge {
  isDesktop: true;
  platform: string;
  getSettingsStatus: () => Promise<{
    smtpConfigured: boolean;
    smtpEmail?: string;
    superAdminEmail?: string;
    driveConfigured: boolean;
    driveRootFolderId?: string;
    queueStats?: { count: number; oldestCreatedAt: string | null; retentionDays: number; expiredCount: number };
  }>;
  saveSmtpConfig: (config: {
    email: string;
    appPassword?: string;
    displayName?: string;
    superAdminEmail?: string;
  }) => Promise<{ ok: boolean; message: string }>;
  testSmtp: (toEmail: string) => Promise<{ ok: boolean; message: string }>;
  sendEmail: (payload: {
    to: string | string[];
    subject: string;
    html: string;
    text?: string;
    attachment?: { filename: string; base64: string; contentType?: string };
  }) => Promise<{ ok: boolean; messageId?: string; message?: string }>;
  saveDriveServiceAccount: (jsonText: string, rootFolderId?: string) => Promise<{ ok: boolean; message: string }>;
  uploadPdfToDrive: (payload: {
    fileName: string;
    base64: string;
    folderSegments: string[];
    makeLinkReadable?: boolean;
    mimeType?: string;
  }) => Promise<{ ok: boolean; fileId?: string; viewUrl?: string; downloadUrl?: string; folderPath?: string; message?: string }>;
  uploadUrlToDrive?: (payload: {
    fileName: string;
    sourceUrl: string;
    folderSegments: string[];
    makeLinkReadable?: boolean;
    mimeType?: string;
  }) => Promise<{ ok: boolean; fileId?: string; viewUrl?: string; downloadUrl?: string; folderPath?: string; message?: string }>;
  queueList?: () => Promise<any[]>;
  queueEnqueue?: (item: any) => Promise<any>;
  queueRemove?: (id: string) => Promise<{ ok: boolean; remaining: number }>;
  queueMarkError?: (id: string, error: string) => Promise<{ ok: boolean }>;
  queueStats?: () => Promise<{ count: number; oldestCreatedAt: string | null; retentionDays: number; expiredCount: number }>;
  getScheduleConfig?: () => Promise<{
    enabled: boolean;
    time: string;
    timezone: string;
    includeClassTeacherReports: boolean;
    lastSentDate: string;
    backupEnabled?: boolean;
    backupTime?: string;
    lastBackupDate?: string;
    currentKarachi?: { date: string; hhmm: string; timezone: string };
  }>;
  saveScheduleConfig?: (cfg: {
    enabled?: boolean;
    time?: string;
    includeClassTeacherReports?: boolean;
    backupEnabled?: boolean;
    backupTime?: string;
  }) => Promise<{ ok: boolean; schedule?: any; message: string }>;
  markScheduleSent?: (dateStr: string) => Promise<{ ok: boolean; lastSentDate?: string }>;
  markBackupDone?: (dateStr: string) => Promise<{ ok: boolean; lastBackupDate?: string }>;
  getAutoStartConfig?: () => Promise<{ openAtLogin: boolean; minimizeToTray: boolean }>;
  setAutoStartConfig?: (cfg: { openAtLogin?: boolean; minimizeToTray?: boolean }) => Promise<{ ok: boolean; message: string; openAtLogin?: boolean; minimizeToTray?: boolean }>;
  onDailyReportDue?: (
    cb: (payload: {
      date: string;
      time: string;
      scheduledTime: string;
      timezone: string;
      includeClassTeacherReports: boolean;
    }) => void
  ) => () => void;
  onNightlyBackupDue?: (cb: (payload: { date: string; time: string; timezone: string }) => void) => () => void;
  onTrayManualAction?: (cb: (action: 'daily_report' | 'nightly_backup') => void) => () => void;
}

declare global {
  interface Window {
    spsDesktop?: SpsDesktopBridge;
  }
}

export function isDesktopApp(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.spsDesktop?.isDesktop);
}

export function isExecutiveRole(role?: UserRole | string): boolean {
  return role === 'admin' || role === 'principal' || role === 'super_admin';
}

export function isHeavyAdminUnlocked(role?: UserRole | string): boolean {
  if (!isExecutiveRole(role)) return false;
  if (isDesktopApp()) return true;
  return import.meta.env.VITE_ALLOW_WEB_ADMIN_TOOLS !== 'false';
}

export function isReadOnlyExecutiveWebMode(role?: UserRole | string): boolean {
  return isExecutiveRole(role) && !isHeavyAdminUnlocked(role);
}

export function getPlatformLabel(): 'Desktop Engine' | 'Web Portal' {
  return isDesktopApp() ? 'Desktop Engine' : 'Web Portal';
}
