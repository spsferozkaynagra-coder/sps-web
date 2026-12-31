import type {
  School,
  AcademicSession,
  User,
  Student,
  Teacher,
  Staff,
  ClassItem,
  Section,
  Subject,
  AdmissionApplication,
  AttendanceRecord,
  TeacherAttendanceRecord,
  Examination,
  ExamSubjectSchedule,
  ExamMark,
  StudentProgressEntry,
  SchoolPeriod,
  FeeStructure,
  FeeVoucher,
  TimetableDay,
  Announcement,
  NotificationItem,
  AuditLog,
  DocumentItem
} from '../src/types/index.js';

export interface DatabaseSchema {
  schools: School[];
  academicSessions: AcademicSession[];
  users: User[];
  students: Student[];
  teachers: Teacher[];
  staff: Staff[];
  classes: ClassItem[];
  sections: Section[];
  subjects: Subject[];
  admissions: AdmissionApplication[];
  attendance: AttendanceRecord[];
  teacherAttendance: TeacherAttendanceRecord[];
  examinations: Examination[];
  examSchedules: ExamSubjectSchedule[];
  examMarks: ExamMark[];
  studentProgress: StudentProgressEntry[];
  feeStructures: FeeStructure[];
  feeVouchers: FeeVoucher[];
  periods: SchoolPeriod[];
  timetables: TimetableDay[];
  announcements: Announcement[];
  notifications: NotificationItem[];
  auditLogs: AuditLog[];
  documents: DocumentItem[];
}

export function getInitialSeedData(): DatabaseSchema {
  const schoolId = 'sch-01';

  const schools: School[] = [
    {
      id: 'sch-01',
      name: 'Supreme Public School',
      logo: '/logo.jpg',
      regNumber: 'SPS-REG-2018-7821',
      address: 'Freoz Kay Nagra, Tehsil Pasrur, District Sialkot, Punjab, Pakistan',
      contactNumber: '03471718129',
      email: 'sps.ferozkaynagra@gmail.com',
      website: 'https://supremepublicschool.edu.pk',
      principalName: 'Prof. Dr. Haris Mahmood',
      principalPhoto: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=300&auto=format&fit=crop&q=80',
      currentAcademicSessionId: 'ses-2025-26',
      status: 'active',
      description: 'Supreme Public School, Feroz Kay Nagra, Tehsil Pasrur, District Sialkot. Inspiring Minds. Shaping Futures.',
      timing: '07:45 AM – 01:45 PM',
      workingDays: 'Monday – Saturday',
      themeColor: '#059669',
      motto: 'Inspiring Minds. Shaping Futures.',
      phone: '03471718129',
      code: 'SPS-REG-2018-7821'
    }
  ];

  const academicSessions: AcademicSession[] = [
    {
      id: 'ses-2024-25',
      schoolId: 'sch-01',
      name: '2024–2025',
      startDate: '2024-04-01',
      endDate: '2025-03-31',
      isCurrent: false,
      status: 'archived'
    },
    {
      id: 'ses-2025-26',
      schoolId: 'sch-01',
      name: '2025–2026',
      startDate: '2025-04-01',
      endDate: '2026-03-31',
      isCurrent: true,
      status: 'active'
    },
    {
      id: 'ses-2026-27',
      schoolId: 'sch-01',
      name: '2026–2027',
      startDate: '2026-04-01',
      endDate: '2027-03-31',
      isCurrent: false,
      status: 'upcoming'
    }
  ];

  const users: User[] = [
    {
      id: 'usr-01',
      username: 'admin_mirza_arif',
      email: 'arifmirzaa6@gmail.com',
      name: 'Mirza Arif (Super Admin)',
      role: 'admin',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      phone: '03456868698',
      schoolId: 'sch-01',
      status: 'active',
      permissions: ['*'],
      createdAt: '2024-01-01',
      password: 'MiRz@a4iF',
      passwordUpdatedAt: '2026-08-31 09:12 AM'
    },
    {
      id: 'usr-02',
      username: 'admin_mirza_arif',
      email: 'admin@supremepublicschool.edu.pk',
      name: 'Mirza Arif (Super Admin)',
      role: 'admin',
      avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
      phone: '03456868698',
      schoolId: 'sch-01',
      status: 'active',
      permissions: ['*'],
      createdAt: '2024-01-10',
      password: 'MiRz@a4iF',
      passwordUpdatedAt: '2026-08-31 09:12 AM'
    },
    {
      id: 'usr-03',
      username: 'principal',
      email: 'principal@supremepublicschool.edu.pk',
      name: 'Prof. Dr. Haris Mahmood',
      role: 'principal',
      avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&auto=format&fit=crop&q=80',
      phone: '03456868698',
      schoolId: 'sch-01',
      status: 'active',
      permissions: ['academic_oversight', 'approve_admissions', 'fee_oversight', 'staff_eval', 'analytics', 'examinations'],
      createdAt: '2024-01-10',
      password: 'password123',
      passwordUpdatedAt: '2026-08-10 02:15 PM'
    },
    {
      id: 'usr-04',
      username: 'teacher_ali',
      email: 'muhammad.ali@supremepublicschool.edu.pk',
      name: 'Sir Muhammad Ali',
      role: 'teacher',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      phone: '03456868698',
      schoolId: 'sch-01',
      linkedEntityId: 'tch-01',
      status: 'active',
      permissions: ['mark_attendance', 'enter_marks', 'view_assigned_students', 'upload_progress'],
      createdAt: '2024-02-01',
      password: 'password123',
      passwordUpdatedAt: '2026-08-12 04:45 PM'
    },
    {
      id: 'usr-05',
      username: 'student_ahmed',
      email: 'ahmed.khan@student.supremepublicschool.edu.pk',
      name: 'Ahmed Khan',
      role: 'student',
      avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
      phone: '03456868698',
      schoolId: 'sch-01',
      linkedEntityId: 'stu-01',
      status: 'active',
      permissions: ['view_grades', 'view_attendance', 'view_fees', 'view_timetable'],
      createdAt: '2024-02-10',
      password: 'password123',
      passwordUpdatedAt: '2026-08-14 08:20 AM'
    },
    {
      id: 'usr-06',
      username: 'staff_asif',
      email: 'asif.accounts@supremepublicschool.edu.pk',
      name: 'Rana Muhammad Asif',
      role: 'staff',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
      phone: '03456868698',
      schoolId: 'sch-01',
      linkedEntityId: 'stf-01',
      status: 'active',
      permissions: ['fees_manage', 'fee_vouchers', 'process_admissions', 'view_students', 'manage_documents'],
      createdAt: '2024-02-15',
      password: 'password123',
      passwordUpdatedAt: '2026-08-20 01:10 PM'
    }
  ];

  const classes: ClassItem[] = [
    { id: 'cls-playgroup', name: 'Playgroup', gradeLevel: 0, schoolId, description: 'Early Childhood Education' },
    { id: 'cls-nursery', name: 'Nursery', gradeLevel: 0, schoolId, description: 'Pre-Primary Foundation' },
    { id: 'cls-prep', name: 'Prep / Kindergarten', gradeLevel: 0, schoolId, description: 'Kindergarten Preparation' },
    { id: 'cls-01', name: 'Class 1', gradeLevel: 1, schoolId, description: 'Primary Grade 1' },
    { id: 'cls-02', name: 'Class 2', gradeLevel: 2, schoolId, description: 'Primary Grade 2' },
    { id: 'cls-03', name: 'Class 3', gradeLevel: 3, schoolId, description: 'Primary Grade 3' },
    { id: 'cls-04', name: 'Class 4', gradeLevel: 4, schoolId, description: 'Primary Grade 4' },
    { id: 'cls-05', name: 'Class 5', gradeLevel: 5, schoolId, description: 'Primary Grade 5 Board' },
    { id: 'cls-06', name: 'Class 6', gradeLevel: 6, schoolId, description: 'Middle Grade 6' },
    { id: 'cls-07', name: 'Class 7', gradeLevel: 7, schoolId, description: 'Middle Grade 7' },
    { id: 'cls-08', name: 'Class 8', gradeLevel: 8, schoolId, classTeacherId: 'tch-03', description: 'Middle Grade 8 Board' },
    { id: 'cls-09', name: 'Class 9', gradeLevel: 9, schoolId, classTeacherId: 'tch-01', description: 'Matric Part-I (Science & Arts)' },
    { id: 'cls-10', name: 'Class 10', gradeLevel: 10, schoolId, classTeacherId: 'tch-02', description: 'Matric Part-II (Science & Arts)' }
  ];

  const sections: Section[] = [
    { id: 'sec-09-a', classId: 'cls-09', name: 'Section A (Science)', maxCapacity: 40, roomNumber: 'Room 201' },
    { id: 'sec-09-b', classId: 'cls-09', name: 'Section B (Arts/Bio)', maxCapacity: 40, roomNumber: 'Room 202' },
    { id: 'sec-10-a', classId: 'cls-10', name: 'Section A (Science)', maxCapacity: 40, roomNumber: 'Room 203' },
    { id: 'sec-10-b', classId: 'cls-10', name: 'Section B (Computer)', maxCapacity: 40, roomNumber: 'Room 204' },
    { id: 'sec-08-a', classId: 'cls-08', name: 'Section A', maxCapacity: 40, roomNumber: 'Room 105' },
    { id: 'sec-07-a', classId: 'cls-07', name: 'Section A', maxCapacity: 40, roomNumber: 'Room 104' },
    { id: 'sec-06-a', classId: 'cls-06', name: 'Section A', maxCapacity: 40, roomNumber: 'Room 103' },
    { id: 'sec-05-a', classId: 'cls-05', name: 'Section A', maxCapacity: 35, roomNumber: 'Room 102' },
    { id: 'sec-01-a', classId: 'cls-01', name: 'Section A', maxCapacity: 30, roomNumber: 'Room 101' }
  ];

  const subjects: Subject[] = [
    // Class 9 Subjects
    { id: 'sub-eng-9', classId: 'cls-09', name: 'English Compulsory', code: 'ENG-09', totalMarks: 100, passingMarks: 33, defaultTeacherId: 'tch-01' },
    { id: 'sub-urdu-9', classId: 'cls-09', name: 'Urdu Compulsory', code: 'URD-09', totalMarks: 100, passingMarks: 33, defaultTeacherId: 'tch-02' },
    { id: 'sub-mth-9', classId: 'cls-09', name: 'Mathematics', code: 'MTH-09', totalMarks: 100, passingMarks: 33, defaultTeacherId: 'tch-01' },
    { id: 'sub-phy-9', classId: 'cls-09', name: 'Physics Theory & Lab', code: 'PHY-09', totalMarks: 100, passingMarks: 33, defaultTeacherId: 'tch-03' },
    { id: 'sub-chm-9', classId: 'cls-09', name: 'Chemistry', code: 'CHM-09', totalMarks: 100, passingMarks: 33, defaultTeacherId: 'tch-03' },
    { id: 'sub-isl-9', classId: 'cls-09', name: 'Islamiyat Compulsory', code: 'ISL-09', totalMarks: 50, passingMarks: 17, defaultTeacherId: 'tch-02' },
    { id: 'sub-pak-9', classId: 'cls-09', name: 'Pakistan Studies', code: 'PAK-09', totalMarks: 50, passingMarks: 17, defaultTeacherId: 'tch-02' },
    { id: 'sub-bio-9', classId: 'cls-09', name: 'Biology / Computer Science', code: 'BIO-09', totalMarks: 100, passingMarks: 33, defaultTeacherId: 'tch-03' },
    { id: 'sub-tq-9', classId: 'cls-09', name: 'Tarjuma-tul-Quran', code: 'TQ-09', totalMarks: 50, passingMarks: 17, defaultTeacherId: 'tch-02' },

    // Class 10 Subjects
    { id: 'sub-eng-10', classId: 'cls-10', name: 'English Compulsory', code: 'ENG-10', totalMarks: 100, passingMarks: 33, defaultTeacherId: 'tch-01' },
    { id: 'sub-urdu-10', classId: 'cls-10', name: 'Urdu Compulsory', code: 'URD-10', totalMarks: 100, passingMarks: 33, defaultTeacherId: 'tch-02' },
    { id: 'sub-mth-10', classId: 'cls-10', name: 'Mathematics', code: 'MTH-10', totalMarks: 100, passingMarks: 33, defaultTeacherId: 'tch-01' },
    { id: 'sub-phy-10', classId: 'cls-10', name: 'Physics Theory & Lab', code: 'PHY-10', totalMarks: 100, passingMarks: 33, defaultTeacherId: 'tch-03' },
    { id: 'sub-chm-10', classId: 'cls-10', name: 'Chemistry', code: 'CHM-10', totalMarks: 100, passingMarks: 33, defaultTeacherId: 'tch-03' },
    { id: 'sub-isl-10', classId: 'cls-10', name: 'Islamiyat Compulsory', code: 'ISL-10', totalMarks: 50, passingMarks: 17, defaultTeacherId: 'tch-02' },
    { id: 'sub-pak-10', classId: 'cls-10', name: 'Pakistan Studies', code: 'PAK-10', totalMarks: 50, passingMarks: 17, defaultTeacherId: 'tch-02' },
    { id: 'sub-bio-10', classId: 'cls-10', name: 'Biology / Computer Science', code: 'BIO-10', totalMarks: 100, passingMarks: 33, defaultTeacherId: 'tch-03' },
    { id: 'sub-tq-10', classId: 'cls-10', name: 'Tarjuma-tul-Quran', code: 'TQ-10', totalMarks: 50, passingMarks: 17, defaultTeacherId: 'tch-02' },

    // Class 8 Subjects
    { id: 'sub-eng-8', classId: 'cls-08', name: 'English', code: 'ENG-08', totalMarks: 100, passingMarks: 33, defaultTeacherId: 'tch-01' },
    { id: 'sub-urdu-8', classId: 'cls-08', name: 'Urdu', code: 'URD-08', totalMarks: 100, passingMarks: 33, defaultTeacherId: 'tch-02' },
    { id: 'sub-mth-8', classId: 'cls-08', name: 'Mathematics', code: 'MTH-08', totalMarks: 100, passingMarks: 33, defaultTeacherId: 'tch-01' },
    { id: 'sub-sci-8', classId: 'cls-08', name: 'General Science', code: 'SCI-08', totalMarks: 100, passingMarks: 33, defaultTeacherId: 'tch-03' },
    { id: 'sub-isl-8', classId: 'cls-08', name: 'Islamiyat', code: 'ISL-08', totalMarks: 50, passingMarks: 17, defaultTeacherId: 'tch-02' },
    { id: 'sub-sst-8', classId: 'cls-08', name: 'History & Geography', code: 'SST-08', totalMarks: 50, passingMarks: 17, defaultTeacherId: 'tch-02' },
    { id: 'sub-cmp-8', classId: 'cls-08', name: 'Computer Education', code: 'CMP-08', totalMarks: 50, passingMarks: 17, defaultTeacherId: 'tch-03' },
    { id: 'sub-tq-8', classId: 'cls-08', name: 'Tarjuma-tul-Quran', code: 'TQ-08', totalMarks: 50, passingMarks: 17, defaultTeacherId: 'tch-02' },

    // Class 7 Subjects
    { id: 'sub-eng-7', classId: 'cls-07', name: 'English', code: 'ENG-07', totalMarks: 100, passingMarks: 33, defaultTeacherId: 'tch-01' },
    { id: 'sub-urdu-7', classId: 'cls-07', name: 'Urdu', code: 'URD-07', totalMarks: 100, passingMarks: 33, defaultTeacherId: 'tch-02' },
    { id: 'sub-mth-7', classId: 'cls-07', name: 'Mathematics', code: 'MTH-07', totalMarks: 100, passingMarks: 33, defaultTeacherId: 'tch-01' },
    { id: 'sub-sci-7', classId: 'cls-07', name: 'General Science', code: 'SCI-07', totalMarks: 100, passingMarks: 33, defaultTeacherId: 'tch-03' },
    { id: 'sub-isl-7', classId: 'cls-07', name: 'Islamiyat', code: 'ISL-07', totalMarks: 50, passingMarks: 17, defaultTeacherId: 'tch-02' },
    { id: 'sub-sst-7', classId: 'cls-07', name: 'Social Studies', code: 'SST-07', totalMarks: 50, passingMarks: 17, defaultTeacherId: 'tch-02' },
    { id: 'sub-cmp-7', classId: 'cls-07', name: 'Computer Education', code: 'CMP-07', totalMarks: 50, passingMarks: 17, defaultTeacherId: 'tch-03' },

    // Class 6 Subjects
    { id: 'sub-eng-6', classId: 'cls-06', name: 'English', code: 'ENG-06', totalMarks: 100, passingMarks: 33, defaultTeacherId: 'tch-01' },
    { id: 'sub-urdu-6', classId: 'cls-06', name: 'Urdu', code: 'URD-06', totalMarks: 100, passingMarks: 33, defaultTeacherId: 'tch-02' },
    { id: 'sub-mth-6', classId: 'cls-06', name: 'Mathematics', code: 'MTH-06', totalMarks: 100, passingMarks: 33, defaultTeacherId: 'tch-01' },
    { id: 'sub-sci-6', classId: 'cls-06', name: 'General Science', code: 'SCI-06', totalMarks: 100, passingMarks: 33, defaultTeacherId: 'tch-03' },
    { id: 'sub-isl-6', classId: 'cls-06', name: 'Islamiyat', code: 'ISL-06', totalMarks: 50, passingMarks: 17, defaultTeacherId: 'tch-02' },
    { id: 'sub-sst-6', classId: 'cls-06', name: 'Social Studies', code: 'SST-06', totalMarks: 50, passingMarks: 17, defaultTeacherId: 'tch-02' },
    { id: 'sub-cmp-6', classId: 'cls-06', name: 'Computer Education', code: 'CMP-06', totalMarks: 50, passingMarks: 17, defaultTeacherId: 'tch-03' },

    // Class 5 Subjects
    { id: 'sub-eng-5', classId: 'cls-05', name: 'English', code: 'ENG-05', totalMarks: 100, passingMarks: 40, defaultTeacherId: 'tch-01' },
    { id: 'sub-urdu-5', classId: 'cls-05', name: 'Urdu', code: 'URD-05', totalMarks: 100, passingMarks: 40, defaultTeacherId: 'tch-02' },
    { id: 'sub-mth-5', classId: 'cls-05', name: 'Mathematics', code: 'MTH-05', totalMarks: 100, passingMarks: 40, defaultTeacherId: 'tch-01' },
    { id: 'sub-sci-5', classId: 'cls-05', name: 'General Science', code: 'SCI-05', totalMarks: 100, passingMarks: 40, defaultTeacherId: 'tch-03' },
    { id: 'sub-isl-5', classId: 'cls-05', name: 'Islamiyat', code: 'ISL-05', totalMarks: 50, passingMarks: 20, defaultTeacherId: 'tch-02' },
    { id: 'sub-sst-5', classId: 'cls-05', name: 'Social Studies', code: 'SST-05', totalMarks: 50, passingMarks: 20, defaultTeacherId: 'tch-02' },

    // Class 4 Subjects
    { id: 'sub-eng-4', classId: 'cls-04', name: 'English', code: 'ENG-04', totalMarks: 100, passingMarks: 40, defaultTeacherId: 'tch-01' },
    { id: 'sub-urdu-4', classId: 'cls-04', name: 'Urdu', code: 'URD-04', totalMarks: 100, passingMarks: 40, defaultTeacherId: 'tch-02' },
    { id: 'sub-mth-4', classId: 'cls-04', name: 'Mathematics', code: 'MTH-04', totalMarks: 100, passingMarks: 40, defaultTeacherId: 'tch-01' },
    { id: 'sub-sci-4', classId: 'cls-04', name: 'General Science', code: 'SCI-04', totalMarks: 100, passingMarks: 40, defaultTeacherId: 'tch-03' },
    { id: 'sub-isl-4', classId: 'cls-04', name: 'Islamiyat', code: 'ISL-04', totalMarks: 50, passingMarks: 20, defaultTeacherId: 'tch-02' },

    // Class 3 Subjects
    { id: 'sub-eng-3', classId: 'cls-03', name: 'English', code: 'ENG-03', totalMarks: 100, passingMarks: 40, defaultTeacherId: 'tch-01' },
    { id: 'sub-urdu-3', classId: 'cls-03', name: 'Urdu', code: 'URD-03', totalMarks: 100, passingMarks: 40, defaultTeacherId: 'tch-02' },
    { id: 'sub-mth-3', classId: 'cls-03', name: 'Mathematics', code: 'MTH-03', totalMarks: 100, passingMarks: 40, defaultTeacherId: 'tch-01' },
    { id: 'sub-sci-3', classId: 'cls-03', name: 'General Science', code: 'SCI-03', totalMarks: 100, passingMarks: 40, defaultTeacherId: 'tch-03' },
    { id: 'sub-isl-3', classId: 'cls-03', name: 'Islamiyat', code: 'ISL-03', totalMarks: 50, passingMarks: 20, defaultTeacherId: 'tch-02' },

    // Class 2 Subjects
    { id: 'sub-eng-2', classId: 'cls-02', name: 'English', code: 'ENG-02', totalMarks: 100, passingMarks: 40, defaultTeacherId: 'tch-01' },
    { id: 'sub-urdu-2', classId: 'cls-02', name: 'Urdu', code: 'URD-02', totalMarks: 100, passingMarks: 40, defaultTeacherId: 'tch-02' },
    { id: 'sub-mth-2', classId: 'cls-02', name: 'Mathematics', code: 'MTH-02', totalMarks: 100, passingMarks: 40, defaultTeacherId: 'tch-01' },
    { id: 'sub-sci-2', classId: 'cls-02', name: 'General Knowledge / Science', code: 'GK-02', totalMarks: 50, passingMarks: 20, defaultTeacherId: 'tch-03' },
    { id: 'sub-isl-2', classId: 'cls-02', name: 'Islamiyat & Nazra', code: 'ISL-02', totalMarks: 50, passingMarks: 20, defaultTeacherId: 'tch-02' },

    // Class 1 Subjects
    { id: 'sub-eng-1', classId: 'cls-01', name: 'English', code: 'ENG-01', totalMarks: 100, passingMarks: 40, defaultTeacherId: 'tch-01' },
    { id: 'sub-urdu-1', classId: 'cls-01', name: 'Urdu', code: 'URD-01', totalMarks: 100, passingMarks: 40, defaultTeacherId: 'tch-02' },
    { id: 'sub-mth-1', classId: 'cls-01', name: 'Mathematics', code: 'MTH-01', totalMarks: 100, passingMarks: 40, defaultTeacherId: 'tch-01' },
    { id: 'sub-gk-1', classId: 'cls-01', name: 'General Knowledge', code: 'GK-01', totalMarks: 50, passingMarks: 20, defaultTeacherId: 'tch-03' },
    { id: 'sub-isl-1', classId: 'cls-01', name: 'Islamiyat & Nazra', code: 'ISL-01', totalMarks: 50, passingMarks: 20, defaultTeacherId: 'tch-02' },

    // Playgroup, Nursery & Prep Subjects
    { id: 'sub-eng-prep', classId: 'cls-prep', name: 'English Alphabet & Phonics', code: 'ENG-PREP', totalMarks: 50, passingMarks: 20, defaultTeacherId: 'tch-02' },
    { id: 'sub-urdu-prep', classId: 'cls-prep', name: 'Urdu Huroof-e-Tahajji', code: 'URD-PREP', totalMarks: 50, passingMarks: 20, defaultTeacherId: 'tch-02' },
    { id: 'sub-mth-prep', classId: 'cls-prep', name: 'Basic Numbers & Math', code: 'MTH-PREP', totalMarks: 50, passingMarks: 20, defaultTeacherId: 'tch-01' },
    { id: 'sub-gk-prep', classId: 'cls-prep', name: 'General Knowledge & Conversation', code: 'GK-PREP', totalMarks: 50, passingMarks: 20, defaultTeacherId: 'tch-02' },
    { id: 'sub-isl-prep', classId: 'cls-prep', name: 'Nazra & Islamic Duas', code: 'ISL-PREP', totalMarks: 50, passingMarks: 20, defaultTeacherId: 'tch-02' },

    { id: 'sub-eng-nur', classId: 'cls-nursery', name: 'English (Oral & Written)', code: 'ENG-NUR', totalMarks: 50, passingMarks: 20, defaultTeacherId: 'tch-02' },
    { id: 'sub-urdu-nur', classId: 'cls-nursery', name: 'Urdu (Oral & Written)', code: 'URD-NUR', totalMarks: 50, passingMarks: 20, defaultTeacherId: 'tch-02' },
    { id: 'sub-mth-nur', classId: 'cls-nursery', name: 'Math / Counting', code: 'MTH-NUR', totalMarks: 50, passingMarks: 20, defaultTeacherId: 'tch-01' },
    { id: 'sub-gk-nur', classId: 'cls-nursery', name: 'General Knowledge & Rhymes', code: 'GK-NUR', totalMarks: 50, passingMarks: 20, defaultTeacherId: 'tch-02' },

    { id: 'sub-eng-pg', classId: 'cls-playgroup', name: 'English Alphabet Recognition & Rhymes', code: 'ENG-PG', totalMarks: 50, passingMarks: 20, defaultTeacherId: 'tch-02' },
    { id: 'sub-urdu-pg', classId: 'cls-playgroup', name: 'Urdu Huroof Recognition', code: 'URD-PG', totalMarks: 50, passingMarks: 20, defaultTeacherId: 'tch-02' },
    { id: 'sub-mth-pg', classId: 'cls-playgroup', name: 'Number Recognition (1-10)', code: 'MTH-PG', totalMarks: 50, passingMarks: 20, defaultTeacherId: 'tch-01' },
    { id: 'sub-act-pg', classId: 'cls-playgroup', name: 'Coloring & Activity', code: 'ACT-PG', totalMarks: 50, passingMarks: 20, defaultTeacherId: 'tch-02' }
  ];

  const teachers: Teacher[] = [
    {
      id: 'tch-01',
      teacherCode: 'TCH-001',
      fullName: 'Sir Muhammad Ali',
      profilePicture: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      email: 'muhammad.ali@supremepublicschool.edu.pk',
      phone: '03456868698',
      cnic: '34603-1928374-1',
      qualification: 'M.Sc Mathematics (University of the Punjab), B.Ed',
      specialization: 'Mathematics & Advanced Statistics',
      experienceYears: 9,
      joiningDate: '2019-03-01',
      employmentStatus: 'active',
      department: 'Mathematics & Natural Sciences',
      assignedClasses: [
        { id: 'asgn-1', classId: 'cls-09', sectionId: 'sec-09-a', subjectId: 'sub-mth-9' },
        { id: 'asgn-2', classId: 'cls-10', sectionId: 'sec-10-a', subjectId: 'sub-mth-9' }
      ],
      assignedSubjects: ['sub-mth-9', 'sub-eng-9'],
      schoolId,
      salary: 55000
    },
    {
      id: 'tch-02',
      teacherCode: 'TCH-002',
      fullName: 'Madam Ayesha Siddiqua',
      profilePicture: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
      email: 'ayesha.siddiqua@supremepublicschool.edu.pk',
      phone: '03456868698',
      cnic: '34603-9182736-2',
      qualification: 'M.A Urdu Literature & Islamic Studies',
      specialization: 'Urdu, Islamiyat & Moral Education',
      experienceYears: 7,
      joiningDate: '2020-08-15',
      employmentStatus: 'active',
      department: 'Languages & Humanities',
      assignedClasses: [
        { id: 'asgn-3', classId: 'cls-09', sectionId: 'sec-09-a', subjectId: 'sub-urdu-9' },
        { id: 'asgn-4', classId: 'cls-09', sectionId: 'sec-09-a', subjectId: 'sub-isl-9' }
      ],
      assignedSubjects: ['sub-urdu-9', 'sub-isl-9', 'sub-pak-9'],
      schoolId,
      salary: 48000
    },
    {
      id: 'tch-03',
      teacherCode: 'TCH-003',
      fullName: 'Sir Tariq Mehmood',
      profilePicture: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
      email: 'tariq.mehmood@supremepublicschool.edu.pk',
      phone: '03456868698',
      cnic: '34603-5566778-1',
      qualification: 'M.Sc Physics (GCU Lahore)',
      specialization: 'Physics, Lab Practicals & Chemistry',
      experienceYears: 11,
      joiningDate: '2018-04-10',
      employmentStatus: 'active',
      department: 'Science & Laboratory',
      assignedClasses: [
        { id: 'asgn-5', classId: 'cls-09', sectionId: 'sec-09-a', subjectId: 'sub-phy-9' },
        { id: 'asgn-6', classId: 'cls-09', sectionId: 'sec-09-a', subjectId: 'sub-chm-9' }
      ],
      assignedSubjects: ['sub-phy-9', 'sub-chm-9', 'sub-bio-9'],
      schoolId,
      salary: 58000
    }
  ];

  const staff: Staff[] = [
    {
      id: 'stf-01',
      staffCode: 'STF-101',
      fullName: 'Rana Muhammad Asif',
      profilePicture: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
      email: 'asif.accounts@supremepublicschool.edu.pk',
      phone: '03456868698',
      cnic: '34603-4433221-1',
      department: 'Accountant',
      designation: 'Senior Bursar & Finance Manager',
      qualification: 'M.Com, PIPFA',
      joiningDate: '2019-01-15',
      employmentStatus: 'active',
      assignedModules: ['fees', 'reports', 'audit_logs'],
      schoolId,
      salary: 50000
    },
    {
      id: 'stf-02',
      staffCode: 'STF-102',
      fullName: 'Malik Zeeshan',
      profilePicture: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
      email: 'zeeshan.admin@supremepublicschool.edu.pk',
      phone: '03456868698',
      cnic: '34603-8877665-1',
      department: 'Admin Staff',
      designation: 'Admissions Coordinator & Receptionist',
      qualification: 'B.A, IT Diploma',
      joiningDate: '2021-06-01',
      employmentStatus: 'active',
      assignedModules: ['admissions', 'students', 'documents'],
      schoolId,
      salary: 35000
    }
  ];

  const students: Student[] = [
    {
      id: 'stu-01',
      studentCode: 'SPS-2025-001',
      registrationNumber: 'REG-2025-0811',
      firstName: 'Ahmed',
      lastName: 'Khan',
      fatherName: 'Muhammad Tariq Khan',
      motherName: 'Farzana Tariq',
      dob: '2010-06-15',
      gender: 'Male',
      cnicBForm: '34603-8271928-1',
      bloodGroup: 'B+',
      contactNumber: '03456868698',
      address: 'Main Street, Freoz Kay Nagra, Pasrur, Sialkot',
      profilePicture: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
      schoolId,
      academicSessionId: 'ses-2025-26',
      classId: 'cls-09',
      sectionId: 'sec-09-a',
      rollNumber: '01',
      admissionDate: '2021-04-10',
      previousSchool: 'Government High School Pasrur',
      status: 'active',
      guardian: {
        name: 'Muhammad Tariq Khan',
        relationship: 'Father',
        phone: '03456868698',
        email: 'tariq.khan@gmail.com',
        address: 'Freoz Kay Nagra, Pasrur',
        occupation: 'Agricultural Business & Landowner',
        cnic: '34603-1122334-1'
      },
      academicHistory: [
        {
          sessionId: 'ses-2024-25',
          sessionName: '2024–2025',
          classId: 'cls-08',
          className: 'Class 8',
          sectionId: 'sec-08-a',
          sectionName: 'Section A',
          rollNumber: '01',
          overallPercentage: 91.4,
          grade: 'A+',
          attendancePercent: 96.5,
          remarks: 'Outstanding performance, ranked 1st in Board assessment.',
          promotedTo: 'Class 9'
        }
      ]
    },
    {
      id: 'stu-02',
      studentCode: 'SPS-2025-002',
      registrationNumber: 'REG-2025-0812',
      firstName: 'Fatima',
      lastName: 'Noor',
      fatherName: 'Chaudhry Abdul Rehman',
      motherName: 'Kalsoom Bibi',
      dob: '2010-09-22',
      gender: 'Female',
      cnicBForm: '34603-9182731-2',
      bloodGroup: 'O+',
      contactNumber: '03456868698',
      address: 'Near Jamia Masjid, Freoz Kay Nagra, Pasrur',
      profilePicture: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
      schoolId,
      academicSessionId: 'ses-2025-26',
      classId: 'cls-09',
      sectionId: 'sec-09-a',
      rollNumber: '02',
      admissionDate: '2022-04-01',
      previousSchool: 'Supreme Junior Wing',
      status: 'active',
      guardian: {
        name: 'Chaudhry Abdul Rehman',
        relationship: 'Father',
        phone: '03456868698',
        email: 'abdul.rehman@gmail.com',
        address: 'Freoz Kay Nagra, Pasrur',
        occupation: 'Merchant & Trader'
      },
      academicHistory: []
    },
    {
      id: 'stu-03',
      studentCode: 'SPS-2025-003',
      registrationNumber: 'REG-2025-0813',
      firstName: 'Hamza',
      lastName: 'Bilal',
      fatherName: 'Muhammad Bilal Butt',
      motherName: 'Samina Bilal',
      dob: '2009-12-04',
      gender: 'Male',
      cnicBForm: '34603-3344556-1',
      bloodGroup: 'A+',
      contactNumber: '03456868698',
      address: 'Katchery Road, Pasrur, Sialkot',
      profilePicture: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
      schoolId,
      academicSessionId: 'ses-2025-26',
      classId: 'cls-10',
      sectionId: 'sec-10-a',
      rollNumber: '05',
      admissionDate: '2020-03-15',
      previousSchool: 'Army Public School Sialkot',
      status: 'active',
      guardian: {
        name: 'Muhammad Bilal Butt',
        relationship: 'Father',
        phone: '03456868698',
        email: 'bilal.butt@gmail.com',
        address: 'Pasrur, Sialkot',
        occupation: 'Govt. Officer'
      },
      academicHistory: []
    }
  ];

  const admissions: AdmissionApplication[] = [
    {
      id: 'adm-01',
      applicationNumber: 'ADM-2025-0104',
      studentName: 'Zainab Fatima',
      fatherName: 'Rana Khurram Shahzad',
      motherName: 'Nadia Khurram',
      dob: '2011-03-12',
      gender: 'Female',
      cnicBForm: '34603-7766554-2',
      phone: '03456868698',
      email: 'khurram.shahzad@gmail.com',
      appliedClassId: 'cls-09',
      previousSchool: 'Al-Huda Model School, Pasrur',
      previousMarksPercent: 88.5,
      guardianName: 'Rana Khurram Shahzad',
      guardianRelation: 'Father',
      guardianPhone: '03456868698',
      guardianOccupation: 'Advocate High Court',
      address: 'Civil Lines, Pasrur, District Sialkot',
      documents: [
        { id: 'doc-1', name: 'Birth Certificate / B-Form', fileType: 'pdf', fileUrl: '#', uploadedAt: '2025-08-20' },
        { id: 'doc-2', name: 'Previous School Leaving Certificate', fileType: 'pdf', fileUrl: '#', uploadedAt: '2025-08-20' }
      ],
      status: 'pending',
      applicationDate: '2025-08-20',
      schoolId
    },
    {
      id: 'adm-02',
      applicationNumber: 'ADM-2025-0105',
      studentName: 'Usman Ali Cheema',
      fatherName: 'Liaquat Ali Cheema',
      motherName: 'Tahira Liaquat',
      dob: '2010-07-19',
      gender: 'Male',
      cnicBForm: '34603-1199882-1',
      phone: '03456868698',
      email: 'liaquat.cheema@gmail.com',
      appliedClassId: 'cls-09',
      previousSchool: 'Beaconhouse Sialkot',
      previousMarksPercent: 92.0,
      guardianName: 'Liaquat Ali Cheema',
      guardianRelation: 'Father',
      guardianPhone: '03456868698',
      guardianOccupation: 'Exporter & Manufacturer',
      address: 'Village Feroz Kay Nagra, Pasrur',
      documents: [
        { id: 'doc-3', name: 'B-Form Copy', fileType: 'pdf', fileUrl: '#', uploadedAt: '2025-08-22' }
      ],
      status: 'under_review',
      applicationDate: '2025-08-22',
      schoolId
    },
    {
      id: 'adm-03',
      applicationNumber: 'ADM-2025-0106',
      studentName: 'Amina Bibi',
      fatherName: 'Muhammad Shakeel',
      motherName: 'Parveen Bibi',
      dob: '2015-11-05',
      gender: 'Female',
      cnicBForm: '34603-5544332-2',
      phone: '03456868698',
      email: 'shakeel.pasrur@gmail.com',
      appliedClassId: 'cls-01',
      previousSchool: 'SPS Playgroup Wing',
      previousMarksPercent: 95.0,
      guardianName: 'Muhammad Shakeel',
      guardianRelation: 'Father',
      guardianPhone: '03456868698',
      guardianOccupation: 'Store Proprietor',
      address: 'Main Bazaar, Feroz Kay Nagra, Pasrur',
      documents: [],
      status: 'pending',
      applicationDate: '2025-08-25',
      schoolId
    }
  ];

  const feeStructures: FeeStructure[] = [
    {
      id: 'fee-str-09',
      name: 'Class 9 (Matriculation Standard)',
      classId: 'cls-09',
      academicSessionId: 'ses-2025-26',
      breakdown: {
        tuitionFee: 3500,
        admissionFee: 5000,
        examFee: 1200,
        transportFee: 1500,
        libraryFee: 300,
        labFee: 800,
        otherCharges: 200,
        lateFinePerDay: 50
      },
      totalMonthlyAmount: 6300,
      schoolId
    },
    {
      id: 'fee-str-10',
      name: 'Class 10 (Board Exam Batch)',
      classId: 'cls-10',
      academicSessionId: 'ses-2025-26',
      breakdown: {
        tuitionFee: 3800,
        admissionFee: 0,
        examFee: 1500,
        transportFee: 1500,
        libraryFee: 300,
        labFee: 1000,
        otherCharges: 200,
        lateFinePerDay: 50
      },
      totalMonthlyAmount: 6800,
      schoolId
    }
  ];

  const feeVouchers: FeeVoucher[] = [
    {
      id: 'vch-01',
      voucherNumber: 'SPS-VCH-2025-08-01',
      studentId: 'stu-01',
      studentName: 'Ahmed Khan',
      classId: 'cls-09',
      sectionId: 'sec-09-a',
      rollNumber: '01',
      billingMonth: 'August 2025',
      issueDate: '2025-08-01',
      dueDate: '2025-08-15',
      breakdown: {
        tuitionFee: 3500,
        examFee: 0,
        transportFee: 1500,
        libraryFee: 300,
        labFee: 800,
        admissionFee: 0,
        otherCharges: 200,
        fine: 0
      },
      totalAmount: 6300,
      paidAmount: 6300,
      dueAmount: 0,
      status: 'paid',
      payments: [
        {
          paymentId: 'pay-001',
          amount: 6300,
          paymentDate: '2025-08-08',
          paymentMethod: 'bank_transfer',
          transactionRef: 'HBL-PK-9821873',
          receivedByUserName: 'Rana Muhammad Asif'
        }
      ],
      schoolId
    },
    {
      id: 'vch-02',
      voucherNumber: 'SPS-VCH-2025-08-02',
      studentId: 'stu-02',
      studentName: 'Fatima Noor',
      classId: 'cls-09',
      sectionId: 'sec-09-a',
      rollNumber: '02',
      billingMonth: 'August 2025',
      issueDate: '2025-08-01',
      dueDate: '2025-08-15',
      breakdown: {
        tuitionFee: 3500,
        examFee: 0,
        transportFee: 0,
        libraryFee: 300,
        labFee: 800,
        admissionFee: 0,
        otherCharges: 200,
        fine: 0
      },
      totalAmount: 4800,
      paidAmount: 0,
      dueAmount: 4800,
      status: 'due',
      payments: [],
      schoolId
    }
  ];

  const examinations: Examination[] = [
    {
      id: 'exam-first-semester',
      name: 'First Semester Examination 2025',
      type: 'Semester Exam',
      academicSessionId: 'ses-2025-26',
      classIds: ['cls-09', 'cls-10', 'cls-08', 'cls-07', 'cls-06'],
      startDate: '2025-09-15',
      endDate: '2025-09-26',
      status: 'published',
      schoolId
    },
    {
      id: 'exam-second-semester',
      name: 'Second Semester Examination 2026',
      type: 'Semester Exam',
      academicSessionId: 'ses-2025-26',
      classIds: ['cls-09', 'cls-10', 'cls-08', 'cls-07', 'cls-06'],
      startDate: '2026-02-10',
      endDate: '2026-02-22',
      status: 'published',
      schoolId
    },
    {
      id: 'exam-weekly-1',
      name: 'Weekly Assessment Test - Week 1',
      type: 'Weekly Test',
      academicSessionId: 'ses-2025-26',
      classIds: ['cls-09', 'cls-10'],
      startDate: '2025-08-10',
      endDate: '2025-08-14',
      status: 'completed',
      schoolId
    },
    {
      id: 'exam-monthly-aug',
      name: 'August Assessment Test 2025',
      type: 'Monthly Test',
      academicSessionId: 'ses-2025-26',
      classIds: ['cls-09', 'cls-10'],
      startDate: '2025-08-25',
      endDate: '2025-08-29',
      status: 'completed',
      schoolId
    }
  ];

  const examSchedules: ExamSubjectSchedule[] = [
    {
      id: 'sch-sub-1',
      examId: 'exam-first-semester',
      classId: 'cls-09',
      subjectId: 'sub-eng-9',
      examDate: '2025-09-15',
      startTime: '08:30 AM',
      endTime: '11:30 AM',
      totalMarks: 100,
      passingMarks: 40,
      roomNumber: 'Hall A'
    },
    {
      id: 'sch-sub-2',
      examId: 'exam-first-semester',
      classId: 'cls-09',
      subjectId: 'sub-mth-9',
      examDate: '2025-09-17',
      startTime: '08:30 AM',
      endTime: '11:30 AM',
      totalMarks: 100,
      passingMarks: 40,
      roomNumber: 'Hall A'
    }
  ];

  const examMarks: ExamMark[] = [
    // First Semester Marks (Ahmed Khan)
    {
      id: 'mrk-sem1-mth',
      examId: 'exam-first-semester',
      classId: 'cls-09',
      sectionId: 'sec-09-a',
      subjectId: 'sub-mth-9',
      studentId: 'stu-01',
      totalMarks: 100,
      obtainedMarks: 94,
      percentage: 94,
      grade: 'A+',
      passStatus: 'pass',
      remarks: 'Exceptional mathematical problem solving',
      uploadedByTeacherId: 'tch-01',
      updatedAt: '2025-09-30'
    },
    {
      id: 'mrk-sem1-eng',
      examId: 'exam-first-semester',
      classId: 'cls-09',
      sectionId: 'sec-09-a',
      subjectId: 'sub-eng-9',
      studentId: 'stu-01',
      totalMarks: 100,
      obtainedMarks: 88,
      percentage: 88,
      grade: 'A+',
      passStatus: 'pass',
      remarks: 'Fluent grammar and creative comprehension',
      uploadedByTeacherId: 'tch-01',
      updatedAt: '2025-09-30'
    },
    // Second Semester Marks (Ahmed Khan)
    {
      id: 'mrk-sem2-mth',
      examId: 'exam-second-semester',
      classId: 'cls-09',
      sectionId: 'sec-09-a',
      subjectId: 'sub-mth-9',
      studentId: 'stu-01',
      totalMarks: 100,
      obtainedMarks: 91,
      percentage: 91,
      grade: 'A+',
      passStatus: 'pass',
      remarks: 'Consistently outstanding performance.',
      uploadedByTeacherId: 'tch-01',
      updatedAt: '2026-02-25'
    },
    {
      id: 'mrk-sem2-eng',
      examId: 'exam-second-semester',
      classId: 'cls-09',
      sectionId: 'sec-09-a',
      subjectId: 'sub-eng-9',
      studentId: 'stu-01',
      totalMarks: 100,
      obtainedMarks: 85,
      percentage: 85,
      grade: 'A',
      passStatus: 'pass',
      remarks: 'Very active in literary activities and excellent scores.',
      uploadedByTeacherId: 'tch-01',
      updatedAt: '2026-02-25'
    },
    // August monthly test
    {
      id: 'mrk-01',
      examId: 'exam-monthly-aug',
      classId: 'cls-09',
      sectionId: 'sec-09-a',
      subjectId: 'sub-mth-9',
      studentId: 'stu-01',
      totalMarks: 100,
      obtainedMarks: 94,
      percentage: 94,
      grade: 'A+',
      passStatus: 'pass',
      remarks: 'Exceptional mathematical problem solving',
      uploadedByTeacherId: 'tch-01',
      updatedAt: '2025-08-30'
    },
    {
      id: 'mrk-02',
      examId: 'exam-monthly-aug',
      classId: 'cls-09',
      sectionId: 'sec-09-a',
      subjectId: 'sub-eng-9',
      studentId: 'stu-01',
      totalMarks: 100,
      obtainedMarks: 88,
      percentage: 88,
      grade: 'A+',
      passStatus: 'pass',
      remarks: 'Fluent grammar and creative comprehension',
      uploadedByTeacherId: 'tch-01',
      updatedAt: '2025-08-30'
    }
  ];

  const announcements: Announcement[] = [
    {
      id: 'anc-01',
      title: 'Supreme Public School Midterm Examination Schedule 2025–26',
      description: 'All parents and students are hereby informed that First Term Midterm Examinations will commence from September 15, 2025. Please clear any outstanding fee vouchers prior to exam roll-slip issuance.',
      priority: 'high',
      targetAudience: 'all',
      authorName: 'Prof. Dr. Haris Mahmood',
      authorRole: 'Principal',
      publishedAt: '2025-08-25',
      schoolId
    },
    {
      id: 'anc-02',
      title: 'School Campus Timing Update (Winter Schedule)',
      description: 'Please note morning assembly starts strictly at 07:45 AM. Gates close at 08:00 AM sharp to maintain discipline and punctuality.',
      priority: 'normal',
      targetAudience: 'all',
      authorName: 'Engr. Junaid Babar',
      authorRole: 'Administrator',
      publishedAt: '2025-08-27',
      schoolId
    }
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'notif-01',
      userId: 'usr-02',
      title: 'New Admission Application Submitted',
      message: 'Zainab Fatima applied for Class 9. Application #ADM-2025-0104 requires administrative review.',
      type: 'admission',
      isRead: false,
      linkModule: 'admissions',
      createdAt: '2025-08-28T08:30:00Z'
    },
    {
      id: 'notif-02',
      userId: 'usr-02',
      title: 'Fee Collection Received',
      message: 'Ahmed Khan (Class 9-A) paid fee voucher SPS-VCH-2025-08-01 for Rs. 6,300.',
      type: 'fee',
      isRead: false,
      linkModule: 'fees',
      createdAt: '2025-08-28T09:15:00Z'
    }
  ];

  const auditLogs: AuditLog[] = [
    // --- SUSPICIOUS & SECURITY THREAT LOGS ---
    {
      id: 'log-sec-01',
      timestamp: '2025-08-28T09:42:15Z',
      userId: 'unknown',
      userName: 'Anonymous (Failed Auth)',
      userRole: 'unknown',
      action: 'FAILED_LOGIN_BRUTEFORCE',
      module: 'Security & Auth',
      category: 'suspicious',
      description: '5 consecutive failed password attempts detected for username "admin" from unverified foreign IP.',
      details: 'Failed auth threshold triggered (5 attempts in 40s). Request origin header: Python-requests/2.28.1. IP temporarily rate-limited.',
      ipAddress: '194.26.29.112',
      severity: 'critical',
      isSuspicious: true,
      threatLevel: 'CRITICAL',
      device: 'Headless Chrome / Linux Automated Agent',
      location: 'Kyiv / Open VPN Relay',
      status: 'blocked'
    },
    {
      id: 'log-sec-02',
      timestamp: '2025-08-28T09:18:22Z',
      userId: 'usr-04',
      userName: 'Ahmed Khan (Student)',
      userRole: 'student',
      action: 'UNAUTHORIZED_API_ACCESS_ATTEMPT',
      module: 'Examination System',
      category: 'suspicious',
      description: 'Student account attempted restricted POST request to `/api/exam-marks/batch-update`. Forbidden (403).',
      details: 'Request attempted to modify chemistry practical scores for student ID stu-01. Access blocked by RBAC security filter.',
      ipAddress: '182.185.142.12',
      severity: 'danger',
      isSuspicious: true,
      threatLevel: 'HIGH',
      device: 'Chrome 124 / Android 14',
      location: 'Pasrur, Sialkot, PK',
      status: 'blocked'
    },
    {
      id: 'log-sec-03',
      timestamp: '2025-08-28T02:47:09Z',
      userId: 'usr-03',
      userName: 'Bursar / Accountant',
      userRole: 'staff',
      action: 'OFF_HOURS_FINANCIAL_ACCESS',
      module: 'Fee Management',
      category: 'suspicious',
      description: 'Financial ledger & voucher registers accessed outside standard campus hours (02:47 AM PKT).',
      details: 'User authenticated from new Mac OS device fingerprint. No voucher edits performed; read-only fee list queried.',
      ipAddress: '39.40.118.89',
      severity: 'warning',
      isSuspicious: true,
      threatLevel: 'MEDIUM',
      device: 'Safari 17 / macOS Sonoma',
      location: 'Sialkot Cantt, PK',
      status: 'flagged'
    },
    {
      id: 'log-sec-04',
      timestamp: '2025-08-27T16:15:30Z',
      userId: 'unknown',
      userName: 'Public Web Visitor',
      userRole: 'unknown',
      action: 'SQL_INJECTION_PATTERN_INTERCEPTED',
      module: 'Admission Portal',
      category: 'suspicious',
      description: 'Web Application Firewall intercepted SQL pattern in admission search input query: "\' OR 1=1 --".',
      details: 'Payload sanitized automatically. Zero backend impact. Client IP logged in security threat blacklist.',
      ipAddress: '103.255.4.18',
      severity: 'critical',
      isSuspicious: true,
      threatLevel: 'CRITICAL',
      device: 'Firefox 126 / Windows 11',
      location: 'Lahore, PK',
      status: 'blocked'
    },
    {
      id: 'log-sec-05',
      timestamp: '2025-08-27T14:02:11Z',
      userId: 'usr-02',
      userName: 'Engr. Junaid Babar',
      userRole: 'admin',
      action: 'GEO_IP_VELOCITY_ANOMALY',
      module: 'Session Security',
      category: 'suspicious',
      description: 'Session anomaly: User IP switched from Sialkot (182.185.x.x) to Frankfurt (159.69.x.x) in under 8 minutes.',
      details: 'Probable commercial VPN or corporate proxy activation. Session token validated via 2-Factor OTP.',
      ipAddress: '159.69.80.201',
      severity: 'warning',
      isSuspicious: true,
      threatLevel: 'LOW',
      device: 'Edge 125 / Windows 11',
      location: 'Frankfurt / Hetzner Cloud Proxy',
      status: 'flagged'
    },

    // --- STUDENT ACTIVITIES LOGS ---
    {
      id: 'log-stu-01',
      timestamp: '2025-08-28T09:12:40Z',
      userId: 'usr-04',
      userName: 'Ahmed Khan',
      userRole: 'student',
      action: 'STUDENT_PORTAL_LOGIN',
      module: 'Student Portal',
      category: 'student',
      description: 'Student logged in to view academic dashboard and attendance summary.',
      details: 'Login successful via biometric touch ID on mobile browser. Class 9-A.',
      ipAddress: '182.185.142.12',
      severity: 'info',
      isSuspicious: false,
      threatLevel: 'LOW',
      device: 'Chrome 124 / Android 14',
      location: 'Pasrur, Sialkot, PK',
      status: 'success'
    },
    {
      id: 'log-stu-02',
      timestamp: '2025-08-28T09:14:05Z',
      userId: 'usr-04',
      userName: 'Ahmed Khan',
      userRole: 'student',
      action: 'FEE_VOUCHER_DOWNLOADED',
      module: 'Fee Management',
      category: 'student',
      description: 'Downloaded official 3-Copy Bank Fee Voucher for August 2025 (Challan #SPS-VCH-2025-08-01).',
      details: 'PDF generation completed (142 KB). Payable amount PKR 6,300.',
      ipAddress: '182.185.142.12',
      severity: 'info',
      isSuspicious: false,
      threatLevel: 'LOW',
      device: 'Chrome 124 / Android 14',
      location: 'Pasrur, Sialkot, PK',
      status: 'success'
    },
    {
      id: 'log-stu-03',
      timestamp: '2025-08-27T18:40:22Z',
      userId: 'stu-02',
      userName: 'Fatima Noor',
      userRole: 'student',
      action: 'ANNUAL_TRANSCRIPT_VIEWED',
      module: 'Examinations',
      category: 'student',
      description: 'Viewed 2-Semester Consolidated Academic Transcript (Obtained Grade: A+ / 91.2%).',
      details: 'Transcripts viewed online with teacher remarks & verified QR validation seal.',
      ipAddress: '182.185.190.45',
      severity: 'info',
      isSuspicious: false,
      threatLevel: 'LOW',
      device: 'Safari / iPhone 15 Pro',
      location: 'Pasrur, Sialkot, PK',
      status: 'success'
    },
    {
      id: 'log-stu-04',
      timestamp: '2025-08-27T17:10:00Z',
      userId: 'stu-03',
      userName: 'Hamza Bilal',
      userRole: 'student',
      action: 'HOMEWORK_FILE_SUBMITTED',
      module: 'Academics & LMS',
      category: 'student',
      description: 'Uploaded Mathematics Assignment #4 (Quadratic Equations Chapter 2).',
      details: 'File: Hamza_Bilal_Math_Ch2.pdf (1.8 MB) assigned to Sir Tariq Mahmood.',
      ipAddress: '39.50.21.14',
      severity: 'info',
      isSuspicious: false,
      threatLevel: 'LOW',
      device: 'Chrome / Windows 10',
      location: 'Pasrur, Sialkot, PK',
      status: 'success'
    },
    {
      id: 'log-stu-05',
      timestamp: '2025-08-26T20:30:12Z',
      userId: 'usr-04',
      userName: 'Ahmed Khan',
      userRole: 'student',
      action: 'SECURITY_PASSWORD_UPDATED',
      module: 'Account Settings',
      category: 'student',
      description: 'Student successfully changed portal login security password and refreshed active session.',
      details: 'Password complexity requirements satisfied (length 10+, special characters).',
      ipAddress: '182.185.142.12',
      severity: 'info',
      isSuspicious: false,
      threatLevel: 'LOW',
      device: 'Chrome / Android 14',
      location: 'Pasrur, Sialkot, PK',
      status: 'success'
    },

    // --- TEACHER ACTIVITIES LOGS ---
    {
      id: 'log-tch-01',
      timestamp: '2025-08-28T08:35:10Z',
      userId: 'tch-01',
      userName: 'Sir Tariq Mahmood',
      userRole: 'teacher',
      action: 'DAILY_ATTENDANCE_RECORDED',
      module: 'Attendance Module',
      category: 'teacher',
      description: 'Recorded morning roll call for Class 9-Section A (38 Students: 36 Present, 2 Absent).',
      details: 'Absentees marked: Roll #14 (Zubair), Roll #22 (Bilal). SMS alert triggered to guardians.',
      ipAddress: '192.168.1.45',
      severity: 'info',
      isSuspicious: false,
      threatLevel: 'LOW',
      device: 'Faculty Tablet / Samsung Tab A9',
      location: 'Campus WiFi (Classroom 9-A)',
      status: 'success'
    },
    {
      id: 'log-tch-02',
      timestamp: '2025-08-28T07:50:00Z',
      userId: 'tch-01',
      userName: 'Sir Tariq Mahmood',
      userRole: 'teacher',
      action: 'EXAM_MARKS_BATCH_UPLOAD',
      module: 'Examinations',
      category: 'teacher',
      description: 'Uploaded August Monthly Test marks for Class 9-A Mathematics (42 Student Records).',
      details: 'Total marks: 100. Average Class Score: 78.4%. Highest marks: 98 (Zainab Fatima).',
      ipAddress: '192.168.1.45',
      severity: 'info',
      isSuspicious: false,
      threatLevel: 'LOW',
      device: 'Faculty Desktop / Windows 11',
      location: 'Staff Room Computer 3',
      status: 'success'
    },
    {
      id: 'log-tch-03',
      timestamp: '2025-08-27T12:15:44Z',
      userId: 'tch-02',
      userName: 'Madam Ayesha Siddiqua',
      userRole: 'teacher',
      action: 'SYLLABUS_PROGRESS_UPDATED',
      module: 'Academic Tracking',
      category: 'teacher',
      description: 'Updated syllabus milestone for Class 10 Biology (Chapter 6: Genetics completed 100%).',
      details: 'Practical lab session marked as conducted in Biology Lab #1.',
      ipAddress: '192.168.1.48',
      severity: 'info',
      isSuspicious: false,
      threatLevel: 'LOW',
      device: 'Staff Laptop / Lenovo ThinkPad',
      location: 'Science Lab 2',
      status: 'success'
    },
    {
      id: 'log-tch-04',
      timestamp: '2025-08-26T14:45:10Z',
      userId: 'tch-03',
      userName: 'Sir Muhammad Usman',
      userRole: 'teacher',
      action: 'LEAVE_APPLICATION_SUBMITTED',
      module: 'Staff Management',
      category: 'teacher',
      description: 'Submitted casual leave application for 29-Aug-2025 (Medical Consultation).',
      details: 'Proxy duty assigned to Sir Farhan Ali for 3rd and 5th period.',
      ipAddress: '39.40.12.80',
      severity: 'info',
      isSuspicious: false,
      threatLevel: 'LOW',
      device: 'Mobile Safari / iOS 17',
      location: 'Pasrur, Sialkot',
      status: 'success'
    },

    // --- PRINCIPAL LOGS ---
    {
      id: 'log-prn-01',
      timestamp: '2025-08-28T09:00:15Z',
      userId: 'usr-01',
      userName: 'Prof. Dr. Haris Mahmood',
      userRole: 'principal',
      action: 'ADMISSION_FINAL_APPROVAL',
      module: 'Admissions',
      category: 'principal',
      description: 'Approved official admission application #ADM-2025-0104 for student Zainab Fatima (Class 9).',
      details: 'Merit score verified: 88.5%. Section assigned: 9-A. Welcome kit notification dispatched.',
      ipAddress: '192.168.1.10',
      severity: 'info',
      isSuspicious: false,
      threatLevel: 'LOW',
      device: 'Executive iPad Pro / iPadOS 17',
      location: 'Principal Executive Office',
      status: 'success'
    },
    {
      id: 'log-prn-02',
      timestamp: '2025-08-27T11:30:00Z',
      userId: 'usr-01',
      userName: 'Prof. Dr. Haris Mahmood',
      userRole: 'principal',
      action: 'FEE_CONCESSION_APPROVED',
      module: 'Fee Management',
      category: 'principal',
      description: 'Approved 25% special kinship fee concession for Roll #12 (Sibling Policy).',
      details: 'Discount voucher adjusted from Rs. 6,300 to Rs. 4,725 starting September billing cycle.',
      ipAddress: '192.168.1.10',
      severity: 'info',
      isSuspicious: false,
      threatLevel: 'LOW',
      device: 'Executive Desktop / iMac',
      location: 'Principal Executive Office',
      status: 'success'
    },
    {
      id: 'log-prn-03',
      timestamp: '2025-08-25T15:20:00Z',
      userId: 'usr-01',
      userName: 'Prof. Dr. Haris Mahmood',
      userRole: 'principal',
      action: 'EXAM_DATESHEET_OFFICIAL_SIGN',
      module: 'Examinations',
      category: 'principal',
      description: 'Officially endorsed and published Midterm Examination Date-Sheet 2025–26.',
      details: 'Published to all parent portals, notice boards, and student app streams.',
      ipAddress: '192.168.1.10',
      severity: 'info',
      isSuspicious: false,
      threatLevel: 'LOW',
      device: 'Executive Desktop / iMac',
      location: 'Principal Executive Office',
      status: 'success'
    },
    {
      id: 'log-prn-04',
      timestamp: '2025-08-24T10:10:00Z',
      userId: 'usr-01',
      userName: 'Prof. Dr. Haris Mahmood',
      userRole: 'principal',
      action: 'FACULTY_PROMOTION_ENDORSED',
      module: 'Faculty Roster',
      category: 'principal',
      description: 'Endorsed promotion of Madam Bushra Riaz to Head of Department (Languages).',
      details: 'Annual appraisal score: 96/100. Effective immediately with revised salary grade.',
      ipAddress: '192.168.1.10',
      severity: 'info',
      isSuspicious: false,
      threatLevel: 'LOW',
      device: 'Executive iPad Pro',
      location: 'Principal Executive Office',
      status: 'success'
    },

    // --- ADMIN LOGS ---
    {
      id: 'log-adm-01',
      timestamp: '2025-08-28T08:00:00Z',
      userId: 'usr-02',
      userName: 'Engr. Junaid Babar',
      userRole: 'admin',
      action: 'SYSTEM_STARTUP_INITIALIZATION',
      module: 'Core System',
      category: 'admin',
      description: 'Supreme Public School ERP initialized with active session 2025–2026.',
      details: 'Loaded 10 active classes, 18 faculty members, 320 enrolled students, and BISE Gujranwala grading rubrics.',
      ipAddress: '127.0.0.1',
      severity: 'info',
      isSuspicious: false,
      threatLevel: 'LOW',
      device: 'Server Gateway / Node.js 20',
      location: 'SPS Pasrur Main Server Room',
      status: 'success'
    },
    {
      id: 'log-adm-02',
      timestamp: '2025-08-28T07:15:30Z',
      userId: 'usr-02',
      userName: 'Engr. Junaid Babar',
      userRole: 'admin',
      action: 'BATCH_FEE_VOUCHERS_GENERATED',
      module: 'Fee Management',
      category: 'admin',
      description: 'Executed monthly batch voucher generator for August 2025 (320 Vouchers created).',
      details: 'Calculated tuition, science lab, transport & exam fees totaling PKR 1,845,000.',
      ipAddress: '192.168.1.5',
      severity: 'info',
      isSuspicious: false,
      threatLevel: 'LOW',
      device: 'Admin Station #1 / Windows 11',
      location: 'Main Administrative Office',
      status: 'success'
    },
    {
      id: 'log-adm-03',
      timestamp: '2025-08-27T09:45:00Z',
      userId: 'usr-02',
      userName: 'Engr. Junaid Babar',
      userRole: 'admin',
      action: 'STUDENT_BATCH_PROMOTION_EXECUTED',
      module: 'Student Lifecycle',
      category: 'admin',
      description: 'Promoted 48 students from Class 8-A to Class 9-A for Academic Session 2025–2026.',
      details: 'Audit trail recorded 48 student record mutations with archival of previous class marks.',
      ipAddress: '192.168.1.5',
      severity: 'info',
      isSuspicious: false,
      threatLevel: 'LOW',
      device: 'Admin Station #1 / Windows 11',
      location: 'Main Administrative Office',
      status: 'success'
    },
    {
      id: 'log-adm-04',
      timestamp: '2025-08-26T16:00:00Z',
      userId: 'usr-02',
      userName: 'Engr. Junaid Babar',
      userRole: 'admin',
      action: 'ENCRYPTED_BACKUP_SNAPSHOT_SAVED',
      module: 'Database & Maintenance',
      category: 'admin',
      description: 'Generated complete encrypted system snapshot backup (Archive size: 48.6 MB).',
      details: 'Backup verified and synced to redundant cloud vault with SHA-256 integrity hash: 8f92a...c04e.',
      ipAddress: '192.168.1.5',
      severity: 'info',
      isSuspicious: false,
      threatLevel: 'LOW',
      device: 'Admin Station #1 / Windows 11',
      location: 'Main Administrative Office',
      status: 'success'
    },
    {
      id: 'log-adm-05',
      timestamp: '2025-08-25T11:20:00Z',
      userId: 'usr-02',
      userName: 'Engr. Junaid Babar',
      userRole: 'admin',
      action: 'CLOUDINARY_CREDENTIALS_CONFIGURED',
      module: 'Cloud Storage & CDN',
      category: 'admin',
      description: 'Updated Cloudinary secure credentials and upload preset for student photo documents.',
      details: 'Cloud name "supreme-public-school" verified with secure TLS 1.3 handshake.',
      ipAddress: '192.168.1.5',
      severity: 'info',
      isSuspicious: false,
      threatLevel: 'LOW',
      device: 'Admin Station #1 / Windows 11',
      location: 'Main Administrative Office',
      status: 'success'
    }
  ];

  const documents: DocumentItem[] = [
    {
      id: 'doc-01',
      title: 'SPS Academic Calendar 2025–2026',
      fileName: 'SPS Academic Calendar 2025–2026.pdf',
      category: 'institutional',
      fileType: 'pdf',
      fileSize: '1.8 MB',
      uploadedAt: '2025-08-01',
      uploadedBy: 'Admin Office',
      accessRoles: ['admin', 'principal', 'teacher', 'student']
    }
  ];

  // Attendance records start clean (empty until marked via Attendance Module)
  const attendance: AttendanceRecord[] = [];
  const teacherAttendance: TeacherAttendanceRecord[] = [];

  return {
    schools,
    academicSessions,
    classes,
    sections,
    subjects,
    teachers: [],
    staff: [],
    students: [],
    users,
    admissions: [],
    attendance: [],
    teacherAttendance: [],
    examinations: [],
    examSchedules: [],
    examMarks: [],
    studentProgress: [],
    feeStructures: [],
    feeVouchers: [],
    periods: [
      { id: 'prd-1', periodNumber: 1, name: '1st Period', startTime: '08:00 AM', endTime: '08:40 AM', type: 'Lecture' },
      { id: 'prd-2', periodNumber: 2, name: '2nd Period', startTime: '08:40 AM', endTime: '09:20 AM', type: 'Lecture' },
      { id: 'prd-3', periodNumber: 3, name: '3rd Period', startTime: '09:20 AM', endTime: '10:00 AM', type: 'Lecture' },
      { id: 'prd-break', periodNumber: 0, name: 'Break / Recess', startTime: '10:00 AM', endTime: '10:20 AM', type: 'Break' },
      { id: 'prd-4', periodNumber: 4, name: '4th Period', startTime: '10:20 AM', endTime: '11:00 AM', type: 'Lecture' },
      { id: 'prd-5', periodNumber: 5, name: '5th Period', startTime: '11:00 AM', endTime: '11:40 AM', type: 'Lecture' },
      { id: 'prd-6', periodNumber: 6, name: '6th Period', startTime: '11:40 AM', endTime: '12:20 PM', type: 'Lecture' },
      { id: 'prd-7', periodNumber: 7, name: '7th Period', startTime: '12:20 PM', endTime: '01:00 PM', type: 'Lecture' }
    ],
    timetables: [],
    announcements: [],
    notifications: [],
    auditLogs: [],
    documents: []
  };
}
