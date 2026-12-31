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
import { FirebaseApiBase } from './apiBase';

export { invalidateApiCache };

class FirebaseApiClient extends FirebaseApiBase {
  // =========================================================================
  // FEES & VOUCHERS
  // =========================================================================
  async getFeeStructures(classId?: string): Promise<FeeStructure[]> {
    const list = await listCollection<FeeStructure>('fee_structures', 100);
    return classId ? list.filter((f) => f.classId === classId || f.classId === normalizeClassId(classId)) : list;
  }
  async saveFeeStructure(structure: Partial<FeeStructure>): Promise<FeeStructure> {
    const id = cleanDocId(structure.id || `fee-${Date.now()}`);
    const b = structure.breakdown || {
      tuitionFee: 0,
      admissionFee: 0,
      examFee: 0,
      transportFee: 0,
      libraryFee: 0,
      labFee: 0,
      otherCharges: 0,
      lateFinePerDay: 0
    };
    const totalMonthlyAmount =
      structure.totalMonthlyAmount ??
      (Number(b.tuitionFee || 0) + Number(b.transportFee || 0) + Number(b.libraryFee || 0) + Number(b.labFee || 0) + Number(b.otherCharges || 0));
    const payload = { ...structure, id, breakdown: b, totalMonthlyAmount, schoolId: structure.schoolId || 'sch-01', updatedAt: new Date().toISOString() };
    await setDoc(doc(db, 'fee_structures', id), payload, { merge: true });
    invalidateApiCache('col:fee_structures');
    return payload as FeeStructure;
  }
  async deleteFeeStructure(id: string): Promise<{ success: boolean }> {
    await deleteDoc(doc(db, 'fee_structures', cleanDocId(id)));
    invalidateApiCache('col:fee_structures');
    return { success: true };
  }

  async getFeeVouchers(filters?: { studentId?: string; classId?: string; status?: string; billingMonth?: string; search?: string }): Promise<FeeVoucher[]> {
    const actor = this.currentUserProfile;
    const constraints: any[] = [limit(1500)];
    if (actor?.role === 'student' && actor.linkedEntityId) {
      constraints.unshift(where('studentId', '==', actor.linkedEntityId));
    } else if (filters?.studentId) {
      constraints.unshift(where('studentId', '==', filters.studentId));
    }
    const snap = await getDocs(query(collection(db, 'fee_vouchers'), ...constraints));
    let list = snap.docs.map((d) => ({ ...d.data(), id: d.id })) as FeeVoucher[];
    if (filters?.classId) list = list.filter((v) => v.classId === filters.classId || v.classId === normalizeClassId(filters.classId));
    if (filters?.status) list = list.filter((v) => v.status === filters.status);
    if (filters?.billingMonth) list = list.filter((v) => v.billingMonth === filters.billingMonth);
    if (filters?.search) {
      const q = filters.search.toLowerCase().trim();
      list = list.filter((v) => `${v.studentName} ${v.voucherNumber} ${v.rollNumber}`.toLowerCase().includes(q));
    }
    return list;
  }

  async getFeeVoucher(id: string): Promise<FeeVoucher> {
    const snap = await getDoc(doc(db, 'fee_vouchers', cleanDocId(id)));
    if (!snap.exists()) throw new Error('Fee voucher not found.');
    return { ...(snap.data() as FeeVoucher), id: snap.id };
  }

  async saveFeeVoucher(voucher: Partial<FeeVoucher>): Promise<FeeVoucher> {
    const id = cleanDocId(voucher.id || `vch-${Date.now()}`);
    const totalAmount = Number(voucher.totalAmount) || 0;
    const paidAmount = Number(voucher.paidAmount) || 0;
    const dueAmount = Math.max(0, totalAmount - paidAmount);
    const status = voucher.status || (dueAmount === 0 && totalAmount > 0 ? 'paid' : paidAmount > 0 ? 'partial' : 'due');
    const payload = {
      ...voucher,
      id,
      totalAmount,
      paidAmount,
      dueAmount,
      status,
      payments: voucher.payments || [],
      schoolId: voucher.schoolId || 'sch-01',
      updatedAt: new Date().toISOString()
    };
    await setDoc(doc(db, 'fee_vouchers', id), payload, { merge: true });
    invalidateApiCache('computed:');
    return payload as FeeVoucher;
  }

  async generateFeeVoucher(studentId: string, billingMonth: string, customDueDate?: string): Promise<FeeVoucher> {
    const [student, structures] = await Promise.all([
      this.getStudent(studentId),
      this.getFeeStructures(undefined)
    ]);
    const st = structures.find((f) => normalizeClassId(f.classId) === normalizeClassId(student.classId)) || structures[0];
    const b = st?.breakdown || {
      tuitionFee: 2500,
      examFee: 0,
      transportFee: 0,
      libraryFee: 0,
      labFee: 0,
      admissionFee: 0,
      otherCharges: 0,
      lateFinePerDay: 0
    };
    const breakdown = {
      tuitionFee: Number(b.tuitionFee || 0),
      examFee: Number(b.examFee || 0),
      transportFee: Number(b.transportFee || 0),
      libraryFee: Number(b.libraryFee || 0),
      labFee: Number(b.labFee || 0),
      admissionFee: Number(b.admissionFee || 0),
      otherCharges: Number(b.otherCharges || 0),
      fine: 0
    };
    const totalAmount = Object.values(breakdown).reduce((sum, val) => sum + val, 0);
    const today = new Date();
    const dueDate = customDueDate || new Date(today.getTime() + 10 * 86400000).toISOString().slice(0, 10);
    const id = cleanDocId(`vch_${student.id}_${billingMonth.toLowerCase().replace(/\s+/g, '_')}`);
    const voucher: FeeVoucher = {
      id,
      academicSessionId: student.academicSessionId,
      voucherNumber: `VCH-${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${Math.floor(100 + Math.random() * 900)}`,
      studentId: student.id,
      studentName: student.fullName || `${student.firstName} ${student.lastName}`.trim(),
      classId: student.classId,
      sectionId: student.sectionId,
      rollNumber: student.rollNumber,
      billingMonth,
      issueDate: today.toISOString().slice(0, 10),
      dueDate,
      breakdown,
      totalAmount,
      paidAmount: 0,
      dueAmount: totalAmount,
      status: 'due',
      payments: [],
      schoolId: student.schoolId || 'sch-01'
    };
    await setDoc(doc(db, 'fee_vouchers', id), { ...voucher, updatedAt: new Date().toISOString() }, { merge: true });
    invalidateApiCache('computed:');
    return voucher;
  }

  async generateBatchFeeVouchers(params: {
    mode?: 'monthly' | 'class' | 'individual';
    classId?: string;
    sectionId?: string;
    studentId?: string;
    billingMonth: string;
    dueDate?: string;
  }): Promise<{ success: boolean; generatedCount: number; vouchers: FeeVoucher[] }> {
    let targetStudents: Student[] = [];
    if (params.mode === 'individual' && params.studentId) {
      targetStudents = [await this.getStudent(params.studentId)];
    } else {
      targetStudents = await this.getStudents({
        classId: params.classId,
        sectionId: params.sectionId,
        status: 'active'
      });
    }

    const existing = await this.getFeeVouchers({ billingMonth: params.billingMonth });
    const existingSet = new Set(existing.map((v) => v.studentId));
    const generated: FeeVoucher[] = [];
    for (const s of targetStudents) {
      if (existingSet.has(s.id)) continue;
      generated.push(await this.generateFeeVoucher(s.id, params.billingMonth, params.dueDate));
    }
    invalidateApiCache('computed:');
    return { success: true, generatedCount: generated.length, vouchers: generated };
  }

  async recordPayment(
    voucherId: string,
    payment: { amount: number; paymentMethod: 'cash' | 'bank_transfer' | 'online' | 'cheque'; transactionRef?: string; notes?: string }
  ): Promise<FeeVoucher> {
    const voucher = await this.getFeeVoucher(voucherId);
    const amount = Number(payment.amount) || 0;
    if (amount <= 0) throw new Error('Payment amount must be greater than zero.');
    const actor = this.getCurrentActor();
    const newPayment = {
      paymentId: `pay-${Date.now()}`,
      amount,
      paymentDate: new Date().toISOString().slice(0, 10),
      paymentMethod: payment.paymentMethod,
      transactionRef: payment.transactionRef || '',
      receivedByUserName: actor.name
    };
    const payments = [...(voucher.payments || []), newPayment];
    const paidAmount = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const dueAmount = Math.max(0, Number(voucher.totalAmount || 0) - paidAmount);
    const status = dueAmount === 0 ? 'paid' : 'partial';
    const updated: FeeVoucher = {
      ...voucher,
      payments,
      paidAmount,
      dueAmount,
      status,
      notes: payment.notes || voucher.notes || ''
    };
    await setDoc(doc(db, 'fee_vouchers', voucher.id), { ...updated, updatedAt: new Date().toISOString() }, { merge: true });
    invalidateApiCache('computed:');
    return updated;
  }

  // =========================================================================
  // PERIODS & TIMETABLE SLOTS (Now Firestore-Synced Multi-Device!)
  // =========================================================================
  async getPeriods(): Promise<SchoolPeriod[]> {
    const list = await listCollection<SchoolPeriod>('periods', 50);
    return list.sort((a, b) => Number(a.periodNumber) - Number(b.periodNumber));
  }
  async savePeriod(period: Partial<SchoolPeriod>): Promise<SchoolPeriod> {
    const id = cleanDocId(period.id || `prd-${period.periodNumber || Date.now()}`);
    const payload = { ...period, id, periodNumber: Number(period.periodNumber) || 1, updatedAt: new Date().toISOString() };
    await setDoc(doc(db, 'periods', id), payload, { merge: true });
    invalidateApiCache('col:periods');
    return payload as SchoolPeriod;
  }
  async deletePeriod(id: string): Promise<{ success: boolean }> {
    await deleteDoc(doc(db, 'periods', cleanDocId(id)));
    invalidateApiCache('col:periods');
    return { success: true };
  }

  async getTimetableSlots(): Promise<TimetableSlot[]> {
    return listCollection<TimetableSlot>('timetable_slots', 500, false);
  }

  async saveTimetableSlot(slot: TimetableSlot): Promise<TimetableSlot> {
    const id = cleanDocId(
      slot.id || `slot_${slot.day}_${normalizeClassId(slot.classId)}_${normalizeSectionId(slot.sectionId)}_p${slot.periodNumber}`
    );
    const item: TimetableSlot = { ...slot, id };
    await setDoc(doc(db, 'timetable_slots', id), { ...item, updatedAt: new Date().toISOString() }, { merge: true });
    return item;
  }

  async deleteTimetableSlot(id: string): Promise<{ success: boolean }> {
    await deleteDoc(doc(db, 'timetable_slots', cleanDocId(id)));
    return { success: true };
  }

  async saveTimetableSlots(slots: TimetableSlot[]): Promise<TimetableSlot[]> {
    const existing = await this.getTimetableSlots();
    const incomingIds = new Set<string>();
    const nowIso = new Date().toISOString();
    const saved: TimetableSlot[] = [];

    type BatchOp = { type: 'set'; id: string; data: Record<string, any> } | { type: 'delete'; id: string };
    const ops: BatchOp[] = [];

    for (const s of slots) {
      const id = cleanDocId(
        s.id || `slot_${s.day}_${normalizeClassId(s.classId)}_${normalizeSectionId(s.sectionId)}_p${s.periodNumber}`
      );
      incomingIds.add(id);
      const item: TimetableSlot = { ...s, id };
      ops.push({ type: 'set', id, data: { ...item, updatedAt: nowIso } });
      saved.push(item);
    }

    for (const old of existing) {
      if (old.id && !incomingIds.has(old.id)) {
        ops.push({ type: 'delete', id: old.id });
      }
    }

    // Firestore hard limit is 500 ops per batch; chunk safely at 400
    const CHUNK = 400;
    for (let i = 0; i < ops.length; i += CHUNK) {
      const batch = writeBatch(db);
      for (const op of ops.slice(i, i + CHUNK)) {
        const ref = doc(db, 'timetable_slots', op.id);
        if (op.type === 'set') batch.set(ref, op.data, { merge: true });
        else batch.delete(ref);
      }
      await batch.commit();
    }

    return saved;
  }

  async getTimetables(classId?: string, sectionId?: string): Promise<TimetableDay[]> {
    let list = await listCollection<TimetableDay>('timetables', 200);
    if (classId) list = list.filter((d) => d.classId === classId || d.classId === normalizeClassId(classId));
    if (sectionId) list = list.filter((d) => d.sectionId === sectionId || d.sectionId === normalizeSectionId(sectionId));
    return list;
  }

  async getTimetable(filters?: { classId?: string; sectionId?: string }) {
    const slots = await this.getTimetableSlots();
    return slots.filter((s) => {
      if (filters?.classId && normalizeClassId(s.classId) !== normalizeClassId(filters.classId)) return false;
      if (filters?.sectionId && normalizeSectionId(s.sectionId) !== normalizeSectionId(filters.sectionId)) return false;
      return true;
    });
  }

  async saveTimetableDay(day: TimetableDay): Promise<TimetableDay> {
    const id = cleanDocId(day.id || `tt_${day.classId}_${day.sectionId}_${day.dayOfWeek}`);
    const payload = { ...day, id, updatedAt: new Date().toISOString() };
    await setDoc(doc(db, 'timetables', id), payload, { merge: true });
    invalidateApiCache('col:timetables');
    return payload;
  }

  // =========================================================================
  // ANNOUNCEMENTS, NOTIFICATIONS, AUDIT LOGS & DOCUMENTS
  // =========================================================================
  async getAnnouncements(role?: string, classId?: string): Promise<Announcement[]> {
    let list = await listCollection<Announcement>('announcements', 200);
    if (role && role !== 'admin' && role !== 'principal') {
      list = list.filter((a) => a.targetAudience === 'all' || a.targetAudience === `${role}s` || a.targetAudience === role);
    }
    if (classId) {
      list = list.filter((a) => !a.targetClassId || normalizeClassId(a.targetClassId) === normalizeClassId(classId));
    }
    return list.sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
  }
  async saveAnnouncement(anc: Partial<Announcement>): Promise<Announcement> {
    const id = cleanDocId(anc.id || `anc-${Date.now()}`);
    const actor = this.getCurrentActor();
    const payload = {
      ...anc,
      id,
      authorName: anc.authorName || actor.name,
      authorRole: anc.authorRole || actor.role,
      publishedAt: anc.publishedAt || new Date().toISOString(),
      schoolId: anc.schoolId || 'sch-01',
      updatedAt: new Date().toISOString()
    };
    await setDoc(doc(db, 'announcements', id), payload, { merge: true });
    invalidateApiCache('col:announcements');
    return payload as Announcement;
  }

  async getNotifications(userId?: string): Promise<NotificationItem[]> {
    const uid = userId || auth.currentUser?.uid;
    if (!uid) return [];
    const snap = await getDocs(query(collection(db, 'notifications'), where('userId', '==', uid), limit(100)));
    return (snap.docs.map((d) => ({ ...d.data(), id: d.id })) as NotificationItem[]).sort((a, b) =>
      (b.createdAt || '').localeCompare(a.createdAt || '')
    );
  }
  async markNotificationRead(id: string): Promise<{ success: boolean }> {
    await updateDoc(doc(db, 'notifications', cleanDocId(id)), { isRead: true, updatedAt: new Date().toISOString() });
    return { success: true };
  }
  async markAllNotificationsRead(userId?: string): Promise<{ success: boolean }> {
    const items = await this.getNotifications(userId);
    const batch = writeBatch(db);
    for (const item of items) {
      if (!item.isRead) {
        batch.update(doc(db, 'notifications', item.id), { isRead: true, updatedAt: new Date().toISOString() });
      }
    }
    await batch.commit();
    return { success: true };
  }

  async getAuditLogs(
    params?: { module?: string; search?: string; category?: string; severity?: string; isSuspicious?: boolean } | string,
    searchLegacy?: string
  ): Promise<AuditLog[]> {
    let list = await listCollection<AuditLog>('audit_logs', 500, false);
    const opts = typeof params === 'string' ? { module: params, search: searchLegacy } : params || {};
    if (opts.module) list = list.filter((l) => l.module === opts.module);
    if (opts.category) list = list.filter((l) => l.category === opts.category);
    if (opts.severity) list = list.filter((l) => l.severity === opts.severity);
    if (opts.isSuspicious !== undefined) list = list.filter((l) => Boolean(l.isSuspicious) === opts.isSuspicious);
    if (opts.search) {
      const q = opts.search.toLowerCase().trim();
      list = list.filter((l) => `${l.userName} ${l.action} ${l.description} ${l.module}`.toLowerCase().includes(q));
    }
    return list.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
  }

  async createAuditLog(log: Partial<AuditLog>): Promise<AuditLog> {
    const id = cleanDocId(`log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
    const actor = this.getCurrentActor();
    const payload: AuditLog = {
      id,
      userId: log.userId || actor.id,
      userName: log.userName || actor.name,
      userRole: log.userRole || actor.role,
      action: log.action || 'SYSTEM_EVENT',
      module: log.module || 'System',
      category: log.category || 'system',
      recordId: log.recordId,
      description: log.description || '',
      details: log.details,
      ipAddress: log.ipAddress || 'client',
      timestamp: new Date().toISOString(),
      severity: log.severity || 'info',
      isSuspicious: Boolean(log.isSuspicious),
      threatLevel: log.threatLevel || 'LOW',
      status: log.status || 'success'
    };
    await setDoc(doc(db, 'audit_logs', id), payload);
    return payload;
  }

  async getDocuments(category?: string, userRole?: string): Promise<DocumentItem[]> {
    let list = await listCollection<DocumentItem>('documents', 200);
    if (category) list = list.filter((d) => d.category === category);
    if (userRole && userRole !== 'admin') {
      list = list.filter((d) => !d.accessRoles?.length || d.accessRoles.includes(userRole as UserRole));
    }
    return list;
  }
  async saveDocument(item: Partial<DocumentItem>): Promise<DocumentItem> {
    const id = cleanDocId(item.id || `doc-${Date.now()}`);
    const payload = {
      ...item,
      id,
      uploadedBy: item.uploadedBy || this.getCurrentActor().name,
      uploadedAt: item.uploadedAt || new Date().toISOString().slice(0, 10),
      updatedAt: new Date().toISOString()
    };
    await setDoc(doc(db, 'documents', id), payload, { merge: true });
    invalidateApiCache('col:documents');
    return payload as DocumentItem;
  }
  async deleteDocument(id: string): Promise<void> {
    await deleteDoc(doc(db, 'documents', cleanDocId(id)));
    invalidateApiCache('col:documents');
  }

  // =========================================================================
  // DIRECT BROWSER -> CLOUDINARY UPLOADS (Fast + Zero 4.5MB Server Limit!)
  // =========================================================================
  async uploadToCloudinary(
    fileData: string | File,
    folder: string = 'supremepublicschool/students',
    customPreset?: string
  ): Promise<CloudinaryUploadResult> {
    let dataUrl = '';
    if (typeof fileData === 'string') {
      dataUrl = fileData;
    } else {
      dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(fileData);
      });
    }

    // 1. Preferred: Signed upload via Cloudflare Worker (keeps API secret off the browser)
    if (WORKER_API_URL && auth.currentUser) {
      try {
        const signed = await fetchWorker<{
          cloudName: string;
          apiKey: string;
          timestamp: number;
          signature: string;
          folder: string;
        }>('/api/cloudinary/sign', {
          method: 'POST',
          body: JSON.stringify({ folder })
        });
        const cloudRes = await fetch(`https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            file: dataUrl,
            api_key: signed.apiKey,
            timestamp: signed.timestamp,
            signature: signed.signature,
            folder: signed.folder
          })
        });
        if (cloudRes.ok) {
          const cloudData = await cloudRes.json();
          const optimized = optimizeCloudinaryUrl(cloudData.secure_url || cloudData.url);
          return {
            url: optimized,
            secure_url: optimized,
            public_id: cloudData.public_id,
            format: cloudData.format,
            bytes: cloudData.bytes,
            width: cloudData.width,
            height: cloudData.height,
            provider: 'cloudinary',
            message: 'Uploaded & optimized via Cloudinary CDN!'
          };
        }
      } catch (err) {
        console.warn('Signed Cloudinary upload failed, trying unsigned preset:', err);
      }
    }

    // 2. Direct Unsigned Preset Upload (No server needed!)
    const cloudName = CLOUDINARY_CLIENT_CONFIG.cloudName;
    const preset = customPreset || CLOUDINARY_CLIENT_CONFIG.uploadPreset;
    if (cloudName && preset) {
      const cloudRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ file: dataUrl, upload_preset: preset, folder })
      });
      if (cloudRes.ok) {
        const cloudData = await cloudRes.json();
        const optimized = optimizeCloudinaryUrl(cloudData.secure_url || cloudData.url);
        return {
          url: optimized,
          secure_url: optimized,
          public_id: cloudData.public_id,
          format: cloudData.format,
          bytes: cloudData.bytes,
          width: cloudData.width,
          height: cloudData.height,
          provider: 'preset_direct',
          message: 'Uploaded directly to Cloudinary CDN!'
        };
      }
      const errData = await cloudRes.json().catch(() => ({}));
      throw new Error(errData?.error?.message || 'Cloudinary upload failed.');
    }

    // 3. Fallback local preview (if env vars not yet added)
    return {
      url: dataUrl,
      secure_url: dataUrl,
      public_id: `local_${Date.now()}`,
      provider: 'local_fallback',
      message: 'Preview ready. Set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET to upload permanently to Cloudinary.'
    };
  }

  async getCloudinaryConfig(): Promise<CloudinaryConfig> {
    return {
      cloudName: CLOUDINARY_CLIENT_CONFIG.cloudName,
      uploadPreset: CLOUDINARY_CLIENT_CONFIG.uploadPreset,
      isConfigured: Boolean(
        CLOUDINARY_CLIENT_CONFIG.cloudName && (CLOUDINARY_CLIENT_CONFIG.uploadPreset || WORKER_API_URL)
      )
    };
  }

  async updateCloudinaryConfig(_config: {
    cloudName?: string;
    apiKey?: string;
    apiSecret?: string;
    uploadPreset?: string;
  }): Promise<{ success: boolean; message: string; isConfigured: boolean }> {
    return {
      success: false,
      isConfigured: Boolean(CLOUDINARY_CLIENT_CONFIG.cloudName),
      message:
        'For security, configure Cloudinary keys in Cloudflare Pages env vars (VITE_CLOUDINARY_CLOUD_NAME, VITE_CLOUDINARY_UPLOAD_PRESET) and Worker secrets (CLOUDINARY_API_SECRET).'
    };
  }

  // =========================================================================
  // USERS & RBAC (No Plaintext Passwords Ever Stored in Firestore)
  // =========================================================================
  async getUsers(params?: { role?: string; search?: string }): Promise<User[]> {
    const actor = this.currentUserProfile;
    let list: User[];
    if (actor && actor.role !== 'admin' && actor.role !== 'principal') {
      list = [actor];
    } else {
      list = await listCollection<User>('users', 500, false);
    }
    if (params?.role && params.role !== 'all') list = list.filter((u) => u.role === params.role);
    if (params?.search) {
      const q = params.search.toLowerCase().trim();
      list = list.filter((u) => `${u.name} ${u.email} ${u.username} ${u.phone || ''}`.toLowerCase().includes(q));
    }
    return list.map((u) => stripSecrets(u));
  }

  async getUserById(id: string): Promise<User> {
    const snap = await getDoc(doc(db, 'users', cleanDocId(id)));
    if (!snap.exists()) throw new Error('User not found.');
    return stripSecrets({ ...(snap.data() as User), id: snap.id });
  }

  async createUser(user: Partial<User> & { username: string; email: string; name: string; role: UserRole }): Promise<User> {
    // Preferred: create real Firebase Auth user via Cloudflare Worker (Admin stays logged in!)
    if (WORKER_API_URL) {
      const res = await fetchWorker<{ user: User }>('/api/admin/create-user', {
        method: 'POST',
        body: JSON.stringify(user)
      });
      return res.user;
    }

    const id = cleanDocId(user.id || `usr-${Date.now()}`);
    const payload: User = stripSecrets({
      id,
      username: user.username,
      email: user.email,
      name: user.name,
      role: user.role,
      avatar: user.avatar || '',
      phone: user.phone || '',
      schoolId: user.schoolId || 'sch-01',
      linkedEntityId: user.linkedEntityId,
      status: user.status || 'active',
      permissions: user.permissions || [],
      createdAt: new Date().toISOString().slice(0, 10)
    });
    await setDoc(doc(db, 'users', id), { ...payload, updatedAt: new Date().toISOString() }, { merge: true });
    return payload;
  }

  async updateUser(id: string, user: Partial<User>): Promise<User> {
    const clean = stripSecrets({ ...user, id: cleanDocId(id), updatedAt: new Date().toISOString() });
    await setDoc(doc(db, 'users', cleanDocId(id)), clean, { merge: true });
    return this.getUserById(id);
  }

  async deleteUser(id: string): Promise<{ success: boolean }> {
    await deleteDoc(doc(db, 'users', cleanDocId(id)));
    return { success: true };
  }

  async updateUserPermissions(id: string, permissions: string[]): Promise<User> {
    await updateDoc(doc(db, 'users', cleanDocId(id)), { permissions, updatedAt: new Date().toISOString() });
    return this.getUserById(id);
  }

  async changeUserPassword(id: string, passwordData: { oldPassword?: string; newPassword: string }): Promise<{ success: boolean; message: string }> {
    const current = auth.currentUser;
    if (!passwordData.newPassword || passwordData.newPassword.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }
    if (current && (current.uid === id || this.currentUserProfile?.id === id)) {
      if (passwordData.oldPassword && current.email) {
        const cred = EmailAuthProvider.credential(current.email, passwordData.oldPassword);
        await reauthenticateWithCredential(current, cred);
      }
      await updatePassword(current, passwordData.newPassword);
      await updateDoc(doc(db, 'users', cleanDocId(id)), { passwordUpdatedAt: new Date().toISOString() }).catch(() => {});
      return { success: true, message: 'Password updated successfully in Firebase Auth.' };
    }
    if (WORKER_API_URL) {
      return fetchWorker<{ success: boolean; message: string }>('/api/admin/reset-password', {
        method: 'POST',
        body: JSON.stringify({ userId: id, newPassword: passwordData.newPassword })
      });
    }
    throw new Error('To reset another user\'s password securely, deploy the Cloudflare Worker or use Forgot Password email.');
  }

  // Legacy stub kept only so SettingsModule compiles cleanly without /api/db/import-snapshot
  async importFirestoreSnapshot(_collections: Record<string, any[]>) {
    return {
      ok: true,
      totalRecords: 0,
      collectionsLoaded: 0,
      message: 'App now reads and writes directly to Firebase Firestore — snapshot import is no longer needed.'
    };
  }

  // =========================================================================
  // ID CARDS & QR VERIFICATION (Worker HMAC + Native Firestore Zero-PII QR!)
  // =========================================================================
  private generateHexToken32(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    }
    let out = '';
    for (let i = 0; i < 32; i++) out += Math.floor(Math.random() * 16).toString(16);
    return out;
  }

  private deriveStableCardSig(cardKey: string, cardVersion: number, cardCode: string): string {
    const seedBase = `SPS-ID-v1:${cardKey}:v${cardVersion}:${cardCode}`;
    const fnv = (str: string, init: number) => {
      let h = init >>> 0;
      for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619) >>> 0;
      }
      return h.toString(16).padStart(8, '0');
    };
    return (
      fnv(`${seedBase}:a`, 0x811c9dc5) +
      fnv(`${seedBase}:b`, 0x9e3779b1) +
      fnv(`${seedBase}:c`, 0x85ebca6b) +
      fnv(`${seedBase}:d`, 0xc2b2ae35)
    ).toLowerCase();
  }

  private buildPublicCardSnapshot(card: any, school: any, batchName: string) {
    const isRevoked = Boolean(card.isRevoked);
    const isSuperseded = Boolean(card.isSuperseded);
    const rawStatus = String(card.status || 'active').toLowerCase();
    const isActive = rawStatus === 'active' && !isRevoked && !isSuperseded;
    const roleLabel =
      card.cardType === 'principal'
        ? 'Principal'
        : card.cardType === 'teacher'
        ? 'Faculty / Teacher'
        : card.cardType === 'staff'
        ? 'Staff Member'
        : 'Student';

    return {
      id: String(card.sig || '').toLowerCase().trim(),
      cardKey: card.cardKey,
      cardType: card.cardType,
      cardCode: card.cardCode || card.id,
      fullName: card.fullName || '',
      fatherName: card.fatherName || '',
      photo: card.photo || '',
      roleLabel,
      batchName: card.batchName || batchName || '2026-2027',
      className: card.className || '',
      sectionName: card.sectionName || '',
      rollNumber: card.rollNumber || '',
      department: card.department || '',
      designation: card.designation || roleLabel,
      schoolName: school?.name || 'Supreme Public School',
      schoolLogo: school?.logo || '/logo.jpg',
      schoolWebsite: school?.website || OFFICIAL_VERIFY_ORIGIN,
      schoolContact: school?.contactNumber || '',
      cardVersion: Number(card.cardVersion || 1),
      currentVersion: Number(card.currentVersion || card.cardVersion || 1),
      status: isRevoked ? 'revoked' : rawStatus,
      isActive,
      isRevoked,
      isSuperseded,
      revokedReason: card.revokedReason || '',
      revokedAt: card.revokedAt || '',
      updatedAt: new Date().toISOString()
    };
  }

  async publishPublicCardSnapshots(
    cards: any[],
    school: any,
    batchName = '2026-2027'
  ): Promise<{ published: number; skipped: number }> {
    let published = 0;
    let skipped = 0;
    const nowIso = new Date().toISOString();
    for (const c of cards || []) {
      const sig = String(c?.sig || '').toLowerCase().trim();
      if (!/^[a-f0-9]{32}$/.test(sig) || !c?.cardKey || !c?.fullName) {
        skipped += 1;
        continue;
      }
      try {
        const snap = this.buildPublicCardSnapshot(c, school, batchName);
        await setDoc(doc(db, 'public_card_verifications', sig), snap, { merge: true });
        await setDoc(
          doc(db, 'id_card_registry', cleanDocId(c.cardKey)),
          {
            id: cleanDocId(c.cardKey),
            cardKey: c.cardKey,
            cardVersion: Number(c.cardVersion || 1),
            currentVersion: Number(c.currentVersion || c.cardVersion || 1),
            verifySig: sig,
            isRevoked: Boolean(c.isRevoked),
            revokedReason: c.revokedReason || '',
            updatedAt: nowIso
          },
          { merge: true }
        ).catch(() => {});
        published += 1;
      } catch {
        skipped += 1;
      }
    }
    return { published, skipped };
  }

  async getIdCardTokens() {
    if (WORKER_API_URL && auth.currentUser) {
      try {
        return await fetchWorker<any>('/api/id-cards/tokens');
      } catch (err) {
        console.warn('Worker /api/id-cards/tokens unavailable, falling back to Firestore view:', err);
      }
    }

    const [students, teachers, staff, schools, sessions, classes, sections, registry] = await Promise.all([
      this.getStudents().catch(() => []),
      this.getTeachers().catch(() => []),
      this.getStaff().catch(() => []),
      this.getSchools().catch(() => []),
      this.getAcademicSessions().catch(() => []),
      this.getClasses().catch(() => []),
      this.getSections().catch(() => []),
      listCollection<any>('id_card_registry', 1000, false).catch(() => [])
    ]);

    const regMap = new Map(registry.map((r: any) => [r.cardKey, r]));
    const classMap = new Map<string, string>(classes.map((c: any) => [String(c.id), String(c.name || '')] as [string, string]));
    const sectionMap = new Map<string, string>(sections.map((s: any) => [String(s.id), String(s.name || '')] as [string, string]));
    const activeSession = sessions.find((s) => s.isCurrent) || sessions[0] || null;
    const batchName = activeSession?.name || '2026-2027';
    const school = schools[0] || null;
    const canRevealFullCnic = ['admin', 'principal'].includes(this.currentUserProfile?.role || '');
    const officialVerifyOrigin =
      (school?.verificationDomain || '').trim().replace(/\/+$/, '') ||
      (school?.website && /^https?:\/\//i.test(school.website) ? school.website.trim().replace(/\/+$/, '') : '') ||
      OFFICIAL_VERIFY_ORIGIN;

    const makeCard = (cardType: 'student' | 'teacher' | 'staff' | 'principal', entity: any) => {
      const cardKey = `${cardType}:${entity.id}`;
      const reg = regMap.get(cardKey);
      const cardVersion = Number(reg?.cardVersion || 1);
      const currentVersion = Number(reg?.currentVersion || cardVersion);
      const isRevoked = Boolean(reg?.isRevoked);
      const fullName =
        cardType === 'student'
          ? entity.fullName || `${entity.firstName || ''} ${entity.lastName || ''}`.trim()
          : entity.fullName || entity.name || '';
      const rawCnic = entity.cnicBForm || entity.cnic || '';
      const maskedCnic = rawCnic ? `*****-****${rawCnic.slice(-3)}` : '';
      const cardCode = entity.studentCode || entity.teacherCode || entity.staffCode || entity.id;
      const sig =
        reg?.verifySig && /^[a-f0-9]{32}$/.test(String(reg.verifySig).toLowerCase())
          ? String(reg.verifySig).toLowerCase()
          : this.deriveStableCardSig(cardKey, cardVersion, String(cardCode));
      const verSuffix = cardVersion > 1 ? `/v${cardVersion}` : '';
      const verifyPath = `/verify/${cardType}/${encodeURIComponent(String(entity.id))}/${sig}${verSuffix}`;

      return {
        cardKey,
        id: entity.id,
        cardType,
        cardCode,
        fullName,
        fatherName: entity.fatherName || '',
        photo: entity.profilePicture || '',
        batchName,
        academicSessionId: entity.academicSessionId || activeSession?.id || '',
        classId: entity.classId || '',
        className: classMap.get(entity.classId) || '',
        sectionId: entity.sectionId || '',
        sectionName: sectionMap.get(entity.sectionId) || '',
        rollNumber: entity.rollNumber || '',
        department: entity.department || '',
        designation: entity.designation || (cardType === 'student' ? 'Student' : cardType),
        bloodGroup: entity.bloodGroup || '',
        dob: entity.dob || '',
        phone: entity.contactNumber || entity.phone || '',
        cnicMasked: maskedCnic,
        cnicFull: canRevealFullCnic ? rawCnic : undefined,
        status: entity.status || entity.employmentStatus || 'active',
        cardVersion,
        currentVersion,
        isRevoked,
        revokedReason: reg?.revokedReason || '',
        revokedAt: reg?.revokedAt || '',
        sig,
        verifyPath,
        verifyUrl: `${officialVerifyOrigin}${verifyPath}`
      };
    };

    const cards = [
      ...students.map((s) => makeCard('student', s)),
      ...teachers.map((t) => makeCard(t.designation?.toLowerCase().includes('principal') ? 'principal' : 'teacher', t)),
      ...staff.map((st) => makeCard('staff', st))
    ];

    return {
      cards,
      canRevealFullCnic,
      activeSession: activeSession ? { id: activeSession.id, name: activeSession.name } : null,
      sessions: sessions.map((s) => ({ id: s.id, name: s.name, isCurrent: s.isCurrent })),
      classes: classes.map((c) => ({ id: c.id, name: c.name })),
      sections: sections.map((s) => ({ id: s.id, classId: s.classId, name: s.name })),
      school: school
        ? {
            id: school.id,
            name: school.name,
            logo: school.logo,
            address: school.address,
            contactNumber: school.contactNumber,
            email: school.email,
            website: school.website || OFFICIAL_VERIFY_ORIGIN,
            verificationDomain: school.verificationDomain || '',
            regNumber: school.regNumber,
            principalName: school.principalName,
            principalSignature: school.principalSignature,
            motto: school.motto || ''
          }
        : null,
      officialVerifyOrigin
    };
  }

  async savePrincipalSignature(principalSignature: string, schoolId?: string) {
    const schools = await this.getSchools();
    const target = schools.find((s) => s.id === schoolId) || schools[0];
    if (!target) throw new Error('Active school profile not found.');
    const updated = await this.saveSchool({ ...target, principalSignature });
    return { success: true, schoolId: updated.id, principalSignature, school: updated };
  }

  async verifyPublicCard(card: string, sig: string, v?: string | number) {
    const cleanCard = String(card || '').trim();
    const cleanSig = String(sig || '').toLowerCase().trim();
    const q = new URLSearchParams({ card: cleanCard, sig: cleanSig });
    if (v !== undefined && v !== null && String(v).trim() !== '') q.set('v', String(v));

    const tasks: Promise<any>[] = [firestoreSync.getPublicCardVerification(cleanSig)];
    if (WORKER_API_URL) {
      tasks.unshift(fetch(`${WORKER_API_URL}/api/public/verify-card?${q.toString()}`).then((r) => r.json()));
    }
    const settled = await Promise.allSettled(tasks);
    const serverRes = WORKER_API_URL && settled[0]?.status === 'fulfilled' ? settled[0].value : null;
    const cloudIdx = WORKER_API_URL ? 1 : 0;
    const rawCloud = settled[cloudIdx]?.status === 'fulfilled' ? settled[cloudIdx].value : null;
    const cloudDoc = rawCloud && (!cleanCard || rawCloud.cardKey === cleanCard) ? rawCloud : null;

    if (!serverRes && !cloudDoc) {
      return {
        valid: false,
        isActive: false,
        isRevoked: false,
        isSuperseded: false,
        message: 'This ID card QR has not been published to the school verification registry yet (or the token is invalid). Ask Admin to open ID Cards → Sync Cloud Registry.'
      };
    }

    if (cloudDoc && (!serverRes || !serverRes.valid)) {
      const scannedV = Math.max(1, Number(v || cloudDoc.cardVersion || 1));
      const currentV = Math.max(1, Number(cloudDoc.currentVersion || cloudDoc.cardVersion || 1));
      const isRevoked = Boolean(cloudDoc.isRevoked);
      const isSuperseded = !isRevoked && (Boolean(cloudDoc.isSuperseded) || scannedV < currentV);
      return {
        ...cloudDoc,
        valid: true,
        isActive: Boolean(cloudDoc.isActive) && !isRevoked && !isSuperseded,
        isRevoked,
        isSuperseded,
        cardVersion: scannedV,
        currentVersion: currentV,
        verifiedAt: new Date().toISOString(),
        verifiedSource: 'cloud' as const
      };
    }

    if (serverRes && serverRes.valid && cloudDoc) {
      const scannedV = Math.max(1, Number(serverRes.cardVersion || v || cloudDoc.cardVersion || 1));
      const currentV = Math.max(Number(serverRes.currentVersion || 1), Number(cloudDoc.currentVersion || 1));
      const isRevoked = Boolean(serverRes.isRevoked || cloudDoc.isRevoked);
      const isSuperseded = !isRevoked && (Boolean(serverRes.isSuperseded || cloudDoc.isSuperseded) || scannedV < currentV);
      return {
        ...cloudDoc,
        ...serverRes,
        valid: true,
        isActive: Boolean(serverRes.isActive) && Boolean(cloudDoc.isActive) && !isRevoked && !isSuperseded,
        isRevoked,
        isSuperseded,
        cardVersion: scannedV,
        currentVersion: currentV,
        verifiedAt: serverRes.verifiedAt || new Date().toISOString(),
        verifiedSource: 'hybrid' as const
      };
    }

    return { ...serverRes, verifiedSource: 'live' as const };
  }

  async revokeIdCard(cardKey: string, reason: string, sig?: string) {
    if (WORKER_API_URL) {
      return fetchWorker<any>('/api/id-cards/revoke', {
        method: 'POST',
        body: JSON.stringify({ cardKey, reason })
      });
    }
    const revokedAt = new Date().toISOString();
    const docId = cleanDocId(cardKey);
    const existingSnap = await getDoc(doc(db, 'id_card_registry', docId)).catch(() => null);
    const existingSig = sig || existingSnap?.data()?.verifySig || '';
    const entry = {
      id: docId,
      cardKey,
      isRevoked: true,
      revokedReason: reason,
      revokedAt,
      revokedBy: this.getCurrentActor().name,
      ...(existingSig ? { verifySig: String(existingSig).toLowerCase() } : {}),
      updatedAt: revokedAt
    };
    await setDoc(doc(db, 'id_card_registry', docId), entry, { merge: true });
    if (existingSig && /^[a-f0-9]{32}$/.test(String(existingSig).toLowerCase())) {
      await setDoc(
        doc(db, 'public_card_verifications', String(existingSig).toLowerCase()),
        {
          isRevoked: true,
          isActive: false,
          status: 'revoked',
          revokedReason: reason,
          revokedAt,
          updatedAt: revokedAt
        },
        { merge: true }
      ).catch(() => {});
    }
    return {
      success: true,
      cardKey,
      revoked: { reason, revokedAt, revokedBy: entry.revokedBy },
      registryEntry: entry,
      publicVerification: null
    };
  }

  async reissueIdCard(cardKey: string, cardSnapshot?: any, school?: any, batchName = '2026-2027') {
    if (WORKER_API_URL) {
      return fetchWorker<any>('/api/id-cards/reissue', {
        method: 'POST',
        body: JSON.stringify({ cardKey })
      });
    }
    const nowIso = new Date().toISOString();
    const docId = cleanDocId(cardKey);
    const existingSnap = await getDoc(doc(db, 'id_card_registry', docId)).catch(() => null);
    const prev = existingSnap?.exists() ? existingSnap.data() : {};
    const prevVer = Number(prev?.cardVersion || cardSnapshot?.cardVersion || 1);
    const nextVer = prevVer + 1;
    const oldSig = String(prev?.verifySig || cardSnapshot?.sig || '').toLowerCase();
    const newSig = this.generateHexToken32();

    // Mark previous printed QR as superseded immediately
    if (/^[a-f0-9]{32}$/.test(oldSig)) {
      await setDoc(
        doc(db, 'public_card_verifications', oldSig),
        {
          isSuperseded: true,
          isActive: false,
          currentVersion: nextVer,
          updatedAt: nowIso
        },
        { merge: true }
      ).catch(() => {});
    }

    await setDoc(
      doc(db, 'id_card_registry', docId),
      {
        id: docId,
        cardKey,
        cardVersion: nextVer,
        currentVersion: nextVer,
        verifySig: newSig,
        isRevoked: false,
        revokedReason: '',
        updatedAt: nowIso
      },
      { merge: true }
    );

    if (cardSnapshot) {
      const pubSnap = this.buildPublicCardSnapshot(
        { ...cardSnapshot, sig: newSig, cardVersion: nextVer, currentVersion: nextVer, isRevoked: false, isSuperseded: false },
        school,
        batchName
      );
      await setDoc(doc(db, 'public_card_verifications', newSig), pubSnap, { merge: true });
    }

    return {
      success: true,
      cardKey,
      cardVersion: nextVer,
      verifySig: newSig
    };
  }

  async getIdCardScanLog() {
    const scans = await listCollection<any>('id_card_scans', 200, false).catch(() => []);
    const registry = await listCollection<any>('id_card_registry', 500, false).catch(() => []);
    return {
      scans: scans.sort((a: any, b: any) => (b.scannedAt || '').localeCompare(a.scannedAt || '')),
      totalRevoked: registry.filter((r: any) => r.isRevoked).length
    };
  }

  async exportIdCardRegistry() {
    const [registry, scans, publicVerifications] = await Promise.all([
      listCollection<any>('id_card_registry', 500, false).catch(() => []),
      listCollection<any>('id_card_scans', 500, false).catch(() => []),
      listCollection<any>('public_card_verifications', 500, false).catch(() => [])
    ]);
    return {
      ok: true,
      registry,
      scans,
      publicVerifications,
      totalVersions: registry.length,
      totalRevoked: registry.filter((r: any) => r.isRevoked).length,
      totalScans: scans.length,
      totalPublicSnapshots: publicVerifications.length
    };
  }

  async importIdCardRegistry(_payload: { registry?: Record<string, any>[]; scans?: Record<string, any>[] }) {
    const exported = await this.exportIdCardRegistry();
    return {
      ok: true,
      totalVersions: exported.totalVersions,
      totalRevoked: exported.totalRevoked,
      totalScans: exported.totalScans
    };
  }

  // Disabled dangerous factory reset endpoint from client
  async resetSystem(): Promise<{ success: boolean; message: string }> {
    throw new Error('System factory reset is disabled in production Firestore mode to protect live school data.');
  }
  async resetToSeed() {
    return this.resetSystem();
  }
}

export const api = new FirebaseApiClient();
