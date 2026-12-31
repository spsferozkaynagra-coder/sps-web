import React, { useState, useEffect } from 'react';
import {
  SchoolStats,
  Student,
  FeeVoucher,
  ClassItem,
  Section,
  Subject,
  AttendanceRecord,
  AdmissionApplication,
  Examination,
  ExamMark,
  TeacherAttendanceRecord,
  Teacher,
  Staff
} from '../../types';
import { api } from '../../services/api';
import {
  TrendingUp,
  DollarSign,
  Users,
  CalendarCheck,
  Award,
  Building2,
  Briefcase,
  FileSpreadsheet,
  Printer,
  RefreshCw,
  Sparkles,
  Download,
  CheckCircle2,
  Sliders,
  ShieldCheck
} from 'lucide-react';

// Modular Report Components
import { ExecutiveOverviewReport } from '../reports/ExecutiveOverviewReport';
import { FeeReport } from '../reports/FeeReport';
import { RevenueReport } from '../reports/RevenueReport';
import { FeeAgeingReport } from '../reports/FeeAgeingReport';
import { StudentReport } from '../reports/StudentReport';
import { AttendanceReport } from '../reports/AttendanceReport';
import { StaffAttendanceReport } from '../reports/StaffAttendanceReport';
import { AcademicReport } from '../reports/AcademicReport';
import { ClassReport } from '../reports/ClassReport';
import { AdmissionReport } from '../reports/AdmissionReport';
import { FacultyWorkloadReport } from '../reports/FacultyWorkloadReport';
import { FacultyDemographicsReport } from '../reports/FacultyDemographicsReport';
import { CustomReportBuilder } from '../reports/CustomReportBuilder';
import { PrintableReportModal } from '../reports/PrintableReportModal';

export const ReportsAnalyticsModule: React.FC = () => {
  const [stats, setStats] = useState<SchoolStats | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [vouchers, setVouchers] = useState<FeeVoucher[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [admissions, setAdmissions] = useState<AdmissionApplication[]>([]);
  const [exams, setExams] = useState<Examination[]>([]);
  const [examMarks, setExamMarks] = useState<ExamMark[]>([]);
  const [staffAttendance, setStaffAttendance] = useState<TeacherAttendanceRecord[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('overview');

  // Sub-tabs for Financial Module
  const [financialSubTab, setFinancialSubTab] = useState<'vouchers' | 'revenue' | 'ageing'>('vouchers');

  // Sub-tabs for Attendance Module
  const [attendanceSubTab, setAttendanceSubTab] = useState<'students' | 'faculty'>('students');

  // Sub-tabs for Faculty & Staff Module
  const [facultySubTab, setFacultySubTab] = useState<'demographics' | 'workload'>('demographics');

  // Printable Report Modal State
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [printModalTitle, setPrintModalTitle] = useState('Official Executive Analytical Report');
  const [printModalData, setPrintModalData] = useState<any[]>([]);
  const [printModalCols, setPrintModalCols] = useState<{ key: string; label: string }[]>([]);

  const loadAllData = async () => {
    try {
      setRefreshing(true);
      const [
        st,
        stds,
        vchs,
        cls,
        secs,
        subs,
        att,
        adm,
        exms,
        exmMarks,
        stfAtt,
        tchs,
        stf
      ] = await Promise.all([
        api.getStats().catch(() => null),
        api.getStudents().catch(() => []),
        api.getFeeVouchers().catch(() => []),
        api.getClasses().catch(() => []),
        api.getSections().catch(() => []),
        api.getSubjects().catch(() => []),
        api.getAttendance({}).catch(() => []),
        api.getAdmissions().catch(() => []),
        api.getExaminations().catch(() => []),
        api.getExamMarks({}).catch(() => []),
        api.getTeacherAttendance().catch(() => []),
        api.getTeachers().catch(() => []),
        api.getStaff().catch(() => [])
      ]);

      setStats(st);
      setStudents(stds);
      setVouchers(vchs);
      setClasses(cls);
      setSections(secs);
      setSubjects(subs);
      setAttendance(att);
      setAdmissions(adm);
      setExams(exms);
      setExamMarks(exmMarks);
      setStaffAttendance(stfAtt);
      setTeachers(tchs);
      setStaff(stf);
    } catch (err) {
      console.error('Error loading report analytics data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const openPrintModalHandler = (title: string, data: any[], columns: { key: string; label: string }[]) => {
    setPrintModalTitle(title);
    setPrintModalData(data);
    setPrintModalCols(columns);
    setPrintModalOpen(true);
  };

  const handlePrintActiveTab = () => {
    switch (activeTab) {
      case 'overview': {
        const summaryData = classes.map(c => {
          const classStudents = students.filter(s => s.classId === c.id);
          const classVouchers = vouchers.filter(v => v.classId === c.id);
          const billed = classVouchers.reduce((s, v) => s + (v.totalAmount || 0), 0);
          const collected = classVouchers.reduce((s, v) => s + (v.paidAmount || 0), 0);
          const due = classVouchers.reduce((s, v) => s + (v.dueAmount || 0), 0);
          const recoveryRate = billed > 0 ? `${Math.round((collected / billed) * 100)}%` : '100%';

          return {
            className: c.name,
            studentsCount: classStudents.length,
            capacity: c.capacity || 40,
            billedAmount: `PKR ${billed.toLocaleString()}`,
            collectedAmount: `PKR ${collected.toLocaleString()}`,
            dueAmount: `PKR ${due.toLocaleString()}`,
            recoveryRate
          };
        });

        const columns = [
          { key: 'className', label: 'Class / Grade' },
          { key: 'studentsCount', label: 'Enrolled Strength' },
          { key: 'capacity', label: 'Max Capacity' },
          { key: 'billedAmount', label: 'Fee Invoiced' },
          { key: 'collectedAmount', label: 'Fee Collected' },
          { key: 'dueAmount', label: 'Outstanding' },
          { key: 'recoveryRate', label: 'Recovery Rate' },
        ];

        openPrintModalHandler('Comprehensive Academic & Financial Institutional Overview', summaryData, columns);
        break;
      }

      case 'financial': {
        if (financialSubTab === 'ageing') {
          const dueVouchers = vouchers.filter(v => (v.dueAmount || 0) > 0);
          const ageingData = dueVouchers.map(v => {
            const student = students.find(s => s.id === v.studentId);
            const cls = classes.find(c => c.id === v.classId)?.name || v.classId || '-';
            return {
              voucherNumber: v.voucherNumber || v.id.slice(0, 8),
              studentName: v.studentName || student?.fullName || '-',
              rollNumber: student?.rollNumber || student?.studentCode || '-',
              className: cls,
              fatherName: student?.fatherName || '-',
              contactPhone: student?.contactNumber || student?.fatherPhone || '-',
              billingMonth: v.billingMonth || '-',
              dueAmount: `PKR ${(v.dueAmount || 0).toLocaleString()}`,
              status: (v.status || 'due').toUpperCase()
            };
          });

          const columns = [
            { key: 'voucherNumber', label: 'Voucher #' },
            { key: 'studentName', label: 'Student Name' },
            { key: 'rollNumber', label: 'Roll No' },
            { key: 'className', label: 'Class' },
            { key: 'fatherName', label: 'Father Name' },
            { key: 'contactPhone', label: 'Phone' },
            { key: 'billingMonth', label: 'Month' },
            { key: 'dueAmount', label: 'Due Outstanding' },
            { key: 'status', label: 'Status' },
          ];

          openPrintModalHandler('Fee Ageing & Outstanding Defaulters Ledger', ageingData, columns);
        } else if (financialSubTab === 'revenue') {
          // Monthly Revenue breakdown
          const monthsMap: Record<string, { billed: number; collected: number; due: number; count: number }> = {};
          vouchers.forEach(v => {
            const m = v.billingMonth || 'Unassigned';
            if (!monthsMap[m]) monthsMap[m] = { billed: 0, collected: 0, due: 0, count: 0 };
            monthsMap[m].billed += (v.totalAmount || 0);
            monthsMap[m].collected += (v.paidAmount || 0);
            monthsMap[m].due += (v.dueAmount || 0);
            monthsMap[m].count++;
          });

          const revenueData = Object.entries(monthsMap).map(([month, val]) => ({
            month,
            vouchersCount: val.count,
            billed: `PKR ${val.billed.toLocaleString()}`,
            collected: `PKR ${val.collected.toLocaleString()}`,
            due: `PKR ${val.due.toLocaleString()}`,
            recoveryRate: val.billed > 0 ? `${Math.round((val.collected / val.billed) * 100)}%` : '100%'
          }));

          const columns = [
            { key: 'month', label: 'Billing Period / Month' },
            { key: 'vouchersCount', label: 'Total Invoices' },
            { key: 'billed', label: 'Total Invoiced Amount' },
            { key: 'collected', label: 'Total Realized Collections' },
            { key: 'due', label: 'Uncollected Outstanding' },
            { key: 'recoveryRate', label: 'Realization %' },
          ];

          openPrintModalHandler('Monthly Revenue Inflow & Fee Realization Dossier', revenueData, columns);
        } else {
          // All Fee Vouchers
          const voucherData = vouchers.map(v => {
            const cls = classes.find(c => c.id === v.classId)?.name || v.classId || '-';
            return {
              voucherNumber: v.voucherNumber || v.id.slice(0, 8),
              studentName: v.studentName || '-',
              className: cls,
              billingMonth: v.billingMonth || '-',
              totalAmount: `PKR ${(v.totalAmount || 0).toLocaleString()}`,
              paidAmount: `PKR ${(v.paidAmount || 0).toLocaleString()}`,
              dueAmount: `PKR ${(v.dueAmount || 0).toLocaleString()}`,
              dueDate: v.dueDate || '-',
              status: (v.status || 'due').toUpperCase()
            };
          });

          const columns = [
            { key: 'voucherNumber', label: 'Voucher #' },
            { key: 'studentName', label: 'Student Full Name' },
            { key: 'className', label: 'Class / Grade' },
            { key: 'billingMonth', label: 'Billing Month' },
            { key: 'totalAmount', label: 'Invoiced' },
            { key: 'paidAmount', label: 'Paid Amount' },
            { key: 'dueAmount', label: 'Due Balance' },
            { key: 'dueDate', label: 'Due Date' },
            { key: 'status', label: 'Status' },
          ];

          openPrintModalHandler('Institutional Fee Vouchers & Collection Ledger', voucherData, columns);
        }
        break;
      }

      case 'students': {
        const studentData = students.map((s, idx) => {
          const cls = classes.find(c => c.id === s.classId)?.name || s.classId || '-';
          const sec = sections.find(sc => sc.id === s.sectionId)?.name || '-';
          return {
            sr: idx + 1,
            roll: s.rollNumber || s.studentCode || '-',
            code: s.studentCode || s.id.slice(0, 6),
            name: s.fullName || `${s.firstName || ''} ${s.lastName || ''}`,
            father: s.fatherName || '-',
            classSec: `${cls} (${sec})`,
            gender: s.gender ? s.gender.toUpperCase() : '-',
            bloodGroup: s.bloodGroup || '-',
            phone: s.contactNumber || s.fatherPhone || '-',
            status: s.status ? s.status.toUpperCase() : 'ACTIVE'
          };
        });

        const columns = [
          { key: 'sr', label: 'Sr' },
          { key: 'roll', label: 'Roll #' },
          { key: 'code', label: 'Reg ID' },
          { key: 'name', label: 'Student Full Name' },
          { key: 'father', label: 'Father Name' },
          { key: 'classSec', label: 'Class & Section' },
          { key: 'gender', label: 'Gender' },
          { key: 'bloodGroup', label: 'Blood' },
          { key: 'phone', label: 'Guardian Phone' },
          { key: 'status', label: 'Status' },
        ];

        openPrintModalHandler('Student Demographic & Academic Enrollment Roster', studentData, columns);
        break;
      }

      case 'attendance': {
        if (attendanceSubTab === 'faculty') {
          const staffMap: Record<string, { present: number; absent: number; late: number; leave: number; total: number }> = {};
          staffAttendance.forEach(a => {
            if (!staffMap[a.teacherId]) {
              staffMap[a.teacherId] = { present: 0, absent: 0, late: 0, leave: 0, total: 0 };
            }
            staffMap[a.teacherId].total++;
            if (a.status === 'present') staffMap[a.teacherId].present++;
            else if (a.status === 'absent') staffMap[a.teacherId].absent++;
            else if (a.status === 'late') staffMap[a.teacherId].late++;
            else if (a.status === 'leave') staffMap[a.teacherId].leave++;
          });

          const facultyData = teachers.map((t, idx) => {
            const record = staffMap[t.id] || { present: 0, absent: 0, late: 0, leave: 0, total: 0 };
            const rate = record.total > 0
              ? `${Math.round(((record.present + record.late) / record.total) * 100)}%`
              : '100%';

            return {
              sr: idx + 1,
              name: t.fullName || `${t.firstName || ''} ${t.lastName || ''}`,
              designation: t.designation || 'Faculty Teacher',
              department: t.department || 'Academics',
              present: record.present,
              absent: record.absent,
              leave: record.leave,
              total: record.total,
              rate,
              phone: t.phone || '-'
            };
          });

          const columns = [
            { key: 'sr', label: 'Sr' },
            { key: 'name', label: 'Faculty Name' },
            { key: 'designation', label: 'Designation' },
            { key: 'department', label: 'Department' },
            { key: 'present', label: 'Present' },
            { key: 'absent', label: 'Absent' },
            { key: 'leave', label: 'Leave' },
            { key: 'total', label: 'Recorded Days' },
            { key: 'rate', label: 'Punctuality %' },
            { key: 'phone', label: 'Phone' },
          ];

          openPrintModalHandler('Faculty & Staff Attendance Punctuality Dossier', facultyData, columns);
        } else {
          // Student Attendance Ranking Dossier
          const attMap: Record<string, { present: number; absent: number; late: number; leave: number; total: number }> = {};
          students.forEach(s => {
            attMap[s.id] = { present: 0, absent: 0, late: 0, leave: 0, total: 0 };
          });

          attendance.forEach(a => {
            if (attMap[a.studentId]) {
              attMap[a.studentId].total++;
              if (a.status === 'present') attMap[a.studentId].present++;
              else if (a.status === 'absent') attMap[a.studentId].absent++;
              else if (a.status === 'late') attMap[a.studentId].late++;
              else if (a.status === 'leave') attMap[a.studentId].leave++;
            }
          });

          const attendanceList = students.map(s => {
            const rec = attMap[s.id] || { present: 0, absent: 0, late: 0, leave: 0, total: 0 };
            const numRate = rec.total > 0 ? Math.round(((rec.present + rec.late) / rec.total) * 100) : 0;
            const cls = classes.find(c => c.id === s.classId)?.name || s.classId || '-';
            const sec = sections.find(sc => sc.id === s.sectionId)?.name || '-';

            return {
              id: s.id,
              name: s.fullName || `${s.firstName || ''} ${s.lastName || ''}`,
              roll: s.rollNumber || s.studentCode || '-',
              classSec: `${cls} (${sec})`,
              present: rec.present,
              absent: rec.absent,
              late: rec.late,
              leave: rec.leave,
              total: rec.total,
              numRate,
              rate: `${numRate}%`,
              performance: numRate >= 90 ? 'EXCELLENT' : numRate >= 80 ? 'GOOD' : numRate >= 75 ? 'AVERAGE' : 'DEFICIT'
            };
          }).sort((a, b) => b.numRate - a.numRate);

          const dataWithRank = attendanceList.map((item, idx) => ({
            rank: `#${idx + 1}`,
            ...item
          }));

          const columns = [
            { key: 'rank', label: 'Rank' },
            { key: 'name', label: 'Student Full Name' },
            { key: 'roll', label: 'Roll #' },
            { key: 'classSec', label: 'Class & Section' },
            { key: 'present', label: 'Present Days' },
            { key: 'absent', label: 'Absent Days' },
            { key: 'leave', label: 'Leaves' },
            { key: 'total', label: 'Total Recorded' },
            { key: 'rate', label: 'Attendance %' },
            { key: 'performance', label: 'Assessment' },
          ];

          openPrintModalHandler('Official Student Attendance & Punctuality Leaderboard Dossier', dataWithRank, columns);
        }
        break;
      }

      case 'academic': {
        const academicData = examMarks.map((m, idx) => {
          const student = students.find(s => s.id === m.studentId);
          const cls = classes.find(c => c.id === m.classId)?.name || m.classId || '-';
          const sub = subjects.find(sb => sb.id === m.subjectId)?.name || m.subjectId || 'Core Subject';
          const exm = exams.find(e => e.id === m.examId)?.title || m.examId || 'Annual Session';

          return {
            sr: idx + 1,
            studentName: student?.fullName || m.studentId,
            rollNumber: student?.rollNumber || student?.studentCode || '-',
            className: cls,
            examTitle: exm,
            subjectName: sub,
            percentage: `${m.percentage || 0}%`,
            grade: m.grade || 'A',
            passStatus: (m.passStatus || ((m.percentage || 0) >= 40 ? 'PASS' : 'FAIL')).toUpperCase()
          };
        });

        const columns = [
          { key: 'sr', label: 'Sr' },
          { key: 'studentName', label: 'Student Full Name' },
          { key: 'rollNumber', label: 'Roll #' },
          { key: 'className', label: 'Class' },
          { key: 'examTitle', label: 'Examination' },
          { key: 'subjectName', label: 'Subject' },
          { key: 'percentage', label: 'Score %' },
          { key: 'grade', label: 'Grade' },
          { key: 'passStatus', label: 'Pass / Fail' },
        ];

        openPrintModalHandler('Institutional Academic Performance & Examination Ledger', academicData, columns);
        break;
      }

      case 'classes': {
        const classData = classes.map((c, idx) => {
          const classStudents = students.filter(s => s.classId === c.id);
          const classSections = sections.filter(sec => sec.classId === c.id);
          const capacity = c.capacity || 40;
          const occupancy = Math.round((classStudents.length / capacity) * 100);

          return {
            sr: idx + 1,
            className: c.name,
            sectionsCount: classSections.length,
            enrolledStrength: `${classStudents.length} Students`,
            maxCapacity: `${capacity} Seats`,
            occupancy: `${occupancy}%`,
            status: occupancy >= 95 ? 'FULL' : occupancy >= 75 ? 'OPTIMAL' : 'VACANT'
          };
        });

        const columns = [
          { key: 'sr', label: 'Sr' },
          { key: 'className', label: 'Class / Grade Name' },
          { key: 'sectionsCount', label: 'Active Sections' },
          { key: 'enrolledStrength', label: 'Enrolled Students' },
          { key: 'maxCapacity', label: 'Room Capacity' },
          { key: 'occupancy', label: 'Occupancy Rate' },
          { key: 'status', label: 'Infrastructure Status' },
        ];

        openPrintModalHandler('Class Capacity & Infrastructure Allocation Dossier', classData, columns);
        break;
      }

      case 'workload': {
        if (facultySubTab === 'demographics') {
          const facultyDemographicsData = [
            ...teachers.map((t, idx) => ({
              sr: idx + 1,
              name: t.fullName || `${t.firstName || ''} ${t.lastName || ''}`,
              category: 'Teaching Faculty',
              designation: t.designation || 'Teacher',
              department: t.department || 'Academics',
              qualification: t.qualification || 'M.Sc / B.Ed',
              gender: (t.gender || 'Male').toUpperCase(),
              blood: t.bloodGroup || 'B+',
              phone: t.phone || '-',
              status: (t.status || 'Active').toUpperCase()
            })),
            ...staff.map((s, idx) => ({
              sr: teachers.length + idx + 1,
              name: s.fullName || `${s.firstName || ''} ${s.lastName || ''}`,
              category: 'Admin / Support',
              designation: s.designation || 'Staff',
              department: s.department || 'Administration',
              qualification: s.qualification || 'Diploma / B.A',
              gender: (s.gender || 'Male').toUpperCase(),
              blood: s.bloodGroup || 'O+',
              phone: s.phone || '-',
              status: (s.status || 'Active').toUpperCase()
            }))
          ];

          const columns = [
            { key: 'sr', label: 'Sr' },
            { key: 'name', label: 'Staff Full Name' },
            { key: 'category', label: 'Category' },
            { key: 'designation', label: 'Designation' },
            { key: 'department', label: 'Department' },
            { key: 'qualification', label: 'Qualification' },
            { key: 'gender', label: 'Gender' },
            { key: 'blood', label: 'Blood' },
            { key: 'phone', label: 'Contact Phone' },
            { key: 'status', label: 'Status' },
          ];

          openPrintModalHandler('Official Faculty & Staff Demographics Register Dossier', facultyDemographicsData, columns);
        } else {
          const facultyData = teachers.map((t, idx) => ({
            sr: idx + 1,
            name: t.fullName || `${t.firstName || ''} ${t.lastName || ''}`,
            designation: t.designation || 'Subject Teacher',
            department: t.department || 'Academics',
            qualification: t.qualification || 'M.Sc / B.Ed',
            phone: t.phone || '-',
            email: t.email || '-',
            status: (t.status || 'Active').toUpperCase()
          }));

          const columns = [
            { key: 'sr', label: 'Sr' },
            { key: 'name', label: 'Faculty Member Name' },
            { key: 'designation', label: 'Designation' },
            { key: 'department', label: 'Department' },
            { key: 'qualification', label: 'Qualification' },
            { key: 'phone', label: 'Contact Phone' },
            { key: 'email', label: 'Email' },
            { key: 'status', label: 'Status' },
          ];

          openPrintModalHandler('Faculty Staff Roster & Workload Dossier', facultyData, columns);
        }
        break;
      }

      case 'admissions': {
        const admissionData = admissions.map((a, idx) => {
          const cls = classes.find(c => c.id === a.classId)?.name || a.classId || '-';
          return {
            sr: idx + 1,
            applicantName: a.studentName || '-',
            className: cls,
            fatherName: a.fatherName || '-',
            contactPhone: a.fatherPhone || a.phone || '-',
            submissionDate: a.submissionDate || a.createdAt?.slice(0, 10) || '-',
            status: (a.status || 'pending').toUpperCase()
          };
        });

        const columns = [
          { key: 'sr', label: 'Sr' },
          { key: 'applicantName', label: 'Applicant Name' },
          { key: 'className', label: 'Applying Class' },
          { key: 'fatherName', label: 'Father Name' },
          { key: 'contactPhone', label: 'Contact Phone' },
          { key: 'submissionDate', label: 'Application Date' },
          { key: 'status', label: 'Intake Status' },
        ];

        openPrintModalHandler('Student Admission & Intake Pipeline Dossier', admissionData, columns);
        break;
      }

      case 'builder': {
        // Default print for builder if clicked from top
        const studentData = students.map((s, idx) => {
          const cls = classes.find(c => c.id === s.classId)?.name || s.classId || '-';
          return {
            sr: idx + 1,
            code: s.studentCode || s.rollNumber || s.id.slice(0, 6),
            name: s.fullName || `${s.firstName || ''} ${s.lastName || ''}`,
            father: s.fatherName || '-',
            class: cls,
            gender: s.gender || '-',
            phone: s.contactNumber || s.fatherPhone || '-',
            status: s.status || 'Active'
          };
        });

        const columns = [
          { key: 'sr', label: 'Sr' },
          { key: 'code', label: 'Roll / Code' },
          { key: 'name', label: 'Student Name' },
          { key: 'father', label: 'Father Name' },
          { key: 'class', label: 'Class' },
          { key: 'gender', label: 'Gender' },
          { key: 'phone', label: 'Phone' },
          { key: 'status', label: 'Status' },
        ];

        openPrintModalHandler('Custom Query Analytical Dossier', studentData, columns);
        break;
      }

      default:
        break;
    }
  };

  const getDynamicPrintButtonLabel = () => {
    switch (activeTab) {
      case 'overview':
        return 'Print Executive Dossier';
      case 'financial':
        return financialSubTab === 'ageing'
          ? 'Print Fee Ageing Dossier'
          : financialSubTab === 'revenue'
          ? 'Print Revenue Trajectory'
          : 'Print Fee Ledger';
      case 'students':
        return 'Print Student Demographics';
      case 'attendance':
        return attendanceSubTab === 'faculty'
          ? 'Print Faculty Punctuality'
          : 'Print Attendance Dossier';
      case 'academic':
        return 'Print Academic Ledger';
      case 'classes':
        return 'Print Capacity Dossier';
      case 'workload':
        return facultySubTab === 'demographics'
          ? 'Print Staff Demographics'
          : 'Print Faculty Workload';
      case 'admissions':
        return 'Print Admission Pipeline';
      case 'builder':
        return 'Print Custom Query Dossier';
      default:
        return 'Print Official Dossier';
    }
  };

  const tabs = [
    { id: 'overview', name: 'Executive Overview', icon: TrendingUp, badge: null },
    { id: 'financial', name: 'Financial & Fees', icon: DollarSign, badge: 'PKR' },
    { id: 'students', name: 'Student Demographics', icon: Users, badge: `${students.length}` },
    { id: 'attendance', name: 'Attendance & Punctuality', icon: CalendarCheck, badge: null },
    { id: 'academic', name: 'Academic & Exams', icon: Award, badge: null },
    { id: 'classes', name: 'Class Capacity', icon: Building2, badge: `${classes.length}` },
    { id: 'workload', name: 'Faculty & Staff Demographics', icon: Briefcase, badge: `${teachers.length + staff.length}` },
    { id: 'admissions', name: 'Admission Pipeline', icon: Sparkles, badge: `${admissions.length}` },
    { id: 'builder', name: 'Custom Report Builder', icon: Sliders, badge: 'PRO' },
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between p-6 bg-slate-800/60 rounded-3xl border border-slate-700/60 animate-pulse">
          <div className="h-8 w-64 bg-slate-700 rounded-xl" />
          <div className="h-10 w-32 bg-slate-700 rounded-xl" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-28 bg-slate-800/60 rounded-2xl border border-slate-700/60 animate-pulse" />
          ))}
        </div>
        <div className="h-96 bg-slate-800/60 rounded-2xl border border-slate-700/60 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header Controls */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-slate-900/90 p-5 rounded-3xl border border-slate-800 backdrop-blur-md">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 text-xs font-bold uppercase tracking-wider mb-1">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Direct Real-Time Firestore Synchronization
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white">
            Reports & Analytics Intelligence Hub
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Supreme Public School Pasrur • Executive Performance & Multi-Dimensional Data Telemetry
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={loadAllData}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl border border-slate-700 transition-all"
            title="Refresh latest data directly from Firestore"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-indigo-400' : ''}`} />
            <span>{refreshing ? 'Syncing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Navigation Tab Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-slate-700">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all border shrink-0 ${
                isActive
                  ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/20'
                  : 'bg-slate-800/80 border-slate-700/80 text-slate-400 hover:text-slate-200 hover:bg-slate-750'
              }`}
            >
              <tab.icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-indigo-400'}`} />
              <span>{tab.name}</span>
              {tab.badge && (
                <span className={`px-1.5 py-0.5 rounded-full text-[11px] font-black ${
                  isActive ? 'bg-white/20 text-white' : 'bg-slate-900 text-slate-300'
                }`}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main Tab Content View */}
      <div className="min-h-[500px]">
        {/* 1. Executive Overview */}
        {activeTab === 'overview' && (
          <ExecutiveOverviewReport
            students={students}
            vouchers={vouchers}
            attendance={attendance}
            marks={examMarks}
            teachers={teachers}
            classes={classes}
            onNavigateTab={(tab) => {
              if (tab === 'fee-ageing') {
                setActiveTab('financial');
                setFinancialSubTab('ageing');
              } else {
                setActiveTab(tab);
              }
            }}
          />
        )}

        {/* 2. Financial & Fee Analytics */}
        {activeTab === 'financial' && (
          <div className="space-y-6">
            {/* Financial Sub-Navigation */}
            <div className="flex items-center gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 w-fit">
              <button
                onClick={() => setFinancialSubTab('vouchers')}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  financialSubTab === 'vouchers'
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Fee Collection Status
              </button>
              <button
                onClick={() => setFinancialSubTab('revenue')}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  financialSubTab === 'revenue'
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Revenue & Inflow Trajectory
              </button>
              <button
                onClick={() => setFinancialSubTab('ageing')}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  financialSubTab === 'ageing'
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Fee Ageing & Defaulters
              </button>
            </div>

            {financialSubTab === 'vouchers' && <FeeReport vouchers={vouchers} classes={classes} />}
            {financialSubTab === 'revenue' && <RevenueReport vouchers={vouchers} />}
            {financialSubTab === 'ageing' && <FeeAgeingReport vouchers={vouchers} />}
          </div>
        )}

        {/* 3. Student Demographics */}
        {activeTab === 'students' && (
          <StudentReport students={students} classes={classes} />
        )}

        {/* 4. Attendance & Punctuality */}
        {activeTab === 'attendance' && (
          <div className="space-y-6">
            <div className="flex items-center gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 w-fit">
              <button
                onClick={() => setAttendanceSubTab('students')}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  attendanceSubTab === 'students'
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Student Attendance & Heatmap
              </button>
              <button
                onClick={() => setAttendanceSubTab('faculty')}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  attendanceSubTab === 'faculty'
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Faculty & Staff Punctuality
              </button>
            </div>

            {attendanceSubTab === 'students' && (
              <AttendanceReport
                attendance={attendance}
                students={students}
                classes={classes}
                sections={sections}
                onOpenPrintModal={openPrintModalHandler}
              />
            )}

            {attendanceSubTab === 'faculty' && (
              <StaffAttendanceReport
                attendance={staffAttendance}
                teachers={teachers}
                staff={staff}
              />
            )}
          </div>
        )}

        {/* 5. Academic & Examinations */}
        {activeTab === 'academic' && (
          <AcademicReport
            marks={examMarks}
            exams={exams}
            students={students}
            classes={classes}
            subjects={subjects}
          />
        )}

        {/* 6. Class Capacity & Classrooms */}
        {activeTab === 'classes' && (
          <ClassReport
            classes={classes}
            students={students}
            sections={sections}
          />
        )}

        {/* 7. Faculty & Staff Demographics / Workload */}
        {activeTab === 'workload' && (
          <div className="space-y-6">
            {/* Faculty Sub-Navigation */}
            <div className="flex items-center gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 w-fit">
              <button
                onClick={() => setFacultySubTab('demographics')}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  facultySubTab === 'demographics'
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Teachers & Staff Demographics
              </button>
              <button
                onClick={() => setFacultySubTab('workload')}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  facultySubTab === 'workload'
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Workload & Load Standards
              </button>
            </div>

            {facultySubTab === 'demographics' && (
              <FacultyDemographicsReport
                teachers={teachers}
                staff={staff}
                onOpenPrintModal={openPrintModalHandler}
              />
            )}

            {facultySubTab === 'workload' && (
              <FacultyWorkloadReport
                teachers={teachers}
                staff={staff}
                students={students}
              />
            )}
          </div>
        )}

        {/* 8. Admission Pipeline */}
        {activeTab === 'admissions' && (
          <AdmissionReport admissions={admissions} />
        )}

        {/* 9. Custom Query & Report Builder */}
        {activeTab === 'builder' && (
          <CustomReportBuilder
            students={students}
            vouchers={vouchers}
            attendance={attendance}
            marks={examMarks}
            teachers={teachers}
            classes={classes}
            onOpenPrintModal={openPrintModalHandler}
          />
        )}
      </div>

      {/* Official Printable Report Modal */}
      <PrintableReportModal
        isOpen={printModalOpen}
        onClose={() => setPrintModalOpen(false)}
        title={printModalTitle}
        data={printModalData}
        columns={printModalCols}
      />
    </div>
  );
};
