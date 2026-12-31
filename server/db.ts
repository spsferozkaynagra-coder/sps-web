import fs from 'fs';
import path from 'path';
import { DatabaseSchema, getInitialSeedData } from './mockData.js';

const DB_FILE_PATH = path.join(process.cwd(), 'server', 'database.json');

const FIRESTORE_COLLECTION_MAP: Record<string, keyof DatabaseSchema> = {
  schools: 'schools',
  academic_sessions: 'academicSessions',
  users: 'users',
  classes: 'classes',
  sections: 'sections',
  subjects: 'subjects',
  teachers: 'teachers',
  staff: 'staff',
  students: 'students',
  admissions: 'admissions',
  attendance: 'attendance',
  teacher_attendance: 'teacherAttendance',
  examinations: 'examinations',
  exam_schedules: 'examSchedules',
  exam_marks: 'examMarks',
  fee_structures: 'feeStructures',
  fee_vouchers: 'feeVouchers',
  periods: 'periods',
  timetables: 'timetables',
  announcements: 'announcements',
  audit_logs: 'auditLogs',
  documents: 'documents'
};
import type {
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
  FeeStructure,
  FeeVoucher,
  SchoolPeriod,
  TimetableSlot,
  TimetableDay,
  Announcement,
  NotificationItem,
  AuditLog,
  DocumentItem,
  School,
  AcademicSession
} from '../src/types/index.js';

function normalizeClassId(id?: string): string | undefined {
  if (!id) return undefined;
  if (id === 'cls-9') return 'cls-09';
  if (id === 'cls-8') return 'cls-08';
  return id;
}

function normalizeSectionId(id?: string): string | undefined {
  if (!id) return undefined;
  if (id === 'sec-9a' || id === 'sec-9-a') return 'sec-09-a';
  if (id === 'sec-9b' || id === 'sec-9-b') return 'sec-09-b';
  if (id === 'sec-8a' || id === 'sec-8-a') return 'sec-08-a';
  if (id === 'sec-10a' || id === 'sec-10-a') return 'sec-10-a';
  if (id === 'sec-10b' || id === 'sec-10-b') return 'sec-10-b';
  return id;
}

function generateRandomPassword(prefix?: string): string {
  const prefixes = ['Sps', 'Std', 'Edu', 'Sec', 'Pas', 'Sch'];
  const symbols = ['@', '#', '$', '!'];
  const digits = '23456789';
  const chosenPrefix = prefix || prefixes[Math.floor(Math.random() * prefixes.length)];
  const symbol = symbols[Math.floor(Math.random() * symbols.length)];
  let num = '';
  for (let i = 0; i < 4; i++) {
    num += digits.charAt(Math.floor(Math.random() * digits.length));
  }
  return `${chosenPrefix}${symbol}${num}`;
}

class DatabaseService {
  private db: DatabaseSchema;

  constructor() {
    this.db = this.loadFromDisk() || getInitialSeedData();
  }

  private loadFromDisk(): DatabaseSchema | null {
    try {
      if (fs.existsSync(DB_FILE_PATH)) {
        const content = fs.readFileSync(DB_FILE_PATH, 'utf-8');
        const parsed = JSON.parse(content);
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.students)) {
          return parsed;
        }
      }
    } catch (err) {
      console.warn('Failed to load database backup from disk:', err);
    }
    return null;
  }

  public saveToDisk() {
    if (process.env.VERCEL || process.env.VERCEL_ENV || process.env.AWS_LAMBDA_FUNCTION_NAME) {
      return;
    }
    try {
      const dir = path.dirname(DB_FILE_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(DB_FILE_PATH, JSON.stringify(this.db, null, 2), 'utf-8');
    } catch (err) {
      console.warn('Failed to persist database to disk:', err);
    }
  }

  public importFirestoreSnapshot(collections: Record<string, any[]>): {
    ok: boolean;
    totalRecords: number;
    collectionsLoaded: number;
    message: string;
  } {
    let totalRecords = 0;
    let collectionsLoaded = 0;

    for (const [collectionName, dbKey] of Object.entries(FIRESTORE_COLLECTION_MAP)) {
      const incoming = collections?.[collectionName];
      if (!Array.isArray(incoming) || incoming.length === 0) {
        continue;
      }

      if (collectionName === 'users') {
        const existingPasswords = new Map<string, string>();
        for (const u of this.db.users || []) {
          if (u?.id && u?.password) existingPasswords.set(u.id, u.password);
        }
        (this.db as any)[dbKey] = incoming.map((user) => ({
          ...user,
          password: existingPasswords.get(user?.id) || (user?.password ? user.password : undefined)
        }));
      } else {
        (this.db as any)[dbKey] = incoming;
      }

      totalRecords += incoming.length;
      collectionsLoaded++;
    }

    if (totalRecords > 0) {
      this.saveToDisk();
    }

    return {
      ok: true,
      totalRecords,
      collectionsLoaded,
      message:
        totalRecords > 0
          ? `Loaded ${totalRecords} records across ${collectionsLoaded} collections from Firebase Firestore.`
          : 'No documents found in Firebase Firestore to load yet.'
    };
  }


  public resetToDefault() {
    this.db = getInitialSeedData();
    this.saveToDisk();
    this.logAudit({
      userId: 'usr-01',
      userName: 'System Administrator',
      userRole: 'Super Admin',
      action: 'SYSTEM_RESET',
      module: 'Data Management',
      description: 'Database state reset to default demo dataset.',
      ipAddress: '127.0.0.1'
    });
    return { success: true, message: 'Database reset to default seed state' };
  }

  // Audit Logger Helper
  public logAudit(entry: Omit<AuditLog, 'id' | 'timestamp'>) {
    const log: AuditLog = {
      ...entry,
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString()
    };
    this.db.auditLogs.unshift(log);
    // Keep max 500 logs
    if (this.db.auditLogs.length > 500) {
      this.db.auditLogs.pop();
    }
    this.saveToDisk();
    return log;
  }

  // Notification Helper
  public createNotification(notif: Omit<NotificationItem, 'id' | 'createdAt'>) {
    const item: NotificationItem = {
      ...notif,
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString()
    };
    this.db.notifications.unshift(item);
    this.saveToDisk();
    return item;
  }

  // Schools
  public getSchools(): School[] {
    return this.db.schools;
  }

  public getSchoolById(id: string): School | undefined {
    return this.db.schools.find(s => s.id === id);
  }

  public saveSchool(school: Partial<School> & { name: string }): School {
    if (school.id) {
      const idx = this.db.schools.findIndex(s => s.id === school.id);
      if (idx !== -1) {
        this.db.schools[idx] = { ...this.db.schools[idx], ...school };
        this.saveToDisk();
        return this.db.schools[idx];
      }
    }
    const newSchool: School = {
      id: `sch-${Date.now().toString().slice(-4)}`,
      name: school.name,
      logo: school.logo || 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=160&auto=format&fit=crop&q=80',
      regNumber: school.regNumber || `REG-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      address: school.address || '',
      contactNumber: school.contactNumber || '',
      email: school.email || '',
      website: school.website || '',
      principalName: school.principalName || '',
      principalSignature: school.principalSignature || '',
      currentAcademicSessionId: school.currentAcademicSessionId || 'ses-2025-26',
      status: school.status || 'active'
    };
    this.db.schools.push(newSchool);
    this.saveToDisk();
    return newSchool;
  }

  // Academic Sessions
  public getAcademicSessions(schoolId?: string): AcademicSession[] {
    if (schoolId) {
      return this.db.academicSessions.filter(s => s.schoolId === schoolId);
    }
    return this.db.academicSessions;
  }

  public saveAcademicSession(session: Partial<AcademicSession> & { name: string; schoolId: string }): AcademicSession {
    if (session.isCurrent) {
      this.db.academicSessions.forEach(s => {
        if (s.schoolId === session.schoolId) s.isCurrent = false;
      });
    }
    if (session.id) {
      const idx = this.db.academicSessions.findIndex(s => s.id === session.id);
      if (idx !== -1) {
        this.db.academicSessions[idx] = { 
          ...this.db.academicSessions[idx], 
          ...session,
          status: session.isCurrent ? 'active' : (session.status || this.db.academicSessions[idx].status || 'archived')
        };
        return this.db.academicSessions[idx];
      }
    }
    const newSession: AcademicSession = {
      id: `ses-${Date.now().toString().slice(-4)}`,
      schoolId: session.schoolId,
      name: session.name,
      startDate: session.startDate || new Date().toISOString().slice(0, 10),
      endDate: session.endDate || new Date().toISOString().slice(0, 10),
      isCurrent: session.isCurrent ?? (this.db.academicSessions.length === 0),
      status: session.isCurrent ? 'active' : (session.status || 'upcoming')
    };
    this.db.academicSessions.push(newSession);
    return newSession;
  }

  public deleteAcademicSession(id: string): boolean {
    const idx = this.db.academicSessions.findIndex(s => s.id === id);
    if (idx !== -1) {
      this.db.academicSessions.splice(idx, 1);
      return true;
    }
    return false;
  }

  public setActiveAcademicSession(id: string, schoolId = 'sch-01'): AcademicSession | undefined {
    this.db.academicSessions.forEach(s => {
      if (s.schoolId === schoolId) {
        s.isCurrent = s.id === id;
        s.status = s.id === id ? 'active' : 'archived';
      }
    });
    const school = this.db.schools.find(s => s.id === schoolId);
    if (school) {
      school.currentAcademicSessionId = id;
    }
    return this.db.academicSessions.find(s => s.id === id);
  }

  // Users & Auth
  public getUsers(): User[] {
    return this.db.users;
  }

  public getUserByUsernameOrEmail(identifier: string): User | undefined {
    if (!identifier) return undefined;
    const idLower = identifier.toLowerCase().trim();
    
    // 1. Direct match by username or email
    const direct = this.db.users.find(u => u.username.toLowerCase() === idLower || u.email.toLowerCase() === idLower);
    if (direct) return direct;

    // 2. Direct match by linkedEntityId
    const byEntity = this.db.users.find(u => u.linkedEntityId?.toLowerCase() === idLower);
    if (byEntity) return byEntity;

    // 3. Match student by studentCode, registrationNumber, rollNumber, B-Form, or phone
    const studentMatch = this.db.students.find(s =>
      s.studentCode.toLowerCase() === idLower ||
      s.registrationNumber?.toLowerCase() === idLower ||
      s.id.toLowerCase() === idLower ||
      s.cnicBForm.toLowerCase() === idLower ||
      (s.contactNumber && s.contactNumber.replace(/[^0-9]/g, '') === idLower.replace(/[^0-9]/g, '')) ||
      (s.firstName && s.firstName.toLowerCase() === idLower) ||
      (s.fullName && s.fullName.toLowerCase() === idLower)
    );

    if (studentMatch) {
      let stdUser = this.db.users.find(u => u.linkedEntityId === studentMatch.id || u.username === `student_${studentMatch.firstName.toLowerCase()}`);
      if (!stdUser) {
        stdUser = this.saveUser({
          username: `student_${studentMatch.firstName.toLowerCase().replace(/\s+/g, '_')}`,
          email: `${studentMatch.firstName.toLowerCase()}.${studentMatch.lastName?.toLowerCase() || 'student'}@student.supremepublicschool.edu.pk`,
          name: `${studentMatch.firstName} ${studentMatch.lastName}`.trim(),
          role: 'student',
          avatar: studentMatch.profilePicture,
          phone: studentMatch.contactNumber,
          schoolId: studentMatch.schoolId,
          linkedEntityId: studentMatch.id,
          status: 'active',
          permissions: ['view_profile', 'view_results', 'view_attendance', 'view_vouchers', 'view_timetable']
        });
      }
      return stdUser;
    }

    // 4. Match admission application by applicationNumber or student name
    const admissionMatch = this.db.admissions.find(a =>
      a.applicationNumber.toLowerCase() === idLower ||
      a.id.toLowerCase() === idLower ||
      a.studentName.toLowerCase() === idLower ||
      (a.phone && a.phone.replace(/[^0-9]/g, '') === idLower.replace(/[^0-9]/g, ''))
    );

    if (admissionMatch) {
      const cleanFirst = admissionMatch.studentName.trim().split(' ')[0].toLowerCase();
      let admUser = this.db.users.find(u => u.linkedEntityId === admissionMatch.id || u.username === `applicant_${cleanFirst}`);
      if (!admUser) {
        admUser = this.saveUser({
          username: `student_${cleanFirst}`,
          email: admissionMatch.email || `${cleanFirst}@student.supremepublicschool.edu.pk`,
          name: admissionMatch.studentName,
          role: 'student',
          avatar: admissionMatch.profilePicture || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
          phone: admissionMatch.phone,
          schoolId: admissionMatch.schoolId || 'sch-01',
          linkedEntityId: admissionMatch.id,
          status: 'active',
          permissions: ['view_profile', 'view_results', 'view_attendance', 'view_vouchers', 'view_timetable']
        });
      }
      return admUser;
    }

    // School admin email alias
    if (idLower === 'arifmirzaa6@gmail.com') {
      return this.db.users.find(u => u.role === 'admin') || this.db.users[0];
    }

    // Role shorthand aliases
    if (idLower === 'admin' || idLower === 'administrator') {
      return this.db.users.find(u => u.role === 'admin');
    }
    if (idLower === 'principal') {
      return this.db.users.find(u => u.role === 'principal');
    }
    if (idLower === 'teacher' || idLower === 'faculty') {
      return this.db.users.find(u => u.role === 'teacher');
    }
    if (idLower === 'student' || idLower === 'parent') {
      return this.db.users.find(u => u.role === 'student');
    }
    if (idLower === 'staff' || idLower === 'accountant' || idLower === 'clerk') {
      return this.db.users.find(u => u.role === 'staff');
    }

    return undefined;
  }

  public getUserById(id: string): User | undefined {
    return this.db.users.find(u => u.id === id);
  }

  public deleteUser(id: string): boolean {
    const idx = this.db.users.findIndex(u => u.id === id);
    if (idx !== -1) {
      this.db.users.splice(idx, 1);
      return true;
    }
    return false;
  }

  public updateUserPermissions(userId: string, permissions: string[]): User | undefined {
    const user = this.db.users.find(u => u.id === userId);
    if (user) {
      user.permissions = permissions;
      return user;
    }
    return undefined;
  }

  public changeUserPassword(userId: string, newPassword: string): User | undefined {
    const user = this.db.users.find(u => u.id === userId);
    if (user) {
      user.password = newPassword;
      user.passwordUpdatedAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
      return user;
    }
    return undefined;
  }

  public saveUser(user: Partial<User> & { username: string; email: string; name: string; role: any }): User {
    const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 16);
    if (user.id) {
      const idx = this.db.users.findIndex(u => u.id === user.id);
      if (idx !== -1) {
        const existing = this.db.users[idx];
        const passwordChanged = user.password && user.password !== existing.password;
        this.db.users[idx] = {
          ...existing,
          ...user,
          passwordUpdatedAt: passwordChanged ? nowStr : (existing.passwordUpdatedAt || nowStr)
        };
        return this.db.users[idx];
      }
    }
    const newUser: User = {
      id: `usr-${Date.now().toString().slice(-4)}`,
      username: user.username,
      email: user.email,
      name: user.name,
      role: user.role,
      avatar: user.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      phone: user.phone || '',
      schoolId: user.schoolId || 'sch-01',
      linkedEntityId: user.linkedEntityId,
      status: user.status || 'active',
      permissions: user.permissions || [],
      createdAt: new Date().toISOString().slice(0, 10),
      password: user.password || (user.role === 'admin' ? 'MiRz@a4iF' : generateRandomPassword()),
      passwordUpdatedAt: nowStr
    };
    this.db.users.push(newUser);
    return newUser;
  }

  // Unified Active Batch / Academic Session helper
  public getDefaultSessionId(): string {
    const active = this.db.academicSessions.find(s => s.isCurrent);
    return active?.id || this.db.academicSessions[0]?.id || 'ses-2025-26';
  }

  private normalizeSessionId(sessionId?: string): string {
    if (!sessionId || sessionId === 'ses-2025-2026') {
      return this.getDefaultSessionId();
    }
    return sessionId;
  }

  // Students
  public getStudents(filters?: { classId?: string; sectionId?: string; status?: string; search?: string; academicSessionId?: string }): Student[] {
    let list = [...this.db.students];
    if (filters) {
      if (filters.classId) {
        const normClass = normalizeClassId(filters.classId);
        list = list.filter(s => s.classId === filters.classId || s.classId === normClass);
      }
      if (filters.sectionId) {
        const normSec = normalizeSectionId(filters.sectionId);
        list = list.filter(s => s.sectionId === filters.sectionId || s.sectionId === normSec);
      }
      if (filters.status) list = list.filter(s => s.status === filters.status);
      if (filters.academicSessionId) list = list.filter(s => s.academicSessionId === filters.academicSessionId);
      if (filters.search) {
        const q = filters.search.toLowerCase();
        list = list.filter(s =>
          s.firstName.toLowerCase().includes(q) ||
          s.lastName.toLowerCase().includes(q) ||
          s.studentCode.toLowerCase().includes(q) ||
          s.registrationNumber.toLowerCase().includes(q) ||
          s.rollNumber.toLowerCase().includes(q) ||
          s.fatherName.toLowerCase().includes(q)
        );
      }
    }
    return list;
  }

  public getStudentById(id: string): Student | undefined {
    if (!id) return this.db.students[0];
    const cleanId = id.trim().toLowerCase();
    
    // Direct ID, Student Code or Registration match
    const direct = this.db.students.find(s => 
      s.id.toLowerCase() === cleanId || 
      s.studentCode.toLowerCase() === cleanId ||
      s.registrationNumber?.toLowerCase() === cleanId
    );
    if (direct) return direct;

    // Tolerance for std- vs stu- prefix
    const altId = cleanId.startsWith('std-') ? cleanId.replace('std-', 'stu-') : cleanId.replace('stu-', 'std-');
    const altMatch = this.db.students.find(s => s.id.toLowerCase() === altId);
    if (altMatch) return altMatch;

    // Number extraction match (e.g. std-01, stu-01, 1)
    const numMatch = cleanId.match(/\d+/);
    if (numMatch) {
      const num = parseInt(numMatch[0], 10);
      const byNum = this.db.students.find(s => {
        const sNum = s.id.match(/\d+/);
        return sNum ? parseInt(sNum[0], 10) === num : false;
      });
      if (byNum) return byNum;
    }

    // Default fallback to first student
    return this.db.students[0];
  }

  public saveStudent(student: any): Student {
    const rawName = student.firstName || student.fullName || student.studentName || student.name || 'Student';
    const parsedFirst = student.firstName || (typeof rawName === 'string' ? rawName.trim().split(' ')[0] : 'Student');
    const parsedLast = student.lastName !== undefined ? student.lastName : (typeof rawName === 'string' ? rawName.trim().split(' ').slice(1).join(' ') : '');
    const safeFirst = parsedFirst || 'Student';
    const safeLast = parsedLast || '';
    const safeFull = student.fullName || `${safeFirst} ${safeLast}`.trim();

    const targetClassId = normalizeClassId(student.classId || 'cls-09');
    const targetSectionId = normalizeSectionId(student.sectionId || 'sec-09-a');
    const existingStudent = student.id ? this.db.students.find(s => s.id === student.id) : undefined;
    const targetSessionId = this.normalizeSessionId(student.academicSessionId || existingStudent?.academicSessionId);

    const requestedRoll = (student.rollNumber ?? existingStudent?.rollNumber ?? '').toString().trim();
    const targetStatus = student.status || existingStudent?.status || 'active';

    // Clash Guard: prevent duplicate roll number in the same batch + class + section for active students
    if (requestedRoll && targetStatus === 'active') {
      const normalizedRoll = requestedRoll.toLowerCase();
      const clash = this.db.students.find(
        s =>
          s.id !== student.id &&
          s.status === 'active' &&
          this.normalizeSessionId(s.academicSessionId) === targetSessionId &&
          normalizeClassId(s.classId) === targetClassId &&
          normalizeSectionId(s.sectionId) === targetSectionId &&
          (s.rollNumber || '').toString().trim().toLowerCase() === normalizedRoll
      );
      if (clash) {
        const err: any = new Error(
          `Roll number "${requestedRoll}" is already assigned to ${clash.fullName || clash.firstName} in this class & section for batch ${targetSessionId}.`
        );
        err.statusCode = 409;
        throw err;
      }
    }

    if (student.id && existingStudent) {
      const idx = this.db.students.findIndex(s => s.id === student.id);
      if (idx !== -1) {
        const updatedStudent: Student = {
          ...this.db.students[idx],
          ...student,
          firstName: safeFirst,
          lastName: safeLast,
          fullName: safeFull,
          academicSessionId: targetSessionId,
          classId: targetClassId,
          sectionId: targetSectionId,
          fatherName: student.fatherName || this.db.students[idx].fatherName || '',
          rollNumber: requestedRoll || this.db.students[idx].rollNumber || '01',
          contactNumber: student.contactNumber || student.phone || this.db.students[idx].contactNumber || '',
          updatedAt: new Date().toISOString()
        };
        this.db.students[idx] = updatedStudent;
        return updatedStudent;
      }
    }

    // Compute collision-free next roll number inside the same batch + class + section
    const peersInSection = this.db.students.filter(
      s =>
        this.normalizeSessionId(s.academicSessionId) === targetSessionId &&
        normalizeClassId(s.classId) === targetClassId &&
        normalizeSectionId(s.sectionId) === targetSectionId
    );
    const maxRollNum = peersInSection.reduce((max, s) => {
      const numeric = parseInt(String(s.rollNumber || '').replace(/[^0-9]/g, ''), 10);
      return Number.isFinite(numeric) && numeric > max ? numeric : max;
    }, 0);
    const autoRollNumber = (maxRollNum + 1).toString().padStart(2, '0');

    const studentCount = this.db.students.length + 1;
    const year = new Date().getFullYear();
    const newStudent: Student = {
      id: student.id && student.id.startsWith('stu-') ? student.id : `stu-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      studentCode: student.studentCode || `STU-${year}-${studentCount.toString().padStart(3, '0')}-${Math.floor(10 + Math.random() * 89)}`,
      registrationNumber: student.registrationNumber || `REG-${year}-${Math.floor(1000 + Math.random() * 9000)}`,
      firstName: safeFirst,
      lastName: safeLast,
      fullName: safeFull,
      fatherName: student.fatherName || 'Not Specified',
      fatherOccupation: student.fatherOccupation || '',
      fatherPhone: student.fatherPhone || student.contactNumber || student.phone || '',
      motherName: student.motherName || '',
      motherOccupation: student.motherOccupation || '',
      motherPhone: student.motherPhone || '',
      dob: student.dob || '2010-01-01',
      gender: student.gender || 'Male',
      nationality: student.nationality || 'Pakistani',
      religion: student.religion || 'Islam',
      cnicBForm: student.cnicBForm || '',
      bloodGroup: student.bloodGroup || 'B+',
      contactNumber: student.contactNumber || student.phone || '',
      email: student.email || '',
      address: student.address || student.permanentAddress || '',
      permanentAddress: student.permanentAddress || student.address || '',
      currentAddress: student.currentAddress || student.permanentAddress || student.address || '',
      profilePicture: student.profilePicture || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      schoolId: student.schoolId || 'sch-01',
      academicSessionId: targetSessionId,
      classId: targetClassId,
      sectionId: targetSectionId,
      rollNumber: requestedRoll || autoRollNumber,
      admissionDate: student.admissionDate || new Date().toISOString().slice(0, 10),
      previousSchool: student.previousSchool || '',
      previousClassCompleted: student.previousClassCompleted || '',
      previousRollNumber: student.previousRollNumber || '',
      previousPercentageGrade: student.previousPercentageGrade || '',
      status: student.status || 'active',
      guardian: student.guardian || {
        name: student.fatherName || 'Guardian',
        relationship: 'Father',
        phone: student.contactNumber || student.phone || '',
        email: student.email || '',
        address: student.address || '',
        occupation: student.fatherOccupation || ''
      },
      emergencyContactInfo: student.emergencyContactInfo || {
        name: student.fatherName || 'Emergency Contact',
        relationship: 'Father',
        phone: student.contactNumber || student.phone || ''
      },
      documentsChecklist: student.documentsChecklist || {
        birthCertificate: true,
        leavingCertificate: true,
        reportCard: true,
        photographs: true,
        studentBForm: true,
        parentCnic: true
      },
      declaration: student.declaration || {
        parentSignatureName: student.fatherName || 'Parent / Guardian',
        applicantSignatureName: safeFirst,
        date: new Date().toISOString().slice(0, 10),
        isAgreed: true
      },
      academicHistory: student.academicHistory || []
    };

    // Auto-create student portal user account
    const cleanFirst = safeFirst.toLowerCase().replace(/[^a-z0-9]/g, '');
    const username = `student_${cleanFirst || 'user'}`;
    const defaultPassword = student.portalCredentials?.password || `Sps@${Math.floor(1000 + Math.random() * 9000)}`;
    const clsName = this.db.classes.find(c => c.id === newStudent.classId)?.name || newStudent.classId;
    const secName = this.db.sections.find(s => s.id === newStudent.sectionId)?.name || 'Section A';

    newStudent.portalCredentials = {
      username,
      password: defaultPassword,
      defaultPassword,
      studentCode: newStudent.studentCode,
      registrationNumber: newStudent.registrationNumber,
      email: `${cleanFirst || 'student'}.${(safeLast || 'student').toLowerCase().replace(/[^a-z0-9]/g, '')}@student.supremepublicschool.edu.pk`,
      studentName: newStudent.fullName,
      fatherName: newStudent.fatherName,
      className: clsName,
      sectionName: secName,
      rollNumber: newStudent.rollNumber,
      portalUrl: 'https://www.supremepublicschool.online',
      status: newStudent.status
    };

    this.db.students.push(newStudent);

    if (!this.db.users.some(u => u.username === username || u.linkedEntityId === newStudent.id)) {
      this.saveUser({
        username,
        email: newStudent.portalCredentials.email || `${cleanFirst}@student.supremepublicschool.edu.pk`,
        name: newStudent.fullName,
        role: 'student',
        avatar: newStudent.profilePicture,
        phone: newStudent.contactNumber,
        schoolId: newStudent.schoolId,
        linkedEntityId: newStudent.id,
        status: 'active',
        password: defaultPassword,
        permissions: ['view_profile', 'view_results', 'view_attendance', 'view_vouchers', 'view_timetable']
      });
    }

    return newStudent;
  }

  public deleteStudent(id: string): boolean {
    const idx = this.db.students.findIndex(s => s.id === id);
    if (idx !== -1) {
      this.db.students.splice(idx, 1);
      return true;
    }
    return false;
  }

  // Student Promotion & Academic History Engine
  public promoteStudents(params: {
    studentIds: string[];
    fromSessionId: string;
    toSessionId: string;
    fromClassId: string;
    toClassId: string;
    toSectionId: string;
    actionType: 'promote' | 'retain' | 'graduate';
    remarks?: string;
    performedByUserId: string;
  }) {
    const fromSession = this.db.academicSessions.find(s => s.id === params.fromSessionId)?.name || '2024-2025';
    const fromClass = this.db.classes.find(c => c.id === params.fromClassId)?.name || 'Class';
    const toClass = this.db.classes.find(c => c.id === params.toClassId)?.name || 'Class';
    const toSection = this.db.sections.find(s => s.id === params.toSectionId)?.name || 'Section';

    const affectedStudents: Student[] = [];

    params.studentIds.forEach(stuId => {
      const student = this.db.students.find(s => s.id === stuId);
      if (student) {
        // Calculate latest performance summary from exam marks or defaults
        const marks = this.db.examMarks.filter(m => m.studentId === stuId && m.classId === params.fromClassId);
        let avgPercent = 85.0;
        let grade = 'A';
        if (marks.length > 0) {
          const totalObt = marks.reduce((acc, m) => acc + m.obtainedMarks, 0);
          const totalMax = marks.reduce((acc, m) => acc + m.totalMarks, 0);
          avgPercent = totalMax > 0 ? Math.round((totalObt / totalMax) * 1000) / 10 : 85.0;
          grade = avgPercent >= 90 ? 'A+' : avgPercent >= 80 ? 'A' : avgPercent >= 70 ? 'B' : avgPercent >= 60 ? 'C' : 'D';
        }

        // Push historical snapshot
        student.academicHistory.push({
          sessionId: params.fromSessionId,
          sessionName: fromSession,
          classId: params.fromClassId,
          className: fromClass,
          sectionId: student.sectionId,
          sectionName: this.db.sections.find(s => s.id === student.sectionId)?.name || 'Section A',
          rollNumber: student.rollNumber,
          overallPercentage: avgPercent,
          grade,
          attendancePercent: 95.0,
          remarks: params.remarks || `${params.actionType === 'promote' ? 'Promoted' : params.actionType === 'graduate' ? 'Graduated' : 'Retained'} successfully.`,
          promotedTo: params.actionType === 'promote' ? toClass : params.actionType === 'graduate' ? 'Graduated / Alumni' : fromClass
        });

        // Update active profile
        if (params.actionType === 'promote') {
          student.academicSessionId = params.toSessionId;
          student.classId = params.toClassId;
          student.sectionId = params.toSectionId;
          student.status = 'active';
        } else if (params.actionType === 'graduate') {
          student.status = 'graduated';
        } else if (params.actionType === 'retain') {
          student.academicSessionId = params.toSessionId;
        }

        affectedStudents.push(student);
      }
    });

    this.logAudit({
      userId: params.performedByUserId,
      userName: 'Principal / Admin',
      userRole: 'Administrator',
      action: 'STUDENT_PROMOTION',
      module: 'Academics',
      description: `${params.actionType.toUpperCase()}: ${affectedStudents.length} students transitioned from ${fromClass} to ${params.actionType === 'promote' ? toClass : params.actionType}.`,
      ipAddress: '127.0.0.1'
    });

    return {
      success: true,
      promotedCount: affectedStudents.length,
      students: affectedStudents
    };
  }

  // Teachers
  public getTeachers(filters?: { department?: string; status?: string; search?: string }): Teacher[] {
    let list = [...this.db.teachers];
    if (filters) {
      if (filters.department) list = list.filter(t => t.department === filters.department);
      if (filters.status) list = list.filter(t => t.employmentStatus === filters.status);
      if (filters.search) {
        const q = filters.search.toLowerCase();
        list = list.filter(t =>
          t.fullName.toLowerCase().includes(q) ||
          t.teacherCode.toLowerCase().includes(q) ||
          t.email.toLowerCase().includes(q) ||
          t.specialization.toLowerCase().includes(q)
        );
      }
    }
    return list;
  }

  public getTeacherById(id: string): Teacher | undefined {
    return this.db.teachers.find(t => t.id === id || t.teacherCode === id);
  }

  public saveTeacher(teacher: Partial<Teacher> & { fullName: string; email: string }): Teacher {
    if (teacher.id) {
      const idx = this.db.teachers.findIndex(t => t.id === teacher.id);
      if (idx !== -1) {
        this.db.teachers[idx] = { ...this.db.teachers[idx], ...teacher };
        return this.db.teachers[idx];
      }
    }
    const count = this.db.teachers.length + 101;
    const newTeacher: Teacher = {
      id: `tch-${Date.now().toString().slice(-4)}`,
      teacherCode: teacher.teacherCode || `TCH-${count}`,
      fullName: teacher.fullName,
      profilePicture: teacher.profilePicture || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      email: teacher.email,
      phone: teacher.phone || '',
      cnic: teacher.cnic || '',
      qualification: teacher.qualification || 'M.Sc / M.Phil',
      specialization: teacher.specialization || 'General Sciences & Humanities',
      experienceYears: teacher.experienceYears || 3,
      joiningDate: teacher.joiningDate || new Date().toISOString().slice(0, 10),
      employmentStatus: teacher.employmentStatus || 'active',
      department: teacher.department || 'General Faculty',
      assignedClasses: teacher.assignedClasses || [],
      assignedSubjects: teacher.assignedSubjects || [],
      schoolId: teacher.schoolId || 'sch-01',
      salary: teacher.salary || 110000
    };
    this.db.teachers.push(newTeacher);

    // Auto create teacher user
    const username = `teacher_${newTeacher.fullName.split(' ')[0].toLowerCase()}`;
    if (!this.db.users.some(u => u.username === username)) {
      this.saveUser({
        username,
        email: newTeacher.email,
        name: newTeacher.fullName,
        role: 'teacher',
        avatar: newTeacher.profilePicture,
        phone: newTeacher.phone,
        schoolId: newTeacher.schoolId,
        linkedEntityId: newTeacher.id,
        status: 'active',
        permissions: ['mark_attendance', 'enter_marks', 'view_assigned_students', 'upload_progress']
      });
    }

    return newTeacher;
  }

  // Staff
  public getStaff(filters?: { department?: string; status?: string; search?: string }): Staff[] {
    let list = [...this.db.staff];
    if (filters) {
      if (filters.department) list = list.filter(s => s.department === filters.department);
      if (filters.status) list = list.filter(s => s.employmentStatus === filters.status);
      if (filters.search) {
        const q = filters.search.toLowerCase();
        list = list.filter(s =>
          s.fullName.toLowerCase().includes(q) ||
          s.staffCode.toLowerCase().includes(q) ||
          s.designation.toLowerCase().includes(q)
        );
      }
    }
    return list;
  }

  public saveStaff(staffMember: Partial<Staff> & { fullName: string; department: any }): Staff {
    if (staffMember.id) {
      const idx = this.db.staff.findIndex(s => s.id === staffMember.id);
      if (idx !== -1) {
        this.db.staff[idx] = { ...this.db.staff[idx], ...staffMember };
        return this.db.staff[idx];
      }
    }
    const count = this.db.staff.length + 201;
    const newStaff: Staff = {
      id: `stf-${Date.now().toString().slice(-4)}`,
      staffCode: staffMember.staffCode || `STF-${count}`,
      fullName: staffMember.fullName,
      profilePicture: staffMember.profilePicture || 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80',
      email: staffMember.email || '',
      phone: staffMember.phone || '',
      cnic: staffMember.cnic || '',
      department: staffMember.department,
      designation: staffMember.designation || 'Staff Officer',
      qualification: staffMember.qualification || 'Graduate',
      joiningDate: staffMember.joiningDate || new Date().toISOString().slice(0, 10),
      employmentStatus: staffMember.employmentStatus || 'active',
      assignedModules: staffMember.assignedModules || ['fees', 'reception'],
      schoolId: staffMember.schoolId || 'sch-01',
      salary: staffMember.salary || 70000
    };
    this.db.staff.push(newStaff);
    return newStaff;
  }

  // Classes, Sections, Subjects
  public getClasses(schoolId?: string): ClassItem[] {
    return this.db.classes;
  }

  public getSections(classId?: string): Section[] {
    if (classId) {
      const normClass = normalizeClassId(classId);
      return this.db.sections.filter(s => s.classId === classId || s.classId === normClass);
    }
    return this.db.sections;
  }

  public getSubjects(classId?: string): Subject[] {
    if (classId) {
      const normClass = normalizeClassId(classId);
      const matches = this.db.subjects.filter(s => s.classId === classId || s.classId === normClass);
      if (matches.length > 0) return matches;

      // Fallback: If no subjects yet configured for this class, generate standard school subjects
      const targetClass = this.db.classes.find(c => c.id === classId || c.id === normClass);
      const className = targetClass?.name || classId;
      const defaultSubjectsList = [
        { name: 'English Compulsory', code: `ENG-${classId.replace(/[^a-zA-Z0-9]/g, '')}`, total: 100, pass: 33 },
        { name: 'Urdu Compulsory', code: `URD-${classId.replace(/[^a-zA-Z0-9]/g, '')}`, total: 100, pass: 33 },
        { name: 'Mathematics', code: `MTH-${classId.replace(/[^a-zA-Z0-9]/g, '')}`, total: 100, pass: 33 },
        { name: 'General Science', code: `SCI-${classId.replace(/[^a-zA-Z0-9]/g, '')}`, total: 100, pass: 33 },
        { name: 'Islamiyat Compulsory', code: `ISL-${classId.replace(/[^a-zA-Z0-9]/g, '')}`, total: 50, pass: 17 },
        { name: 'Social Studies / Pak Studies', code: `SST-${classId.replace(/[^a-zA-Z0-9]/g, '')}`, total: 50, pass: 17 }
      ];

      const generated: Subject[] = defaultSubjectsList.map((item, idx) => ({
        id: `sub-${classId}-${idx + 1}`,
        classId: classId,
        name: item.name,
        code: item.code.toUpperCase(),
        totalMarks: item.total,
        passingMarks: item.pass,
        defaultTeacherId: 'tch-01'
      }));

      this.db.subjects.push(...generated);
      return generated;
    }
    return this.db.subjects;
  }

  public saveClass(cls: Partial<ClassItem> & { name: string; gradeLevel: number }): ClassItem {
    const cleanName = (cls.name || '').trim();
    if (!cleanName) {
      const err: any = new Error('Class name is required.');
      err.statusCode = 400;
      throw err;
    }
    const duplicate = this.db.classes.find(
      c => c.id !== cls.id && c.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (duplicate) {
      const err: any = new Error(`Class "${cleanName}" already exists.`);
      err.statusCode = 409;
      throw err;
    }

    if (cls.id) {
      const idx = this.db.classes.findIndex(c => c.id === cls.id);
      if (idx !== -1) {
        this.db.classes[idx] = { ...this.db.classes[idx], ...cls, name: cleanName };
        return this.db.classes[idx];
      }
    }
    const newClass: ClassItem = {
      id: `cls-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: cleanName,
      gradeLevel: cls.gradeLevel,
      schoolId: cls.schoolId || 'sch-01',
      classTeacherId: cls.classTeacherId,
      description: cls.description || ''
    };
    this.db.classes.push(newClass);
    return newClass;
  }

  public saveSection(sec: Partial<Section> & { classId: string; name: string }): Section {
    const cleanName = (sec.name || '').trim();
    const normClassId = normalizeClassId(sec.classId || '');
    if (!cleanName || !normClassId) {
      const err: any = new Error('Section name and class are required.');
      err.statusCode = 400;
      throw err;
    }
    const duplicate = this.db.sections.find(
      s =>
        s.id !== sec.id &&
        normalizeClassId(s.classId) === normClassId &&
        s.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (duplicate) {
      const err: any = new Error(`Section "${cleanName}" already exists in this class.`);
      err.statusCode = 409;
      throw err;
    }

    if (sec.id) {
      const idx = this.db.sections.findIndex(s => s.id === sec.id);
      if (idx !== -1) {
        this.db.sections[idx] = { ...this.db.sections[idx], ...sec, classId: normClassId, name: cleanName };
        return this.db.sections[idx];
      }
    }
    const newSec: Section = {
      id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      classId: normClassId,
      name: cleanName,
      maxCapacity: sec.maxCapacity || 35,
      roomNumber: sec.roomNumber || 'Room 100'
    };
    this.db.sections.push(newSec);
    return newSec;
  }

  public saveSubject(sub: Partial<Subject> & { classId: string; name: string; code: string }): Subject {
    if (sub.id) {
      const idx = this.db.subjects.findIndex(s => s.id === sub.id);
      if (idx !== -1) {
        this.db.subjects[idx] = { ...this.db.subjects[idx], ...sub };
        return this.db.subjects[idx];
      }
    }
    const newSub: Subject = {
      id: `sub-${Date.now().toString().slice(-4)}`,
      classId: sub.classId,
      sectionId: sub.sectionId,
      name: sub.name,
      code: sub.code,
      totalMarks: sub.totalMarks || 100,
      passingMarks: sub.passingMarks || 40,
      defaultTeacherId: sub.defaultTeacherId,
      assignedTeacherIds: sub.assignedTeacherIds || (sub.defaultTeacherId ? [sub.defaultTeacherId] : []),
      type: sub.type || 'core',
      bookNote: sub.bookNote || ''
    };
    this.db.subjects.push(newSub);
    return newSub;
  }

  // Admissions Workflow
  public getAdmissions(status?: string): AdmissionApplication[] {
    if (status) return this.db.admissions.filter(a => a.status === status);
    return this.db.admissions;
  }

  public saveAdmission(app: Partial<AdmissionApplication> & { studentName: string; appliedClassId: string }): AdmissionApplication {
    if (app.id) {
      const idx = this.db.admissions.findIndex(a => a.id === app.id);
      if (idx !== -1) {
        this.db.admissions[idx] = { ...this.db.admissions[idx], ...app };
        return this.db.admissions[idx];
      }
    }
    const num = `ADM-${new Date().getFullYear()}-${(this.db.admissions.length + 40).toString().padStart(3, '0')}`;
    const newApp: AdmissionApplication = {
      id: `adm-${Date.now().toString().slice(-4)}`,
      applicationNumber: app.applicationNumber || num,
      // 1. Personal Details
      studentName: app.studentName,
      dob: app.dob || '2011-01-01',
      gender: app.gender || 'Male',
      nationality: app.nationality || 'Pakistani',
      religion: app.religion || 'Islam',
      bloodGroup: app.bloodGroup || 'B+',
      cnicBForm: app.cnicBForm || '',

      // 2. Contact Information
      permanentAddress: app.permanentAddress || app.address || '',
      currentAddress: app.currentAddress || app.permanentAddress || app.address || '',
      address: app.address || app.permanentAddress || '',
      phone: app.phone || '',
      email: app.email || '',

      // 3. Academic Information
      appliedClassId: app.appliedClassId,
      previousSchool: app.previousSchool || '',
      previousClassCompleted: app.previousClassCompleted || '',
      previousRollNumber: app.previousRollNumber || '',
      previousMarksPercent: app.previousMarksPercent || 80,
      previousGradeScore: app.previousGradeScore || '80%',

      // 4. Parent / Guardian Details
      fatherName: app.fatherName || '',
      fatherOccupation: app.fatherOccupation || '',
      fatherPhone: app.fatherPhone || app.phone || '',
      motherName: app.motherName || '',
      motherOccupation: app.motherOccupation || '',
      motherPhone: app.motherPhone || '',
      guardianName: app.guardianName || app.fatherName || 'Guardian',
      guardianRelation: app.guardianRelation || 'Father',
      guardianPhone: app.guardianPhone || app.phone || '',
      guardianOccupation: app.guardianOccupation || '',

      // 5. Emergency Contact
      emergencyContact: app.emergencyContact || {
        name: app.fatherName || 'Emergency Contact',
        relationship: 'Father',
        phone: app.phone || ''
      },

      // 6. Documents Attached
      documentsChecklist: app.documentsChecklist || {
        birthCertificate: true,
        leavingCertificate: true,
        reportCard: true,
        photographs: true,
        studentBForm: true,
        parentCnic: true
      },
      documents: app.documents || [],

      // 7. Declaration & Signature
      declaration: app.declaration || {
        parentSignatureName: app.fatherName || 'Parent / Guardian',
        applicantSignatureName: app.studentName || 'Student',
        date: new Date().toISOString().slice(0, 10),
        isAgreed: true
      },

      status: app.status || 'pending',
      applicationDate: app.applicationDate || new Date().toISOString().slice(0, 10),
      academicSessionId: this.normalizeSessionId(app.academicSessionId),
      schoolId: app.schoolId || 'sch-01'
    };

    const cleanFirst = newApp.studentName.trim().split(' ')[0].toLowerCase().replace(/\s+/g, '_');
    const defaultPassword = app.portalCredentials?.password || generateRandomPassword();
    const clsName = this.db.classes.find(c => c.id === newApp.appliedClassId)?.name || newApp.appliedClassId;

    newApp.portalCredentials = {
      username: `student_${cleanFirst}`,
      password: defaultPassword,
      defaultPassword,
      applicationNumber: newApp.applicationNumber,
      email: newApp.email || `${cleanFirst}@student.supremepublicschool.edu.pk`,
      studentName: newApp.studentName,
      fatherName: newApp.fatherName,
      className: clsName,
      portalUrl: 'https://www.supremepublicschool.online',
      status: newApp.status
    };

    this.db.admissions.unshift(newApp);
    return newApp;
  }

  public approveAdmissionAndCreateStudent(admissionId: string, assignedClassId: string, assignedSectionId: string, rollNumber?: string, reviewedByUserId?: string) {
    const app = this.db.admissions.find(a => a.id === admissionId);
    if (!app) throw new Error('Admission application not found');

    const nameParts = app.studentName.trim().split(' ');
    const firstName = nameParts[0];
    const lastName = nameParts.slice(1).join(' ') || 'Student';

    // 1. Create Student Entity
    const newStudent = this.saveStudent({
      firstName,
      lastName,
      fullName: app.studentName,
      fatherName: app.fatherName,
      fatherOccupation: app.fatherOccupation,
      fatherPhone: app.fatherPhone || app.phone,
      motherName: app.motherName,
      motherOccupation: app.motherOccupation,
      motherPhone: app.motherPhone,
      dob: app.dob,
      gender: app.gender,
      nationality: app.nationality || 'Pakistani',
      religion: app.religion || 'Islam',
      bloodGroup: app.bloodGroup || 'B+',
      cnicBForm: app.cnicBForm,
      contactNumber: app.phone,
      email: app.email,
      address: app.address || app.permanentAddress,
      permanentAddress: app.permanentAddress || app.address,
      currentAddress: app.currentAddress || app.permanentAddress || app.address,
      classId: assignedClassId,
      sectionId: assignedSectionId,
      rollNumber: rollNumber || `${(this.db.students.filter(s => s.classId === assignedClassId && s.sectionId === assignedSectionId).length + 1).toString().padStart(2, '0')}`,
      previousSchool: app.previousSchool,
      previousClassCompleted: app.previousClassCompleted,
      previousRollNumber: app.previousRollNumber,
      previousPercentageGrade: `${app.previousMarksPercent}%`,
      admissionDate: new Date().toISOString().slice(0, 10),
      status: 'active',
      guardian: {
        name: app.guardianName || app.fatherName,
        relationship: app.guardianRelation || 'Father',
        phone: app.guardianPhone || app.phone,
        email: app.email,
        address: app.address || app.permanentAddress || '',
        occupation: app.guardianOccupation || app.fatherOccupation || ''
      },
      emergencyContactInfo: app.emergencyContact ? {
        name: app.emergencyContact.name,
        relationship: app.emergencyContact.relationship,
        phone: app.emergencyContact.phone
      } : {
        name: app.fatherName,
        relationship: 'Father',
        phone: app.phone
      },
      documentsChecklist: app.documentsChecklist,
      declaration: app.declaration
    });

    // 2. Generate First Fee Voucher
    const feeStructure = this.db.feeStructures.find(f => f.classId === assignedClassId) || this.db.feeStructures[0];
    const voucher = this.generateFeeVoucherForStudent(newStudent.id, 'August 2025', feeStructure);

    // 3. Update Admission status to completed
    app.status = 'completed';
    app.reviewDate = new Date().toISOString().slice(0, 10);
    app.assignedClassId = assignedClassId;
    app.assignedSectionId = assignedSectionId;
    app.assignedRollNumber = newStudent.rollNumber;
    app.reviewNotes = `Approved and registered as ${newStudent.studentCode} (Roll #${newStudent.rollNumber}). Fee voucher ${voucher.voucherNumber} generated.`;

    this.logAudit({
      userId: reviewedByUserId || 'usr-03',
      userName: 'Principal / Admin',
      userRole: 'Principal',
      action: 'ADMISSION_APPROVED_REGISTERED',
      module: 'Admissions',
      recordId: app.id,
      description: `Admission application ${app.applicationNumber} approved. Student profile ${newStudent.studentCode} created.`,
      ipAddress: '127.0.0.1'
    });

    return {
      student: newStudent,
      voucher,
      admission: app
    };
  }

  // Attendance
  public getAttendance(params: { date?: string; classId?: string; sectionId?: string; studentId?: string }): AttendanceRecord[] {
    let list = [...this.db.attendance];
    if (params.date) list = list.filter(a => a.date === params.date);
    if (params.classId) {
      const normClass = normalizeClassId(params.classId);
      list = list.filter(a => a.classId === params.classId || a.classId === normClass);
    }
    if (params.sectionId) {
      const normSec = normalizeSectionId(params.sectionId);
      list = list.filter(a => a.sectionId === params.sectionId || a.sectionId === normSec);
    }
    if (params.studentId) {
      const cleanStu = params.studentId.trim().toLowerCase();
      const altStu = cleanStu.startsWith('std-') ? cleanStu.replace('std-', 'stu-') : cleanStu.replace('stu-', 'std-');
      list = list.filter(a => a.studentId.toLowerCase() === cleanStu || a.studentId.toLowerCase() === altStu);
    }
    return list;
  }

  public markBatchAttendance(records: Array<Omit<AttendanceRecord, 'id' | 'markedAt'>>, markedByUserId: string) {
    const saved: AttendanceRecord[] = [];
    const timestamp = new Date().toISOString();

    records.forEach(rec => {
      // check if existing record for that student + date
      const existingIdx = this.db.attendance.findIndex(a => a.date === rec.date && a.studentId === rec.studentId);
      if (existingIdx !== -1) {
        this.db.attendance[existingIdx] = {
          ...this.db.attendance[existingIdx],
          academicSessionId: this.normalizeSessionId(rec.academicSessionId || this.db.attendance[existingIdx].academicSessionId),
          status: rec.status,
          remarks: rec.remarks,
          markedByUserId,
          markedAt: timestamp
        };
        saved.push(this.db.attendance[existingIdx]);
      } else {
        const newRecord: AttendanceRecord = {
          id: `att-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
          academicSessionId: this.normalizeSessionId(rec.academicSessionId),
          date: rec.date,
          classId: rec.classId,
          sectionId: rec.sectionId,
          studentId: rec.studentId,
          status: rec.status,
          remarks: rec.remarks,
          markedByUserId,
          markedAt: timestamp
        };
        this.db.attendance.push(newRecord);
        saved.push(newRecord);
      }
    });

    this.logAudit({
      userId: markedByUserId,
      userName: 'Teacher / Staff',
      userRole: 'Staff/Teacher',
      action: 'MARK_STUDENT_ATTENDANCE',
      module: 'Attendance',
      description: `Marked daily attendance for ${saved.length} students on date ${records[0]?.date || 'today'}.`,
      ipAddress: '127.0.0.1'
    });

    return saved;
  }

  // Teacher Attendance
  public getTeacherAttendance(date?: string): TeacherAttendanceRecord[] {
    if (date) return this.db.teacherAttendance.filter(t => t.date === date);
    return this.db.teacherAttendance;
  }

  public markTeacherAttendance(records: Array<Omit<TeacherAttendanceRecord, 'id' | 'markedAt'>>, markedByUserId: string) {
    const saved: TeacherAttendanceRecord[] = [];
    const timestamp = new Date().toISOString();

    records.forEach(rec => {
      const existingIdx = this.db.teacherAttendance.findIndex(t => t.date === rec.date && t.teacherId === rec.teacherId);
      if (existingIdx !== -1) {
        this.db.teacherAttendance[existingIdx] = {
          ...this.db.teacherAttendance[existingIdx],
          ...rec,
          markedByUserId,
          markedAt: timestamp
        };
        saved.push(this.db.teacherAttendance[existingIdx]);
      } else {
        const newRecord: TeacherAttendanceRecord = {
          id: `tatt-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
          ...rec,
          academicSessionId: this.normalizeSessionId(rec.academicSessionId),
          markedByUserId,
          markedAt: timestamp
        };
        this.db.teacherAttendance.push(newRecord);
        saved.push(newRecord);
      }
    });

    return saved;
  }

  // Examinations & Marks
  public getExaminations(schoolId?: string): Examination[] {
    return this.db.examinations;
  }

  public saveExamination(exam: Partial<Examination>): Examination {
    if (exam.id) {
      const idx = this.db.examinations.findIndex(e => e.id === exam.id);
      if (idx !== -1) {
        this.db.examinations[idx] = {
          ...this.db.examinations[idx],
          ...exam
        } as Examination;
        return this.db.examinations[idx];
      }
    }

    const newExam: Examination = {
      id: exam.id || `exam-${Date.now()}`,
      name: exam.name || 'New Examination',
      type: exam.type || 'Semester Exam',
      academicSessionId: exam.academicSessionId || 'ses-2025-26',
      classIds: exam.classIds || [],
      startDate: exam.startDate || new Date().toISOString().split('T')[0],
      endDate: exam.endDate || new Date().toISOString().split('T')[0],
      status: exam.status || 'scheduled',
      schoolId: exam.schoolId || 'sch-01'
    };

    this.db.examinations.push(newExam);
    return newExam;
  }

  public deleteExamination(id: string): boolean {
    const idx = this.db.examinations.findIndex(e => e.id === id);
    if (idx !== -1) {
      this.db.examinations.splice(idx, 1);
      // Clean schedules for deleted exam
      this.db.examSchedules = this.db.examSchedules.filter(s => s.examId !== id);
      return true;
    }
    return false;
  }

  public getExamSchedules(examId?: string, classId?: string): ExamSubjectSchedule[] {
    let list = [...this.db.examSchedules];
    if (examId) list = list.filter(s => s.examId === examId);
    if (classId) list = list.filter(s => s.classId === classId);
    return list;
  }

  public saveExamSchedule(sch: Partial<ExamSubjectSchedule>): ExamSubjectSchedule {
    if (sch.id) {
      const idx = this.db.examSchedules.findIndex(s => s.id === sch.id);
      if (idx !== -1) {
        this.db.examSchedules[idx] = {
          ...this.db.examSchedules[idx],
          ...sch
        } as ExamSubjectSchedule;
        return this.db.examSchedules[idx];
      }
    }

    const newSch: ExamSubjectSchedule = {
      id: sch.id || `sch-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      academicSessionId: this.normalizeSessionId(sch.academicSessionId),
      examId: sch.examId || '',
      classId: sch.classId || '',
      subjectId: sch.subjectId || '',
      examDate: sch.examDate || new Date().toISOString().split('T')[0],
      startTime: sch.startTime || '09:00 AM',
      endTime: sch.endTime || '12:00 PM',
      totalMarks: sch.totalMarks || 100,
      passingMarks: sch.passingMarks || 40,
      roomNumber: sch.roomNumber || 'Classroom'
    };

    this.db.examSchedules.push(newSch);
    return newSch;
  }

  public deleteExamSchedule(id: string): boolean {
    const idx = this.db.examSchedules.findIndex(s => s.id === id);
    if (idx !== -1) {
      this.db.examSchedules.splice(idx, 1);
      return true;
    }
    return false;
  }

  public getExamMarks(params: { examId?: string; classId?: string; sectionId?: string; subjectId?: string; studentId?: string }): ExamMark[] {
    let list = [...this.db.examMarks];
    if (params.examId) list = list.filter(m => m.examId === params.examId);
    if (params.classId) {
      const normClass = normalizeClassId(params.classId);
      list = list.filter(m => m.classId === params.classId || m.classId === normClass);
    }
    if (params.sectionId) {
      const normSec = normalizeSectionId(params.sectionId);
      list = list.filter(m => m.sectionId === params.sectionId || m.sectionId === normSec);
    }
    if (params.subjectId) list = list.filter(m => m.subjectId === params.subjectId);
    if (params.studentId) {
      const cleanStu = params.studentId.trim().toLowerCase();
      const altStu = cleanStu.startsWith('std-') ? cleanStu.replace('std-', 'stu-') : cleanStu.replace('stu-', 'std-');
      list = list.filter(m => m.studentId.toLowerCase() === cleanStu || m.studentId.toLowerCase() === altStu);
    }
    return list;
  }

  public saveExamMark(mark: Omit<ExamMark, 'id' | 'percentage' | 'grade' | 'passStatus' | 'updatedAt'> & { id?: string }): ExamMark {
    const safeTotal = Number(mark.totalMarks);
    const safeObtained = Number(mark.obtainedMarks);
    if (!Number.isFinite(safeTotal) || safeTotal <= 0) {
      throw new Error('Total marks must be greater than zero.');
    }
    if (!Number.isFinite(safeObtained) || safeObtained < 0 || safeObtained > safeTotal) {
      throw new Error(`Obtained marks must be between 0 and ${safeTotal}.`);
    }
    const percentage = Math.round((safeObtained / safeTotal) * 1000) / 10;
    const grade = percentage >= 90 ? 'A+' : percentage >= 80 ? 'A' : percentage >= 70 ? 'B' : percentage >= 60 ? 'C' : percentage >= 50 ? 'D' : 'F';
    const passStatus = percentage >= 40 ? 'pass' : 'fail';
    const updatedAt = new Date().toISOString();
    const sessionId = this.normalizeSessionId(mark.academicSessionId);

    if (mark.id) {
      const idx = this.db.examMarks.findIndex(m => m.id === mark.id);
      if (idx !== -1) {
        this.db.examMarks[idx] = {
          ...this.db.examMarks[idx],
          ...mark,
          academicSessionId: sessionId,
          totalMarks: safeTotal,
          obtainedMarks: safeObtained,
          percentage,
          grade,
          passStatus,
          updatedAt
        };
        return this.db.examMarks[idx];
      }
    }

    // Check if already existing for that student + exam + subject
    const existingIdx = this.db.examMarks.findIndex(m => m.examId === mark.examId && m.subjectId === mark.subjectId && m.studentId === mark.studentId);
    if (existingIdx !== -1) {
      this.db.examMarks[existingIdx] = {
        ...this.db.examMarks[existingIdx],
        ...mark,
        academicSessionId: sessionId,
        totalMarks: safeTotal,
        obtainedMarks: safeObtained,
        percentage,
        grade,
        passStatus,
        updatedAt
      };
      return this.db.examMarks[existingIdx];
    }

    const newMark: ExamMark = {
      id: `mrk-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      ...mark,
      academicSessionId: sessionId,
      totalMarks: safeTotal,
      obtainedMarks: safeObtained,
      percentage,
      grade,
      passStatus,
      updatedAt
    };
    this.db.examMarks.push(newMark);
    return newMark;
  }

  // Student Progress Entries
  public getStudentProgress(studentId?: string, subjectId?: string): StudentProgressEntry[] {
    let list = [...this.db.studentProgress];
    if (studentId) list = list.filter(p => p.studentId === studentId);
    if (subjectId) list = list.filter(p => p.subjectId === subjectId);
    return list;
  }

  public saveStudentProgress(entry: Omit<StudentProgressEntry, 'id' | 'percentage' | 'grade'> & { id?: string }): StudentProgressEntry {
    const percentage = Math.round((entry.obtainedMarks / entry.totalMarks) * 1000) / 10;
    const grade = percentage >= 90 ? 'A+' : percentage >= 80 ? 'A' : percentage >= 70 ? 'B' : percentage >= 60 ? 'C' : 'D';

    if (entry.id) {
      const idx = this.db.studentProgress.findIndex(p => p.id === entry.id);
      if (idx !== -1) {
        this.db.studentProgress[idx] = { ...this.db.studentProgress[idx], ...entry, percentage, grade };
        return this.db.studentProgress[idx];
      }
    }

    const newEntry: StudentProgressEntry = {
      id: `prg-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      ...entry,
      percentage,
      grade
    };
    this.db.studentProgress.push(newEntry);
    return newEntry;
  }

  // Fees & Vouchers
  public getFeeStructures(classId?: string): FeeStructure[] {
    if (classId) return this.db.feeStructures.filter(f => f.classId === classId);
    return this.db.feeStructures;
  }

  public saveFeeStructure(struct: any): FeeStructure {
    const existingIdx = this.db.feeStructures.findIndex(f => f.id === struct.id || (struct.classId && f.classId === struct.classId));
    
    const tuition = Number(struct.breakdown?.tuitionFee ?? struct.tuitionFee ?? 0);
    const admission = Number(struct.breakdown?.admissionFee ?? struct.admissionFee ?? 0);
    const exam = Number(struct.breakdown?.examFee ?? struct.examFee ?? 0);
    const transport = Number(struct.breakdown?.transportFee ?? struct.transportFee ?? 0);
    const library = Number(struct.breakdown?.libraryFee ?? struct.libraryFee ?? 0);
    const lab = Number(struct.breakdown?.labFee ?? struct.labFee ?? 0);
    const other = Number(struct.breakdown?.otherCharges ?? struct.otherCharges ?? 0);
    const total = tuition + admission + exam + transport + library + lab + other;

    const heads = struct.heads || [
      { headName: 'Tuition Fee', amount: tuition, type: 'Monthly' },
      ...(exam > 0 ? [{ headName: 'Exam & Paper Fee', amount: exam, type: 'Monthly' }] : []),
      ...(admission > 0 ? [{ headName: 'Admission Fee', amount: admission, type: 'One-Time' }] : []),
      ...(transport > 0 ? [{ headName: 'Transport Fee', amount: transport, type: 'Monthly' }] : []),
      ...(lab > 0 ? [{ headName: 'Lab Charges', amount: lab, type: 'Monthly' }] : []),
      ...(library > 0 ? [{ headName: 'Library Fee', amount: library, type: 'Monthly' }] : []),
      ...(other > 0 ? [{ headName: 'Other / Misc Charges', amount: other, type: 'Monthly' }] : [])
    ];

    const newStruct: any = {
      id: struct.id || `fs-${struct.classId || Date.now()}`,
      name: struct.name || `Class Fee Schedule`,
      classId: struct.classId || 'cls-1',
      academicSessionId: this.normalizeSessionId(struct.academicSessionId),
      schoolId: struct.schoolId || 'sch-01',
      totalMonthlyAmount: total,
      totalAmount: total,
      breakdown: {
        tuitionFee: tuition,
        admissionFee: admission,
        examFee: exam,
        transportFee: transport,
        libraryFee: library,
        labFee: lab,
        otherCharges: other,
        lateFinePerDay: Number(struct.breakdown?.lateFinePerDay ?? struct.lateFinePerDay ?? 50)
      },
      heads
    };

    if (existingIdx >= 0) {
      this.db.feeStructures[existingIdx] = newStruct;
    } else {
      this.db.feeStructures.push(newStruct);
    }
    return newStruct;
  }

  public deleteFeeStructure(id: string): boolean {
    const idx = this.db.feeStructures.findIndex(f => f.id === id);
    if (idx >= 0) {
      this.db.feeStructures.splice(idx, 1);
      return true;
    }
    return false;
  }

  public getFeeVouchers(filters?: { studentId?: string; classId?: string; status?: string; billingMonth?: string }): FeeVoucher[] {
    let list = [...this.db.feeVouchers];
    if (filters) {
      if (filters.studentId) {
        const cleanStu = filters.studentId.trim().toLowerCase();
        const altStu = cleanStu.startsWith('std-') ? cleanStu.replace('std-', 'stu-') : cleanStu.replace('stu-', 'std-');
        list = list.filter(v => v.studentId.toLowerCase() === cleanStu || v.studentId.toLowerCase() === altStu);
      }
      if (filters.classId) {
        const normClass = normalizeClassId(filters.classId);
        list = list.filter(v => v.classId === filters.classId || v.classId === normClass);
      }
      if (filters.status) list = list.filter(v => v.status === filters.status);
      if (filters.billingMonth) list = list.filter(v => v.billingMonth === filters.billingMonth);
    }
    return list;
  }

  public getFeeVoucherById(id: string): FeeVoucher | undefined {
    return this.db.feeVouchers.find(v => v.id === id || v.voucherNumber === id);
  }

  public generateFeeVoucherForStudent(studentId: string, billingMonth: string, structure?: FeeStructure): FeeVoucher {
    const student = this.getStudentById(studentId) || this.db.students[0];
    if (!student) throw new Error('Student not found');

    const sessionId = this.normalizeSessionId(student.academicSessionId);
    // Clash Guard: return existing voucher instead of issuing a duplicate challan for the same month
    const existingVoucher = this.db.feeVouchers.find(
      v => v.studentId === student.id && v.billingMonth.trim().toLowerCase() === billingMonth.trim().toLowerCase()
    );
    if (existingVoucher) {
      return existingVoucher;
    }

    const feeStruct = structure || this.db.feeStructures.find(f => f.classId === student.classId) || this.db.feeStructures[0];
    if (!feeStruct) throw new Error('No fee structure configured for this class.');
    const voucherNum = `VCH-${new Date().getFullYear()}-${new Date().getMonth() + 1}-${Math.floor(1000 + Math.random() * 9000)}`;

    const total = feeStruct.breakdown.tuitionFee +
      feeStruct.breakdown.examFee +
      feeStruct.breakdown.transportFee +
      feeStruct.breakdown.libraryFee +
      feeStruct.breakdown.labFee +
      feeStruct.breakdown.admissionFee +
      feeStruct.breakdown.otherCharges;

    const voucher: FeeVoucher = {
      id: `vch-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      academicSessionId: sessionId,
      voucherNumber: voucherNum,
      studentId: student.id,
      studentName: `${student.firstName} ${student.lastName}`,
      classId: student.classId,
      sectionId: student.sectionId,
      rollNumber: student.rollNumber,
      billingMonth,
      issueDate: new Date().toISOString().slice(0, 10),
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      breakdown: {
        tuitionFee: feeStruct.breakdown.tuitionFee,
        examFee: feeStruct.breakdown.examFee,
        transportFee: feeStruct.breakdown.transportFee,
        libraryFee: feeStruct.breakdown.libraryFee,
        labFee: feeStruct.breakdown.labFee,
        admissionFee: feeStruct.breakdown.admissionFee,
        otherCharges: feeStruct.breakdown.otherCharges,
        fine: 0
      },
      totalAmount: total,
      paidAmount: 0,
      dueAmount: total,
      status: 'due',
      payments: [],
      schoolId: student.schoolId
    };

    this.db.feeVouchers.unshift(voucher);
    return voucher;
  }

  public recordFeePayment(voucherId: string, payment: { amount: number; paymentMethod: 'cash' | 'bank_transfer' | 'online' | 'cheque'; transactionRef?: string; receivedByUserName: string; notes?: string }) {
    const voucher = this.db.feeVouchers.find(v => v.id === voucherId);
    if (!voucher) throw new Error('Voucher not found');
    const amount = Number(payment.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Payment amount must be greater than zero.');
    }

    const paymentRecord = {
      paymentId: `pay-${Date.now().toString().slice(-5)}`,
      amount,
      paymentDate: new Date().toISOString().slice(0, 10),
      paymentMethod: payment.paymentMethod,
      transactionRef: payment.transactionRef || `TRX-${Math.floor(100000 + Math.random() * 900000)}`,
      receivedByUserName: payment.receivedByUserName
    };

    voucher.payments.push(paymentRecord);
    voucher.paidAmount += amount;
    voucher.dueAmount = Math.max(0, voucher.totalAmount - voucher.paidAmount);

    if (voucher.dueAmount === 0) {
      voucher.status = 'paid';
    } else if (voucher.paidAmount > 0) {
      voucher.status = 'partial';
    }

    if (payment.notes) {
      voucher.notes = payment.notes;
    }

    this.logAudit({
      userId: 'staff-accounts',
      userName: payment.receivedByUserName,
      userRole: 'Staff / Accounts',
      action: 'RECORD_PAYMENT',
      module: 'Fee Management',
      recordId: voucher.id,
      description: `Received payment of PKR ${payment.amount.toLocaleString()} for voucher ${voucher.voucherNumber} via ${payment.paymentMethod}.`,
      ipAddress: '127.0.0.1'
    });

    return voucher;
  }

  public saveCustomFeeVoucher(data: Partial<FeeVoucher> & { studentId: string; billingMonth: string }): FeeVoucher {
    if (data.id) {
      const idx = this.db.feeVouchers.findIndex(v => v.id === data.id);
      if (idx !== -1) {
        this.db.feeVouchers[idx] = { ...this.db.feeVouchers[idx], ...data };
        return this.db.feeVouchers[idx];
      }
    }

    const student = this.getStudentById(data.studentId);
    const voucherNum = data.voucherNumber || `VCH-${new Date().getFullYear()}-${(new Date().getMonth() + 1).toString().padStart(2, '0')}-${Math.floor(1000 + Math.random() * 9000)}`;
    
    const totalAmount = data.totalAmount ?? 0;
    const paidAmount = data.paidAmount ?? 0;
    const dueAmount = data.dueAmount ?? Math.max(0, totalAmount - paidAmount);
    const status: 'paid' | 'partial' | 'due' | 'overdue' = data.status || (dueAmount === 0 ? 'paid' : paidAmount > 0 ? 'partial' : 'due');

    const voucher: FeeVoucher = {
      id: `vch-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      voucherNumber: voucherNum,
      studentId: data.studentId,
      studentName: data.studentName || (student ? `${student.firstName} ${student.lastName}` : 'Student'),
      classId: data.classId || (student ? student.classId : 'cls-9'),
      sectionId: data.sectionId || (student ? student.sectionId : 'sec-9a'),
      rollNumber: data.rollNumber || (student ? student.rollNumber : '01'),
      billingMonth: data.billingMonth,
      issueDate: data.issueDate || new Date().toISOString().slice(0, 10),
      dueDate: data.dueDate || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      breakdown: data.breakdown || {
        tuitionFee: 0,
        examFee: 0,
        transportFee: 0,
        libraryFee: 0,
        labFee: 0,
        admissionFee: 0,
        otherCharges: 0,
        fine: 0
      },
      totalAmount,
      paidAmount,
      dueAmount,
      status,
      payments: data.payments || (paidAmount > 0 ? [{
        paymentId: `pay-${Date.now().toString().slice(-5)}`,
        amount: paidAmount,
        paymentDate: new Date().toISOString().slice(0, 10),
        paymentMethod: 'cash',
        transactionRef: `TRX-${Math.floor(100000 + Math.random() * 900000)}`,
        receivedByUserName: 'Accounts Officer'
      }] : []),
      notes: data.notes,
      schoolId: data.schoolId || 'sch-01'
    };

    this.db.feeVouchers.unshift(voucher);

    this.logAudit({
      userId: 'usr-03',
      userName: 'Bursar / Accountant',
      userRole: 'Accountant',
      action: 'CREATE_CUSTOM_FEE_VOUCHER',
      module: 'Fee Management',
      recordId: voucher.id,
      description: `Generated custom fee voucher ${voucher.voucherNumber} for student ${voucher.studentName} (${voucher.billingMonth}) - Total: PKR ${voucher.totalAmount}.`,
      ipAddress: '127.0.0.1'
    });

    return voucher;
  }

  // Periods
  public getPeriods(): SchoolPeriod[] {
    if (!this.db.periods) {
      this.db.periods = [
        { id: 'prd-1', periodNumber: 1, name: '1st Period', startTime: '08:00 AM', endTime: '08:40 AM', type: 'Lecture' },
        { id: 'prd-2', periodNumber: 2, name: '2nd Period', startTime: '08:40 AM', endTime: '09:20 AM', type: 'Lecture' },
        { id: 'prd-3', periodNumber: 3, name: '3rd Period', startTime: '09:20 AM', endTime: '10:00 AM', type: 'Lecture' },
        { id: 'prd-break', periodNumber: 0, name: 'Break / Recess', startTime: '10:00 AM', endTime: '10:20 AM', type: 'Break' },
        { id: 'prd-4', periodNumber: 4, name: '4th Period', startTime: '10:20 AM', endTime: '11:00 AM', type: 'Lecture' },
        { id: 'prd-5', periodNumber: 5, name: '5th Period', startTime: '11:00 AM', endTime: '11:40 AM', type: 'Lecture' },
        { id: 'prd-6', periodNumber: 6, name: '6th Period', startTime: '11:40 AM', endTime: '12:20 PM', type: 'Lecture' },
        { id: 'prd-7', periodNumber: 7, name: '7th Period', startTime: '12:20 PM', endTime: '01:00 PM', type: 'Lecture' }
      ];
    }
    return this.db.periods.sort((a, b) => a.periodNumber - b.periodNumber);
  }

  public savePeriod(period: SchoolPeriod): SchoolPeriod {
    const periods = this.getPeriods();
    const existingIdx = periods.findIndex(p => p.id === period.id || p.periodNumber === period.periodNumber);
    if (!period.id) period.id = `prd-${Date.now()}`;
    if (existingIdx !== -1) {
      this.db.periods[existingIdx] = period;
    } else {
      this.db.periods.push(period);
    }
    return period;
  }

  public deletePeriod(id: string): boolean {
    const periods = this.getPeriods();
    const idx = periods.findIndex(p => p.id === id);
    if (idx !== -1) {
      this.db.periods.splice(idx, 1);
      return true;
    }
    return false;
  }

  // Timetables
  public getTimetables(classId?: string, sectionId?: string): TimetableDay[] {
    let list = [...this.db.timetables];
    if (classId) {
      const normClass = normalizeClassId(classId);
      list = list.filter(t => t.classId === classId || t.classId === normClass);
    }
    if (sectionId) {
      const normSec = normalizeSectionId(sectionId);
      list = list.filter(t => t.sectionId === sectionId || t.sectionId === normSec);
    }
    return list;
  }

  public saveTimetableDay(day: TimetableDay): TimetableDay {
    const idx = this.db.timetables.findIndex(t => t.classId === day.classId && t.sectionId === day.sectionId && t.dayOfWeek === day.dayOfWeek);
    if (idx !== -1) {
      this.db.timetables[idx] = day;
      return day;
    }
    this.db.timetables.push(day);
    return day;
  }

  // Announcements
  public getAnnouncements(role?: string, classId?: string): Announcement[] {
    let list = [...this.db.announcements];
    if (role === 'student') {
      list = list.filter(a => a.targetAudience === 'all' || a.targetAudience === 'students' || (a.targetAudience === 'specific_class' && a.targetClassId === classId));
    } else if (role === 'teacher') {
      list = list.filter(a => a.targetAudience === 'all' || a.targetAudience === 'teachers');
    } else if (role === 'staff') {
      list = list.filter(a => a.targetAudience === 'all' || a.targetAudience === 'staff');
    }
    return list;
  }

  public saveAnnouncement(anc: Partial<Announcement> & { title: string; description: string; priority: any; targetAudience: any; authorName: string; authorRole: string }): Announcement {
    if (anc.id) {
      const idx = this.db.announcements.findIndex(a => a.id === anc.id);
      if (idx !== -1) {
        this.db.announcements[idx] = { ...this.db.announcements[idx], ...anc };
        return this.db.announcements[idx];
      }
    }
    const newAnc: Announcement = {
      id: `anc-${Date.now().toString().slice(-4)}`,
      title: anc.title,
      description: anc.description,
      priority: anc.priority || 'normal',
      targetAudience: anc.targetAudience || 'all',
      targetClassId: anc.targetClassId,
      targetSectionId: anc.targetSectionId,
      authorName: anc.authorName,
      authorRole: anc.authorRole,
      publishedAt: anc.publishedAt || new Date().toISOString().slice(0, 10),
      expiresAt: anc.expiresAt,
      schoolId: anc.schoolId || 'sch-01'
    };
    this.db.announcements.unshift(newAnc);
    return newAnc;
  }

  // Notifications
  public getNotifications(userId?: string): NotificationItem[] {
    if (userId) return this.db.notifications.filter(n => n.userId === userId);
    return this.db.notifications;
  }

  public markNotificationAsRead(id: string): boolean {
    const notif = this.db.notifications.find(n => n.id === id);
    if (notif) {
      notif.isRead = true;
      return true;
    }
    return false;
  }

  public markAllNotificationsAsRead(userId: string): boolean {
    this.db.notifications.forEach(n => {
      if (n.userId === userId) n.isRead = true;
    });
    return true;
  }

  // Audit Logs
  public getAuditLogs(options?: { module?: string; category?: string; search?: string; severity?: string; isSuspicious?: boolean } | string, searchLegacy?: string): AuditLog[] {
    let opts: { module?: string; category?: string; search?: string; severity?: string; isSuspicious?: boolean } = {};
    if (typeof options === 'string') {
      opts = { module: options, search: searchLegacy };
    } else if (options) {
      opts = options;
    }

    let list = [...this.db.auditLogs];

    if (opts.category && opts.category !== 'all') {
      if (opts.category === 'suspicious') {
        list = list.filter(l => l.category === 'suspicious' || l.isSuspicious === true || l.severity === 'critical' || l.severity === 'danger');
      } else if (opts.category === 'student') {
        list = list.filter(l => l.category === 'student' || l.userRole.toLowerCase() === 'student');
      } else if (opts.category === 'teacher') {
        list = list.filter(l => l.category === 'teacher' || l.userRole.toLowerCase() === 'teacher');
      } else if (opts.category === 'principal') {
        list = list.filter(l => l.category === 'principal' || l.userRole.toLowerCase() === 'principal');
      } else if (opts.category === 'admin') {
        list = list.filter(l => l.category === 'admin' || l.userRole.toLowerCase() === 'admin' || l.userRole.toLowerCase() === 'super_admin');
      } else {
        list = list.filter(l => l.category === opts.category);
      }
    }

    if (opts.module && opts.module !== 'all') {
      list = list.filter(l => l.module.toLowerCase() === opts.module!.toLowerCase());
    }

    if (opts.severity && opts.severity !== 'all') {
      list = list.filter(l => l.severity?.toLowerCase() === opts.severity!.toLowerCase());
    }

    if (opts.isSuspicious !== undefined) {
      list = list.filter(l => Boolean(l.isSuspicious) === opts.isSuspicious);
    }

    if (opts.search) {
      const q = opts.search.toLowerCase().trim();
      list = list.filter(l =>
        (l.userName || '').toLowerCase().includes(q) ||
        (l.action || '').toLowerCase().includes(q) ||
        (l.description || '').toLowerCase().includes(q) ||
        (l.details || '').toLowerCase().includes(q) ||
        (l.module || '').toLowerCase().includes(q) ||
        (l.ipAddress || '').toLowerCase().includes(q) ||
        (l.userRole || '').toLowerCase().includes(q) ||
        (l.location || '').toLowerCase().includes(q) ||
        (l.device || '').toLowerCase().includes(q)
      );
    }
    return list;
  }

  // Documents
  public getDocuments(category?: string, userRole?: string): DocumentItem[] {
    let list = [...this.db.documents];
    if (category && category !== 'all') list = list.filter(d => d.category === category);
    if (userRole && userRole !== 'admin') {
      list = list.filter(d => d.accessRoles.includes(userRole as any));
    }
    return list;
  }

  public saveDocument(doc: Partial<DocumentItem> & { title: string; fileName: string; category: any; uploadedBy: string }): DocumentItem {
    const newDoc: DocumentItem = {
      id: `doc-${Date.now().toString().slice(-4)}`,
      title: doc.title,
      category: doc.category,
      linkedEntityId: doc.linkedEntityId,
      fileName: doc.fileName,
      fileType: doc.fileType || 'application/pdf',
      fileSize: doc.fileSize || '1.5 MB',
      uploadedBy: doc.uploadedBy,
      uploadedAt: new Date().toISOString().slice(0, 10),
      accessRoles: doc.accessRoles || ['admin', 'principal', 'teacher', 'student']
    };
    this.db.documents.unshift(newDoc);
    return newDoc;
  }

  // Global Dashboard Statistics
  public getDashboardStats(schoolId = 'sch-01') {
    const totalSchools = this.db.schools.length;
    const totalStudents = this.db.students.filter(s => s.status === 'active').length;
    const totalTeachers = this.db.teachers.filter(t => t.employmentStatus === 'active').length;
    const totalStaff = this.db.staff.filter(s => s.employmentStatus === 'active').length;
    const totalClasses = this.db.classes.length;
    const activeSessions = this.db.academicSessions.filter(s => s.isCurrent).length;

    const totalFeeCollected = this.db.feeVouchers.reduce((acc, v) => acc + v.paidAmount, 0);
    const totalFeeOutstanding = this.db.feeVouchers.reduce((acc, v) => acc + v.dueAmount, 0);

    const today = new Date().toISOString().split('T')[0];
    const todayAtt = this.db.attendance.filter(a => a.date === today);
    const allAtt = this.db.attendance;
    const attSource = todayAtt.length > 0 ? todayAtt : (allAtt.length > 0 ? allAtt : []);
    const studentPresentCount = attSource.filter(a => a.status === 'present' || a.status === 'late').length;
    const studentAttendancePercent = attSource.length > 0 ? Math.round((studentPresentCount / attSource.length) * 100) : 0;

    const teacherAtt = this.db.teacherAttendance.filter(t => t.date === today);
    const allTeacherAtt = this.db.teacherAttendance;
    const teacherAttSource = teacherAtt.length > 0 ? teacherAtt : (allTeacherAtt.length > 0 ? allTeacherAtt : []);
    const presentTeacherCount = teacherAttSource.filter(t => t.status === 'present' || t.status === 'late').length;
    const teacherAttendancePercent = teacherAttSource.length > 0 ? Math.round((presentTeacherCount / teacherAttSource.length) * 100) : 0;

    // Combined Daily Attendance Rate (Students & Faculty Roll Call)
    const combinedPresent = studentPresentCount + presentTeacherCount;
    const combinedTotalMarked = attSource.length + teacherAttSource.length;
    const combinedAttendancePercent = combinedTotalMarked > 0
      ? Math.round((combinedPresent / combinedTotalMarked) * 100)
      : 0;

    const pendingAdmissions = this.db.admissions.filter(a => a.status === 'pending' || a.status === 'under_review').length;
    const upcomingExams = this.db.examinations.filter(e => e.status === 'scheduled' || e.status === 'ongoing').length;

    return {
      totalSchools,
      totalStudents,
      totalTeachers,
      totalStaff,
      totalClasses,
      activeSessions,
      totalFeeCollected,
      totalFeeOutstanding,
      todayAttendancePercent: combinedAttendancePercent, // Combined rate for Admin & Principal
      combinedAttendancePercent,
      studentAttendancePercent,
      teacherAttendancePercent,
      todayPresentCount: combinedPresent,
      todayTotalMarked: combinedTotalMarked,
      pendingAdmissions,
      upcomingExams
    };
  }

  // --- NEXT-LEVEL ROBUST BACKEND BUSINESS LOGIC ---

  // 1. Financial Ledger & Aging Summary
  public getFinancialLedgerSummary(schoolId = 'sch-01') {
    const vouchers = this.db.feeVouchers;
    const totalBilled = vouchers.reduce((acc, v) => acc + v.totalAmount, 0);
    const totalCollected = vouchers.reduce((acc, v) => acc + v.paidAmount, 0);
    const totalOutstanding = vouchers.reduce((acc, v) => acc + v.dueAmount, 0);
    const paidCount = vouchers.filter(v => v.status === 'paid').length;
    const partialCount = vouchers.filter(v => v.status === 'partial').length;
    const unpaidCount = vouchers.filter(v => v.status === 'due' || v.status === 'overdue').length;

    // Aging analysis
    let currentDues = 0;
    let overdue30Days = 0;
    let overdue60Days = 0;

    const now = new Date().getTime();
    vouchers.forEach(v => {
      if (v.dueAmount > 0 && v.dueDate) {
        const dueTime = new Date(v.dueDate).getTime();
        const diffDays = Math.floor((now - dueTime) / (1000 * 60 * 60 * 24));
        if (diffDays <= 0) {
          currentDues += v.dueAmount;
        } else if (diffDays <= 30) {
          overdue30Days += v.dueAmount;
        } else {
          overdue60Days += v.dueAmount;
        }
      }
    });

    return {
      totalBilled,
      totalCollected,
      totalOutstanding,
      collectionRate: totalBilled > 0 ? Number(((totalCollected / totalBilled) * 100).toFixed(1)) : 0,
      statusBreakdown: { paid: paidCount, partial: partialCount, unpaid: unpaidCount },
      agingAnalysis: { currentDues, overdue30Days, overdue60Days },
      voucherCount: vouchers.length
    };
  }

  // 2. Automated Student Progression & Promotion Evaluation
  public evaluateStudentProgression(classId: string, targetClassId: string) {
    const students = this.db.students.filter(s => s.classId === classId && s.status === 'active');
    const evaluationResults = students.map(student => {
      const marks = this.db.examMarks.filter(m => m.studentId === student.id);
      const totalPossible = marks.reduce((acc, m) => acc + m.totalMarks, 0);
      const totalObtained = marks.reduce((acc, m) => acc + m.obtainedMarks, 0);
      const percentage = totalPossible > 0 ? (totalObtained / totalPossible) * 100 : 0;
      
      const failedSubjects = marks.filter(m => (m.obtainedMarks / m.totalMarks) * 100 < 40);
      const isEligible = failedSubjects.length <= 1 && percentage >= 45;

      return {
        studentId: student.id,
        studentCode: student.studentCode,
        studentName: `${student.firstName} ${student.lastName}`,
        fatherName: student.fatherName,
        currentClassId: student.classId,
        percentage: Number(percentage.toFixed(1)),
        failedSubjectsCount: failedSubjects.length,
        recommendation: isEligible ? 'Promote to Next Class' : 'Retain / Conditional Review',
        isEligible
      };
    });

    return {
      sourceClassId: classId,
      targetClassId,
      evaluatedCount: students.length,
      eligibleCount: evaluationResults.filter(r => r.isEligible).length,
      results: evaluationResults
    };
  }

  // 3. Security Threat & Anomaly Scanner
  public scanSystemSecurityThreats() {
    const logs = this.db.auditLogs;
    const suspiciousLogs = logs.filter(l => l.isSuspicious || l.severity === 'danger' || l.severity === 'critical');
    
    // Check for multiple rapid logins from same IP
    const ipCounts: Record<string, number> = {};
    logs.forEach(l => {
      if (l.ipAddress) {
        ipCounts[l.ipAddress] = (ipCounts[l.ipAddress] || 0) + 1;
      }
    });

    const activeThreatsCount = suspiciousLogs.length;
    const systemSecurityScore = activeThreatsCount === 0 ? 98 : Math.max(60, 98 - (activeThreatsCount * 5));

    return {
      securityScore: systemSecurityScore,
      activeThreatsCount,
      suspiciousLogsSample: suspiciousLogs.slice(0, 10),
      ipTrafficStats: ipCounts,
      firewallStatus: 'ACTIVE_GUARD_STRICT',
      lastScanTimestamp: new Date().toISOString()
    };
  }
}

export const dbService = new DatabaseService();
