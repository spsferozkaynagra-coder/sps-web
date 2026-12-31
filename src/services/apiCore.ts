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
import {
  db,
  auth,
  WORKER_API_URL,
  CLOUDINARY_CLIENT_CONFIG
} from '../lib/firebase';
import { firestoreSync } from './firestoreService';
import { localCache } from './localCache';

export const OFFICIAL_VERIFY_ORIGIN = (
  import.meta.env.VITE_OFFICIAL_VERIFY_ORIGIN || 'https://www.supremepublicschool.online'
).replace(/\/+$/, '');

// Lightweight in-memory read cache (TTL 15s) to cut Firestore reads and make navigation instant
const memoryCache = new Map<string, { data: any; expiresAt: number }>();
const CACHE_TTL_MS = 15_000;

export function getCached<T>(key: string): T | null {
  const entry = memoryCache.get(key);
  if (entry && entry.expiresAt > Date.now()) {
    return entry.data as T;
  }
  if (entry) memoryCache.delete(key);
  return null;
}

export function setCached(key: string, data: any, ttlMs = CACHE_TTL_MS) {
  memoryCache.set(key, { data, expiresAt: Date.now() + ttlMs });
}

export function invalidateApiCache(prefix?: string) {
  if (!prefix) {
    memoryCache.clear();
    return;
  }
  for (const key of memoryCache.keys()) {
    if (key.startsWith(prefix)) {
      memoryCache.delete(key);
      void localCache.remove(key);
    }
  }
}

export function cleanDocId(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 128);
}

export function normalizeClassId(id?: string): string {
  if (!id) return 'cls-09';
  if (id === 'cls-9') return 'cls-09';
  if (id === 'cls-8') return 'cls-08';
  return id;
}

export function normalizeSectionId(id?: string): string {
  if (!id) return 'sec-09-a';
  if (id === 'sec-9a' || id === 'sec-9-a') return 'sec-09-a';
  if (id === 'sec-9b' || id === 'sec-9-b') return 'sec-09-b';
  if (id === 'sec-8a' || id === 'sec-8-a') return 'sec-08-a';
  if (id === 'sec-10a' || id === 'sec-10-a') return 'sec-10-a';
  if (id === 'sec-10b' || id === 'sec-10-b') return 'sec-10-b';
  return id;
}

export function stripSecrets<T extends Record<string, any>>(obj: T): T {
  let cloned: any;
  try {
    cloned = JSON.parse(JSON.stringify(obj || {}));
  } catch {
    cloned = { ...(obj || {}) };
    if (cloned.portalCredentials && typeof cloned.portalCredentials === 'object') {
      cloned.portalCredentials = { ...cloned.portalCredentials };
    }
  }
  delete cloned.password;
  if (cloned.portalCredentials && typeof cloned.portalCredentials === 'object') {
    delete cloned.portalCredentials.password;
    delete cloned.portalCredentials.defaultPassword;
  }
  return cloned;
}

export function optimizeCloudinaryUrl(url: string): string {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) {
    return url;
  }
  if (/\/image\/upload\/[^/]*f_auto/.test(url)) {
    return url;
  }
  return url.replace('/image/upload/', '/image/upload/f_auto,q_auto,w_800/');
}

export function computeGrade(percentage: number): string {
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B';
  if (percentage >= 60) return 'C';
  if (percentage >= 50) return 'D';
  if (percentage >= 40) return 'E';
  return 'F';
}

export async function getIdTokenOrThrow(): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Authentication required. Please sign in first.');
  return user.getIdToken();
}

export async function fetchWorker<T>(path: string, options: RequestInit = {}, requireAuth = true): Promise<T> {
  if (!WORKER_API_URL) {
    throw new Error('Cloudflare Worker API URL is not configured (set VITE_WORKER_API_URL).');
  }
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {})
  };
  if (requireAuth) {
    headers['Authorization'] = `Bearer ${await getIdTokenOrThrow()}`;
  }
  const res = await fetch(`${WORKER_API_URL}${path}`, {
    ...options,
    headers
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Worker request failed (${res.status})`);
  }
  return data as T;
}

export async function listCollection<T>(colName: string, maxItems = 500, useCache = true): Promise<T[]> {
  const cacheKey = `col:${colName}:${maxItems}`;
  if (useCache) {
    const cached = getCached<T[]>(cacheKey);
    if (cached) return cached;

    // L2 persistent IndexedDB cache: instant display on reopen & offline safety
    const idb = await localCache.get<T[]>(cacheKey);
    if (idb && Array.isArray(idb.value)) {
      setCached(cacheKey, idb.value);
      if (typeof navigator !== 'undefined' && navigator.onLine) {
        void getDocs(query(collection(db, colName), limit(maxItems)))
          .then((snap) => {
            const fresh = snap.docs.map((d) => ({ ...d.data(), id: d.id })) as T[];
            setCached(cacheKey, fresh);
            void localCache.set(cacheKey, fresh);
          })
          .catch(() => {});
      }
      return idb.value;
    }
  }
  const snap = await getDocs(query(collection(db, colName), limit(maxItems)));
  const items = snap.docs.map((d) => ({ ...d.data(), id: d.id })) as T[];
  if (useCache) {
    setCached(cacheKey, items);
    void localCache.set(cacheKey, items);
  }
  return items;
}

export async function resolveCurrentUserProfile(uid: string, fallbackEmail?: string | null, displayName?: string | null): Promise<User> {
  const userSnap = await getDoc(doc(db, 'users', uid));
  if (userSnap.exists()) {
    const data = userSnap.data() as User;
    return { ...data, id: userSnap.id };
  }

  // Also check if an admin pre-created a profile matching this email
  const email = (fallbackEmail || '').toLowerCase().trim();
  if (email) {
    const byEmail = await getDocs(query(collection(db, 'users'), where('email', '==', email), limit(1)));
    if (!byEmail.empty) {
      const matchedDoc = byEmail.docs[0];
      return { ...(matchedDoc.data() as User), id: matchedDoc.id };
    }
  }

  // Check explicit /admins/{uid} doc (bootstrapped owner)
  const adminSnap = await getDoc(doc(db, 'admins', uid));
  if (adminSnap.exists()) {
    return {
      id: uid,
      username: email ? email.split('@')[0] : 'admin',
      email: email || '',
      name: displayName || adminSnap.data()?.displayName || 'School Administrator',
      role: 'admin',
      avatar: '',
      schoolId: 'sch-01',
      status: 'active',
      permissions: ['*'],
      createdAt: new Date().toISOString().slice(0, 10)
    };
  }

  throw new Error(
    `Your Firebase account (${email || uid}) does not have a school role assigned yet. Ask the administrator to create your profile in Users & RBAC.`
  );
}

