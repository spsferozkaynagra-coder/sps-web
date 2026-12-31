import { api } from './api';
import { cloudCenterService } from './cloudCenterService';
import { generateDailyAttendanceRatioPdf } from '../utils/dailyReportPdf';
import { generateClassTeacherReportPdf } from '../utils/classReportPdf';
import { buildDriveFolderSegments, normalizeSessionLabel } from '../utils/driveFolderPath';
import type { School } from '../types';

export function getKarachiTodayDate(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Karachi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

export async function dispatchDailySuperAdminReport(params: {
  school: School | null;
  superAdminEmail: string;
  reportDate?: string;
  uploadedBy?: string;
}) {
  const reportDate = params.reportDate || getKarachiTodayDate();
  const [sessions, students, classes, attendance, vouchers, admissions] = await Promise.all([
    api.getAcademicSessions().catch(() => []),
    api.getStudents().catch(() => []),
    api.getClasses().catch(() => []),
    api.getAttendance({ date: reportDate }).catch(() => []),
    api.getFeeVouchers().catch(() => []),
    api.getAdmissions().catch(() => [])
  ]);
  const activeSession = sessions.find((s) => s.isCurrent)?.name || '2026-2027';
  const sessionName = normalizeSessionLabel(activeSession);

  const pdf = generateDailyAttendanceRatioPdf({
    school: params.school,
    reportDate,
    students,
    classes,
    attendance,
    vouchers,
    admissions
  });

  const folderSegments = buildDriveFolderSegments({
    session: sessionName,
    category: 'Attendance Reports',
    scope: 'school'
  });

  const res = await cloudCenterService.syncArtifact({
    category: 'attendance_report',
    title: `Daily Attendance & Ratio Report (${reportDate})`,
    fileName: pdf.fileName,
    sessionName,
    folderSegments,
    pdfBase64: pdf.base64,
    visibility: 'admin',
    uploadedBy: params.uploadedBy || 'Auto Scheduler (PKT)',
    notifyEmail: params.superAdminEmail.trim(),
    recipientName: 'Super Admin',
    recipientRole: 'super_admin',
    emailSubject: `[Super Admin] Daily Attendance & Ratio Report — ${reportDate}`,
    emailBody: pdf.summaryText,
    metadata: { ...pdf.stats, reportDate, timezone: 'Asia/Karachi' }
  });

  return { res, reportDate, sessionName, stats: pdf.stats };
}

export async function dispatchClassTeacherReports(params: {
  school: School | null;
  reportDate?: string;
  classIdFilter?: string;
  uploadedBy?: string;
}) {
  const reportDate = params.reportDate || getKarachiTodayDate();
  const [sessions, students, classes, sections, teachers, attendance, vouchers] = await Promise.all([
    api.getAcademicSessions().catch(() => []),
    api.getStudents().catch(() => []),
    api.getClasses().catch(() => []),
    api.getSections().catch(() => []),
    api.getTeachers().catch(() => []),
    api.getAttendance({ date: reportDate }).catch(() => []),
    api.getFeeVouchers().catch(() => [])
  ]);

  const activeSession = sessions.find((s) => s.isCurrent)?.name || '2026-2027';
  const sessionName = normalizeSessionLabel(activeSession);
  const targetClasses = params.classIdFilter
    ? classes.filter((c) => c.id === params.classIdFilter)
    : classes;

  let dispatched = 0;
  let skippedNoTeacher = 0;
  let sentCount = 0;
  let queuedCount = 0;

  for (const cls of targetClasses) {
    const classSections = sections.filter((s) => s.classId === cls.id);
    const loopSections = classSections.length > 0 ? classSections : [null];

    for (const sec of loopSections) {
      const secTeacherId = (sec as any)?.classTeacherId || cls.classTeacherId;
      const incharge = teachers.find((t) => t.id === secTeacherId) || null;
      if (!incharge?.email || !incharge.email.includes('@')) {
        skippedNoTeacher += 1;
        continue;
      }

      const pdf = generateClassTeacherReportPdf({
        school: params.school,
        sessionName,
        reportDate,
        classItem: cls,
        section: sec,
        inchargeTeacher: incharge,
        students,
        attendance,
        vouchers
      });

      const folderSegments = buildDriveFolderSegments({
        session: sessionName,
        className: cls.name,
        sectionName: sec?.name || 'All Sections',
        category: 'Class Reports',
        scope: 'class'
      });

      const res = await cloudCenterService.syncArtifact({
        category: 'class_report',
        title: `Class Report — ${cls.name}${sec?.name ? ` (${sec.name})` : ''} · ${reportDate}`,
        fileName: pdf.fileName,
        classId: cls.id,
        sessionName,
        className: cls.name,
        sectionName: sec?.name || 'All Sections',
        folderSegments,
        pdfBase64: pdf.base64,
        visibility: 'staff',
        uploadedBy: params.uploadedBy || 'Auto Scheduler (PKT)',
        notifyEmail: incharge.email.trim(),
        recipientName: incharge.fullName,
        recipientRole: 'teacher',
        emailSubject: `[Class Incharge Report] ${cls.name}${sec?.name ? ` (${sec.name})` : ''} — ${reportDate}`,
        emailBody: pdf.summaryText,
        metadata: { ...pdf.stats, reportDate, inchargeName: incharge.fullName }
      });

      dispatched += 1;
      if (res.emailStatus === 'sent') sentCount += 1;
      else if (res.emailStatus === 'queued') queuedCount += 1;
    }
  }

  return { dispatched, sentCount, queuedCount, skippedNoTeacher, reportDate, sessionName };
}
