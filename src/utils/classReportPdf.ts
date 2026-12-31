import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { AttendanceRecord, ClassItem, FeeVoucher, School, Section, Student, Teacher } from '../types';

export interface ClassTeacherReportInput {
  school: School | null;
  sessionName: string;
  reportDate: string;
  classItem: ClassItem;
  section?: Section | null;
  inchargeTeacher?: Teacher | null;
  students: Student[];
  attendance: AttendanceRecord[];
  vouchers: FeeVoucher[];
}

export interface GeneratedClassReportPdf {
  fileName: string;
  base64: string;
  summaryText: string;
  stats: {
    totalStudents: number;
    boys: number;
    girls: number;
    present: number;
    late: number;
    absent: number;
    leave: number;
    attendancePct: number;
    pendingFees: number;
  };
}

export function generateClassTeacherReportPdf(input: ClassTeacherReportInput): GeneratedClassReportPdf {
  const { school, sessionName, reportDate, classItem, section, inchargeTeacher, students, attendance, vouchers } = input;
  const schoolName = school?.name || 'Supreme Public School';

  const classStudents = students.filter(
    (s) =>
      (!s.status || s.status === 'active') &&
      s.classId === classItem.id &&
      (!section || s.sectionId === section.id)
  );
  const classStudentIds = new Set(classStudents.map((s) => s.id));
  const dayAtt = attendance.filter((a) => a.date === reportDate && classStudentIds.has(a.studentId));
  const attMap = new Map(dayAtt.map((a) => [a.studentId, a.status]));

  const present = dayAtt.filter((a) => a.status === 'present').length;
  const late = dayAtt.filter((a) => a.status === 'late').length;
  const absent = dayAtt.filter((a) => a.status === 'absent').length;
  const leave = dayAtt.filter((a) => a.status === 'leave').length;
  const markedTotal = dayAtt.length;
  const attendancePct = markedTotal > 0 ? Math.round(((present + late) / markedTotal) * 1000) / 10 : 0;

  const boys = classStudents.filter((s) => String(s.gender || '').toLowerCase() === 'male').length;
  const girls = classStudents.filter((s) => String(s.gender || '').toLowerCase() === 'female').length;

  const pendingByStudent = new Map<string, number>();
  let pendingFees = 0;
  vouchers.forEach((v) => {
    if (classStudentIds.has(v.studentId)) {
      const due = Number(v.dueAmount) || 0;
      pendingFees += due;
      pendingByStudent.set(v.studentId, (pendingByStudent.get(v.studentId) || 0) + due);
    }
  });

  const sectionLabel = section?.name || 'All Sections';
  const teacherName = inchargeTeacher?.fullName || 'Assigned Class Incharge';

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(schoolName, 14, 11);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`Class Incharge Daily Report  |  ${classItem.name} — ${sectionLabel}  |  Session ${sessionName}`, 14, 18);
  doc.text(`Incharge: ${teacherName}   |   Report Date: ${reportDate}`, 14, 24);

  autoTable(doc, {
    startY: 34,
    head: [['Active Students', 'Boys / Girls', 'Present', 'Late', 'Absent', 'Leave', 'Attendance %', 'Pending Fees']],
    body: [[
      String(classStudents.length),
      `${boys} / ${girls}`,
      String(present),
      String(late),
      String(absent),
      String(leave),
      `${attendancePct}%`,
      `Rs ${pendingFees.toLocaleString()}`
    ]],
    theme: 'grid',
    headStyles: { fillColor: [5, 150, 105], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 9, fontStyle: 'bold', halign: 'center' }
  });

  const rosterRows = classStudents
    .slice()
    .sort((a, b) => String(a.rollNumber || '').localeCompare(String(b.rollNumber || ''), undefined, { numeric: true }))
    .map((s, idx) => {
      const attStatus = attMap.get(s.id) || 'not marked';
      const due = pendingByStudent.get(s.id) || 0;
      return [
        String(idx + 1),
        s.rollNumber || '—',
        `${s.firstName} ${s.lastName}`.trim(),
        s.fatherName || s.guardian?.name || '—',
        attStatus.toUpperCase(),
        due > 0 ? `Rs ${due.toLocaleString()}` : 'Clear'
      ];
    });

  const startY = (doc as any).lastAutoTable?.finalY ? (doc as any).lastAutoTable.finalY + 8 : 56;
  autoTable(doc, {
    startY,
    head: [['#', 'Roll', 'Student Name', 'Father / Guardian', 'Today Status', 'Fee Due']],
    body: rosterRows.length > 0 ? rosterRows : [['1', '—', 'No active students enrolled', '—', '—', '—']],
    theme: 'striped',
    headStyles: { fillColor: [30, 64, 175], textColor: 255, fontSize: 8.5 },
    bodyStyles: { fontSize: 8 }
  });

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Prepared for Class Incharge (${teacherName}) · ${schoolName} · ${reportDate}`, 14, 288);

  const dataUri = doc.output('datauristring');
  const base64 = dataUri.includes(',') ? dataUri.split(',')[1] : dataUri;
  const safeClass = classItem.name.replace(/[^a-zA-Z0-9_-]+/g, '_');
  const safeSection = sectionLabel.replace(/[^a-zA-Z0-9_-]+/g, '_');
  const fileName = `CLASS_REPORT_${safeClass}_${safeSection}_${reportDate}.pdf`;

  const summaryText =
    `Assalam-o-Alaikum ${teacherName},\n\n` +
    `Here is your daily class report for ${classItem.name} (${sectionLabel}) — ${reportDate}:\n` +
    `• Active Students: ${classStudents.length} (Boys: ${boys}, Girls: ${girls})\n` +
    `• Attendance: ${attendancePct}% (Present: ${present}, Late: ${late}, Absent: ${absent}, Leave: ${leave})\n` +
    `• Total Pending Fees in Class: Rs ${pendingFees.toLocaleString()}\n\n` +
    `Full roster PDF is attached and archived to Google Drive.`;

  return {
    fileName,
    base64,
    summaryText,
    stats: {
      totalStudents: classStudents.length,
      boys,
      girls,
      present,
      late,
      absent,
      leave,
      attendancePct,
      pendingFees
    }
  };
}
