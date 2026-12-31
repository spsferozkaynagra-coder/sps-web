import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  writeBatch
} from 'firebase/firestore';
import {
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential
} from 'firebase/auth';
import {
  User,
  UserRole,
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
  AcademicSession,
  SchoolStats,
  CloudinaryUploadResult,
  CloudinaryConfig,
  HomeworkDiaryEntry,
  TeacherLecture
} from '../types';
import { db, auth, WORKER_API_URL, CLOUDINARY_CLIENT_CONFIG } from '../lib/firebase';
import { firestoreSync } from './firestoreService';
import {
  OFFICIAL_VERIFY_ORIGIN,
  getCached,
  setCached,
  cleanDocId,
  normalizeClassId,
  normalizeSectionId,
  stripSecrets,
  optimizeCloudinaryUrl,
  computeGrade,
  fetchWorker,
  listCollection,
  resolveCurrentUserProfile,
  invalidateApiCache
} from './apiCore';

export abstract class FirebaseApiBase {
  protected currentUserProfile: User | null = null;

  public setCurrentUserProfile(user: User | null) {
    this.currentUserProfile = user;
  }

  protected getCurrentActor(): { id: string; name: string; role: string } {
    return {
      id: this.currentUserProfile?.id || auth.currentUser?.uid || 'system',
      name: this.currentUserProfile?.name || auth.currentUser?.displayName || auth.currentUser?.email || 'User',
      role: this.currentUserProfile?.role || 'staff'
    };
  }

  // =========================================================================
  // AUTH (Real Firebase Authentication — Zero Hardcoded Passwords)
  // =========================================================================
  async login(identifier: string, password = ''): Promise<{ user: User; token: string }> {
    const cleanId = identifier.trim();
    const cleanPass = password;
    if (!cleanId || !cleanPass) {
      throw new Error('Please enter both your email address and password.');
    }

    let email = cleanId;
    if (!cleanId.includes('@')) {
      if (WORKER_API_URL) {
        const resolved = await fetchWorker<{ email: string }>(
          '/api/auth/resolve-username',
          { method: 'POST', body: JSON.stringify({ username: cleanId }) },
          false
        ).catch(() => null);
        if (resolved?.email) {
          email = resolved.email;
        } else {
          throw new Error('Please sign in with your registered email address.');
        }
      } else {
        throw new Error('Please sign in with your registered email address (e.g. name@supremepublicschool.edu.pk).');
      }
    }

    const cred = await signInWithEmailAndPassword(auth, email, cleanPass);
    const token = await cred.user.getIdToken(true);
    const profile = await resolveCurrentUserProfile(cred.user.uid, cred.user.email, cred.user.displayName);

    if (profile.status !== 'active') {
      await signOut(auth);
      throw new Error('This account is inactive or suspended. Contact the school administrator.');
    }

    this.currentUserProfile = profile;
    invalidateApiCache();

    // Non-blocking login audit record
    void this.createAuditLog({
      userId: profile.id,
      userName: profile.name,
      userRole: profile.role,
      action: 'USER_LOGIN',
      module: 'Authentication',
      category: profile.role === 'staff' ? 'admin' : profile.role,
      severity: 'info',
      threatLevel: 'LOW',
      description: `${profile.name} signed in as ${profile.role}.`
    }).catch(() => {});

    return { user: profile, token };
  }

  async sendPasswordReset(email: string): Promise<{ success: boolean; message: string }> {
    const clean = email.trim();
    if (!clean || !clean.includes('@')) {
      throw new Error('Please enter a valid email address first.');
    }
    await sendPasswordResetEmail(auth, clean);
    return {
      success: true,
      message: `Password reset link sent to ${clean}. Check your inbox/spam folder.`
    };
  }

  async logout(): Promise<void> {
    this.currentUserProfile = null;
    invalidateApiCache();
    await signOut(auth);
  }

  // Disabled in production for security — real accounts must authenticate via Firebase Auth
  async switchDemo(_role?: string, _username?: string): Promise<{ user: User; token: string }> {
    throw new Error(
      'Demo role switching is disabled for security. Please sign out and log in with an authorized account.'
    );
  }

  async getMe(): Promise<{ user: User }> {
    const fbUser = auth.currentUser;
    if (!fbUser) throw new Error('Not authenticated');
    const profile = await resolveCurrentUserProfile(fbUser.uid, fbUser.email, fbUser.displayName);
    this.currentUserProfile = profile;
    return { user: profile };
  }

  // =========================================================================
  // DASHBOARD STATS
  // =========================================================================
  async getStats(): Promise<SchoolStats> {
    const cacheKey = 'computed:stats';
    const cached = getCached<SchoolStats>(cacheKey);
    if (cached) return cached;

    const [schools, students, teachers, staff, classes, sessions, vouchers, attendance, teacherAtt, admissions, exams] =
      await Promise.all([
        this.getSchools().catch(() => []),
        this.getStudents().catch(() => []),
        this.getTeachers().catch(() => []),
        this.getStaff().catch(() => []),
        this.getClasses().catch(() => []),
        this.getAcademicSessions().catch(() => []),
        this.getFeeVouchers().catch((): FeeVoucher[] => []),
        this.getAttendance({}).catch((): AttendanceRecord[] => []),
        this.getTeacherAttendance().catch((): TeacherAttendanceRecord[] => []),
        this.getAdmissions().catch((): AdmissionApplication[] => []),
        this.getExaminations().catch((): Examination[] => [])
      ]);

    const today = new Date().toISOString().split('T')[0];
    const todayAtt = attendance.filter((a) => a.date === today);
    const attSource = todayAtt.length > 0 ? todayAtt : attendance;
    const studentPresent = attSource.filter((a) => a.status === 'present' || a.status === 'late').length;

    const todayTAtt = teacherAtt.filter((t) => t.date === today);
    const tAttSource = todayTAtt.length > 0 ? todayTAtt : teacherAtt;
    const teacherPresent = tAttSource.filter((t) => t.status === 'present' || t.status === 'late').length;
    const teacherAttendancePercent = tAttSource.length > 0 ? Math.round((teacherPresent / tAttSource.length) * 100) : 0;

    const totalMarked = attSource.length + tAttSource.length;
    const combinedPct = totalMarked > 0 ? Math.round(((studentPresent + teacherPresent) / totalMarked) * 100) : 0;

    const stats: SchoolStats = {
      totalSchools: schools.length,
      totalStudents: students.filter((s) => s.status === 'active').length,
      totalTeachers: teachers.filter((t) => t.employmentStatus === 'active').length,
      totalStaff: staff.filter((s) => s.employmentStatus === 'active').length,
      totalClasses: classes.length,
      activeSessions: sessions.filter((s) => s.isCurrent).length,
      totalFeeCollected: vouchers.reduce((sum: number, v: FeeVoucher) => sum + (Number(v.paidAmount) || 0), 0),
      totalFeeOutstanding: vouchers.reduce((sum: number, v: FeeVoucher) => sum + (Number(v.dueAmount) || 0), 0),
      todayAttendancePercent: combinedPct,
      teacherAttendancePercent,
      pendingAdmissions: admissions.filter((a) => a.status === 'pending' || a.status === 'under_review').length,
      upcomingExams: exams.filter((e) => e.status === 'scheduled' || e.status === 'ongoing').length
    };
    setCached(cacheKey, stats);
    return stats;
  }

  // =========================================================================
  // SCHOOLS & ACADEMIC SESSIONS
  // =========================================================================
  async getSchools(): Promise<School[]> {
    return listCollection<School>('schools', 50);
  }

  async saveSchool(school: Partial<School>): Promise<School> {
    const id = cleanDocId(school.id || `sch-${Date.now()}`);
    const payload = stripSecrets({
      ...school,
      id,
      name: school.name || 'Supreme Public School',
      status: school.status || 'active',
      updatedAt: new Date().toISOString()
    });
    const batch = writeBatch(db);
    batch.set(doc(db, 'schools', id), payload, { merge: true });
    // Mirror primary school profile for real-time listeners
    if (id === 'sch-01' || !school.id) {
      batch.set(doc(db, 'school_profile', 'main'), { ...payload, id: 'main' }, { merge: true });
    }
    await batch.commit();
    invalidateApiCache('col:schools');
    invalidateApiCache('computed:');
    return payload as School;
  }

  async getAcademicSessions(schoolId?: string): Promise<AcademicSession[]> {
    const list = await listCollection<AcademicSession>('academic_sessions', 50);
    return schoolId ? list.filter((s) => s.schoolId === schoolId) : list;
  }

  async saveAcademicSession(session: Partial<AcademicSession>): Promise<AcademicSession> {
    const id = cleanDocId(session.id || `ses-${Date.now()}`);
    const payload: AcademicSession & { updatedAt: string } = {
      id,
      schoolId: session.schoolId || 'sch-01',
      name: session.name || 'Academic Session',
      startDate: session.startDate || new Date().toISOString().slice(0, 10),
      endDate: session.endDate || new Date().toISOString().slice(0, 10),
      isCurrent: Boolean(session.isCurrent),
      status: session.isCurrent ? 'active' : session.status || 'upcoming',
      updatedAt: new Date().toISOString()
    };
    await setDoc(doc(db, 'academic_sessions', id), payload, { merge: true });
    invalidateApiCache('col:academic_sessions');
    invalidateApiCache('computed:');
    return payload;
  }

  async deleteAcademicSession(id: string): Promise<{ success: boolean }> {
    await deleteDoc(doc(db, 'academic_sessions', cleanDocId(id)));
    invalidateApiCache('col:academic_sessions');
    invalidateApiCache('computed:');
    return { success: true };
  }

  async setCurrentAcademicSession(id: string, schoolId = 'sch-01'): Promise<AcademicSession> {
    const all = await this.getAcademicSessions(schoolId);
    const batch = writeBatch(db);
    let active: AcademicSession | null = null;
    for (const s of all) {
      const isCurrent = s.id === id;
      const updated: AcademicSession = { ...s, isCurrent, status: isCurrent ? 'active' : 'archived' };
      batch.set(doc(db, 'academic_sessions', s.id), { ...updated, updatedAt: new Date().toISOString() }, { merge: true });
      if (isCurrent) active = updated;
    }
    if (!active) throw new Error('Academic session not found.');
    batch.set(doc(db, 'schools', cleanDocId(schoolId)), { currentAcademicSessionId: id, updatedAt: new Date().toISOString() }, { merge: true });
    await batch.commit();
    invalidateApiCache('col:academic_sessions');
    invalidateApiCache('col:schools');
    return active;
  }

  // =========================================================================
  // STUDENTS (Bug Fix: getStudent throws if missing instead of returning [0])
  // =========================================================================
  async getStudents(filters?: { classId?: string; sectionId?: string; status?: string; search?: string; academicSessionId?: string }): Promise<Student[]> {
    const actor = this.currentUserProfile;
    let list: Student[];
    if (actor?.role === 'student' && actor.linkedEntityId) {
      const snap = await getDoc(doc(db, 'students', actor.linkedEntityId));
      list = snap.exists() ? [{ ...(snap.data() as Student), id: snap.id }] : [];
    } else {
      list = await listCollection<Student>('students', 1500);
    }

    if (filters) {
      if (filters.classId) {
        const norm = normalizeClassId(filters.classId);
        list = list.filter((s) => s.classId === filters.classId || s.classId === norm);
      }
      if (filters.sectionId) {
        const norm = normalizeSectionId(filters.sectionId);
        list = list.filter((s) => s.sectionId === filters.sectionId || s.sectionId === norm);
      }
      if (filters.status) list = list.filter((s) => s.status === filters.status);
      if (filters.academicSessionId) list = list.filter((s) => s.academicSessionId === filters.academicSessionId);
      if (filters.search) {
        const q = filters.search.toLowerCase().trim();
        list = list.filter((s) =>
          `${s.firstName} ${s.lastName} ${s.fullName || ''} ${s.studentCode} ${s.registrationNumber} ${s.rollNumber} ${s.fatherName}`
            .toLowerCase()
            .includes(q)
        );
      }
    }
    return list;
  }

  async getStudent(id: string): Promise<Student> {
    if (!id) throw new Error('Student ID is required.');
    const snap = await getDoc(doc(db, 'students', cleanDocId(id)));
    if (!snap.exists()) {
      throw new Error(`Student not found (${id}).`);
    }
    return { ...(snap.data() as Student), id: snap.id };
  }

  async saveStudent(student: Partial<Student>): Promise<Student> {
    const existingList = await this.getStudents().catch(() => []);
    const existing = student.id ? existingList.find((s) => s.id === student.id) : undefined;
    const rawName = (student.firstName || student.fullName || 'Student').trim();
    const firstName = student.firstName || rawName.split(' ')[0] || 'Student';
    const lastName = student.lastName !== undefined ? student.lastName : rawName.split(' ').slice(1).join(' ');
    const fullName = student.fullName || `${firstName} ${lastName}`.trim();
    const targetClassId = normalizeClassId(student.classId || existing?.classId || 'cls-09');
    const targetSectionId = normalizeSectionId(student.sectionId || existing?.sectionId || 'sec-09-a');
    const targetSessionId = student.academicSessionId || existing?.academicSessionId || 'ses-2025-26';
    const status = student.status || existing?.status || 'active';

    let rollNumber = String(student.rollNumber ?? existing?.rollNumber ?? '').trim();
    if (rollNumber && status === 'active') {
      const clash = existingList.find(
        (s) =>
          s.id !== student.id &&
          s.status === 'active' &&
          s.academicSessionId === targetSessionId &&
          normalizeClassId(s.classId) === targetClassId &&
          normalizeSectionId(s.sectionId) === targetSectionId &&
          String(s.rollNumber || '').trim().toLowerCase() === rollNumber.toLowerCase()
      );
      if (clash) {
        throw new Error(`Roll number "${rollNumber}" is already assigned to ${clash.fullName || clash.firstName} in this class & section.`);
      }
    }
    if (!rollNumber) {
      const peers = existingList.filter(
        (s) =>
          s.academicSessionId === targetSessionId &&
          normalizeClassId(s.classId) === targetClassId &&
          normalizeSectionId(s.sectionId) === targetSectionId
      );
      const maxNum = peers.reduce((m, s) => {
        const n = parseInt(String(s.rollNumber || '').replace(/[^0-9]/g, ''), 10);
        return Number.isFinite(n) && n > m ? n : m;
      }, 0);
      rollNumber = String(maxNum + 1).padStart(2, '0');
    }

    const id = cleanDocId(student.id || `stu-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`);
    const year = new Date().getFullYear();
    const clean = stripSecrets({
      ...existing,
      ...student,
      id,
      studentCode: student.studentCode || existing?.studentCode || `STU-${year}-${String(existingList.length + 1).padStart(3, '0')}`,
      registrationNumber: student.registrationNumber || existing?.registrationNumber || `REG-${year}-${Math.floor(1000 + Math.random() * 9000)}`,
      firstName,
      lastName,
      fullName,
      fatherName: student.fatherName || existing?.fatherName || '',
      motherName: student.motherName || existing?.motherName || '',
      dob: student.dob || existing?.dob || '2010-01-01',
      gender: student.gender || existing?.gender || 'Male',
      cnicBForm: student.cnicBForm || existing?.cnicBForm || '',
      bloodGroup: student.bloodGroup || existing?.bloodGroup || 'B+',
      contactNumber: student.contactNumber || existing?.contactNumber || '',
      address: student.address || existing?.address || '',
      profilePicture: student.profilePicture || existing?.profilePicture || '',
      schoolId: student.schoolId || existing?.schoolId || 'sch-01',
      academicSessionId: targetSessionId,
      classId: targetClassId,
      sectionId: targetSectionId,
      rollNumber,
      admissionDate: student.admissionDate || existing?.admissionDate || new Date().toISOString().slice(0, 10),
      previousSchool: student.previousSchool || existing?.previousSchool || '',
      status,
      guardian: student.guardian || existing?.guardian || {
        name: student.fatherName || 'Guardian',
        relationship: 'Father',
        phone: student.contactNumber || '',
        email: student.email || '',
        address: student.address || '',
        occupation: student.fatherOccupation || ''
      },
      academicHistory: student.academicHistory || existing?.academicHistory || [],
      updatedAt: new Date().toISOString()
    });

    await setDoc(doc(db, 'students', id), clean, { merge: true });
    invalidateApiCache('col:students');
    invalidateApiCache('computed:');
    return clean as Student;
  }

  async deleteStudent(id: string): Promise<{ success: boolean }> {
    await deleteDoc(doc(db, 'students', cleanDocId(id)));
    invalidateApiCache('col:students');
    invalidateApiCache('computed:');
    return { success: true };
  }

  async promoteStudents(params: {
    studentIds: string[];
    fromSessionId: string;
    toSessionId: string;
    fromClassId: string;
    toClassId: string;
    toSectionId: string;
    actionType: 'promote' | 'retain' | 'graduate';
    remarks?: string;
  }) {
    const [allStudents, classes, sections, sessions, allMarks] = await Promise.all([
      this.getStudents(),
      this.getClasses(),
      this.getSections(),
      this.getAcademicSessions(),
      this.getExamMarks({})
    ]);

    const fromSessionName = sessions.find((s) => s.id === params.fromSessionId)?.name || params.fromSessionId;
    const fromClassName = classes.find((c) => c.id === params.fromClassId)?.name || params.fromClassId;
    const toClassName = classes.find((c) => c.id === params.toClassId)?.name || params.toClassId;
    const sectionMap = new Map(sections.map((s) => [s.id, s.name]));

    const batch = writeBatch(db);
    const affected: Student[] = [];

    for (const stuId of params.studentIds) {
      const stu = allStudents.find((s) => s.id === stuId);
      if (!stu) continue;
      const stuMarks = allMarks.filter((m) => m.studentId === stuId && m.classId === params.fromClassId);
      const totalObt = stuMarks.reduce((a, m) => a + m.obtainedMarks, 0);
      const totalMax = stuMarks.reduce((a, m) => a + m.totalMarks, 0);
      const avgPercent = totalMax > 0 ? Math.round((totalObt / totalMax) * 1000) / 10 : 0;

      const updated: Student = {
        ...stu,
        academicHistory: [
          ...(stu.academicHistory || []),
          {
            sessionId: params.fromSessionId,
            sessionName: fromSessionName,
            classId: params.fromClassId,
            className: fromClassName,
            sectionId: stu.sectionId,
            sectionName: sectionMap.get(stu.sectionId) || 'Section A',
            rollNumber: stu.rollNumber,
            overallPercentage: avgPercent,
            grade: computeGrade(avgPercent),
            attendancePercent: 0,
            remarks: params.remarks || `${params.actionType} processed`,
            promotedTo: params.actionType === 'promote' ? toClassName : params.actionType === 'graduate' ? 'Graduated' : fromClassName
          }
        ],
        ...(params.actionType === 'promote'
          ? { academicSessionId: params.toSessionId, classId: params.toClassId, sectionId: params.toSectionId }
          : params.actionType === 'graduate'
          ? { status: 'graduated' as const }
          : { academicSessionId: params.toSessionId })
      };

      batch.set(doc(db, 'students', stu.id), stripSecrets({ ...updated, updatedAt: new Date().toISOString() }), { merge: true });
      affected.push(updated);
    }

    await batch.commit();
    invalidateApiCache('col:students');
    invalidateApiCache('computed:');
    return { success: true, promotedCount: affected.length, students: affected };
  }

  // =========================================================================
  // TEACHERS & STAFF
  // =========================================================================
  async getTeachers(filters?: { department?: string; status?: string; search?: string }): Promise<Teacher[]> {
    let list = await listCollection<Teacher>('teachers', 500);
    if (filters?.department) list = list.filter((t) => t.department === filters.department);
    if (filters?.status) list = list.filter((t) => t.employmentStatus === filters.status);
    if (filters?.search) {
      const q = filters.search.toLowerCase().trim();
      list = list.filter((t) => `${t.fullName} ${t.teacherCode} ${t.email} ${t.department}`.toLowerCase().includes(q));
    }
    return list;
  }

  async getTeacher(id: string): Promise<Teacher> {
    const snap = await getDoc(doc(db, 'teachers', cleanDocId(id)));
    if (!snap.exists()) throw new Error('Teacher not found.');
    return { ...(snap.data() as Teacher), id: snap.id };
  }

  async saveTeacher(teacher: Partial<Teacher>): Promise<Teacher> {
    const id = cleanDocId(teacher.id || `tch-${Date.now()}`);
    const payload = stripSecrets({
      ...teacher,
      id,
      teacherCode: teacher.teacherCode || `TCH-${Math.floor(100 + Math.random() * 899)}`,
      employmentStatus: teacher.employmentStatus || 'active',
      assignedClasses: teacher.assignedClasses || [],
      assignedSubjects: teacher.assignedSubjects || [],
      schoolId: teacher.schoolId || 'sch-01',
      updatedAt: new Date().toISOString()
    });
    await setDoc(doc(db, 'teachers', id), payload, { merge: true });
    invalidateApiCache('col:teachers');
    invalidateApiCache('computed:');
    return payload as Teacher;
  }

  async getStaff(filters?: { department?: string; status?: string; search?: string }): Promise<Staff[]> {
    let list = await listCollection<Staff>('staff', 500);
    if (filters?.department) list = list.filter((s) => s.department === filters.department);
    if (filters?.status) list = list.filter((s) => s.employmentStatus === filters.status);
    if (filters?.search) {
      const q = filters.search.toLowerCase().trim();
      list = list.filter((s) => `${s.fullName} ${s.staffCode} ${s.email} ${s.department}`.toLowerCase().includes(q));
    }
    return list;
  }

  async saveStaff(staff: Partial<Staff>): Promise<Staff> {
    const id = cleanDocId(staff.id || `stf-${Date.now()}`);
    const payload = stripSecrets({
      ...staff,
      id,
      staffCode: staff.staffCode || `STF-${Math.floor(200 + Math.random() * 799)}`,
      employmentStatus: staff.employmentStatus || 'active',
      assignedModules: staff.assignedModules || [],
      schoolId: staff.schoolId || 'sch-01',
      updatedAt: new Date().toISOString()
    });
    await setDoc(doc(db, 'staff', id), payload, { merge: true });
    invalidateApiCache('col:staff');
    invalidateApiCache('computed:');
    return payload as Staff;
  }

  // =========================================================================
  // CLASSES, SECTIONS & SUBJECTS
  // =========================================================================
  async getClasses(): Promise<ClassItem[]> {
    return listCollection<ClassItem>('classes', 100);
  }
  async saveClass(cls: Partial<ClassItem>): Promise<ClassItem> {
    const id = cleanDocId(cls.id || `cls-${Date.now()}`);
    const payload = { ...cls, id, schoolId: cls.schoolId || 'sch-01', gradeLevel: Number(cls.gradeLevel) || 0, updatedAt: new Date().toISOString() };
    await setDoc(doc(db, 'classes', id), payload, { merge: true });
    invalidateApiCache('col:classes');
    return payload as ClassItem;
  }

  async getSections(classId?: string): Promise<Section[]> {
    const list = await listCollection<Section>('sections', 200);
    return classId ? list.filter((s) => s.classId === classId || s.classId === normalizeClassId(classId)) : list;
  }
  async saveSection(sec: Partial<Section>): Promise<Section> {
    const id = cleanDocId(sec.id || `sec-${Date.now()}`);
    const payload = { ...sec, id, maxCapacity: Number(sec.maxCapacity) || 35, updatedAt: new Date().toISOString() };
    await setDoc(doc(db, 'sections', id), payload, { merge: true });
    invalidateApiCache('col:sections');
    return payload as Section;
  }

  async getSubjects(classId?: string): Promise<Subject[]> {
    const list = await listCollection<Subject>('subjects', 300);
    return classId ? list.filter((s) => s.classId === classId || s.classId === normalizeClassId(classId)) : list;
  }
  async saveSubject(sub: Partial<Subject>): Promise<Subject> {
    const id = cleanDocId(sub.id || `sub-${Date.now()}`);
    const payload = {
      ...sub,
      id,
      totalMarks: Number(sub.totalMarks) || 100,
      passingMarks: Number(sub.passingMarks) || 40,
      updatedAt: new Date().toISOString()
    };
    await setDoc(doc(db, 'subjects', id), payload, { merge: true });
    invalidateApiCache('col:subjects');
    return payload as Subject;
  }

  // =========================================================================
  // ADMISSIONS (Public Create allowed with status='pending')
  // =========================================================================
  async getAdmissions(status?: string): Promise<AdmissionApplication[]> {
    const list = await listCollection<AdmissionApplication>('admissions', 500);
    return status ? list.filter((a) => a.status === status) : list;
  }

  async saveAdmission(app: Partial<AdmissionApplication>): Promise<AdmissionApplication> {
    const id = cleanDocId(app.id || `adm-${Date.now()}`);
    const year = new Date().getFullYear();
    const isNew = !app.id;
    const payload = stripSecrets({
      ...app,
      id,
      applicationNumber: app.applicationNumber || `ADM-${year}-${Math.floor(1000 + Math.random() * 9000)}`,
      status: isNew ? 'pending' : app.status || 'pending',
      applicationDate: app.applicationDate || new Date().toISOString().slice(0, 10),
      address: app.address || app.permanentAddress || '',
      schoolId: app.schoolId || 'sch-01',
      documents: app.documents || [],
      updatedAt: new Date().toISOString()
    });
    await setDoc(doc(db, 'admissions', id), payload, { merge: true });
    invalidateApiCache('col:admissions');
    invalidateApiCache('computed:');
    return payload as AdmissionApplication;
  }

  async approveAdmissionAndEnroll(id: string, params: { assignedClassId: string; assignedSectionId: string; assignedRollNumber?: string }) {
    const admSnap = await getDoc(doc(db, 'admissions', cleanDocId(id)));
    if (!admSnap.exists()) throw new Error('Admission application not found.');
    const adm = { ...(admSnap.data() as AdmissionApplication), id: admSnap.id };

    const parts = (adm.studentName || 'Student').trim().split(' ');
    const student = await this.saveStudent({
      firstName: parts[0] || 'Student',
      lastName: parts.slice(1).join(' '),
      fullName: adm.studentName,
      fatherName: adm.fatherName,
      fatherOccupation: adm.fatherOccupation,
      fatherPhone: adm.fatherPhone || adm.phone,
      motherName: adm.motherName,
      motherOccupation: adm.motherOccupation,
      motherPhone: adm.motherPhone,
      dob: adm.dob,
      gender: adm.gender,
      nationality: adm.nationality,
      religion: adm.religion,
      cnicBForm: adm.cnicBForm || '',
      bloodGroup: adm.bloodGroup || 'B+',
      contactNumber: adm.phone,
      email: adm.email,
      address: adm.permanentAddress || adm.address,
      permanentAddress: adm.permanentAddress || adm.address,
      currentAddress: adm.currentAddress || adm.address,
      profilePicture: adm.profilePicture || '',
      academicSessionId: adm.academicSessionId || 'ses-2025-26',
      classId: params.assignedClassId,
      sectionId: params.assignedSectionId,
      rollNumber: params.assignedRollNumber,
      previousSchool: adm.previousSchool,
      previousClassCompleted: adm.previousClassCompleted,
      previousRollNumber: adm.previousRollNumber,
      previousMarksPercent: adm.previousMarksPercent,
      schoolId: adm.schoolId || 'sch-01',
      status: 'active',
      documentsChecklist: adm.documentsChecklist,
      declaration: adm.declaration
    });

    const billingMonth = new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' });
    const voucher = await this.generateFeeVoucher(student.id, billingMonth);

    const updatedAdm: AdmissionApplication = {
      ...adm,
      status: 'completed',
      assignedClassId: params.assignedClassId,
      assignedSectionId: params.assignedSectionId,
      assignedRollNumber: student.rollNumber,
      reviewDate: new Date().toISOString().slice(0, 10)
    };
    await setDoc(doc(db, 'admissions', adm.id), stripSecrets({ ...updatedAdm, updatedAt: new Date().toISOString() }), { merge: true });
    invalidateApiCache('col:admissions');
    return { student, voucher, admission: updatedAdm };
  }

  // =========================================================================
  // ATTENDANCE (Deterministic IDs + Atomic WriteBatch)
  // =========================================================================
  async getAttendance(params: { date?: string; classId?: string; sectionId?: string; studentId?: string }): Promise<AttendanceRecord[]> {
    const actor = this.currentUserProfile;
    const constraints: any[] = [limit(1000)];
    if (actor?.role === 'student' && actor.linkedEntityId) {
      constraints.unshift(where('studentId', '==', actor.linkedEntityId));
    } else if (params.studentId) {
      constraints.unshift(where('studentId', '==', params.studentId));
    } else if (params.date) {
      constraints.unshift(where('date', '==', params.date));
    } else if (params.classId) {
      constraints.unshift(where('classId', '==', normalizeClassId(params.classId)));
    }
    const snap = await getDocs(query(collection(db, 'attendance'), ...constraints));
    let list = snap.docs.map((d) => ({ ...d.data(), id: d.id })) as AttendanceRecord[];
    if (params.date) list = list.filter((r) => r.date === params.date);
    if (params.classId) list = list.filter((r) => r.classId === params.classId || r.classId === normalizeClassId(params.classId));
    if (params.sectionId) list = list.filter((r) => r.sectionId === params.sectionId || r.sectionId === normalizeSectionId(params.sectionId));
    if (params.studentId) list = list.filter((r) => r.studentId === params.studentId);
    return list;
  }

  async markBatchAttendance(records: Array<Omit<AttendanceRecord, 'id' | 'markedAt'>>) {
    const batch = writeBatch(db);
    const nowIso = new Date().toISOString();
    const actorId = this.getCurrentActor().id;
    const saved: AttendanceRecord[] = [];
    for (const r of records) {
      const classId = normalizeClassId(r.classId);
      const sectionId = normalizeSectionId(r.sectionId);
      const id = cleanDocId(`att_${r.date}_${classId}_${sectionId}_${r.studentId}`);
      const item: AttendanceRecord = {
        ...r,
        id,
        classId,
        sectionId,
        markedByUserId: r.markedByUserId || actorId,
        markedAt: nowIso
      };
      batch.set(doc(db, 'attendance', id), { ...item, updatedAt: nowIso }, { merge: true });
      saved.push(item);
    }
    await batch.commit();
    invalidateApiCache('computed:');
    // Deterministic Daily -> Monthly summary rollup (non-blocking; raw rows remain source of truth)
    const touched = new Map<string, { date: string; classId: string; sectionId: string }>();
    for (const r of saved) {
      touched.set(`${r.date}|${r.classId}|${r.sectionId}`, {
        date: r.date,
        classId: r.classId,
        sectionId: r.sectionId
      });
    }
    void import('./attendanceSummaryService')
      .then(async ({ recomputeAttendanceSummariesForDay }) => {
        for (const t of touched.values()) {
          await recomputeAttendanceSummariesForDay(
            t.date,
            t.classId,
            t.sectionId,
            saved.filter((x) => x.date === t.date && x.classId === t.classId && x.sectionId === t.sectionId)
          ).catch(() => {});
        }
      })
      .catch(() => {});
    return { success: true, count: saved.length, records: saved };
  }

  async getTeacherAttendance(date?: string): Promise<TeacherAttendanceRecord[]> {
    const constraints: any[] = [limit(500)];
    if (date) constraints.unshift(where('date', '==', date));
    const snap = await getDocs(query(collection(db, 'teacher_attendance'), ...constraints));
    return snap.docs.map((d) => ({ ...d.data(), id: d.id })) as TeacherAttendanceRecord[];
  }

  async markTeacherAttendance(records: Array<Omit<TeacherAttendanceRecord, 'id' | 'markedAt'>>) {
    const batch = writeBatch(db);
    const nowIso = new Date().toISOString();
    const actorId = this.getCurrentActor().id;
    const saved: TeacherAttendanceRecord[] = [];
    for (const r of records) {
      const id = cleanDocId(`tatt_${r.date}_${r.teacherId}`);
      const item: TeacherAttendanceRecord = {
        ...r,
        id,
        markedByUserId: r.markedByUserId || actorId,
        markedAt: nowIso
      };
      batch.set(doc(db, 'teacher_attendance', id), { ...item, updatedAt: nowIso }, { merge: true });
      saved.push(item);
    }
    await batch.commit();
    invalidateApiCache('computed:');
    return { success: true, count: saved.length, records: saved };
  }

  // =========================================================================
  // LMS: DAILY DIARY / HOMEWORK (Previously localStorage-only — Now Firestore!)
  // =========================================================================
  async getDailyDiary(filters?: { classId?: string; sectionId?: string }): Promise<HomeworkDiaryEntry[]> {
    let list: HomeworkDiaryEntry[];
    if (filters?.classId) {
      const norm = normalizeClassId(filters.classId);
      const snap = await getDocs(
        query(collection(db, 'daily_diary'), where('classId', '==', norm), limit(500))
      );
      list = snap.docs.map((d) => ({ ...d.data(), id: d.id })) as HomeworkDiaryEntry[];
      list = list.filter((d) => d.classId === filters.classId || d.classId === norm);
    } else {
      list = await listCollection<HomeworkDiaryEntry>('daily_diary', 500, false);
    }
    if (filters?.sectionId) {
      const norm = normalizeSectionId(filters.sectionId);
      list = list.filter((d) => d.sectionId === filters.sectionId || d.sectionId === norm);
    }
    return list.sort((a, b) => (b.assignedDate || '').localeCompare(a.assignedDate || ''));
  }

  async saveDailyDiary(entry: Partial<HomeworkDiaryEntry>): Promise<HomeworkDiaryEntry> {
    const id = cleanDocId(entry.id || `diary-${Date.now()}`);
    const actor = this.getCurrentActor();
    const nowIso = new Date().toISOString();
    const defaultExpiry = new Date(Date.now() + 30 * 86400000).toISOString();
    const payload: HomeworkDiaryEntry = {
      id,
      classId: normalizeClassId(entry.classId),
      sectionId: normalizeSectionId(entry.sectionId),
      className: entry.className,
      sectionName: entry.sectionName,
      sessionName: entry.sessionName,
      subject: entry.subject || 'General',
      title: entry.title || '',
      content: entry.content || '',
      assignedDate: entry.assignedDate || nowIso.split('T')[0],
      dueDate: entry.dueDate || new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
      teacherName: entry.teacherName || actor.name,
      teacherId: entry.teacherId || actor.id,
      academicSessionId: entry.academicSessionId,
      imageUrl: entry.imageUrl,
      imagePublicId: entry.imagePublicId,
      driveUrl: entry.driveUrl,
      driveFileId: entry.driveFileId,
      cloudinaryExpiresAt: entry.imageUrl ? entry.cloudinaryExpiresAt || defaultExpiry : entry.cloudinaryExpiresAt,
      archivedToDrive: Boolean(entry.archivedToDrive || entry.driveUrl),
      archivedAt: entry.archivedAt,
      status: entry.status || 'active',
      updatedAt: nowIso
    };
    const cleaned = Object.fromEntries(Object.entries(payload).filter(([, v]) => v !== undefined)) as HomeworkDiaryEntry;
    await setDoc(doc(db, 'daily_diary', id), cleaned, { merge: true });
    return cleaned;
  }

  async deleteDailyDiary(id: string): Promise<{ success: boolean }> {
    await deleteDoc(doc(db, 'daily_diary', cleanDocId(id)));
    return { success: true };
  }

  // =========================================================================
  // LMS: TEACHER LECTURES (Previously hardcoded useState — Now Firestore!)
  // =========================================================================
  async getTeacherLectures(teacherId?: string): Promise<TeacherLecture[]> {
    const list = await listCollection<TeacherLecture>('teacher_lectures', 200, false);
    if (!teacherId) return list;
    const filtered = list.filter((l) => l.teacherId === teacherId || !l.teacherId);
    return filtered;
  }

  async saveTeacherLecture(lecture: Partial<TeacherLecture>): Promise<TeacherLecture> {
    const id = cleanDocId(lecture.id || `lec-${Date.now()}`);
    const actor = this.getCurrentActor();
    const payload: TeacherLecture = {
      id,
      teacherId: lecture.teacherId || actor.id,
      period: lecture.period || 'Period 1',
      time: lecture.time || '',
      class: lecture.class || '',
      classId: lecture.classId,
      sectionId: lecture.sectionId,
      subject: lecture.subject || '',
      room: lecture.room || '',
      status: lecture.status || 'remaining',
      date: lecture.date || new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString()
    };
    await setDoc(doc(db, 'teacher_lectures', id), payload, { merge: true });
    return payload;
  }

  async deleteTeacherLecture(id: string): Promise<{ success: boolean }> {
    await deleteDoc(doc(db, 'teacher_lectures', cleanDocId(id)));
    return { success: true };
  }

  // =========================================================================
  // EXAMINATIONS, SCHEDULES, MARKS & PROGRESS
  // =========================================================================
  async getExaminations(): Promise<Examination[]> {
    return listCollection<Examination>('examinations', 200);
  }
  async saveExamination(exam: Partial<Examination>): Promise<Examination> {
    const id = cleanDocId(exam.id || `exm-${Date.now()}`);
    const payload = { ...exam, id, schoolId: exam.schoolId || 'sch-01', classIds: exam.classIds || [], updatedAt: new Date().toISOString() };
    await setDoc(doc(db, 'examinations', id), payload, { merge: true });
    invalidateApiCache('col:examinations');
    invalidateApiCache('computed:');
    return payload as Examination;
  }
  async deleteExamination(id: string): Promise<{ success: boolean }> {
    await deleteDoc(doc(db, 'examinations', cleanDocId(id)));
    invalidateApiCache('col:examinations');
    invalidateApiCache('computed:');
    return { success: true };
  }

  async getExamSchedules(examId?: string, classId?: string): Promise<ExamSubjectSchedule[]> {
    let list = await listCollection<ExamSubjectSchedule>('exam_schedules', 500);
    if (examId) list = list.filter((s) => s.examId === examId);
    if (classId) list = list.filter((s) => s.classId === classId || s.classId === normalizeClassId(classId));
    return list;
  }
  async saveExamSchedule(schedule: Partial<ExamSubjectSchedule>): Promise<ExamSubjectSchedule> {
    const id = cleanDocId(schedule.id || `esch-${Date.now()}`);
    const payload = {
      ...schedule,
      id,
      totalMarks: Number(schedule.totalMarks) || 100,
      passingMarks: Number(schedule.passingMarks) || 40,
      updatedAt: new Date().toISOString()
    };
    await setDoc(doc(db, 'exam_schedules', id), payload, { merge: true });
    invalidateApiCache('col:exam_schedules');
    return payload as ExamSubjectSchedule;
  }
  async deleteExamSchedule(id: string): Promise<{ success: boolean }> {
    await deleteDoc(doc(db, 'exam_schedules', cleanDocId(id)));
    invalidateApiCache('col:exam_schedules');
    return { success: true };
  }

  async getExamMarks(params: { examId?: string; classId?: string; sectionId?: string; subjectId?: string; studentId?: string }): Promise<ExamMark[]> {
    const actor = this.currentUserProfile;
    const constraints: any[] = [limit(2000)];
    if (actor?.role === 'student' && actor.linkedEntityId) {
      constraints.unshift(where('studentId', '==', actor.linkedEntityId));
    } else if (params.studentId) {
      constraints.unshift(where('studentId', '==', params.studentId));
    } else if (params.examId) {
      constraints.unshift(where('examId', '==', params.examId));
    }
    const snap = await getDocs(query(collection(db, 'exam_marks'), ...constraints));
    let list = snap.docs.map((d) => ({ ...d.data(), id: d.id })) as ExamMark[];
    if (params.examId) list = list.filter((m) => m.examId === params.examId);
    if (params.classId) list = list.filter((m) => m.classId === params.classId || m.classId === normalizeClassId(params.classId));
    if (params.sectionId) list = list.filter((m) => m.sectionId === params.sectionId || m.sectionId === normalizeSectionId(params.sectionId));
    if (params.subjectId) list = list.filter((m) => m.subjectId === params.subjectId);
    if (params.studentId) list = list.filter((m) => m.studentId === params.studentId);
    return list;
  }

  async saveExamMark(mark: Partial<ExamMark>): Promise<ExamMark> {
    const total = Number(mark.totalMarks) || 100;
    const obtained = Number(mark.obtainedMarks) || 0;
    const percentage = total > 0 ? Math.round((obtained / total) * 1000) / 10 : 0;
    const id = cleanDocId(
      mark.id || `mark_${mark.examId || 'exm'}_${mark.subjectId || 'sub'}_${mark.studentId || Date.now()}`
    );
    const payload: ExamMark = {
      id,
      academicSessionId: mark.academicSessionId,
      examId: mark.examId || '',
      classId: normalizeClassId(mark.classId),
      sectionId: normalizeSectionId(mark.sectionId),
      subjectId: mark.subjectId || '',
      studentId: mark.studentId || '',
      totalMarks: total,
      obtainedMarks: obtained,
      percentage,
      grade: mark.grade || computeGrade(percentage),
      passStatus: percentage >= 40 ? 'pass' : 'fail',
      remarks: mark.remarks || '',
      uploadedByTeacherId: mark.uploadedByTeacherId || this.getCurrentActor().id,
      updatedAt: new Date().toISOString()
    };
    await setDoc(doc(db, 'exam_marks', id), payload, { merge: true });
    return payload;
  }

  async getStudentProgress(studentId?: string, subjectId?: string): Promise<StudentProgressEntry[]> {
    let list = await listCollection<StudentProgressEntry>('student_progress', 500, false);
    if (studentId) list = list.filter((p) => p.studentId === studentId);
    if (subjectId) list = list.filter((p) => p.subjectId === subjectId);
    return list;
  }
  async saveStudentProgress(entry: Partial<StudentProgressEntry>): Promise<StudentProgressEntry> {
    const id = cleanDocId(entry.id || `prg-${Date.now()}`);
    const payload = { ...entry, id, updatedAt: new Date().toISOString() };
    await setDoc(doc(db, 'student_progress', id), payload, { merge: true });
    return payload as StudentProgressEntry;
  }


  abstract getFeeVouchers(filters?: { studentId?: string; classId?: string; status?: string; billingMonth?: string; search?: string }): Promise<FeeVoucher[]>;
  abstract generateFeeVoucher(studentId: string, billingMonth: string, customDueDate?: string): Promise<FeeVoucher>;
  abstract createAuditLog(log: Partial<AuditLog>): Promise<AuditLog>;
}
