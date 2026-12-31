export type UserRole = 'admin' | 'principal' | 'teacher' | 'student' | 'staff';

export interface RolePermissionDefinition {
  role: UserRole;
  displayName: string;
  description: string;
  badgeColor: string;
  defaultPermissions: string[];
}

export interface UserPermissionModule {
  id: string;
  name: string;
  category: string;
  description: string;
  actions: {
    key: string;
    label: string;
    description?: string;
  }[];
}

export interface User {
  id: string;
  username: string;
  email: string;
  name: string;
  role: UserRole;
  avatar: string;
  phone?: string;
  schoolId: string;
  linkedEntityId?: string; // studentId, teacherId, staffId
  status: 'active' | 'inactive' | 'suspended';
  permissions: string[];
  createdAt: string;
  password?: string;
  passwordUpdatedAt?: string;
}

export interface School {
  id: string;
  name: string;
  logo: string;
  regNumber: string;
  address: string;
  contactNumber: string;
  email: string;
  website: string;
  verificationDomain?: string;
  principalName: string;
  principalPhoto?: string;
  principalImage?: string;
  principalSignature?: string;
  currentAcademicSessionId: string;
  status: 'active' | 'inactive';
  description?: string;
  timing?: string;
  workingDays?: string;
  themeColor?: string;
  motto?: string;
  // Aliases for component convenience
  code?: string;
  phone?: string;
}

export interface AcademicSession {
  id: string;
  schoolId: string;
  name: string; // e.g. "2025–2026"
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  status?: 'active' | 'archived' | 'upcoming';
}

export interface AttachedDocumentsChecklist {
  birthCertificate: boolean;
  leavingCertificate: boolean;
  reportCard: boolean;
  photographs: boolean;
  studentBForm: boolean;
  parentCnic: boolean;
}

export interface EmergencyContactInfo {
  name: string;
  relationship: string;
  phone: string;
}

export interface DeclarationInfo {
  parentSignatureName: string;
  applicantSignatureName?: string;
  date: string;
  isAgreed: boolean;
}

export interface GuardianInfo {
  name: string;
  relationship: string;
  phone: string;
  email: string;
  address: string;
  occupation: string;
  cnic?: string;
}

export interface AcademicHistoryEntry {
  sessionId: string;
  sessionName: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  rollNumber: string;
  overallPercentage: number;
  grade: string;
  attendancePercent: number;
  remarks: string;
  promotedTo?: string;
}

export interface Student {
  id: string;
  studentCode: string; // e.g. "STU-2025-001"
  registrationNumber: string;
  firstName: string;
  lastName: string;
  fullName?: string;
  fatherName: string;
  fatherOccupation?: string;
  fatherPhone?: string;
  motherName: string;
  motherOccupation?: string;
  motherPhone?: string;
  dob: string;
  gender: 'Male' | 'Female' | 'Other';
  nationality?: string;
  religion?: string;
  cnicBForm: string;
  bloodGroup: string;
  contactNumber: string;
  email?: string;
  address: string; // Permanent or general
  permanentAddress?: string;
  currentAddress?: string;
  profilePicture: string;
  schoolId: string;
  academicSessionId: string;
  classId: string;
  sectionId: string;
  rollNumber: string;
  admissionDate: string;
  previousSchool: string;
  previousClassCompleted?: string;
  previousRollNumber?: string;
  previousPercentageGrade?: string;
  previousMarksPercent?: number;
  previousGradeScore?: string;
  status: 'active' | 'graduated' | 'transferred' | 'withdrawn' | 'suspended';
  guardian: GuardianInfo;
  emergencyContactInfo?: EmergencyContactInfo;
  documentsChecklist?: AttachedDocumentsChecklist;
  declaration?: DeclarationInfo;
  academicHistory: AcademicHistoryEntry[];
  emergencyContact?: string;
  portalCredentials?: StudentCredentials;
  totalPendingFees?: number;
}

export interface StudentCredentials {
  username: string;
  password?: string;
  defaultPassword?: string;
  studentCode?: string;
  registrationNumber?: string;
  applicationNumber?: string;
  email?: string;
  studentName?: string;
  fatherName?: string;
  className?: string;
  sectionName?: string;
  rollNumber?: string;
  portalUrl?: string;
  status?: string;
}

export interface TeacherAssignment {
  id: string;
  classId: string;
  sectionId: string;
  subjectId: string;
}

export interface Teacher {
  id: string;
  teacherCode: string; // e.g. "TCH-101"
  fullName: string;
  profilePicture: string;
  email: string;
  phone: string;
  cnic: string;
  qualification: string;
  specialization: string;
  experienceYears: number;
  joiningDate: string;
  employmentStatus: 'active' | 'leave' | 'inactive';
  department: string;
  designation?: string; // e.g. "Principal", "Academic Incharge", "Senior Teacher"
  assignedClasses: (TeacherAssignment | string)[];
  assignedSubjects: string[]; // Subject IDs
  schoolId: string;
  salary?: number;
}

export interface Staff {
  id: string;
  staffCode: string; // e.g. "STF-201"
  fullName: string;
  profilePicture: string;
  email: string;
  phone: string;
  cnic: string;
  department: 'Accountant' | 'Receptionist' | 'Librarian' | 'Clerk' | 'IT Staff' | 'Security Staff' | 'Admin Staff';
  designation: string;
  qualification: string;
  joiningDate: string;
  employmentStatus: 'active' | 'leave' | 'inactive';
  assignedModules: string[];
  schoolId: string;
  salary?: number;
}

export interface ClassItem {
  id: string;
  name: string; // e.g. "Class 9", "Class 10"
  gradeLevel: number;
  schoolId: string;
  classTeacherId?: string;
  description?: string;
}

export interface Section {
  id: string;
  classId: string;
  name: string; // e.g. "Section A", "Section B"
  maxCapacity: number;
  roomNumber: string;
}

export interface Subject {
  id: string;
  classId: string;
  sectionId?: string;
  name: string; // "Mathematics", "Physics"
  code: string; // "MTH-09"
  totalMarks: number;
  passingMarks: number;
  defaultTeacherId?: string;
  assignedTeacherIds?: string[];
  type?: 'core' | 'elective';
  bookNote?: string;
}

export interface AdmissionDocument {
  id: string;
  name: string;
  fileType: string;
  fileUrl: string;
  uploadedAt: string;
  cloudinaryPublicId?: string;
  category?: string;
}

export interface CloudinaryUploadResult {
  url: string;
  secure_url: string;
  public_id: string;
  format?: string;
  bytes?: number;
  width?: number;
  height?: number;
  original_filename?: string;
  provider: 'cloudinary' | 'local_fallback' | 'preset_direct';
  message?: string;
}

export interface CloudinaryConfig {
  cloudName: string;
  uploadPreset?: string;
  isConfigured: boolean;
  apiKeyMasked?: string;
}

export interface AdmissionApplication {
  id: string;
  academicSessionId?: string;
  applicationNumber: string;
  profilePicture?: string;
  // 1. Personal Details
  studentName: string;
  dob: string;
  gender: 'Male' | 'Female' | 'Other';
  nationality?: string;
  religion?: string;
  bloodGroup?: string;
  cnicBForm?: string;

  // 2. Contact Information
  permanentAddress?: string;
  currentAddress?: string;
  address: string; // backward compat fallback
  phone: string;
  email: string;

  // 3. Academic Information
  appliedClassId: string;
  previousSchool: string;
  previousClassCompleted?: string;
  previousRollNumber?: string;
  previousMarksPercent: number;
  previousGradeScore?: string;

  // 4. Parent / Guardian Details
  fatherName: string;
  fatherOccupation?: string;
  fatherPhone?: string;
  motherName: string;
  motherOccupation?: string;
  motherPhone?: string;
  guardianName?: string;
  guardianRelation?: string;
  guardianPhone?: string;
  guardianOccupation?: string;

  // 5. Emergency Contact
  emergencyContact?: {
    name: string;
    relationship: string;
    phone: string;
  };

  // 6. Documents Attached (Checklist)
  documentsChecklist?: AttachedDocumentsChecklist;
  documents: AdmissionDocument[];
  documentUrls?: Record<string, string>;

  // 7. Declaration & Signature
  declaration?: DeclarationInfo;

  status: 'pending' | 'under_review' | 'approved' | 'rejected' | 'completed';
  applicationDate: string;
  reviewDate?: string;
  reviewNotes?: string;
  assignedClassId?: string;
  assignedSectionId?: string;
  assignedRollNumber?: string;
  schoolId: string;
  portalCredentials?: StudentCredentials;
}

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'leave';

export interface AttendanceRecord {
  id: string;
  academicSessionId?: string;
  date: string; // YYYY-MM-DD
  classId: string;
  sectionId: string;
  studentId: string;
  status: AttendanceStatus;
  remarks?: string;
  markedByUserId: string;
  markedAt: string;
}

export interface TeacherAttendanceRecord {
  id: string;
  academicSessionId?: string;
  date: string; // YYYY-MM-DD
  teacherId: string;
  status: AttendanceStatus;
  checkInTime?: string;
  checkOutTime?: string;
  remarks?: string;
  markedByUserId: string;
  markedAt: string;
}

export interface Examination {
  id: string;
  name: string; // "Midterm Examination 2025"
  type: 'Weekly Test' | 'Monthly Test' | 'Semester Exam' | 'Mid Term' | 'Final Term' | 'Annual Examination' | 'Quiz';
  academicSessionId: string;
  classIds: string[];
  startDate: string;
  endDate: string;
  status: 'scheduled' | 'ongoing' | 'completed' | 'published';
  schoolId: string;
}

export interface ExamSubjectSchedule {
  id: string;
  academicSessionId?: string;
  examId: string;
  classId: string;
  subjectId: string;
  examDate: string;
  startTime: string;
  endTime: string;
  totalMarks: number;
  passingMarks: number;
  roomNumber: string;
}

export interface ExamMark {
  id: string;
  academicSessionId?: string;
  examId: string;
  classId: string;
  sectionId: string;
  subjectId: string;
  studentId: string;
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  grade: string;
  passStatus: 'pass' | 'fail';
  remarks: string;
  uploadedByTeacherId: string;
  updatedAt: string;
}

export interface StudentProgressEntry {
  id: string;
  studentId: string;
  classId: string;
  sectionId: string;
  subjectId: string;
  academicSessionId: string;
  testType: 'Quiz' | 'Assignment' | 'Monthly Test' | 'Midterm' | 'Final Exam';
  title: string;
  date: string;
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  grade: string;
  remarks: 'Outstanding Performance' | 'Excellent' | 'Good' | 'Needs Improvement' | 'Poor Attendance' | string;
  teacherId: string;
}

export interface FeeStructureBreakdown {
  tuitionFee: number;
  admissionFee: number;
  examFee: number;
  transportFee: number;
  libraryFee: number;
  labFee: number;
  otherCharges: number;
  lateFinePerDay: number;
}

export interface FeeStructure {
  id: string;
  name: string;
  classId: string;
  academicSessionId: string;
  breakdown: FeeStructureBreakdown;
  totalMonthlyAmount: number;
  schoolId: string;
}

export interface FeePaymentRecord {
  paymentId: string;
  amount: number;
  paymentDate: string;
  paymentMethod: 'cash' | 'bank_transfer' | 'online' | 'cheque';
  transactionRef?: string;
  receivedByUserName: string;
}

export interface FeeVoucher {
  id: string;
  academicSessionId?: string;
  voucherNumber: string; // e.g. "VCH-2025-08-012"
  studentId: string;
  studentName: string;
  classId: string;
  sectionId: string;
  rollNumber: string;
  billingMonth: string; // "August 2025"
  issueDate: string;
  dueDate: string;
  breakdown: {
    tuitionFee: number;
    examFee: number;
    transportFee: number;
    libraryFee: number;
    labFee: number;
    admissionFee: number;
    otherCharges: number;
    fine: number;
  };
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  status: 'paid' | 'partial' | 'due' | 'overdue';
  payments: FeePaymentRecord[];
  notes?: string;
  schoolId: string;
}

export interface SchoolPeriod {
  id: string;
  periodNumber: number;
  name: string;
  startTime: string;
  endTime: string;
  type: 'Lecture' | 'Break' | 'Assembly' | 'Library' | 'Sports' | 'Lab';
}

export interface TimetablePeriod {
  periodNumber: number;
  startTime: string;
  endTime: string;
  subjectId: string;
  teacherId: string;
  room: string;
}

export interface TimetableSlot {
  id?: string;
  academicSessionId?: string;
  day: string;
  classId: string;
  sectionId: string;
  periodNumber: number;
  periodId?: string;
  subjectId: string;
  subjectName: string;
  teacherId: string;
  teacherName: string;
  roomNumber: string;
  customStartTime?: string;
  customEndTime?: string;
}

export interface TimetableDay {
  id: string;
  classId: string;
  sectionId: string;
  dayOfWeek: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  periods: TimetablePeriod[];
}

export interface Announcement {
  id: string;
  title: string;
  description: string;
  priority: 'urgent' | 'high' | 'normal';
  targetAudience: 'all' | 'students' | 'teachers' | 'staff' | 'specific_class';
  targetClassId?: string;
  targetSectionId?: string;
  authorName: string;
  authorRole: string;
  publishedAt: string;
  expiresAt?: string;
  schoolId: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'fee' | 'exam' | 'attendance' | 'announcement' | 'admission' | 'system';
  isRead: boolean;
  createdAt: string;
  linkModule?: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  userRole: string; // 'student' | 'teacher' | 'principal' | 'admin' | 'super_admin' | 'system' | 'unknown'
  action: string;
  module: string;
  category?: 'student' | 'teacher' | 'principal' | 'admin' | 'suspicious' | 'system';
  recordId?: string;
  description: string;
  details?: string;
  ipAddress: string;
  timestamp: string;
  previousValue?: string;
  newValue?: string;
  severity?: 'info' | 'warning' | 'danger' | 'critical';
  isSuspicious?: boolean;
  threatLevel?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  device?: string;
  location?: string;
  status?: 'success' | 'failed' | 'flagged' | 'blocked';
}

export interface DocumentItem {
  id: string;
  title: string;
  category: 'student' | 'teacher' | 'admission' | 'institutional' | 'policy';
  linkedEntityId?: string;
  fileName: string;
  fileType: string;
  fileSize: string;
  fileUrl?: string;
  uploadedBy: string;
  uploadedAt: string;
  accessRoles: UserRole[];
}

export interface SchoolStats {
  totalSchools: number;
  totalStudents: number;
  totalTeachers: number;
  totalStaff: number;
  totalClasses: number;
  activeSessions: number;
  totalFeeCollected: number;
  totalFeeOutstanding: number;
  todayAttendancePercent: number;
  teacherAttendancePercent: number;
  pendingAdmissions: number;
  upcomingExams: number;
}

export interface HomeworkDiaryEntry {
  id: string;
  classId: string;
  sectionId: string;
  className?: string;
  sectionName?: string;
  sessionName?: string;
  subject: string;
  title: string;
  content: string;
  assignedDate: string;
  dueDate: string;
  teacherName: string;
  teacherId?: string;
  academicSessionId?: string;
  imageUrl?: string;
  imagePublicId?: string;
  driveUrl?: string;
  driveFileId?: string;
  cloudinaryExpiresAt?: string;
  archivedToDrive?: boolean;
  archivedAt?: string;
  status?: 'active' | 'archived_to_drive';
  updatedAt?: string;
}

export interface TeacherLecture {
  id: string;
  teacherId?: string;
  period: string;
  time: string;
  class: string;
  classId?: string;
  sectionId?: string;
  subject: string;
  room: string;
  status: 'completed' | 'remaining';
  date?: string;
  updatedAt?: string;
}

