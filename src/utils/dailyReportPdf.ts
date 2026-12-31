import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { AttendanceRecord, ClassItem, FeeVoucher, School, Student, AdmissionApplication } from '../types';

export interface DailyExecutiveReportData {
  school: School | null;
  reportDate: string;
  students: Student[];
  classes: ClassItem[];
  attendance: AttendanceRecord[];
  vouchers: FeeVoucher[];
  admissions: AdmissionApplication[];
}

export interface GeneratedReportPdf {
  fileName: string;
  base64: string;
  summaryText: string;
  stats: {
    activeStudents: number;
    present: number;
    absent: number;
    late: number;
    leave: number;
    attendancePct: number;
    boys: number;
    girls: number;
    feeCollected: number;
    feePending: number;
    feePct: number;
    pendingAdmissions: number;
  };
}

export function generateDailyAttendanceRatioPdf(data: DailyExecutiveReportData): GeneratedReportPdf {
  const { school, reportDate, students, classes, attendance, vouchers, admissions } = data;
  const active = students.filter((s) => !s.status || s.status === 'active');
  const todayAtt = attendance.filter((a) => a.date === reportDate);

  const present = todayAtt.filter((a) => a.status === 'present').length;
  const absent = todayAtt.filter((a) => a.status === 'absent').length;
  const late = todayAtt.filter((a) => a.status === 'late').length;
  const leave = todayAtt.filter((a) => a.status === 'leave').length;
  const markedTotal = todayAtt.length;
  const attendancePct = markedTotal > 0 ? Math.round(((present + late) / markedTotal) * 1000) / 10 : 0;

  const boys = active.filter((s) => String(s.gender || '').toLowerCase() === 'male').length;
  const girls = active.filter((s) => String(s.gender || '').toLowerCase() === 'female').length;

  const feeCollected = vouchers.reduce((s, v) => s + (Number(v.paidAmount) || 0), 0);
  const feePending = vouchers.reduce((s, v) => s + (Number(v.dueAmount) || 0), 0);
  const feeTotal = feeCollected + feePending;
  const feePct = feeTotal > 0 ? Math.round((feeCollected / feeTotal) * 1000) / 10 : 0;

  const pendingAdmissions = admissions.filter((a) => a.status === 'pending' || a.status === 'under_review').length;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const schoolName = school?.name || 'Supreme Public School';

  // Header
  doc.setFillColor(6, 78, 59);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(17);
  doc.setFont('helvetica', 'bold');
  doc.text(schoolName, 14, 12);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`Daily Executive Attendance & Student Ratio Report  |  Date: ${reportDate}`, 14, 19);
  doc.text(school?.website || 'www.supremepublicschool.online', 14, 24);

  // KPI Overview Table
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('1. Daily Attendance & School Ratio Summary', 14, 38);

  autoTable(doc, {
    startY: 42,
    head: [['Metric', 'Value', 'Ratio / Status']],
    body: [
      ['Total Active Students', String(active.length), `Boys: ${boys}  |  Girls: ${girls}`],
      ['Marked Present', String(present), `${markedTotal > 0 ? Math.round((present / markedTotal) * 100) : 0}% of marked`],
      ['Marked Late', String(late), `${markedTotal > 0 ? Math.round((late / markedTotal) * 100) : 0}% of marked`],
      ['Marked Absent', String(absent), `${markedTotal > 0 ? Math.round((absent / markedTotal) * 100) : 0}% of marked`],
      ['On Approved Leave', String(leave), `${markedTotal > 0 ? Math.round((leave / markedTotal) * 100) : 0}% of marked`],
      ['Overall Attendance Rate', `${attendancePct}%`, `${markedTotal} / ${active.length} students marked today`],
      ['Fee Collection Summary', `Rs ${feeCollected.toLocaleString()}`, `${feePct}% collected (Rs ${feePending.toLocaleString()} due)`],
      ['Pending Admissions', String(pendingAdmissions), 'Awaiting Principal / Admin review']
    ],
    theme: 'grid',
    headStyles: { fillColor: [5, 150, 105], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 9 }
  });

  // Class-wise Strength & Attendance Breakdown
  const afterSummaryY = (doc as any).lastAutoTable?.finalY ? (doc as any).lastAutoTable.finalY + 10 : 122;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('2. Class-Wise Student Strength & Daily Ratio', 14, afterSummaryY);

  const classRows = classes.map((c) => {
    const classStu = active.filter((s) => s.classId === c.id);
    const cBoys = classStu.filter((s) => String(s.gender || '').toLowerCase() === 'male').length;
    const cGirls = classStu.filter((s) => String(s.gender || '').toLowerCase() === 'female').length;
    const cAtt = todayAtt.filter((a) => a.classId === c.id);
    const cPres = cAtt.filter((a) => a.status === 'present' || a.status === 'late').length;
    const cPct = cAtt.length > 0 ? `${Math.round((cPres / cAtt.length) * 100)}%` : '—';
    const share = active.length > 0 ? `${Math.round((classStu.length / active.length) * 100)}%` : '0%';
    return [c.name, String(classStu.length), `${cBoys} / ${cGirls}`, share, `${cPres}/${cAtt.length} (${cPct})`];
  });

  autoTable(doc, {
    startY: afterSummaryY + 4,
    head: [['Class', 'Students', 'Boys / Girls', 'School Share', 'Present Today']],
    body: classRows.length > 0 ? classRows : [['No classes configured', '0', '0 / 0', '0%', '—']],
    theme: 'striped',
    headStyles: { fillColor: [30, 64, 175], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 9 }
  });

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Generated automatically for Super Admin by ${schoolName} Desktop Engine on ${new Date().toLocaleString()}.`,
    14,
    288
  );

  const dataUri = doc.output('datauristring');
  const base64 = dataUri.includes(',') ? dataUri.split(',')[1] : dataUri;
  const fileName = `DAILY_ATTENDANCE_RATIO_${reportDate}.pdf`;

  const summaryText =
    `${schoolName} — Daily Report (${reportDate})\n` +
    `Active Students: ${active.length} (Boys: ${boys}, Girls: ${girls})\n` +
    `Today Attendance: ${attendancePct}% (Present: ${present}, Late: ${late}, Absent: ${absent}, Leave: ${leave})\n` +
    `Fee Collection: Rs ${feeCollected.toLocaleString()} (${feePct}%)\n` +
    `Pending Admissions: ${pendingAdmissions}`;

  return {
    fileName,
    base64,
    summaryText,
    stats: {
      activeStudents: active.length,
      present,
      absent,
      late,
      leave,
      attendancePct,
      boys,
      girls,
      feeCollected,
      feePending,
      feePct,
      pendingAdmissions
    }
  };
}
