import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  onSnapshot,
  getDocFromServer,
  getCountFromServer,
  query,
  limit
} from 'firebase/firestore';
import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser
} from 'firebase/auth';
import { db, auth } from '../lib/firebase';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  OperationType,
  handleFirestoreError,
  testFirestoreStartupConnection
} from '../lib/firestoreError';

export interface SyncProgressUpdate {
  step: string;
  count: number;
  total: number;
  status: 'pending' | 'in_progress' | 'completed' | 'error';
  collectionName?: string;
  error?: string;
}

export interface CollectionMeta {
  key: string;
  name: string;
  category: 'core' | 'academics' | 'finance' | 'system';
  apiEndpoint: string;
  firestoreCollection: string;
  count?: number;
}

export interface FirestoreCollectionStatus {
  key: string;
  name: string;
  collectionName: string;
  category: 'core' | 'academics' | 'finance' | 'system';
  count: number;
  status: 'ok' | 'empty' | 'error';
  error?: string;
}

export interface FirestoreHealthReport {
  ok: boolean;
  state: 'connected' | 'empty' | 'needs_auth' | 'permission_denied' | 'error';
  projectId: string;
  databaseId: string;
  authEmail: string | null;
  authVerified: boolean;
  latencyMs: number;
  totalDocs: number;
  collectionsReady: number;
  totalCollections: number;
  collections: FirestoreCollectionStatus[];
  message: string;
  error?: string;
  checkedAt: string;
}

export const FIREBASE_PROJECT_INFO = {
  projectId: firebaseConfig.projectId,
  databaseId: (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId || '(default)',
  authDomain: firebaseConfig.authDomain
};

export const MONITORED_COLLECTIONS: CollectionMeta[] = [
  { key: 'schools', name: 'School Institution Profile', category: 'core', apiEndpoint: '/api/schools', firestoreCollection: 'schools' },
  { key: 'academic_sessions', name: 'Academic Sessions', category: 'core', apiEndpoint: '/api/academic-sessions', firestoreCollection: 'academic_sessions' },
  { key: 'users', name: 'Users & RBAC Profiles', category: 'system', apiEndpoint: '/api/users', firestoreCollection: 'users' },
  { key: 'classes', name: 'Classes (Grade Levels)', category: 'academics', apiEndpoint: '/api/classes', firestoreCollection: 'classes' },
  { key: 'sections', name: 'Sections', category: 'academics', apiEndpoint: '/api/sections', firestoreCollection: 'sections' },
  { key: 'subjects', name: 'Curriculum Subjects', category: 'academics', apiEndpoint: '/api/subjects', firestoreCollection: 'subjects' },
  { key: 'teachers', name: 'Teaching Faculty', category: 'core', apiEndpoint: '/api/teachers', firestoreCollection: 'teachers' },
  { key: 'staff', name: 'Support Staff', category: 'core', apiEndpoint: '/api/staff', firestoreCollection: 'staff' },
  { key: 'students', name: 'Students Directory', category: 'academics', apiEndpoint: '/api/students', firestoreCollection: 'students' },
  { key: 'admissions', name: 'Admissions Pipeline', category: 'academics', apiEndpoint: '/api/admissions', firestoreCollection: 'admissions' },
  { key: 'attendance', name: 'Student Attendance', category: 'academics', apiEndpoint: '/api/attendance', firestoreCollection: 'attendance' },
  { key: 'teacher_attendance', name: 'Faculty Attendance', category: 'core', apiEndpoint: '/api/teacher-attendance', firestoreCollection: 'teacher_attendance' },
  { key: 'examinations', name: 'Examinations & Terms', category: 'academics', apiEndpoint: '/api/examinations', firestoreCollection: 'examinations' },
  { key: 'exam_schedules', name: 'Date Sheets & Schedules', category: 'academics', apiEndpoint: '/api/exam-schedules', firestoreCollection: 'exam_schedules' },
  { key: 'exam_marks', name: 'Student Marks & Scores', category: 'academics', apiEndpoint: '/api/exam-marks', firestoreCollection: 'exam_marks' },
  { key: 'fee_structures', name: 'Fee Structures', category: 'finance', apiEndpoint: '/api/fee-structures', firestoreCollection: 'fee_structures' },
  { key: 'fee_vouchers', name: 'Fee Challans & Vouchers', category: 'finance', apiEndpoint: '/api/fee-vouchers', firestoreCollection: 'fee_vouchers' },
  { key: 'periods', name: 'Period Timings', category: 'academics', apiEndpoint: '/api/periods', firestoreCollection: 'periods' },
  { key: 'timetables', name: 'Timetables & Routines', category: 'academics', apiEndpoint: '/api/timetables', firestoreCollection: 'timetables' },
  { key: 'announcements', name: 'Announcements & Circulars', category: 'system', apiEndpoint: '/api/announcements', firestoreCollection: 'announcements' },
  { key: 'audit_logs', name: 'Security Audit Trail', category: 'system', apiEndpoint: '/api/audit-logs', firestoreCollection: 'audit_logs' },
  { key: 'documents', name: 'Repository Documents', category: 'system', apiEndpoint: '/api/documents', firestoreCollection: 'documents' },
  { key: 'daily_diary', name: 'Daily Diary & Homework', category: 'academics', apiEndpoint: '', firestoreCollection: 'daily_diary' },
  { key: 'timetable_slots', name: 'Timetable Slot Assignments', category: 'academics', apiEndpoint: '', firestoreCollection: 'timetable_slots' },
  { key: 'teacher_lectures', name: 'Teacher Lecture Progress', category: 'academics', apiEndpoint: '', firestoreCollection: 'teacher_lectures' },
  { key: 'student_progress', name: 'Student Progress Entries', category: 'academics', apiEndpoint: '', firestoreCollection: 'student_progress' }
];

const ALLOWED_FIELDS: Record<string, string[]> = {
  schools: [
    'id', 'name', 'logo', 'regNumber', 'address', 'contactNumber', 'email',
    'website', 'principalName', 'principalPhoto', 'principalImage', 'principalSignature',
    'currentAcademicSessionId', 'status', 'description', 'timing',
    'workingDays', 'themeColor', 'motto', 'code', 'phone', 'updatedAt'
  ],
  school_profile: [
    'id', 'name', 'logo', 'regNumber', 'address', 'contactNumber', 'email',
    'website', 'principalName', 'principalPhoto', 'principalImage', 'principalSignature',
    'currentAcademicSessionId', 'status', 'description', 'timing',
    'workingDays', 'themeColor', 'motto', 'code', 'phone', 'updatedAt'
  ],
  academic_sessions: ['id', 'schoolId', 'name', 'startDate', 'endDate', 'isCurrent', 'status', 'updatedAt'],
  users: [
    'id', 'username', 'email', 'name', 'role', 'avatar', 'phone',
    'schoolId', 'linkedEntityId', 'status', 'permissions', 'createdAt',
    'passwordUpdatedAt', 'updatedAt'
  ],
  classes: ['id', 'name', 'gradeLevel', 'schoolId', 'classTeacherId', 'description', 'updatedAt'],
  sections: ['id', 'classId', 'name', 'maxCapacity', 'roomNumber', 'updatedAt'],
  subjects: [
    'id', 'classId', 'sectionId', 'name', 'code', 'totalMarks',
    'passingMarks', 'defaultTeacherId', 'assignedTeacherIds',
    'type', 'bookNote', 'updatedAt'
  ],
  teachers: [
    'id', 'teacherCode', 'fullName', 'profilePicture', 'email', 'phone',
    'cnic', 'qualification', 'specialization', 'experienceYears',
    'joiningDate', 'employmentStatus', 'department', 'designation',
    'assignedClasses', 'assignedSubjects', 'schoolId', 'salary', 'updatedAt'
  ],
  staff: [
    'id', 'staffCode', 'fullName', 'profilePicture', 'email', 'phone',
    'cnic', 'department', 'designation', 'qualification', 'joiningDate',
    'employmentStatus', 'assignedModules', 'schoolId', 'salary', 'updatedAt'
  ],
  students: [
    'id', 'studentCode', 'registrationNumber', 'firstName', 'lastName',
    'fullName', 'fatherName', 'fatherOccupation', 'fatherPhone',
    'motherName', 'motherOccupation', 'motherPhone', 'dob', 'gender',
    'nationality', 'religion', 'cnicBForm', 'bloodGroup', 'contactNumber',
    'email', 'address', 'permanentAddress', 'currentAddress',
    'profilePicture', 'schoolId', 'academicSessionId', 'classId',
    'sectionId', 'rollNumber', 'admissionDate', 'previousSchool',
    'previousClassCompleted', 'previousRollNumber', 'previousPercentageGrade',
    'previousMarksPercent', 'previousGradeScore', 'status', 'guardian',
    'emergencyContactInfo', 'documentsChecklist', 'declaration',
    'academicHistory', 'emergencyContact', 'totalPendingFees', 'updatedAt'
  ],
  admissions: [
    'id', 'applicationNumber', 'profilePicture', 'studentName', 'dob',
    'gender', 'nationality', 'religion', 'bloodGroup', 'cnicBForm',
    'permanentAddress', 'currentAddress', 'address', 'phone', 'email',
    'academicSessionId', 'appliedClassId', 'previousSchool', 'previousClassCompleted',
    'previousRollNumber', 'previousMarksPercent', 'previousGradeScore',
    'fatherName', 'fatherOccupation', 'fatherPhone', 'motherName',
    'motherOccupation', 'motherPhone', 'guardianName', 'guardianRelation',
    'guardianPhone', 'guardianOccupation', 'emergencyContact',
    'documentsChecklist', 'documents', 'documentUrls', 'declaration',
    'status', 'applicationDate', 'reviewDate', 'reviewNotes',
    'assignedClassId', 'assignedSectionId', 'assignedRollNumber',
    'schoolId', 'updatedAt'
  ],
  attendance: ['id', 'academicSessionId', 'date', 'classId', 'sectionId', 'studentId', 'status', 'remarks', 'markedByUserId', 'markedAt', 'updatedAt'],
  teacher_attendance: ['id', 'academicSessionId', 'date', 'teacherId', 'status', 'checkInTime', 'checkOutTime', 'remarks', 'markedByUserId', 'markedAt', 'updatedAt'],
  examinations: ['id', 'name', 'type', 'academicSessionId', 'classIds', 'startDate', 'endDate', 'status', 'schoolId', 'updatedAt'],
  exam_schedules: ['id', 'academicSessionId', 'examId', 'classId', 'subjectId', 'examDate', 'startTime', 'endTime', 'totalMarks', 'passingMarks', 'roomNumber', 'updatedAt'],
  exam_marks: [
    'id', 'academicSessionId', 'examId', 'classId', 'sectionId', 'subjectId', 'studentId',
    'totalMarks', 'obtainedMarks', 'percentage', 'grade', 'passStatus',
    'remarks', 'uploadedByTeacherId', 'updatedAt'
  ],
  fee_structures: ['id', 'name', 'classId', 'academicSessionId', 'breakdown', 'totalMonthlyAmount', 'schoolId', 'updatedAt'],
  fee_vouchers: [
    'id', 'voucherNumber', 'academicSessionId', 'studentId', 'studentName', 'classId', 'sectionId',
    'rollNumber', 'billingMonth', 'issueDate', 'dueDate', 'breakdown',
    'totalAmount', 'paidAmount', 'dueAmount', 'status', 'payments', 'notes',
    'schoolId', 'updatedAt'
  ],
  periods: ['id', 'periodNumber', 'name', 'startTime', 'endTime', 'type', 'updatedAt'],
  timetables: [
    'id', 'academicSessionId', 'day', 'dayOfWeek', 'classId', 'sectionId',
    'periodNumber', 'periodId', 'subjectId', 'subjectName', 'teacherId',
    'teacherName', 'roomNumber', 'customStartTime', 'customEndTime', 'periods',
    'updatedAt'
  ],
  announcements: [
    'id', 'title', 'description', 'priority', 'targetAudience',
    'targetClassId', 'targetSectionId', 'authorName', 'authorRole',
    'publishedAt', 'expiresAt', 'schoolId', 'updatedAt'
  ],
  audit_logs: [
    'id', 'userId', 'userName', 'userRole', 'action', 'module', 'category',
    'recordId', 'description', 'details', 'ipAddress', 'timestamp',
    'previousValue', 'newValue', 'severity', 'isSuspicious', 'threatLevel',
    'device', 'location', 'status'
  ],
  documents: [
    'id', 'title', 'category', 'linkedEntityId', 'fileName', 'fileType',
    'fileSize', 'fileUrl', 'uploadedBy', 'uploadedAt', 'accessRoles', 'updatedAt'
  ],
  notifications: ['id', 'userId', 'title', 'message', 'type', 'isRead', 'createdAt', 'linkModule', 'updatedAt'],
  id_card_registry: ['id', 'cardKey', 'cardVersion', 'currentVersion', 'verifySig', 'isRevoked', 'revokedReason', 'revokedAt', 'revokedBy', 'updatedAt'],
  id_card_scans: ['id', 'cardKey', 'cardCode', 'fullName', 'roleLabel', 'version', 'outcome', 'scannedAt'],
  public_card_verifications: [
    'id', 'cardKey', 'cardType', 'cardCode', 'fullName', 'fatherName', 'photo',
    'roleLabel', 'batchName', 'className', 'sectionName', 'rollNumber',
    'department', 'designation', 'schoolName', 'schoolLogo', 'schoolWebsite',
    'schoolContact', 'cardVersion', 'currentVersion', 'status',
    'isActive', 'isRevoked', 'isSuperseded', 'revokedReason', 'revokedAt', 'updatedAt'
  ],
  daily_diary: [
    'id', 'classId', 'sectionId', 'className', 'sectionName', 'sessionName',
    'subject', 'title', 'content', 'assignedDate', 'dueDate', 'teacherName',
    'teacherId', 'academicSessionId', 'imageUrl', 'imagePublicId', 'driveUrl',
    'driveFileId', 'cloudinaryExpiresAt', 'archivedToDrive', 'archivedAt',
    'status', 'updatedAt'
  ],
  timetable_slots: [
    'id', 'academicSessionId', 'day', 'classId', 'sectionId', 'periodNumber',
    'periodId', 'subjectId', 'subjectName', 'teacherId', 'teacherName',
    'roomNumber', 'customStartTime', 'customEndTime', 'updatedAt'
  ],
  teacher_lectures: [
    'id', 'teacherId', 'period', 'time', 'class', 'classId', 'sectionId',
    'subject', 'room', 'status', 'date', 'updatedAt'
  ],
  student_progress: [
    'id', 'studentId', 'classId', 'sectionId', 'subjectId', 'academicSessionId',
    'testType', 'title', 'date', 'totalMarks', 'obtainedMarks', 'percentage',
    'grade', 'remarks', 'teacherId', 'updatedAt'
  ]
};

const URL_FIELDS = new Set(['logo', 'avatar', 'profilePicture', 'principalPhoto', 'principalImage']);

function sanitizeDocId(raw: unknown): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 128);
  return cleaned || `item_${Math.random().toString(36).slice(2, 10)}`;
}

function safeDeepClone(raw: unknown): Record<string, any> {
  if (!raw || typeof raw !== 'object') return {};
  try {
    return JSON.parse(JSON.stringify(raw));
  } catch {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(raw as Record<string, any>)) {
      if (v !== undefined && typeof v !== 'function' && typeof v !== 'symbol') {
        out[k] = typeof v === 'bigint' ? v.toString() : v;
      }
    }
    return out;
  }
}

function sanitizeForCollection(collectionName: string, raw: Record<string, any>): { id: string; data: Record<string, any> } {
  const cloned = safeDeepClone(raw);
  const id = sanitizeDocId(cloned.id);
  const allowed = ALLOWED_FIELDS[collectionName];
  const output: Record<string, any> = {};

  const sourceEntries = allowed
    ? allowed.filter((k) => k in cloned && cloned[k] !== undefined).map((k) => [k, cloned[k]] as const)
    : Object.entries(cloned).filter(([, v]) => v !== undefined);

  for (const [k, v] of sourceEntries) {
    // Never write plaintext passwords to Firestore
    if (k === 'password' || k === 'portalCredentials') continue;
    if (URL_FIELDS.has(k) && typeof v === 'string' && v.length > 980) {
      output[k] = v.startsWith('data:') ? '' : v.slice(0, 980);
      continue;
    }
    output[k] = v;
  }

  output.id = id;
  if (collectionName !== 'audit_logs' && collectionName !== 'id_card_scans') {
    output.updatedAt = new Date().toISOString();
  }

  if (collectionName === 'schools' || collectionName === 'school_profile') {
    if (!output.name) output.name = 'Supreme Public School';
  }
  if (collectionName === 'users') {
    if (!output.status) output.status = 'active';
    if (!output.role) output.role = 'staff';
    if (!output.username) output.username = id;
    if (!output.name) output.name = output.username;
    if (!Array.isArray(output.permissions)) output.permissions = [];
  }
  if (collectionName === 'classes') {
    if (output.gradeLevel !== undefined) output.gradeLevel = Number(output.gradeLevel) || 0;
  }
  if (collectionName === 'sections') {
    if (output.maxCapacity !== undefined) output.maxCapacity = Number(output.maxCapacity) || 0;
  }
  if (collectionName === 'subjects') {
    if (output.totalMarks !== undefined) output.totalMarks = Number(output.totalMarks) || 0;
    if (output.passingMarks !== undefined) output.passingMarks = Number(output.passingMarks) || 0;
  }
  if (collectionName === 'periods') {
    output.periodNumber = Number(output.periodNumber) || 1;
    if (!output.name) output.name = `Period ${output.periodNumber}`;
  }
  if (collectionName === 'audit_logs') {
    if (!output.action) output.action = 'SYSTEM_EVENT';
    if (!output.timestamp) output.timestamp = new Date().toISOString();
  }
  if (collectionName === 'id_card_registry') {
    const v = Math.floor(Number(output.cardVersion) || 1);
    output.cardVersion = Math.max(1, Math.min(1000, v));
    output.isRevoked = Boolean(output.isRevoked);
    if (output.revokedReason !== undefined) output.revokedReason = String(output.revokedReason).slice(0, 300);
    if (output.revokedBy !== undefined) output.revokedBy = String(output.revokedBy).slice(0, 150);
  }
  if (collectionName === 'id_card_scans') {
    if (output.version !== undefined) {
      output.version = Math.max(1, Math.min(1000, Math.floor(Number(output.version) || 1)));
    }
    const validOutcomes = ['VERIFIED', 'REVOKED', 'SUPERSEDED', 'INACTIVE', 'INVALID'];
    if (!validOutcomes.includes(String(output.outcome || '').toUpperCase())) {
      output.outcome = 'INVALID';
    } else {
      output.outcome = String(output.outcome).toUpperCase();
    }
    if (!output.scannedAt) output.scannedAt = new Date().toISOString();
  }
  if (collectionName === 'public_card_verifications') {
    const normalizedId = String(output.id || '').toLowerCase().trim();
    output.id = normalizedId;
    output.cardVersion = Math.max(1, Math.min(1000, Math.floor(Number(output.cardVersion) || 1)));
    output.currentVersion = Math.max(1, Math.min(1000, Math.floor(Number(output.currentVersion) || output.cardVersion)));
    output.isActive = Boolean(output.isActive);
    output.isRevoked = Boolean(output.isRevoked);
    output.isSuperseded = Boolean(output.isSuperseded);
    if (!['student', 'teacher', 'staff', 'principal'].includes(String(output.cardType || ''))) {
      output.cardType = 'student';
    }
    if (output.fullName) output.fullName = String(output.fullName).slice(0, 150);
    if (output.schoolLogo && typeof output.schoolLogo === 'string' && output.schoolLogo.length > 980) {
      output.schoolLogo = output.schoolLogo.startsWith('data:') ? '' : output.schoolLogo.slice(0, 980);
    }
    return { id: normalizedId, data: output };
  }

  if (collectionName === 'schools' || collectionName === 'school_profile') {
    if (
      output.principalSignature &&
      typeof output.principalSignature === 'string' &&
      (output.principalSignature.startsWith('data:') || output.principalSignature.length > 980)
    ) {
      delete output.principalSignature;
    }
  }

  return { id, data: output };
}

function getAppAuthHeaders(): Record<string, string> {
  try {
    const token = typeof window !== 'undefined' ? window.localStorage.getItem('sps_auth_token') : null;
    const userId = typeof window !== 'undefined' ? window.localStorage.getItem('sps_user_id') : null;
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (userId) headers['x-user-id'] = userId;
    return headers;
  } catch {
    return {};
  }
}

function isPermissionError(err: any): boolean {
  const msg = String(err?.message || err || '');
  return err?.code === 'permission-denied' || msg.includes('Missing or insufficient permissions') || msg.includes('permission-denied');
}

export type AutoSyncStatus = 'idle' | 'syncing' | 'synced' | 'queued' | 'needs_auth' | 'permission_denied' | 'error';

export interface AutoSyncState {
  enabled: boolean;
  status: AutoSyncStatus;
  pendingCount: number;
  syncedCount: number;
  lastSyncedAt: string | null;
  lastCollection: string | null;
  lastError: string | null;
}

interface PendingSyncOp {
  op: 'upsert' | 'delete';
  collectionName: string;
  docId: string;
  data?: Record<string, any>;
  queuedAt: number;
}

const AUTO_SYNC_PREF_KEY = 'sps_firestore_autosync_enabled';
const AUTO_SYNC_QUEUE_KEY = 'sps_firestore_pending_queue';
const MAX_PENDING_QUEUE = 200;
const AUTO_SYNC_DEBOUNCE_MS = 450;

function readAutoSyncEnabled(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return true;
    const raw = window.localStorage.getItem(AUTO_SYNC_PREF_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

function writeAutoSyncEnabled(enabled: boolean): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(AUTO_SYNC_PREF_KEY, String(enabled));
    }
  } catch {
    // ignore storage errors
  }
}

function readPendingQueue(): Map<string, PendingSyncOp> {
  const map = new Map<string, PendingSyncOp>();
  try {
    if (typeof window === 'undefined' || !window.localStorage) return map;
    const raw = window.localStorage.getItem(AUTO_SYNC_QUEUE_KEY);
    if (!raw) return map;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (item && item.collectionName && item.docId && (item.op === 'upsert' || item.op === 'delete')) {
          map.set(`${item.collectionName}/${item.docId}`, item);
        }
      }
    }
  } catch {
    // ignore corrupted queue
  }
  return map;
}

function writePendingQueue(map: Map<string, PendingSyncOp>): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const entries = Array.from(map.values()).slice(-MAX_PENDING_QUEUE);
    window.localStorage.setItem(AUTO_SYNC_QUEUE_KEY, JSON.stringify(entries));
  } catch {
    // ignore quota errors in localStorage
  }
}

const pendingQueue = readPendingQueue();
const autoSyncListeners = new Set<(state: AutoSyncState) => void>();
const syncedAuditLogIds = new Set<string>();

let autoSyncEnabled = readAutoSyncEnabled();
let autoSyncFlushTimer: ReturnType<typeof setTimeout> | null = null;
let autoSyncFlushing = false;
let autoSyncStarted = false;
let profileUnsubscribe: (() => void) | null = null;
let schoolProfileListeners = new Set<(profile: Record<string, any>) => void>();

let autoSyncState: AutoSyncState = {
  enabled: autoSyncEnabled,
  status: pendingQueue.size > 0 ? 'needs_auth' : 'idle',
  pendingCount: pendingQueue.size,
  syncedCount: 0,
  lastSyncedAt: null,
  lastCollection: null,
  lastError: null
};

function notifyAutoSyncListeners(): void {
  const snapshot: AutoSyncState = { ...autoSyncState, pendingCount: pendingQueue.size, enabled: autoSyncEnabled };
  autoSyncListeners.forEach((cb) => {
    try {
      cb(snapshot);
    } catch {
      // ignore listener errors
    }
  });
}

function updateAutoSyncState(patch: Partial<AutoSyncState>): void {
  autoSyncState = {
    ...autoSyncState,
    ...patch,
    enabled: autoSyncEnabled,
    pendingCount: pendingQueue.size
  };
  notifyAutoSyncListeners();
}

function detachProfileWatcher(): void {
  if (profileUnsubscribe) {
    profileUnsubscribe();
    profileUnsubscribe = null;
  }
}

function attachProfileWatcher(): void {
  detachProfileWatcher();
  if (!auth.currentUser || !autoSyncEnabled) return;
  profileUnsubscribe = onSnapshot(
    doc(db, 'school_profile', 'main'),
    (snap) => {
      if (!snap.exists()) return;
      const data = { ...snap.data(), id: snap.id };
      schoolProfileListeners.forEach((cb) => {
        try {
          cb(data);
        } catch {
          // ignore consumer errors
        }
      });
    },
    (error) => {
      // Do not throw unhandled from background listener; record diagnostic JSON cleanly
      const errMsg = error?.message || 'Permission denied watching school_profile/main';
      if (isPermissionError(error)) {
        updateAutoSyncState({ status: 'permission_denied', lastError: errMsg });
      }
      detachProfileWatcher();
    }
  );
}

function scheduleAutoFlush(): void {
  if (autoSyncFlushTimer) {
    clearTimeout(autoSyncFlushTimer);
  }
  if (!autoSyncEnabled) {
    updateAutoSyncState({ status: pendingQueue.size > 0 ? 'queued' : 'idle' });
    return;
  }
  if (!auth.currentUser) {
    updateAutoSyncState({ status: pendingQueue.size > 0 ? 'needs_auth' : 'idle' });
    return;
  }
  autoSyncFlushTimer = setTimeout(() => {
    autoSyncFlushTimer = null;
    void flushAutoSyncQueue();
  }, AUTO_SYNC_DEBOUNCE_MS);
}

function enqueuePendingOp(op: PendingSyncOp): void {
  const key = `${op.collectionName}/${op.docId}`;
  pendingQueue.delete(key); // move to end (latest)
  pendingQueue.set(key, op);
  while (pendingQueue.size > MAX_PENDING_QUEUE) {
    const oldestKey = pendingQueue.keys().next().value;
    if (!oldestKey) break;
    pendingQueue.delete(oldestKey);
  }
  writePendingQueue(pendingQueue);
  if (autoSyncEnabled && auth.currentUser) {
    updateAutoSyncState({ status: 'syncing' });
  } else if (autoSyncEnabled && !auth.currentUser) {
    updateAutoSyncState({ status: 'needs_auth' });
  } else {
    updateAutoSyncState({ status: 'queued' });
  }
  scheduleAutoFlush();
}

async function flushAutoSyncQueue(): Promise<{ flushed: number; remaining: number; error?: string }> {
  if (autoSyncFlushing || pendingQueue.size === 0) {
    return { flushed: 0, remaining: pendingQueue.size };
  }
  if (!autoSyncEnabled) {
    updateAutoSyncState({ status: 'queued' });
    return { flushed: 0, remaining: pendingQueue.size };
  }
  if (!auth.currentUser) {
    updateAutoSyncState({ status: 'needs_auth' });
    return { flushed: 0, remaining: pendingQueue.size };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    updateAutoSyncState({ status: 'queued', lastError: 'Offline — changes queued for sync.' });
    return { flushed: 0, remaining: pendingQueue.size };
  }

  autoSyncFlushing = true;
  updateAutoSyncState({ status: 'syncing', lastError: null });

  let flushed = 0;
  let lastCollection: string | null = null;
  let fatalError: string | null = null;

  const entries = Array.from(pendingQueue.entries());

  for (const [key, item] of entries) {
    if (!auth.currentUser || !autoSyncEnabled) break;
    const path = `${item.collectionName}/${item.docId}`;
    try {
      if (item.op === 'delete') {
        if (item.collectionName !== 'audit_logs' && item.collectionName !== 'id_card_scans') {
          await deleteDoc(doc(db, item.collectionName, item.docId));
        }
      } else if (item.data) {
        if (item.collectionName === 'audit_logs' || item.collectionName === 'id_card_scans') {
          if (syncedAuditLogIds.has(item.docId)) {
            pendingQueue.delete(key);
            continue;
          }
          const { id, data: clean } = sanitizeForCollection(item.collectionName, { ...item.data, id: item.docId });
          await setDoc(doc(db, item.collectionName, id), clean);
          syncedAuditLogIds.add(id);
        } else {
          const { id, data: clean } = sanitizeForCollection(item.collectionName, { ...item.data, id: item.docId });
          await setDoc(doc(db, item.collectionName, id), clean, { merge: true });
          if (item.collectionName === 'schools') {
            const { data: profileClean } = sanitizeForCollection('school_profile', { ...item.data, id: 'main' });
            await setDoc(doc(db, 'school_profile', 'main'), profileClean, { merge: true });
          }
        }
      }
      pendingQueue.delete(key);
      flushed++;
      lastCollection = item.collectionName;
    } catch (err: any) {
      const rawMsg = err?.message || String(err);
      if (isPermissionError(err)) {
        // Append-only audit_logs / id_card_scans may return permission-denied if already present; skip retrying that single doc
        if (item.collectionName === 'audit_logs' || item.collectionName === 'id_card_scans') {
          syncedAuditLogIds.add(item.docId);
          pendingQueue.delete(key);
          continue;
        }
        fatalError = rawMsg;
        console.error('Firestore Auto-Sync Error:', JSON.stringify({
          error: rawMsg,
          operationType: item.op === 'delete' ? OperationType.DELETE : OperationType.WRITE,
          path,
          email: auth.currentUser?.email || null
        }));
        break;
      }
      if (rawMsg.includes('client is offline') || rawMsg.includes('unavailable') || rawMsg.includes('network')) {
        fatalError = rawMsg;
        break;
      }
      // Log non-retryable validation issue and drop malformed entry so queue never stalls forever
      console.error('Firestore Auto-Sync Skipped:', path, rawMsg);
      pendingQueue.delete(key);
      fatalError = rawMsg;
    }
  }

  writePendingQueue(pendingQueue);
  autoSyncFlushing = false;

  if (fatalError) {
    const permIssue = isPermissionError(fatalError);
    updateAutoSyncState({
      status: permIssue ? 'permission_denied' : 'error',
      syncedCount: autoSyncState.syncedCount + flushed,
      lastSyncedAt: flushed > 0 ? new Date().toISOString() : autoSyncState.lastSyncedAt,
      lastCollection: lastCollection || autoSyncState.lastCollection,
      lastError: permIssue
        ? `Permission denied for ${auth.currentUser?.email || 'current account'}. Sign in with the authorized admin Google account.`
        : fatalError
    });
    return { flushed, remaining: pendingQueue.size, error: fatalError };
  }

  updateAutoSyncState({
    status: pendingQueue.size > 0 ? 'queued' : 'synced',
    syncedCount: autoSyncState.syncedCount + flushed,
    lastSyncedAt: new Date().toISOString(),
    lastCollection: lastCollection || autoSyncState.lastCollection,
    lastError: null
  });
  return { flushed, remaining: pendingQueue.size };
}

export const firestoreSync = {
  // Startup probe (called once on app boot)
  startupCheck: testFirestoreStartupConnection,

  // Google Sign-In for verified Firestore access
  signInWithGoogle: async (): Promise<FirebaseUser> => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const credential = await signInWithPopup(auth, provider);
    return credential.user;
  },

  signOutFirebase: async (): Promise<void> => {
    await signOut(auth);
  },

  subscribeAuth: (callback: (user: FirebaseUser | null) => void) => {
    return onAuthStateChanged(auth, callback);
  },

  getCurrentUser: (): FirebaseUser | null => auth.currentUser,

  // Test connection to Firestore (honest, zero fake success)
  testConnection: async (): Promise<{ ok: boolean; latencyMs: number; message: string; projectId: string; databaseId: string }> => {
    const start = performance.now();
    const projectId = FIREBASE_PROJECT_INFO.projectId;
    const databaseId = FIREBASE_PROJECT_INFO.databaseId;
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
      const latencyMs = Math.round(performance.now() - start);
      return {
        ok: true,
        latencyMs,
        message: `Connected to Firestore project [${projectId}] in ${latencyMs}ms.`,
        projectId,
        databaseId
      };
    } catch (err: any) {
      const latencyMs = Math.round(performance.now() - start);
      const rawMsg = err?.message || 'Unable to reach Firestore servers';
      if (rawMsg.includes('client is offline')) {
        return {
          ok: false,
          latencyMs,
          message: `Client appears offline or cannot reach Firebase project '${projectId}'. Check your internet or Firebase config.`,
          projectId,
          databaseId
        };
      }
      if (isPermissionError(err)) {
        const signedIn = Boolean(auth.currentUser);
        return {
          ok: false,
          latencyMs,
          message: signedIn
            ? `Firestore responded (${latencyMs}ms), but '${auth.currentUser?.email}' does not have admin permission in firestore.rules.`
            : `Firestore is reachable (${latencyMs}ms), sign in with your verified Google admin account to read/write records.`,
          projectId,
          databaseId
        };
      }
      return {
        ok: false,
        latencyMs,
        message: rawMsg,
        projectId,
        databaseId
      };
    }
  },

  // Quota-efficient live health & count report across all 22 collections
  getHealthReport: async (): Promise<FirestoreHealthReport> => {
    const start = performance.now();
    const user = auth.currentUser;
    const checkedAt = new Date().toISOString();

    if (!user) {
      return {
        ok: false,
        state: 'needs_auth',
        projectId: FIREBASE_PROJECT_INFO.projectId,
        databaseId: FIREBASE_PROJECT_INFO.databaseId,
        authEmail: null,
        authVerified: false,
        latencyMs: 0,
        totalDocs: 0,
        collectionsReady: 0,
        totalCollections: MONITORED_COLLECTIONS.length,
        collections: MONITORED_COLLECTIONS.map((m) => ({
          key: m.key,
          name: m.name,
          collectionName: m.firestoreCollection,
          category: m.category,
          count: 0,
          status: 'empty'
        })),
        message: 'Sign in with your verified Google admin account to connect and inspect Firebase Firestore.',
        checkedAt
      };
    }

    const results: FirestoreCollectionStatus[] = await Promise.all(
      MONITORED_COLLECTIONS.map(async (item) => {
        try {
          const snap = await getCountFromServer(collection(db, item.firestoreCollection));
          const count = snap.data().count;
          return {
            key: item.key,
            name: item.name,
            collectionName: item.firestoreCollection,
            category: item.category,
            count,
            status: count > 0 ? ('ok' as const) : ('empty' as const)
          };
        } catch (err: any) {
          return {
            key: item.key,
            name: item.name,
            collectionName: item.firestoreCollection,
            category: item.category,
            count: 0,
            status: 'error' as const,
            error: err?.message || 'Unable to query collection'
          };
        }
      })
    );

    const latencyMs = Math.round(performance.now() - start);
    const totalDocs = results.reduce((sum, c) => sum + c.count, 0);
    const collectionsReady = results.filter((c) => c.status === 'ok').length;
    const errorItems = results.filter((c) => c.status === 'error');
    const hasPermissionIssue = errorItems.some((c) => isPermissionError(c.error));

    if (errorItems.length > 0) {
      return {
        ok: false,
        state: hasPermissionIssue ? 'permission_denied' : 'error',
        projectId: FIREBASE_PROJECT_INFO.projectId,
        databaseId: FIREBASE_PROJECT_INFO.databaseId,
        authEmail: user.email,
        authVerified: user.emailVerified,
        latencyMs,
        totalDocs,
        collectionsReady,
        totalCollections: MONITORED_COLLECTIONS.length,
        collections: results,
        message: hasPermissionIssue
          ? `Permission denied for ${user.email || 'current user'}. Sign in with the authorized admin Google account (verified email).`
          : `Connection issue on ${errorItems.length} collection(s): ${errorItems[0].collectionName}: ${errorItems[0].error}`,
        error: `${errorItems[0].collectionName}: ${errorItems[0].error}`,
        checkedAt
      };
    }

    if (totalDocs === 0) {
      return {
        ok: true,
        state: 'empty',
        projectId: FIREBASE_PROJECT_INFO.projectId,
        databaseId: FIREBASE_PROJECT_INFO.databaseId,
        authEmail: user.email,
        authVerified: user.emailVerified,
        latencyMs,
        totalDocs: 0,
        collectionsReady: 0,
        totalCollections: MONITORED_COLLECTIONS.length,
        collections: results,
        message: `Connected to Firestore [${FIREBASE_PROJECT_INFO.projectId}] (${latencyMs}ms). All 22 collections are currently empty — click Sync All 22 Collections to upload your school data.`,
        checkedAt
      };
    }

    return {
      ok: true,
      state: 'connected',
      projectId: FIREBASE_PROJECT_INFO.projectId,
      databaseId: FIREBASE_PROJECT_INFO.databaseId,
      authEmail: user.email,
      authVerified: user.emailVerified,
      latencyMs,
      totalDocs,
      collectionsReady,
      totalCollections: MONITORED_COLLECTIONS.length,
      collections: results,
      message: `Live & connected to Firestore [${FIREBASE_PROJECT_INFO.projectId}] — ${totalDocs} documents across ${collectionsReady}/${MONITORED_COLLECTIONS.length} collections (${latencyMs}ms).`,
      checkedAt
    };
  },

  // Generic count checker (legacy helper compatibility)
  checkFirestoreStatus: async (): Promise<Record<string, { count: number; status: 'ok' | 'empty' | 'error'; error?: string }>> => {
    const report = await firestoreSync.getHealthReport();
    const map: Record<string, { count: number; status: 'ok' | 'empty' | 'error'; error?: string }> = {};
    for (const col of report.collections) {
      map[col.collectionName] = {
        count: col.count,
        status: col.status,
        error: col.error
      };
    }
    return map;
  },

  // Generic write (validated & error-wrapped)
  saveDocument: async (collectionName: string, docId: string, data: Record<string, any>) => {
    const { id, data: cleanData } = sanitizeForCollection(collectionName, { ...data, id: docId });
    const path = `${collectionName}/${id}`;
    try {
      await setDoc(doc(db, collectionName, id), cleanData, { merge: true });
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  // Generic get
  getDocument: async <T>(collectionName: string, docId: string): Promise<T | null> => {
    const path = `${collectionName}/${docId}`;
    try {
      const snap = await getDoc(doc(db, collectionName, docId));
      return snap.exists() ? (snap.data() as T) : null;
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  },

  // Bounded list fetch
  getCollection: async <T>(collectionName: string, maxItems = 500): Promise<T[]> => {
    try {
      const q = query(collection(db, collectionName), limit(maxItems));
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ ...d.data(), id: d.id })) as T[];
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, collectionName);
    }
  },

  // Generic delete
  deleteDocument: async (collectionName: string, docId: string) => {
    const path = `${collectionName}/${docId}`;
    try {
      await deleteDoc(doc(db, collectionName, docId));
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  // Bounded live listener with required error callback
  listenToCollection: <T>(collectionName: string, callback: (items: T[]) => void, maxItems = 200) => {
    if (!auth.currentUser) {
      return () => {};
    }
    const q = query(collection(db, collectionName), limit(maxItems));
    return onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) => ({ ...d.data(), id: d.id })) as T[];
        callback(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, collectionName);
      }
    );
  },

  // Explicit user-triggered health/count sync summary (app now writes directly to Firestore!)
  seedInitialDataToFirestore: async (onProgress?: (update: SyncProgressUpdate) => void) => {
    if (!auth.currentUser) {
      const msg = 'Please sign in with an authorized admin account before inspecting Firestore.';
      onProgress?.({ step: msg, count: 0, total: 100, status: 'error', error: msg });
      throw new Error(msg);
    }
    onProgress?.({
      step: 'App now writes directly to Firebase Firestore! Refreshing live collection counts...',
      count: 1,
      total: 2,
      status: 'in_progress'
    });
    const report = await firestoreSync.getHealthReport();
    onProgress?.({
      step: report.message,
      count: 2,
      total: 2,
      status: report.ok ? 'completed' : 'error',
      error: report.error
    });
    return {
      success: report.ok,
      count: report.totalDocs,
      collectionsSynced: report.collectionsReady,
      message: report.message
    };
  },

  // Live Firestore collection refresher (legacy /api/db/import-snapshot no longer required)
  pullFromFirestoreToBackend: async (onProgress?: (update: SyncProgressUpdate) => void) => {
    if (!auth.currentUser) {
      const msg = 'Please sign in with an authorized account before loading from Firestore.';
      onProgress?.({ step: msg, count: 0, total: 100, status: 'error', error: msg });
      throw new Error(msg);
    }
    const report = await firestoreSync.getHealthReport();
    onProgress?.({
      step: report.message,
      count: MONITORED_COLLECTIONS.length,
      total: MONITORED_COLLECTIONS.length,
      status: report.ok ? 'completed' : 'error',
      error: report.error
    });
    return {
      ok: report.ok,
      totalRecords: report.totalDocs,
      collectionsLoaded: report.collectionsReady,
      message: report.message
    };
  },

  getSchoolProfile: async () => {
    return firestoreSync.getDocument('school_profile', 'main');
  },

  // --- Dedicated ID Card Security Registry, Scan Log & Public QR Snapshot Cloud Sync ---
  syncIdCardRegistryToFirestore: async (
    registryDocs: Array<Record<string, any>>,
    scanDocs: Array<Record<string, any>>,
    publicVerifications: Array<Record<string, any>> = []
  ): Promise<{ registryUploaded: number; scansUploaded: number; publicUploaded: number }> => {
    if (!auth.currentUser) {
      throw new Error('Sign in with your verified Google admin account first (Settings → Cloud Backup).');
    }

    let registryUploaded = 0;
    let scansUploaded = 0;
    let publicUploaded = 0;

    for (const entry of registryDocs || []) {
      if (!entry?.cardKey) continue;
      const { id, data: clean } = sanitizeForCollection('id_card_registry', entry);
      try {
        await setDoc(doc(db, 'id_card_registry', id), clean, { merge: true });
        registryUploaded += 1;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `id_card_registry/${id}`);
      }
    }

    for (const scan of scanDocs || []) {
      if (!scan?.id || !scan?.cardKey) continue;
      const { id, data: clean } = sanitizeForCollection('id_card_scans', scan);
      if (syncedAuditLogIds.has(id)) continue;
      try {
        await setDoc(doc(db, 'id_card_scans', id), clean);
        syncedAuditLogIds.add(id);
        scansUploaded += 1;
      } catch (err) {
        if (isPermissionError(err)) {
          // Append-only scan log already exists in Firestore; skip overwriting
          syncedAuditLogIds.add(id);
        } else {
          handleFirestoreError(err, OperationType.WRITE, `id_card_scans/${id}`);
        }
      }
    }

    for (const pub of publicVerifications || []) {
      const sigId = String(pub?.id || '').toLowerCase().trim();
      if (!/^[a-f0-9]{32}$/.test(sigId) || !pub?.cardKey || !pub?.fullName) continue;
      const { id, data: clean } = sanitizeForCollection('public_card_verifications', { ...pub, id: sigId });
      try {
        await setDoc(doc(db, 'public_card_verifications', id), clean, { merge: true });
        publicUploaded += 1;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `public_card_verifications/${id}`);
      }
    }

    return { registryUploaded, scansUploaded, publicUploaded };
  },

  // Zero-login exact-token lookup (non-enumerable 128-bit HMAC sig; list is denied for non-admins)
  getPublicCardVerification: async (sig: string): Promise<Record<string, any> | null> => {
    const cleanSig = String(sig || '').toLowerCase().trim();
    if (!/^[a-f0-9]{32}$/.test(cleanSig)) return null;
    try {
      const snap = await getDoc(doc(db, 'public_card_verifications', cleanSig));
      return snap.exists() ? { ...snap.data(), id: snap.id } : null;
    } catch {
      return null;
    }
  },

  pullIdCardRegistryFromFirestore: async (): Promise<{
    registry: Array<Record<string, any>>;
    scans: Array<Record<string, any>>;
  }> => {
    if (!auth.currentUser) {
      throw new Error('Sign in with your verified Google admin account first (Settings → Cloud Backup).');
    }
    const [registry, scans] = await Promise.all([
      firestoreSync.getCollection<Record<string, any>>('id_card_registry', 500),
      firestoreSync.getCollection<Record<string, any>>('id_card_scans', 500)
    ]);
    return { registry, scans };
  },

  // --- Real-Time Auto-Sync Public API ---
  startAutoSyncListener: () => {
    if (autoSyncStarted) return;
    autoSyncStarted = true;

    onAuthStateChanged(auth, (user) => {
      if (user) {
        attachProfileWatcher();
        if (autoSyncEnabled && pendingQueue.size > 0) {
          void flushAutoSyncQueue();
        } else if (autoSyncEnabled) {
          updateAutoSyncState({ status: 'synced', lastError: null });
        }
      } else {
        detachProfileWatcher();
        updateAutoSyncState({
          status: pendingQueue.size > 0 ? 'needs_auth' : 'idle',
          lastError: null
        });
      }
    });

    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        if (autoSyncEnabled && auth.currentUser && pendingQueue.size > 0) {
          void flushAutoSyncQueue();
        }
      });
    }
  },

  isAutoSyncEnabled: (): boolean => autoSyncEnabled,

  setAutoSyncEnabled: (enabled: boolean) => {
    autoSyncEnabled = enabled;
    writeAutoSyncEnabled(enabled);
    if (enabled) {
      if (auth.currentUser) {
        attachProfileWatcher();
        if (pendingQueue.size > 0) {
          void flushAutoSyncQueue();
        } else {
          updateAutoSyncState({ status: 'synced', lastError: null });
        }
      } else {
        updateAutoSyncState({ status: pendingQueue.size > 0 ? 'needs_auth' : 'idle' });
      }
    } else {
      detachProfileWatcher();
      updateAutoSyncState({ status: pendingQueue.size > 0 ? 'queued' : 'idle' });
    }
  },

  getAutoSyncState: (): AutoSyncState => ({
    ...autoSyncState,
    enabled: autoSyncEnabled,
    pendingCount: pendingQueue.size
  }),

  subscribeAutoSync: (callback: (state: AutoSyncState) => void) => {
    autoSyncListeners.add(callback);
    callback({ ...autoSyncState, enabled: autoSyncEnabled, pendingCount: pendingQueue.size });
    return () => {
      autoSyncListeners.delete(callback);
    };
  },

  subscribeSchoolProfile: (callback: (profile: Record<string, any>) => void) => {
    schoolProfileListeners.add(callback);
    return () => {
      schoolProfileListeners.delete(callback);
    };
  },

  queueUpsert: (collectionName: string, data: Record<string, any> | null | undefined) => {
    if (!data || !data.id) return;
    enqueuePendingOp({
      op: 'upsert',
      collectionName,
      docId: sanitizeDocId(data.id),
      data,
      queuedAt: Date.now()
    });
  },

  queueUpsertMany: (collectionName: string, items: Array<Record<string, any>> | null | undefined) => {
    if (!Array.isArray(items) || items.length === 0) return;
    for (const item of items) {
      if (!item || !item.id) continue;
      const docId = sanitizeDocId(item.id);
      const key = `${collectionName}/${docId}`;
      pendingQueue.delete(key);
      pendingQueue.set(key, {
        op: 'upsert',
        collectionName,
        docId,
        data: item,
        queuedAt: Date.now()
      });
    }
    while (pendingQueue.size > MAX_PENDING_QUEUE) {
      const oldestKey = pendingQueue.keys().next().value;
      if (!oldestKey) break;
      pendingQueue.delete(oldestKey);
    }
    writePendingQueue(pendingQueue);
    if (autoSyncEnabled && auth.currentUser) {
      updateAutoSyncState({ status: 'syncing' });
    } else if (autoSyncEnabled && !auth.currentUser) {
      updateAutoSyncState({ status: 'needs_auth' });
    } else {
      updateAutoSyncState({ status: 'queued' });
    }
    scheduleAutoFlush();
  },

  queueDelete: (collectionName: string, docId: string | null | undefined) => {
    if (!docId || collectionName === 'audit_logs' || collectionName === 'id_card_scans') return;
    enqueuePendingOp({
      op: 'delete',
      collectionName,
      docId: sanitizeDocId(docId),
      queuedAt: Date.now()
    });
  },

  flushPendingQueue: flushAutoSyncQueue,

  clearPendingQueue: () => {
    pendingQueue.clear();
    writePendingQueue(pendingQueue);
    updateAutoSyncState({
      status: auth.currentUser && autoSyncEnabled ? 'synced' : 'idle',
      lastError: null
    });
  }
};
