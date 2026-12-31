import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { dbService } from './server/db.js';
import { PDFService } from './server/pdfService.js';

// In-memory runtime override for Cloudinary configuration if provided via UI
let runtimeCloudinaryConfig = {
  cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  apiKey: process.env.CLOUDINARY_API_KEY || '',
  apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  uploadPreset: process.env.CLOUDINARY_UPLOAD_PRESET || ''
};

export async function createExpressApp(options: { isServerless?: boolean } = {}) {
  const app = express();
  const PORT = process.env.PORT || 3000;

  // 1. Defensive Hardening: Trust reverse proxy (Vercel/Cloud Run) & disable x-powered-by
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // 2. HTTP Security Headers Shield
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
    next();
  });

  app.use((req, _res, next) => {
    if (req.readableEnded && req.body !== undefined && !(req as any)._body) {
      (req as any)._body = true;
    }
    next();
  });
  app.use(express.json({ limit: '35mb' }));
  app.use(express.urlencoded({ extended: true, limit: '35mb' }));

  // 3. Stored & Reflected XSS Input Sanitization
  function sanitizeValue(val: any): any {
    if (typeof val === 'string') {
      return val
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/javascript\s*:/gi, '')
        .replace(/onerror\s*=/gi, '')
        .replace(/onload\s*=/gi, '');
    }
    if (Array.isArray(val)) {
      return val.map(sanitizeValue);
    }
    if (val && typeof val === 'object') {
      const sanitized: any = {};
      for (const [k, v] of Object.entries(val)) {
        sanitized[k] = sanitizeValue(v);
      }
      return sanitized;
    }
    return val;
  }

  app.use((req, res, next) => {
    if (req.body && typeof req.body === 'object') {
      req.body = sanitizeValue(req.body);
    }
    next();
  });

  if (!options.isServerless) {
    app.use(express.static(path.join(process.cwd(), 'public')));
  }

  // 4. In-Memory Brute-Force Rate Limiter for Login
  interface RateLimitRecord {
    attempts: number;
    blockedUntil: number;
    lastAttempt: number;
  }
  const loginRateLimits = new Map<string, RateLimitRecord>();

  const getClientIp = (req: express.Request): string => {
    const forwarded = req.headers['x-forwarded-for'];
    if (typeof forwarded === 'string') {
      return forwarded.split(',')[0].trim();
    }
    return req.ip || req.socket.remoteAddress || '127.0.0.1';
  };

  const checkLoginRateLimit = (ip: string): { allowed: boolean; retryAfterSeconds?: number } => {
    const now = Date.now();
    const record = loginRateLimits.get(ip);
    if (!record) return { allowed: true };

    if (record.blockedUntil > now) {
      const retryAfterSeconds = Math.ceil((record.blockedUntil - now) / 1000);
      return { allowed: false, retryAfterSeconds };
    }

    if (now - record.lastAttempt > 15 * 60 * 1000) {
      loginRateLimits.delete(ip);
      return { allowed: true };
    }

    return { allowed: true };
  };

  const recordFailedLogin = (ip: string) => {
    const now = Date.now();
    const record = loginRateLimits.get(ip) || { attempts: 0, blockedUntil: 0, lastAttempt: now };
    record.attempts += 1;
    record.lastAttempt = now;

    if (record.attempts >= 8) {
      record.blockedUntil = now + 15 * 60 * 1000; // 15 min lockout
    } else if (record.attempts >= 5) {
      record.blockedUntil = now + 2 * 60 * 1000; // 2 min cooldown
    }
    loginRateLimits.set(ip, record);
  };

  const clearLoginRateLimit = (ip: string) => {
    loginRateLimits.delete(ip);
  };

  // 5. Secure Session Verification Helper
  const getSessionUser = (req: express.Request) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7).trim();
      if (token && token !== 'null' && token !== 'undefined') {
        const user = dbService.getUserById(token) || dbService.getUserByUsernameOrEmail(token);
        if (user && user.status === 'active') return user;
      }
    }
    const customUserId = req.headers['x-user-id'] as string;
    if (customUserId && !authHeader) {
      const user = dbService.getUserById(customUserId);
      if (user && user.status === 'active') return user;
    }
    return null;
  };

  // 6. Data Redaction: Strip raw plaintext passwords from API payloads
  const sanitizeUser = (user: any) => {
    if (!user) return user;
    const { password, ...safeUser } = user;
    return safeUser;
  };

  // 7. Zero-Trust RBAC Middleware Gates
  const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const user = getSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }
    (req as any).user = user;
    next();
  };

  const requireRole = (...allowedRoles: string[]) => {
    return (req: express.Request, res: express.Response, next: express.NextFunction) => {
      const user = (req as any).user || getSessionUser(req);
      if (!user) {
        return res.status(401).json({ error: 'Authentication required. Please sign in.' });
      }
      (req as any).user = user;
      if (allowedRoles.includes(user.role)) {
        return next();
      }
      return res.status(403).json({
        error: `Access Denied: Requires [${allowedRoles.join(' / ')}] role. Current role is [${user.role}].`
      });
    };
  };

  const requireAdmin = requireRole('admin');
  const requirePrincipalOrAdmin = requireRole('admin', 'principal');
  const requireStaffOrAdmin = requireRole('admin', 'principal', 'staff', 'teacher');
  const requireTeacherOrAdmin = requireRole('admin', 'principal', 'teacher');

  // Helper to verify whether a student user owns a given studentId record
  const isOwnStudentRecord = (user: any, targetStudentId?: string): boolean => {
    if (!user || !targetStudentId) return false;
    const cleanTarget = targetStudentId.trim().toLowerCase();
    const altTarget = cleanTarget.startsWith('std-') ? cleanTarget.replace('std-', 'stu-') : cleanTarget.replace('stu-', 'std-');
    const linked = (user.linkedEntityId || '').trim().toLowerCase();
    if (linked && (linked === cleanTarget || linked === altTarget)) return true;
    const stu = dbService.getStudentById(targetStudentId);
    if (stu && user.email && stu.email && stu.email.toLowerCase() === user.email.toLowerCase()) return true;
    return false;
  };

  // --- API ROUTES FIRST ---

  // Health
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Import verified Firebase Firestore snapshot into server state (Admin Only)
  app.post('/api/db/import-snapshot', requireAuth, requireAdmin, (req, res) => {
    try {
      const { collections } = req.body || {};
      if (!collections || typeof collections !== 'object' || Array.isArray(collections)) {
        return res.status(400).json({ ok: false, error: 'Invalid collections payload.' });
      }
      const result = dbService.importFirestoreSnapshot(collections);
      let registryMerge: { totalVersions: number; totalRevoked: number; totalScans: number } | null = null;
      if (Array.isArray(collections.id_card_registry) || Array.isArray(collections.id_card_scans)) {
        registryMerge = mergeIdCardRegistryFromCloud(collections.id_card_registry, collections.id_card_scans);
      }
      res.json({ ...result, ...(registryMerge ? { idCardRegistry: registryMerge } : {}) });
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Failed to import Firestore snapshot.' });
    }
  });

  // Auth Endpoints with Brute-Force Shield
  app.post('/api/auth/login', (req, res) => {
    const clientIp = getClientIp(req);
    const rateCheck = checkLoginRateLimit(clientIp);

    if (!rateCheck.allowed) {
      dbService.logAudit({
        userId: 'system',
        userName: 'Security Sentinel',
        userRole: 'system',
        action: 'RATE_LIMIT_TRIGGERED',
        module: 'Authentication',
        category: 'suspicious',
        severity: 'danger',
        isSuspicious: true,
        threatLevel: 'HIGH',
        description: `Brute force protection triggered for IP ${clientIp}. Temporary login lock active.`,
        ipAddress: clientIp
      });
      return res.status(429).json({
        error: `Too many failed login attempts. Security lock active. Please retry in ${rateCheck.retryAfterSeconds} seconds.`
      });
    }

    let { username, password } = req.body;
    if (!username || typeof username !== 'string' || !username.trim()) {
      return res.status(401).json({ error: 'Username is required. Please enter valid credentials.' });
    }
    if (!password || typeof password !== 'string') {
      return res.status(401).json({ error: 'Password is required. Access denied.' });
    }

    const cleanUsername = username.trim();
    const cleanPassword = password.trim();

    const user = dbService.getUserByUsernameOrEmail(cleanUsername) || dbService.getUserById(cleanUsername);
    if (!user) {
      recordFailedLogin(clientIp);
      return res.status(401).json({ error: 'Invalid username or password. Access denied.' });
    }

    // Strict Password Verification
    const expectedPassword = user.password || (user.role === 'admin' ? 'MiRz@a4iF' : 'password123');
    if (cleanPassword !== expectedPassword) {
      recordFailedLogin(clientIp);
      dbService.logAudit({
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        action: 'FAILED_LOGIN_ATTEMPT',
        module: 'Authentication',
        category: 'suspicious',
        severity: 'warning',
        isSuspicious: true,
        threatLevel: 'MEDIUM',
        description: `Failed password attempt for user ${user.username} from ${clientIp}.`,
        ipAddress: clientIp
      });
      return res.status(401).json({ error: 'Invalid username or password. Access denied.' });
    }

    // Successful Login: Reset rate limit counter
    clearLoginRateLimit(clientIp);

    // Log audit
    dbService.logAudit({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'USER_LOGIN',
      module: 'Authentication',
      category: user.role as any,
      severity: 'info',
      threatLevel: 'LOW',
      description: `User ${user.name} logged in successfully as ${user.role}.`,
      ipAddress: clientIp
    });

    res.json({
      user: sanitizeUser(user),
      token: user.id,
      message: 'Login successful'
    });
  });

  app.get('/api/auth/me', (req, res) => {
    const user = getSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/auth/switch-demo', (req, res) => {
    const { role, username } = req.body;
    let targetUser;
    if (username) {
      targetUser = dbService.getUserByUsernameOrEmail(username);
    } else if (role) {
      const users = dbService.getUsers();
      targetUser = users.find(u => u.role === role);
    }

    if (!targetUser) {
      return res.status(404).json({ error: 'Demo user for role not found' });
    }

    res.json({
      user: sanitizeUser(targetUser),
      token: targetUser.id,
      message: `Switched to ${targetUser.name} (${targetUser.role})`
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    res.json({ message: 'Logged out successfully' });
  });

  // Stats
  app.get('/api/stats', (req, res) => {
    const stats = dbService.getDashboardStats();
    res.json(stats);
  });

  // Validate Principal Signature URL/data URI (strictly allows HTTPS/HTTP URLs or PNG/JPG/WebP base64 — no SVG/script)
  const sanitizePrincipalSignatureUrl = (raw: unknown): string | null => {
    const val = typeof raw === 'string' ? raw.trim() : '';
    if (!val) return '';
    if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=\s]+$/i.test(val)) {
      if (val.length > 1_500_000) return null;
      return val.replace(/\s+/g, '');
    }
    if (val.length <= 1000) {
      try {
        const parsed = new URL(val);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
          return parsed.toString();
        }
      } catch {
        return null;
      }
    }
    return null;
  };

  // Schools
  app.get('/api/schools', (req, res) => {
    res.json(dbService.getSchools());
  });

  app.post('/api/schools', requireAdmin, (req, res) => {
    const user = (req as any).user;
    const payload = { ...req.body };
    if (payload.principalSignature !== undefined) {
      const sanitizedSig = sanitizePrincipalSignatureUrl(payload.principalSignature);
      if (sanitizedSig === null) {
        return res.status(400).json({ error: 'Invalid signature image format. Please upload a PNG, JPG, or WebP image.' });
      }
      payload.principalSignature = sanitizedSig;
    }
    const school = dbService.saveSchool(payload);
    dbService.logAudit({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: req.body.id ? 'UPDATE_SCHOOL' : 'CREATE_SCHOOL',
      module: 'School Management',
      category: 'admin',
      recordId: school.id,
      description: `Saved school details for ${school.name}`,
      ipAddress: req.ip || '127.0.0.1'
    });
    res.json(school);
  });

  // Academic Sessions
  app.get('/api/academic-sessions', (req, res) => {
    const schoolId = req.query.schoolId as string;
    res.json(dbService.getAcademicSessions(schoolId));
  });

  app.post('/api/academic-sessions', requirePrincipalOrAdmin, (req, res) => {
    const user = (req as any).user;
    const session = dbService.saveAcademicSession(req.body);
    dbService.logAudit({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: req.body.id ? 'UPDATE_ACADEMIC_SESSION' : 'CREATE_ACADEMIC_SESSION',
      module: 'Academic Sessions',
      category: 'admin',
      recordId: session.id,
      description: `Saved academic session "${session.name}"`,
      ipAddress: req.ip || '127.0.0.1'
    });
    res.json(session);
  });

  app.put('/api/academic-sessions/:id', requirePrincipalOrAdmin, (req, res) => {
    const user = (req as any).user;
    const session = dbService.saveAcademicSession({ ...req.body, id: req.params.id });
    dbService.logAudit({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'UPDATE_ACADEMIC_SESSION',
      module: 'Academic Sessions',
      category: 'admin',
      recordId: session.id,
      description: `Updated academic session "${session.name}"`,
      ipAddress: req.ip || '127.0.0.1'
    });
    res.json(session);
  });

  app.delete('/api/academic-sessions/:id', requireAdmin, (req, res) => {
    const user = (req as any).user;
    const success = dbService.deleteAcademicSession(req.params.id);
    if (success) {
      dbService.logAudit({
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        action: 'DELETE_ACADEMIC_SESSION',
        module: 'Academic Sessions',
        category: 'admin',
        severity: 'warning',
        recordId: req.params.id,
        description: `Deleted academic session with ID ${req.params.id}`,
        ipAddress: req.ip || '127.0.0.1'
      });
    }
    res.json({ success });
  });

  app.post('/api/academic-sessions/:id/set-current', requirePrincipalOrAdmin, (req, res) => {
    const user = (req as any).user;
    const schoolId = req.body?.schoolId || 'sch-01';
    const session = dbService.setActiveAcademicSession(req.params.id, schoolId);
    if (!session) return res.status(404).json({ error: 'Session not found' });
    dbService.logAudit({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'SWITCH_ACTIVE_SESSION',
      module: 'Academic Sessions',
      category: 'admin',
      recordId: session.id,
      description: `Set "${session.name}" as the active academic term for school.`,
      ipAddress: req.ip || '127.0.0.1'
    });
    res.json(session);
  });

  // Students (Role-scoped: students can only read their own profile)
  app.get('/api/students', requireAuth, (req, res) => {
    const user = (req as any).user;
    const { classId, sectionId, status, search, academicSessionId } = req.query;
    let students = dbService.getStudents({
      classId: classId as string,
      sectionId: sectionId as string,
      status: status as string,
      search: search as string,
      academicSessionId: academicSessionId as string
    });
    if (user.role === 'student') {
      students = students.filter(s => isOwnStudentRecord(user, s.id));
    }
    res.json(students);
  });

  app.get('/api/students/:id', requireAuth, (req, res) => {
    const user = (req as any).user;
    if (user.role === 'student' && !isOwnStudentRecord(user, req.params.id)) {
      return res.status(403).json({ error: 'Access Denied: You can only view your own student profile.' });
    }
    const student = dbService.getStudentById(req.params.id);
    if (!student) return res.status(404).json({ error: 'Student not found' });
    res.json(student);
  });

  app.post('/api/students', requireStaffOrAdmin, (req, res) => {
    const user = (req as any).user;
    try {
      const student = dbService.saveStudent(req.body);
      dbService.logAudit({
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        action: req.body.id ? 'UPDATE_STUDENT' : 'CREATE_STUDENT',
        module: 'Student Management',
        recordId: student.id,
        description: `Saved student record for ${student.firstName} ${student.lastName} (${student.studentCode})`,
        ipAddress: req.ip || '127.0.0.1'
      });
      res.json(student);
    } catch (err: any) {
      res.status(err?.statusCode || 400).json({ error: err?.message || 'Unable to save student record.' });
    }
  });

  app.put('/api/students/:id', requireStaffOrAdmin, (req, res) => {
    const user = (req as any).user;
    try {
      const student = dbService.saveStudent({ ...req.body, id: req.params.id });
      dbService.logAudit({
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        action: 'UPDATE_STUDENT',
        module: 'Student Management',
        recordId: student.id,
        description: `Updated student record for ${student.firstName} ${student.lastName}`,
        ipAddress: req.ip || '127.0.0.1'
      });
      res.json(student);
    } catch (err: any) {
      res.status(err?.statusCode || 400).json({ error: err?.message || 'Unable to update student record.' });
    }
  });

  app.delete('/api/students/:id', requirePrincipalOrAdmin, (req, res) => {
    const user = (req as any).user || getSessionUser(req);
    const success = dbService.deleteStudent(req.params.id);
    if (success) {
      dbService.logAudit({
        userId: user?.id || 'usr-02',
        userName: user?.name || 'Admin',
        userRole: user?.role || 'admin',
        action: 'DELETE_STUDENT',
        module: 'Student Management',
        recordId: req.params.id,
        description: `Deleted student record ID ${req.params.id}`,
        ipAddress: req.ip || '127.0.0.1'
      });
      res.json({ success: true });
    } else {
      res.status(404).json({ error: 'Student not found' });
    }
  });

  // Student Promotion / Progression Engine
  app.post('/api/students/promote', requirePrincipalOrAdmin, (req, res) => {
    const user = (req as any).user || getSessionUser(req);
    try {
      const result = dbService.promoteStudents({
        ...req.body,
        performedByUserId: user?.id || 'usr-03'
      });
      res.json(result);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Teachers
  app.get('/api/teachers', (req, res) => {
    const { department, status, search } = req.query;
    res.json(dbService.getTeachers({
      department: department as string,
      status: status as string,
      search: search as string
    }));
  });

  app.get('/api/teachers/:id', (req, res) => {
    const teacher = dbService.getTeacherById(req.params.id);
    if (!teacher) return res.status(404).json({ error: 'Teacher not found' });
    res.json(teacher);
  });

  app.post('/api/teachers', requirePrincipalOrAdmin, (req, res) => {
    const user = (req as any).user || getSessionUser(req);
    const teacher = dbService.saveTeacher(req.body);
    dbService.logAudit({
      userId: user?.id || 'usr-02',
      userName: user?.name || 'Admin',
      userRole: user?.role || 'admin',
      action: req.body.id ? 'UPDATE_TEACHER' : 'CREATE_TEACHER',
      module: 'Teacher Management',
      recordId: teacher.id,
      description: `Saved teacher profile for ${teacher.fullName} (${teacher.teacherCode})`,
      ipAddress: req.ip || '127.0.0.1'
    });
    res.json(teacher);
  });

  app.put('/api/teachers/:id', requirePrincipalOrAdmin, (req, res) => {
    const user = (req as any).user || getSessionUser(req);
    const teacher = dbService.saveTeacher({ ...req.body, id: req.params.id });
    dbService.logAudit({
      userId: user?.id || 'usr-02',
      userName: user?.name || 'Admin',
      userRole: user?.role || 'admin',
      action: 'UPDATE_TEACHER',
      module: 'Teacher Management',
      recordId: teacher.id,
      description: `Updated teacher profile for ${teacher.fullName}`,
      ipAddress: req.ip || '127.0.0.1'
    });
    res.json(teacher);
  });

  // Staff (Restricted: admin, principal, staff)
  app.get('/api/staff', requireRole('admin', 'principal', 'staff'), (req, res) => {
    const { department, status, search } = req.query;
    res.json(dbService.getStaff({
      department: department as string,
      status: status as string,
      search: search as string
    }));
  });

  app.post('/api/staff', requirePrincipalOrAdmin, (req, res) => {
    const user = (req as any).user;
    const member = dbService.saveStaff(req.body);
    dbService.logAudit({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: req.body.id ? 'UPDATE_STAFF' : 'CREATE_STAFF',
      module: 'Staff Management',
      recordId: member.id,
      description: `Saved staff profile for ${member.fullName} (${member.department})`,
      ipAddress: req.ip || '127.0.0.1'
    });
    res.json(member);
  });

  // Classes, Sections, Subjects
  app.get('/api/classes', (req, res) => {
    res.json(dbService.getClasses());
  });

  app.post('/api/classes', requirePrincipalOrAdmin, (req, res) => {
    try {
      res.json(dbService.saveClass(req.body));
    } catch (err: any) {
      res.status(err?.statusCode || 400).json({ error: err?.message || 'Unable to save class.' });
    }
  });

  app.get('/api/sections', (req, res) => {
    const classId = req.query.classId as string;
    res.json(dbService.getSections(classId));
  });

  app.post('/api/sections', requirePrincipalOrAdmin, (req, res) => {
    try {
      res.json(dbService.saveSection(req.body));
    } catch (err: any) {
      res.status(err?.statusCode || 400).json({ error: err?.message || 'Unable to save section.' });
    }
  });

  app.get('/api/subjects', (req, res) => {
    const classId = req.query.classId as string;
    res.json(dbService.getSubjects(classId));
  });

  app.post('/api/subjects', requirePrincipalOrAdmin, (req, res) => {
    res.json(dbService.saveSubject(req.body));
  });

  // Admissions (Reading restricted to Admin, Principal, Staff; submitting inquiry remains open for public applicants)
  app.get('/api/admissions', requireRole('admin', 'principal', 'staff'), (req, res) => {
    const status = req.query.status as string;
    res.json(dbService.getAdmissions(status));
  });

  app.post('/api/admissions', (req, res) => {
    const admission = dbService.saveAdmission(req.body);
    dbService.createNotification({
      userId: 'usr-03', // Principal
      title: 'New Admission Application Received',
      message: `Applicant ${admission.studentName} has submitted application #${admission.applicationNumber}.`,
      type: 'admission',
      isRead: false,
      linkModule: 'admissions'
    });
    res.json(admission);
  });

  app.put('/api/admissions/:id', requireStaffOrAdmin, (req, res) => {
    const admission = dbService.saveAdmission({ ...req.body, id: req.params.id });
    res.json(admission);
  });

  app.post('/api/admissions/:id/approve-enroll', requirePrincipalOrAdmin, (req, res) => {
    const user = (req as any).user || getSessionUser(req);
    const { assignedClassId, assignedSectionId, assignedRollNumber } = req.body;
    try {
      const result = dbService.approveAdmissionAndCreateStudent(
        req.params.id,
        assignedClassId,
        assignedSectionId,
        assignedRollNumber,
        user?.id
      );
      res.json(result);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Attendance (Role-scoped: students can only view their own attendance)
  app.get('/api/attendance', requireAuth, (req, res) => {
    const user = (req as any).user;
    const { date, classId, sectionId, studentId } = req.query;
    let records = dbService.getAttendance({
      date: date as string,
      classId: classId as string,
      sectionId: sectionId as string,
      studentId: studentId as string
    });
    if (user.role === 'student') {
      records = records.filter(a => isOwnStudentRecord(user, a.studentId));
    }
    res.json(records);
  });

  app.post('/api/attendance/batch', requireTeacherOrAdmin, (req, res) => {
    const user = (req as any).user;
    const { records } = req.body;
    if (!Array.isArray(records)) {
      return res.status(400).json({ error: 'Records must be an array' });
    }
    const saved = dbService.markBatchAttendance(records, user.id);
    res.json({ success: true, count: saved.length, records: saved });
  });

  // Teacher Attendance (Restricted to staff/teachers/principal/admin)
  app.get('/api/teacher-attendance', requireStaffOrAdmin, (req, res) => {
    const date = req.query.date as string;
    res.json(dbService.getTeacherAttendance(date));
  });

  app.post('/api/teacher-attendance/batch', requirePrincipalOrAdmin, (req, res) => {
    const user = (req as any).user || getSessionUser(req);
    const { records } = req.body;
    const saved = dbService.markTeacherAttendance(records, user?.id || 'usr-02');
    res.json({ success: true, count: saved.length, records: saved });
  });

  // Examinations & Marks
  app.get('/api/examinations', (req, res) => {
    res.json(dbService.getExaminations());
  });

  app.post('/api/examinations', requirePrincipalOrAdmin, (req, res) => {
    const user = (req as any).user || getSessionUser(req);
    const exam = dbService.saveExamination(req.body);
    dbService.logAudit({
      userId: user?.id || 'usr-01',
      userName: user?.name || 'Administrator',
      userRole: user?.role || 'admin',
      action: 'SAVE_EXAMINATION',
      module: 'Examinations',
      recordId: exam.id,
      description: `Created/Updated examination '${exam.name}' (${exam.type})`,
      ipAddress: req.ip || '127.0.0.1'
    });
    res.json(exam);
  });

  app.delete('/api/examinations/:id', requirePrincipalOrAdmin, (req, res) => {
    const user = (req as any).user || getSessionUser(req);
    const success = dbService.deleteExamination(req.params.id);
    if (success) {
      dbService.logAudit({
        userId: user?.id || 'usr-01',
        userName: user?.name || 'Administrator',
        userRole: user?.role || 'admin',
        action: 'DELETE_EXAMINATION',
        module: 'Examinations',
        recordId: req.params.id,
        description: `Deleted examination ID: ${req.params.id}`,
        ipAddress: req.ip || '127.0.0.1'
      });
    }
    res.json({ success });
  });

  app.get('/api/exam-schedules', (req, res) => {
    const { examId, classId } = req.query;
    res.json(dbService.getExamSchedules(examId as string, classId as string));
  });

  app.post('/api/exam-schedules', requireTeacherOrAdmin, (req, res) => {
    const schedule = dbService.saveExamSchedule(req.body);
    res.json(schedule);
  });

  app.delete('/api/exam-schedules/:id', requireTeacherOrAdmin, (req, res) => {
    const success = dbService.deleteExamSchedule(req.params.id);
    res.json({ success });
  });

  app.get('/api/exam-marks', requireAuth, (req, res) => {
    const user = (req as any).user;
    const { examId, classId, sectionId, subjectId, studentId } = req.query;
    let marks = dbService.getExamMarks({
      examId: examId as string,
      classId: classId as string,
      sectionId: sectionId as string,
      subjectId: subjectId as string,
      studentId: studentId as string
    });
    if (user.role === 'student') {
      marks = marks.filter(m => isOwnStudentRecord(user, m.studentId));
    }
    res.json(marks);
  });

  app.post('/api/exam-marks', requireTeacherOrAdmin, (req, res) => {
    const user = (req as any).user;
    try {
      const mark = dbService.saveExamMark(req.body);
      dbService.logAudit({
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        action: 'SAVE_EXAM_MARK',
        module: 'Examinations',
        recordId: mark.id,
        description: `Uploaded marks for student ID ${mark.studentId} in subject ${mark.subjectId}: ${mark.obtainedMarks}/${mark.totalMarks} (${mark.grade})`,
        ipAddress: req.ip || '127.0.0.1'
      });
      res.json(mark);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Invalid exam marks payload.' });
    }
  });

  app.get('/api/student-progress', requireAuth, (req, res) => {
    const user = (req as any).user;
    const { studentId, subjectId } = req.query;
    let entries = dbService.getStudentProgress(studentId as string, subjectId as string);
    if (user.role === 'student') {
      entries = entries.filter(p => isOwnStudentRecord(user, p.studentId));
    }
    res.json(entries);
  });

  app.post('/api/student-progress', requireTeacherOrAdmin, (req, res) => {
    const entry = dbService.saveStudentProgress(req.body);
    res.json(entry);
  });

  // Fees & Vouchers
  app.get('/api/fee-structures', (req, res) => {
    const classId = req.query.classId as string;
    res.json(dbService.getFeeStructures(classId));
  });

  app.post('/api/fee-structures', requirePrincipalOrAdmin, (req, res) => {
    try {
      const struct = dbService.saveFeeStructure(req.body);
      res.json(struct);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.delete('/api/fee-structures/:id', requirePrincipalOrAdmin, (req, res) => {
    const success = dbService.deleteFeeStructure(req.params.id);
    res.json({ success });
  });

  app.get('/api/fee-vouchers', requireAuth, (req, res) => {
    const user = (req as any).user;
    const { studentId, classId, status, billingMonth } = req.query;
    let vouchers = dbService.getFeeVouchers({
      studentId: studentId as string,
      classId: classId as string,
      status: status as string,
      billingMonth: billingMonth as string
    });
    if (user.role === 'student') {
      vouchers = vouchers.filter(v => isOwnStudentRecord(user, v.studentId));
    }
    res.json(vouchers);
  });

  app.get('/api/fee-vouchers/:id', requireAuth, (req, res) => {
    const user = (req as any).user;
    const voucher = dbService.getFeeVoucherById(req.params.id);
    if (!voucher) return res.status(404).json({ error: 'Fee voucher not found' });
    if (user.role === 'student' && !isOwnStudentRecord(user, voucher.studentId)) {
      return res.status(403).json({ error: 'Access Denied: You can only view your own fee vouchers.' });
    }
    res.json(voucher);
  });

  app.post('/api/fee-vouchers', requireStaffOrAdmin, (req, res) => {
    try {
      const voucher = dbService.saveCustomFeeVoucher(req.body);
      res.json(voucher);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.post('/api/fee-vouchers/generate', requireStaffOrAdmin, (req, res) => {
    const { studentId, billingMonth } = req.body;
    try {
      const voucher = dbService.generateFeeVoucherForStudent(studentId, billingMonth);
      res.json(voucher);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.post('/api/fee-vouchers/batch-generate', requireStaffOrAdmin, (req, res) => {
    const { mode, classId, sectionId, studentId, billingMonth, dueDate } = req.body;
    try {
      let students: any[] = [];
      
      if (mode === 'monthly' || (!classId && !studentId)) {
        students = dbService.getStudents();
      } else if (mode === 'individual' || studentId) {
        const std = dbService.getStudentById(studentId);
        if (std) students = [std];
      } else {
        students = dbService.getStudents({ classId });
        if (sectionId && sectionId !== 'all') {
          students = students.filter(s => s.sectionId === sectionId);
        }
      }

      const generated: any[] = [];
      for (const std of students) {
        try {
          const vch = dbService.generateFeeVoucherForStudent(std.id, billingMonth || 'August 2026');
          if (dueDate) vch.dueDate = dueDate;
          generated.push(vch);
        } catch (err) {
          // ignore error for single student
        }
      }
      res.json({ success: true, generatedCount: generated.length, vouchers: generated });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.post('/api/fee-vouchers/:id/payments', requireStaffOrAdmin, (req, res) => {
    const user = (req as any).user || getSessionUser(req);
    try {
      const voucher = dbService.recordFeePayment(req.params.id, {
        ...req.body,
        receivedByUserName: user?.name || 'Accounts Staff'
      });
      res.json(voucher);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Periods
  app.get('/api/periods', (req, res) => {
    res.json(dbService.getPeriods());
  });

  app.post('/api/periods', requirePrincipalOrAdmin, (req, res) => {
    res.json(dbService.savePeriod(req.body));
  });

  app.delete('/api/periods/:id', requirePrincipalOrAdmin, (req, res) => {
    const success = dbService.deletePeriod(req.params.id);
    res.json({ success });
  });

  // Timetables
  app.get('/api/timetables', (req, res) => {
    const { classId, sectionId } = req.query;
    res.json(dbService.getTimetables(classId as string, sectionId as string));
  });

  app.post('/api/timetables', requirePrincipalOrAdmin, (req, res) => {
    res.json(dbService.saveTimetableDay(req.body));
  });

  // Announcements
  app.get('/api/announcements', (req, res) => {
    const { role, classId } = req.query;
    res.json(dbService.getAnnouncements(role as string, classId as string));
  });

  app.post('/api/announcements', requireStaffOrAdmin, (req, res) => {
    const user = (req as any).user || getSessionUser(req);
    const anc = dbService.saveAnnouncement({
      ...req.body,
      authorName: user?.name || 'Administrator',
      authorRole: user?.role || 'Admin'
    });
    res.json(anc);
  });

  // Notifications (Auth required & scoped to current user unless admin)
  app.get('/api/notifications', requireAuth, (req, res) => {
    const user = (req as any).user;
    const requestedId = req.query.userId as string;
    const targetUserId = user.role === 'admin' && requestedId ? requestedId : user.id;
    res.json(dbService.getNotifications(targetUserId));
  });

  app.put('/api/notifications/:id/read', requireAuth, (req, res) => {
    const success = dbService.markNotificationAsRead(req.params.id);
    res.json({ success });
  });

  app.post('/api/notifications/read-all', requireAuth, (req, res) => {
    const user = (req as any).user;
    const targetUserId = user.role === 'admin' && req.body?.userId ? req.body.userId : user.id;
    dbService.markAllNotificationsAsRead(targetUserId);
    res.json({ success: true });
  });

  // Audit Logs (Restricted: Principal & Admin read only; Authenticated write)
  app.get('/api/audit-logs', requirePrincipalOrAdmin, (req, res) => {
    const { module, search, category, severity, isSuspicious } = req.query;
    res.json(dbService.getAuditLogs({
      module: module as string,
      search: search as string,
      category: category as string,
      severity: severity as string,
      isSuspicious: isSuspicious !== undefined ? isSuspicious === 'true' : undefined
    }));
  });

  app.post('/api/audit-logs', requireAuth, (req, res) => {
    const user = (req as any).user || getSessionUser(req);
    const log = dbService.logAudit({
      userId: req.body.userId || user?.id || 'usr-02',
      userName: req.body.userName || user?.name || 'Administrator',
      userRole: req.body.userRole || user?.role || 'admin',
      action: req.body.action || 'CUSTOM_AUDIT_ACTION',
      module: req.body.module || 'System',
      category: req.body.category || 'admin',
      description: req.body.description || 'Custom audit entry recorded.',
      details: req.body.details,
      ipAddress: req.ip || req.body.ipAddress || '127.0.0.1',
      severity: req.body.severity || 'info',
      isSuspicious: req.body.isSuspicious ?? false,
      threatLevel: req.body.threatLevel || 'LOW',
      device: req.body.device || req.headers['user-agent'] || 'Web Browser',
      location: req.body.location || 'Campus Network',
      status: req.body.status || 'success'
    });
    res.json(log);
  });

  // Documents
  app.get('/api/documents', (req, res) => {
    const { category, userRole } = req.query;
    res.json(dbService.getDocuments(category as string, userRole as string));
  });

  app.post('/api/documents', requireStaffOrAdmin, (req, res) => {
    const user = (req as any).user || getSessionUser(req);
    const doc = dbService.saveDocument({
      ...req.body,
      uploadedBy: user?.name || 'Administrator'
    });
    res.json(doc);
  });

  // =========================================================================
  // SECURE SCHOOL ID CARDS & SCANNABLE QR VERIFICATION ENGINE
  // =========================================================================
  const OFFICIAL_VERIFY_ORIGIN = 'https://www.supremepublicschool.online';

  const idCardSigningSecret = crypto
    .createHash('sha256')
    .update(
      process.env.ID_CARD_SECRET ||
      process.env.SESSION_SECRET ||
      process.env.GEMINI_API_KEY ||
      'sps-erp-id-card-signing-key-v1'
    )
    .digest();

  // Persistent ID Card Security Registry (revoked lost cards, issued versions, scan audit log)
  interface RevokedEntry {
    reason: string;
    revokedAt: string;
    revokedBy: string;
  }
  interface CardScanEntry {
    id: string;
    cardKey: string;
    cardCode: string;
    fullName: string;
    roleLabel: string;
    version: number;
    outcome: 'VERIFIED' | 'REVOKED' | 'SUPERSEDED' | 'INACTIVE' | 'INVALID';
    scannedAt: string;
  }
  interface IdCardRegistry {
    versions: Record<string, number>;
    revoked: Record<string, RevokedEntry>;
    scanLog: CardScanEntry[];
  }

  const isEphemeralServerless = Boolean(options.isServerless || process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  const ID_CARD_REGISTRY_PATH = isEphemeralServerless
    ? path.join('/tmp', 'id-card-registry.json')
    : path.join(process.cwd(), 'server', 'id-card-registry.json');
  const loadCardRegistry = (): IdCardRegistry => {
    try {
      if (fs.existsSync(ID_CARD_REGISTRY_PATH)) {
        const parsed = JSON.parse(fs.readFileSync(ID_CARD_REGISTRY_PATH, 'utf-8'));
        return {
          versions: parsed?.versions && typeof parsed.versions === 'object' ? parsed.versions : {},
          revoked: parsed?.revoked && typeof parsed.revoked === 'object' ? parsed.revoked : {},
          scanLog: Array.isArray(parsed?.scanLog) ? parsed.scanLog.slice(0, 200) : []
        };
      }
    } catch {
      // Fallback to clean empty registry if file cannot be read
    }
    return { versions: {}, revoked: {}, scanLog: [] };
  };

  let idCardRegistry: IdCardRegistry = loadCardRegistry();

  const saveCardRegistry = () => {
    try {
      const dir = path.dirname(ID_CARD_REGISTRY_PATH);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      const tmpPath = `${ID_CARD_REGISTRY_PATH}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(idCardRegistry, null, 2), 'utf-8');
      fs.renameSync(tmpPath, ID_CARD_REGISTRY_PATH);
    } catch (err) {
      console.warn('Could not persist id-card-registry.json:', err);
    }
  };

  const getCardVersion = (cardKey: string): number => {
    const v = idCardRegistry.versions[cardKey];
    return typeof v === 'number' && v >= 1 ? Math.floor(v) : 1;
  };

  const CARD_KEY_REGEX = /^(student|teacher|staff|principal):[a-zA-Z0-9_\-]+$/;
  const VALID_SCAN_OUTCOMES = new Set<CardScanEntry['outcome']>(['VERIFIED', 'REVOKED', 'SUPERSEDED', 'INACTIVE', 'INVALID']);
  const sanitizeRegistryDocId = (cardKey: string): string =>
    cardKey.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);

  const buildIdCardRegistryEntryDoc = (cardKey: string) => {
    const version = getCardVersion(cardKey);
    const revoked = idCardRegistry.revoked[cardKey];
    return {
      id: sanitizeRegistryDocId(cardKey),
      cardKey,
      cardVersion: version,
      isRevoked: Boolean(revoked),
      revokedReason: revoked ? String(revoked.reason || '').slice(0, 300) : '',
      revokedAt: revoked ? String(revoked.revokedAt || '') : '',
      revokedBy: revoked ? String(revoked.revokedBy || '').slice(0, 150) : '',
      updatedAt: revoked?.revokedAt || new Date().toISOString()
    };
  };

  const sanitizePublicPhotoUrl = (raw?: string): string => {
    const val = String(raw || '').trim();
    if (!val) return '';
    if (val.length > 980) return val.startsWith('data:') ? '' : val.slice(0, 980);
    return val;
  };

  const resolveCardPublicPayload = (cardKey: string) => {
    const [rawType, rawId] = cardKey.split(':');
    const school = dbService.getSchools()[0] || null;
    const sessions = dbService.getAcademicSessions();
    const activeSession = sessions.find((s) => s.isCurrent) || sessions[0] || null;
    const classes = dbService.getClasses();
    const sections = dbService.getSections();
    const classMap = new Map(classes.map((c) => [c.id, c.name]));
    const sectionMap = new Map(sections.map((s) => [s.id, s.name]));
    const sessionMap = new Map(sessions.map((s) => [s.id, s.name]));

    const schoolMeta = {
      schoolName: String(school?.name || 'Supreme Public School').slice(0, 200),
      schoolLogo: sanitizePublicPhotoUrl(school?.logo || '/logo.jpg'),
      schoolWebsite: OFFICIAL_VERIFY_ORIGIN,
      schoolContact: String(school?.contactNumber || '').slice(0, 64)
    };

    if (rawType === 'student') {
      const stu = dbService.getStudentById(rawId);
      if (!stu) return null;
      const status = stu.status || 'active';
      return {
        ...schoolMeta,
        cardKey,
        cardType: 'student' as const,
        cardCode: String(stu.studentCode || stu.registrationNumber || stu.id.toUpperCase()).slice(0, 80),
        fullName: String((stu.fullName || `${stu.firstName || ''} ${stu.lastName || ''}`).trim() || 'Student').slice(0, 150),
        fatherName: String(stu.fatherName || '').slice(0, 150),
        photo: sanitizePublicPhotoUrl(stu.profilePicture),
        roleLabel: 'Student',
        batchName: String(sessionMap.get(stu.academicSessionId) || activeSession?.name || '2025–2026').slice(0, 80),
        className: String(classMap.get(stu.classId) || stu.classId || '').slice(0, 100),
        sectionName: String(sectionMap.get(stu.sectionId) || '').slice(0, 80),
        rollNumber: String(stu.rollNumber || '-').slice(0, 64),
        department: '',
        designation: '',
        status: String(status).slice(0, 40),
        isActive: status === 'active'
      };
    }

    if (rawType === 'teacher') {
      const tch = dbService.getTeacherById(rawId);
      if (!tch) return null;
      const status = tch.employmentStatus || 'active';
      const isPrincipal = /principal/i.test(tch.designation || '');
      return {
        ...schoolMeta,
        cardKey,
        cardType: (isPrincipal ? 'principal' : 'teacher') as 'principal' | 'teacher',
        cardCode: String(tch.teacherCode || tch.id.toUpperCase()).slice(0, 80),
        fullName: String(tch.fullName || 'Teacher').slice(0, 150),
        fatherName: '',
        photo: sanitizePublicPhotoUrl(tch.profilePicture),
        roleLabel: String(tch.designation || (isPrincipal ? 'Principal' : 'Faculty Member')).slice(0, 120),
        batchName: String(activeSession?.name || '2025–2026').slice(0, 80),
        className: '',
        sectionName: '',
        rollNumber: '',
        department: String(tch.department || 'Academics').slice(0, 120),
        designation: String(tch.designation || 'Teacher').slice(0, 120),
        status: String(status).slice(0, 40),
        isActive: status === 'active'
      };
    }

    if (rawType === 'staff') {
      const st = dbService.getStaff().find((x) => x.id === rawId);
      if (!st) return null;
      const status = st.employmentStatus || 'active';
      return {
        ...schoolMeta,
        cardKey,
        cardType: 'staff' as const,
        cardCode: String(st.staffCode || st.id.toUpperCase()).slice(0, 80),
        fullName: String(st.fullName || 'Staff Member').slice(0, 150),
        fatherName: '',
        photo: sanitizePublicPhotoUrl(st.profilePicture),
        roleLabel: String(st.designation || st.department || 'Support Staff').slice(0, 120),
        batchName: String(activeSession?.name || '2025–2026').slice(0, 80),
        className: '',
        sectionName: '',
        rollNumber: '',
        department: String(st.department || 'Administration').slice(0, 120),
        designation: String(st.designation || 'Staff').slice(0, 120),
        status: String(status).slice(0, 40),
        isActive: status === 'active'
      };
    }

    if (rawType === 'principal' && school && (school.id === rawId || rawId === 'main')) {
      return {
        ...schoolMeta,
        cardKey,
        cardType: 'principal' as const,
        cardCode: 'SPS-PR-001',
        fullName: String(school.principalName || 'School Principal').slice(0, 150),
        fatherName: '',
        photo: sanitizePublicPhotoUrl(school.principalPhoto || school.principalImage),
        roleLabel: 'Principal',
        batchName: String(activeSession?.name || '2025–2026').slice(0, 80),
        className: '',
        sectionName: '',
        rollNumber: '',
        department: 'School Leadership',
        designation: 'Principal',
        status: 'active',
        isActive: true
      };
    }

    return null;
  };

  const buildPublicVerificationSnapshot = (cardKey: string, versionOverride?: number) => {
    const payload = resolveCardPublicPayload(cardKey);
    if (!payload) return null;
    const currentVersion = getCardVersion(cardKey);
    const cardVersion = Math.max(1, Math.min(1000, Math.floor(versionOverride ?? currentVersion)));
    const revoked = idCardRegistry.revoked[cardKey];
    const isRevoked = Boolean(revoked);
    const isSuperseded = !isRevoked && cardVersion < currentVersion;
    const isActive = payload.isActive && !isRevoked && !isSuperseded;
    const sig = signIdCardKey(cardKey, cardVersion).toLowerCase();

    return {
      id: sig,
      cardKey: payload.cardKey,
      cardType: payload.cardType,
      cardCode: payload.cardCode,
      fullName: payload.fullName,
      fatherName: payload.fatherName,
      photo: payload.photo,
      roleLabel: payload.roleLabel,
      batchName: payload.batchName,
      className: payload.className,
      sectionName: payload.sectionName,
      rollNumber: payload.rollNumber,
      department: payload.department,
      designation: payload.designation,
      schoolName: payload.schoolName,
      schoolLogo: payload.schoolLogo,
      schoolWebsite: payload.schoolWebsite,
      schoolContact: payload.schoolContact,
      cardVersion,
      currentVersion,
      status: payload.status,
      isActive,
      isRevoked,
      isSuperseded,
      revokedReason: revoked ? String(revoked.reason || '').slice(0, 300) : '',
      revokedAt: revoked ? String(revoked.revokedAt || '') : '',
      updatedAt: new Date().toISOString()
    };
  };

  const exportPublicVerificationSnapshots = () => {
    const snapshots: Record<string, any>[] = [];
    const cardKeys = new Set<string>();
    const school = dbService.getSchools()[0] || null;

    dbService.getStudents().forEach((s) => cardKeys.add(`student:${s.id}`));
    dbService.getTeachers().forEach((t) => cardKeys.add(`teacher:${t.id}`));
    dbService.getStaff().forEach((st) => cardKeys.add(`staff:${st.id}`));
    if (school) {
      const hasPrincipalTeacher = dbService.getTeachers().some((t) => /principal/i.test(t.designation || ''));
      if (!hasPrincipalTeacher) cardKeys.add(`principal:${school.id || 'main'}`);
    }

    for (const cardKey of cardKeys) {
      if (!CARD_KEY_REGEX.test(cardKey)) continue;
      const currentVersion = getCardVersion(cardKey);
      const startVersion = Math.max(1, currentVersion - 3);
      for (let v = startVersion; v <= currentVersion; v++) {
        const snap = buildPublicVerificationSnapshot(cardKey, v);
        if (snap) snapshots.push(snap);
      }
    }
    return snapshots;
  };

  const exportIdCardRegistryDocs = () => {
    const keys = new Set<string>([
      ...Object.keys(idCardRegistry.versions || {}),
      ...Object.keys(idCardRegistry.revoked || {})
    ]);
    const registry = Array.from(keys)
      .filter((k) => CARD_KEY_REGEX.test(k))
      .map((k) => buildIdCardRegistryEntryDoc(k));
    const scans = (idCardRegistry.scanLog || []).slice(0, 200).map((s) => ({
      id: String(s.id).replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128),
      cardKey: s.cardKey,
      cardCode: String(s.cardCode || '').slice(0, 80),
      fullName: String(s.fullName || '').slice(0, 150),
      roleLabel: String(s.roleLabel || '').slice(0, 120),
      version: Math.max(1, Math.floor(Number(s.version) || 1)),
      outcome: VALID_SCAN_OUTCOMES.has(s.outcome) ? s.outcome : 'INVALID',
      scannedAt: String(s.scannedAt || new Date().toISOString()).slice(0, 64)
    }));
    const publicVerifications = exportPublicVerificationSnapshots();
    return { registry, scans, publicVerifications };
  };

  const mergeIdCardRegistryFromCloud = (cloudRegistry?: unknown, cloudScans?: unknown) => {
    let changed = false;

    if (Array.isArray(cloudRegistry)) {
      for (const item of cloudRegistry) {
        if (!item || typeof item !== 'object') continue;
        const raw = item as Record<string, any>;
        const cardKey = String(raw.cardKey || '').trim();
        if (!CARD_KEY_REGEX.test(cardKey)) continue;

        const cloudVersionRaw = Number(raw.cardVersion);
        const cloudVersion = Number.isFinite(cloudVersionRaw) && cloudVersionRaw >= 1 && cloudVersionRaw <= 1000
          ? Math.floor(cloudVersionRaw)
          : 1;
        const cloudRevoked = Boolean(raw.isRevoked);
        const localVersion = getCardVersion(cardKey);
        const localRevoked = idCardRegistry.revoked[cardKey];

        if (cloudVersion > localVersion) {
          idCardRegistry.versions[cardKey] = cloudVersion;
          if (cloudRevoked) {
            idCardRegistry.revoked[cardKey] = {
              reason: String(raw.revokedReason || 'Revoked (synced from cloud)').slice(0, 300),
              revokedAt: String(raw.revokedAt || new Date().toISOString()).slice(0, 64),
              revokedBy: String(raw.revokedBy || 'Admin').slice(0, 150)
            };
          } else {
            delete idCardRegistry.revoked[cardKey];
          }
          changed = true;
        } else if (cloudVersion === localVersion) {
          if (cloudVersion > 1 && !idCardRegistry.versions[cardKey]) {
            idCardRegistry.versions[cardKey] = cloudVersion;
            changed = true;
          }
          // Fail-closed security merge at equal version: keep revocation if either side revoked it
          if (cloudRevoked && !localRevoked) {
            idCardRegistry.revoked[cardKey] = {
              reason: String(raw.revokedReason || 'Revoked (synced from cloud)').slice(0, 300),
              revokedAt: String(raw.revokedAt || new Date().toISOString()).slice(0, 64),
              revokedBy: String(raw.revokedBy || 'Admin').slice(0, 150)
            };
            changed = true;
          } else if (cloudRevoked && localRevoked) {
            const cloudTs = String(raw.revokedAt || '');
            if (cloudTs && cloudTs > String(localRevoked.revokedAt || '')) {
              idCardRegistry.revoked[cardKey] = {
                reason: String(raw.revokedReason || localRevoked.reason).slice(0, 300),
                revokedAt: cloudTs.slice(0, 64),
                revokedBy: String(raw.revokedBy || localRevoked.revokedBy).slice(0, 150)
              };
              changed = true;
            }
          }
        }
      }
    }

    if (Array.isArray(cloudScans)) {
      const scanMap = new Map<string, CardScanEntry>();
      for (const existing of idCardRegistry.scanLog || []) {
        if (existing?.id) scanMap.set(existing.id, existing);
      }
      for (const item of cloudScans) {
        if (!item || typeof item !== 'object') continue;
        const raw = item as Record<string, any>;
        const id = String(raw.id || '').replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
        const cardKey = String(raw.cardKey || '').trim();
        const outcome = String(raw.outcome || '').toUpperCase() as CardScanEntry['outcome'];
        const scannedAt = String(raw.scannedAt || '').slice(0, 64);
        if (!id || !CARD_KEY_REGEX.test(cardKey) || !VALID_SCAN_OUTCOMES.has(outcome) || !scannedAt) continue;
        if (!scanMap.has(id)) {
          scanMap.set(id, {
            id,
            cardKey,
            cardCode: String(raw.cardCode || '').slice(0, 80),
            fullName: String(raw.fullName || '').slice(0, 150),
            roleLabel: String(raw.roleLabel || '').slice(0, 120),
            version: Math.max(1, Math.min(1000, Math.floor(Number(raw.version) || 1))),
            outcome,
            scannedAt
          });
          changed = true;
        }
      }
      if (changed) {
        idCardRegistry.scanLog = Array.from(scanMap.values())
          .sort((a, b) => String(b.scannedAt).localeCompare(String(a.scannedAt)))
          .slice(0, 200);
      }
    }

    if (changed) {
      saveCardRegistry();
    }

    return {
      totalVersions: Object.keys(idCardRegistry.versions).length,
      totalRevoked: Object.keys(idCardRegistry.revoked).length,
      totalScans: idCardRegistry.scanLog.length
    };
  };

  const recordCardScan = (entry: Omit<CardScanEntry, 'id' | 'scannedAt'>) => {
    idCardRegistry.scanLog.unshift({
      ...entry,
      id: `scn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      scannedAt: new Date().toISOString()
    });
    if (idCardRegistry.scanLog.length > 200) {
      idCardRegistry.scanLog = idCardRegistry.scanLog.slice(0, 200);
    }
    saveCardRegistry();
  };

  const signIdCardKey = (cardKey: string, version: number = 1): string => {
    const payload = version > 1 ? `${cardKey}:v${version}` : cardKey;
    return crypto
      .createHmac('sha256', idCardSigningSecret)
      .update(payload)
      .digest('hex')
      .slice(0, 32);
  };

  const verifyIdCardSignature = (cardKey: string, sig: string, version: number = 1): boolean => {
    if (!sig || !/^[a-f0-9]{32}$/i.test(sig)) return false;
    const expected = Buffer.from(signIdCardKey(cardKey, version), 'hex');
    const provided = Buffer.from(sig.toLowerCase(), 'hex');
    if (expected.length !== provided.length) return false;
    return crypto.timingSafeEqual(expected, provided);
  };

  const maskCnic = (raw?: string): string => {
    if (!raw) return 'Not Provided';
    const clean = String(raw).trim();
    if (!clean) return 'Not Provided';
    const digits = clean.replace(/[^0-9]/g, '');
    if (digits.length >= 13) {
      return `${digits.slice(0, 5)}-•••••••-${digits.slice(-1)}`;
    }
    if (clean.length > 4) {
      return `${clean.slice(0, 3)}••••${clean.slice(-2)}`;
    }
    return '••••••';
  };

  const verifyRateMap = new Map<string, { count: number; resetAt: number }>();
  const checkVerifyRateLimit = (ip: string): boolean => {
    const now = Date.now();
    const rec = verifyRateMap.get(ip);
    if (!rec || rec.resetAt < now) {
      verifyRateMap.set(ip, { count: 1, resetAt: now + 60_000 });
      return true;
    }
    if (rec.count >= 60) return false;
    rec.count += 1;
    return true;
  };

  const getTeacherAssignedClassKeys = (user: any): { classIds: Set<string>; sectionIds: Set<string>; teacherId?: string } => {
    const classIds = new Set<string>();
    const sectionIds = new Set<string>();
    const allTeachers = dbService.getTeachers();
    const matchedTeacher = allTeachers.find(
      (t) =>
        (user.linkedEntityId && t.id === user.linkedEntityId) ||
        (user.email && t.email && t.email.toLowerCase() === user.email.toLowerCase())
    );
    if (matchedTeacher) {
      for (const a of matchedTeacher.assignedClasses || []) {
        if (typeof a === 'string') {
          classIds.add(a);
        } else if (a && typeof a === 'object') {
          if (a.classId) classIds.add(a.classId);
          if (a.sectionId) sectionIds.add(a.sectionId);
        }
      }
      for (const cls of dbService.getClasses()) {
        if (cls.classTeacherId === matchedTeacher.id) {
          classIds.add(cls.id);
        }
      }
    }
    return { classIds, sectionIds, teacherId: matchedTeacher?.id };
  };

  // Authenticated & strictly role-scoped ID Card payload + HMAC-signed QR paths
  app.get('/api/id-cards/tokens', requireAuth, (req, res) => {
    const user = (req as any).user;
    const canRevealFullCnic = user.role === 'admin' || user.role === 'principal';
    const schools = dbService.getSchools();
    const school = schools[0] || null;
    const sessions = dbService.getAcademicSessions();
    const activeSession = sessions.find((s) => s.isCurrent) || sessions[0] || null;
    const classes = dbService.getClasses();
    const sections = dbService.getSections();

    const classMap = new Map(classes.map((c) => [c.id, c.name]));
    const sectionMap = new Map(sections.map((s) => [s.id, s.name]));
    const sessionMap = new Map(sessions.map((s) => [s.id, s.name]));

    const formatCleanVerifyPath = (cardKey: string, sig: string, version: number): string => {
      const [cardType, ...rest] = cardKey.split(':');
      const cardId = rest.join(':');
      const cleanSig = String(sig || '').toLowerCase();
      const versionSegment = version > 1 ? `/v${version}` : '';
      return `/verify/${encodeURIComponent(cardType)}/${encodeURIComponent(cardId)}/${encodeURIComponent(cleanSig)}${versionSegment}`;
    };

    const buildVerifyPath = (cardKey: string) => {
      const version = getCardVersion(cardKey);
      const sig = signIdCardKey(cardKey, version).toLowerCase();
      const revokedInfo = idCardRegistry.revoked[cardKey] || null;
      const verifyPath = formatCleanVerifyPath(cardKey, sig, version);
      return {
        cardKey,
        cardVersion: version,
        isRevoked: Boolean(revokedInfo),
        revokedReason: revokedInfo?.reason || '',
        revokedAt: revokedInfo?.revokedAt || '',
        sig,
        verifyPath,
        verifyUrl: `${OFFICIAL_VERIFY_ORIGIN}${verifyPath}`
      };
    };

    const cards: any[] = [];

    // Helper mappers
    const mapStudentCard = (s: any) => {
      const cardKey = `student:${s.id}`;
      const qr = buildVerifyPath(cardKey);
      const batchName = sessionMap.get(s.academicSessionId) || activeSession?.name || '2025–2026';
      const fullName = (s.fullName || `${s.firstName || ''} ${s.lastName || ''}`).trim() || 'Student';
      return {
        id: s.id,
        cardKey: qr.cardKey,
        sig: qr.sig,
        verifyPath: qr.verifyPath,
        cardType: 'student',
        roleLabel: 'Student',
        cardCode: s.studentCode || s.registrationNumber || s.id.toUpperCase(),
        fullName,
        fatherName: s.fatherName || '',
        photo: s.profilePicture || '',
        classId: s.classId || '',
        className: classMap.get(s.classId) || s.classId || 'Unassigned',
        sectionId: s.sectionId || '',
        sectionName: sectionMap.get(s.sectionId) || '',
        rollNumber: s.rollNumber || '-',
        academicSessionId: s.academicSessionId || activeSession?.id || '',
        batchName,
        cnicMasked: maskCnic(s.cnicBForm),
        cnicFull: canRevealFullCnic || isOwnStudentRecord(user, s.id) ? (s.cnicBForm || '') : '',
        dob: s.dob || s.dateOfBirth || '',
        bloodGroup: s.bloodGroup || '',
        emergencyContact: s.emergencyContactInfo?.phone || s.emergencyContact || s.fatherPhone || s.contactNumber || '',
        status: s.status || 'active',
        isActive: (s.status || 'active') === 'active',
        cardVersion: qr.cardVersion,
        isRevoked: qr.isRevoked,
        revokedReason: qr.revokedReason,
        revokedAt: qr.revokedAt
      };
    };

    const mapTeacherCard = (t: any) => {
      const isPrincipal = /principal/i.test(t.designation || '');
      const cardType = isPrincipal ? 'principal' : 'teacher';
      const cardKey = `teacher:${t.id}`;
      const qr = buildVerifyPath(cardKey);
      return {
        id: t.id,
        cardKey: qr.cardKey,
        sig: qr.sig,
        verifyPath: qr.verifyPath,
        cardType,
        roleLabel: t.designation || (isPrincipal ? 'Principal' : 'Faculty Member'),
        cardCode: t.teacherCode || t.id.toUpperCase(),
        fullName: t.fullName || 'Teacher',
        fatherName: '',
        photo: t.profilePicture || '',
        department: t.department || 'Academics',
        designation: t.designation || 'Teacher',
        qualification: t.qualification || '',
        academicSessionId: activeSession?.id || '',
        batchName: activeSession?.name || '2025–2026',
        cnicMasked: maskCnic(t.cnic),
        cnicFull: canRevealFullCnic ? (t.cnic || '') : '',
        dob: t.dob || t.dateOfBirth || '',
        bloodGroup: '',
        emergencyContact: t.phone || school?.contactNumber || '',
        status: t.employmentStatus || 'active',
        isActive: (t.employmentStatus || 'active') === 'active',
        cardVersion: qr.cardVersion,
        isRevoked: qr.isRevoked,
        revokedReason: qr.revokedReason,
        revokedAt: qr.revokedAt
      };
    };

    const mapStaffCard = (st: any) => {
      const cardKey = `staff:${st.id}`;
      const qr = buildVerifyPath(cardKey);
      return {
        id: st.id,
        cardKey: qr.cardKey,
        sig: qr.sig,
        verifyPath: qr.verifyPath,
        cardType: 'staff',
        roleLabel: st.designation || st.department || 'Support Staff',
        cardCode: st.staffCode || st.id.toUpperCase(),
        fullName: st.fullName || 'Staff Member',
        fatherName: '',
        photo: st.profilePicture || '',
        department: st.department || 'Administration',
        designation: st.designation || 'Staff',
        academicSessionId: activeSession?.id || '',
        batchName: activeSession?.name || '2025–2026',
        cnicMasked: maskCnic(st.cnic),
        cnicFull: canRevealFullCnic ? (st.cnic || '') : '',
        dob: st.dob || st.dateOfBirth || '',
        bloodGroup: '',
        emergencyContact: st.phone || school?.contactNumber || '',
        status: st.employmentStatus || 'active',
        isActive: (st.employmentStatus || 'active') === 'active',
        cardVersion: qr.cardVersion,
        isRevoked: qr.isRevoked,
        revokedReason: qr.revokedReason,
        revokedAt: qr.revokedAt
      };
    };

    const allStudents = dbService.getStudents();
    const allTeachers = dbService.getTeachers();
    const allStaff = dbService.getStaff();

    if (user.role === 'admin' || user.role === 'principal' || user.role === 'staff') {
      allStudents.forEach((s) => cards.push(mapStudentCard(s)));
      allTeachers.forEach((t) => cards.push(mapTeacherCard(t)));
      allStaff.forEach((st) => cards.push(mapStaffCard(st)));

      // Ensure a Principal card is always available even if Principal isn't listed inside teachers[]
      const hasPrincipalCard = cards.some((c) => c.cardType === 'principal');
      if (!hasPrincipalCard && school) {
        const principalId = school.id || 'main';
        const cardKey = `principal:${principalId}`;
        const qr = buildVerifyPath(cardKey);
        cards.unshift({
          id: principalId,
          cardKey: qr.cardKey,
          sig: qr.sig,
          verifyPath: qr.verifyPath,
          cardType: 'principal',
          roleLabel: 'Principal',
          cardCode: 'SPS-PR-001',
          fullName: school.principalName || 'School Principal',
          fatherName: '',
          photo: school.principalPhoto || school.principalImage || '',
          department: 'School Leadership',
          designation: 'Principal',
          academicSessionId: activeSession?.id || '',
          batchName: activeSession?.name || '2025–2026',
          cnicMasked: 'Protected',
          cnicFull: '',
          dob: (school as any).principalDob || '',
          bloodGroup: '',
          emergencyContact: school.contactNumber || '',
          status: 'active',
          isActive: true,
          cardVersion: qr.cardVersion,
          isRevoked: qr.isRevoked,
          revokedReason: qr.revokedReason,
          revokedAt: qr.revokedAt
        });
      }
    } else if (user.role === 'teacher') {
      const { classIds, teacherId } = getTeacherAssignedClassKeys(user);
      const ownTeacher = allTeachers.find((t) => t.id === teacherId);
      if (ownTeacher) {
        cards.push(mapTeacherCard(ownTeacher));
      }
      allStudents
        .filter((s) => classIds.has(s.classId))
        .forEach((s) => cards.push(mapStudentCard(s)));
    } else if (user.role === 'student') {
      allStudents
        .filter((s) => isOwnStudentRecord(user, s.id))
        .forEach((s) => cards.push(mapStudentCard(s)));
    }

    res.json({
      cards,
      officialVerifyOrigin: OFFICIAL_VERIFY_ORIGIN,
      canRevealFullCnic,
      activeSession: activeSession ? { id: activeSession.id, name: activeSession.name } : null,
      sessions: sessions.map((s) => ({ id: s.id, name: s.name, isCurrent: s.isCurrent })),
      classes: classes.map((c) => ({ id: c.id, name: c.name })),
      sections: sections.map((s) => ({ id: s.id, classId: s.classId, name: s.name })),
      school: school ? {
        id: school.id,
        name: school.name,
        logo: school.logo || '/logo.jpg',
        address: school.address || '',
        contactNumber: school.contactNumber || '',
        email: school.email || '',
        website: school.website || '',
        regNumber: school.regNumber || '',
        principalName: school.principalName || '',
        principalSignature: school.principalSignature || '',
        motto: school.motto || ''
      } : null
    });
  });

  // Admin/Principal: Upload or remove official Principal Signature rendered automatically on ID cards
  app.post('/api/id-cards/principal-signature', requirePrincipalOrAdmin, (req, res) => {
    const user = (req as any).user;
    const sanitizedSig = sanitizePrincipalSignatureUrl(req.body?.principalSignature ?? '');
    if (sanitizedSig === null) {
      return res.status(400).json({ error: 'Invalid signature image. Please upload a PNG, JPG, or WebP image (max ~350 KB).' });
    }
    const schools = dbService.getSchools();
    const requestedId = String(req.body?.schoolId || '').trim();
    const targetSchool = schools.find((s) => s.id === requestedId) || schools.find((s) => s.id === user?.schoolId) || schools[0];
    if (!targetSchool) {
      return res.status(404).json({ error: 'Active school profile not found.' });
    }
    const updatedSchool = dbService.saveSchool({
      ...targetSchool,
      principalSignature: sanitizedSig
    });
    dbService.logAudit({
      userId: user?.id || 'admin',
      userName: user?.name || 'Administrator',
      userRole: user?.role || 'admin',
      action: sanitizedSig ? 'PRINCIPAL_SIGNATURE_UPDATED' : 'PRINCIPAL_SIGNATURE_REMOVED',
      module: 'ID Cards',
      category: 'admin',
      recordId: updatedSchool.id,
      description: sanitizedSig ? `Updated principal signature for ${updatedSchool.name}` : `Removed principal signature for ${updatedSchool.name}`,
      ipAddress: getClientIp(req),
      severity: 'info',
      status: 'success'
    });
    res.json({
      success: true,
      schoolId: updatedSchool.id,
      principalSignature: updatedSchool.principalSignature || '',
      school: updatedSchool
    });
  });

  // Admin/Principal: Revoke a lost or compromised physical ID card
  app.post('/api/id-cards/revoke', requirePrincipalOrAdmin, (req, res) => {
    const user = (req as any).user;
    const cardKey = String(req.body?.cardKey || '').trim();
    const reason = String(req.body?.reason || 'Reported lost or cancelled by administration').trim().slice(0, 200);
    if (!/^(student|teacher|staff|principal):[a-zA-Z0-9_\-]+$/.test(cardKey)) {
      return res.status(400).json({ error: 'Invalid ID card reference.' });
    }
    const revokedAt = new Date().toISOString();
    idCardRegistry.revoked[cardKey] = {
      reason: reason || 'Revoked by administration',
      revokedAt,
      revokedBy: user?.name || user?.role || 'Admin'
    };
    saveCardRegistry();
    dbService.logAudit({
      userId: user?.id || 'admin',
      userName: user?.name || 'Administrator',
      userRole: user?.role || 'admin',
      action: 'ID_CARD_REVOKED',
      module: 'ID Cards',
      category: 'admin',
      recordId: cardKey,
      description: `Revoked ID card ${cardKey}: ${reason}`,
      ipAddress: getClientIp(req),
      severity: 'warning',
      status: 'success'
    });
    res.json({
      success: true,
      cardKey,
      revoked: idCardRegistry.revoked[cardKey],
      registryEntry: buildIdCardRegistryEntryDoc(cardKey),
      publicVerification: buildPublicVerificationSnapshot(cardKey)
    });
  });

  // Admin/Principal: Reissue a card (clears revocation & bumps version so OLD printed QR becomes permanently invalid!)
  app.post('/api/id-cards/reissue', requirePrincipalOrAdmin, (req, res) => {
    const user = (req as any).user;
    const cardKey = String(req.body?.cardKey || '').trim();
    if (!CARD_KEY_REGEX.test(cardKey)) {
      return res.status(400).json({ error: 'Invalid ID card reference.' });
    }
    const previousVersion = getCardVersion(cardKey);
    const nextVersion = previousVersion + 1;
    idCardRegistry.versions[cardKey] = nextVersion;
    delete idCardRegistry.revoked[cardKey];
    saveCardRegistry();
    const sig = signIdCardKey(cardKey, nextVersion).toLowerCase();
    const [reissueType, ...reissueRest] = cardKey.split(':');
    const reissueId = reissueRest.join(':');
    const verifyPath = `/verify/${encodeURIComponent(reissueType)}/${encodeURIComponent(reissueId)}/${encodeURIComponent(sig)}/v${nextVersion}`;
    dbService.logAudit({
      userId: user?.id || 'admin',
      userName: user?.name || 'Administrator',
      userRole: user?.role || 'admin',
      action: 'ID_CARD_REISSUED',
      module: 'ID Cards',
      category: 'admin',
      recordId: cardKey,
      description: `Reissued ID card ${cardKey} as version v${nextVersion}. Previous QR invalidated.`,
      ipAddress: getClientIp(req),
      severity: 'info',
      status: 'success'
    });
    res.json({
      success: true,
      cardKey,
      cardVersion: nextVersion,
      sig,
      verifyPath,
      verifyUrl: `${OFFICIAL_VERIFY_ORIGIN}${verifyPath}`,
      registryEntry: buildIdCardRegistryEntryDoc(cardKey),
      supersededVerification: buildPublicVerificationSnapshot(cardKey, previousVersion),
      publicVerification: buildPublicVerificationSnapshot(cardKey, nextVersion)
    });
  });

  // Gate Scan Verification Log (Admin / Principal / Staff only)
  app.get('/api/id-cards/scan-log', requireRole('admin', 'principal', 'staff'), (req, res) => {
    res.json({
      scans: idCardRegistry.scanLog.slice(0, 60),
      totalRevoked: Object.keys(idCardRegistry.revoked).length
    });
  });

  // Cloud Sync Export of ID Card Security Registry, Scan Log & Zero-PII Public QR Snapshots (Admin Only)
  app.get('/api/id-cards/registry-export', requireAuth, requireAdmin, (_req, res) => {
    const exported = exportIdCardRegistryDocs();
    res.json({
      ok: true,
      registry: exported.registry,
      scans: exported.scans,
      publicVerifications: exported.publicVerifications,
      totalVersions: Object.keys(idCardRegistry.versions).length,
      totalRevoked: Object.keys(idCardRegistry.revoked).length,
      totalScans: idCardRegistry.scanLog.length,
      totalPublicSnapshots: exported.publicVerifications.length
    });
  });

  // Cloud Sync Merge-Import of ID Card Security Registry & Scan Log (Admin Only, highest-version-wins)
  app.post('/api/id-cards/registry-import', requireAuth, requireAdmin, (req, res) => {
    const { registry, scans } = req.body || {};
    if (registry !== undefined && !Array.isArray(registry)) {
      return res.status(400).json({ ok: false, error: 'Invalid registry array.' });
    }
    if (scans !== undefined && !Array.isArray(scans)) {
      return res.status(400).json({ ok: false, error: 'Invalid scans array.' });
    }
    const merged = mergeIdCardRegistryFromCloud(registry, scans);
    res.json({ ok: true, ...merged });
  });

  // Public Zero-PII QR Code Verification Endpoint (safe to scan from any phone camera)
  app.get('/api/public/verify-card', (req, res) => {
    const ip = getClientIp(req);
    if (!checkVerifyRateLimit(ip)) {
      return res.status(429).json({ valid: false, reason: 'RATE_LIMITED', message: 'Too many verification attempts. Please wait a moment.' });
    }

    const cardKey = String(req.query.card || '').trim();
    const sig = String(req.query.sig || '').trim();
    const rawV = req.query.v ? Number(req.query.v) : 1;
    const scannedVersion = Number.isFinite(rawV) && rawV >= 1 ? Math.floor(rawV) : 1;

    if (!/^(student|teacher|staff|principal):[a-zA-Z0-9_\-]+$/.test(cardKey)) {
      return res.status(400).json({ valid: false, reason: 'INVALID_FORMAT', message: 'Invalid ID card reference format.' });
    }

    const currentVersion = getCardVersion(cardKey);
    const sigValidForScanned = verifyIdCardSignature(cardKey, sig, scannedVersion);
    const sigValidForCurrent = verifyIdCardSignature(cardKey, sig, currentVersion);

    if (!sigValidForScanned && !sigValidForCurrent) {
      recordCardScan({
        cardKey,
        cardCode: 'UNVERIFIED',
        fullName: 'Unknown',
        roleLabel: 'Unverified',
        version: scannedVersion,
        outcome: 'INVALID'
      });
      return res.status(403).json({
        valid: false,
        reason: 'INVALID_SIGNATURE',
        message: 'Security signature mismatch. This QR code may be forged, altered, or invalid.'
      });
    }

    const [rawType, rawId] = cardKey.split(':');
    const school = dbService.getSchools()[0] || null;
    const sessions = dbService.getAcademicSessions();
    const activeSession = sessions.find((s) => s.isCurrent) || sessions[0] || null;
    const classes = dbService.getClasses();
    const sections = dbService.getSections();
    const classMap = new Map(classes.map((c) => [c.id, c.name]));
    const sectionMap = new Map(sections.map((s) => [s.id, s.name]));
    const sessionMap = new Map(sessions.map((s) => [s.id, s.name]));

    const schoolMeta = {
      schoolName: school?.name || 'Supreme Public School',
      schoolLogo: school?.logo || '/logo.jpg',
      schoolWebsite: OFFICIAL_VERIFY_ORIGIN,
      schoolContact: school?.contactNumber || ''
    };

    const respondWithSecurityState = (payload: {
      cardCode: string;
      fullName: string;
      fatherName?: string;
      photo?: string;
      cardType: 'student' | 'teacher' | 'staff' | 'principal';
      roleLabel: string;
      batchName: string;
      className?: string;
      sectionName?: string;
      rollNumber?: string;
      department?: string;
      designation?: string;
      status: string;
      isActive: boolean;
    }) => {
      const revokedEntry = idCardRegistry.revoked[cardKey];
      if (revokedEntry) {
        recordCardScan({
          cardKey,
          cardCode: payload.cardCode,
          fullName: payload.fullName,
          roleLabel: payload.roleLabel,
          version: scannedVersion,
          outcome: 'REVOKED'
        });
        return res.json({
          ...payload,
          ...schoolMeta,
          valid: true,
          isActive: false,
          isRevoked: true,
          reason: 'CARD_REVOKED',
          revokedReason: revokedEntry.reason,
          revokedAt: revokedEntry.revokedAt,
          cardVersion: scannedVersion,
          currentVersion,
          verifiedAt: new Date().toISOString()
        });
      }

      if (scannedVersion < currentVersion || !sigValidForCurrent) {
        recordCardScan({
          cardKey,
          cardCode: payload.cardCode,
          fullName: payload.fullName,
          roleLabel: payload.roleLabel,
          version: scannedVersion,
          outcome: 'SUPERSEDED'
        });
        return res.json({
          ...payload,
          ...schoolMeta,
          valid: true,
          isActive: false,
          isSuperseded: true,
          reason: 'CARD_SUPERSEDED',
          message: `This printed card (v${scannedVersion}) has been replaced by a newer reissued card (v${currentVersion}).`,
          cardVersion: scannedVersion,
          currentVersion,
          verifiedAt: new Date().toISOString()
        });
      }

      recordCardScan({
        cardKey,
        cardCode: payload.cardCode,
        fullName: payload.fullName,
        roleLabel: payload.roleLabel,
        version: currentVersion,
        outcome: payload.isActive ? 'VERIFIED' : 'INACTIVE'
      });

      return res.json({
        valid: true,
        cardVersion: currentVersion,
        currentVersion,
        ...payload,
        ...schoolMeta,
        verifiedAt: new Date().toISOString()
      });
    };

    if (rawType === 'student') {
      const stu = dbService.getStudentById(rawId);
      if (!stu) {
        return res.status(404).json({ valid: false, reason: 'NOT_FOUND', message: 'No active student record found for this ID card.' });
      }
      const status = stu.status || 'active';
      return respondWithSecurityState({
        isActive: status === 'active',
        status,
        cardType: 'student',
        roleLabel: 'Student',
        cardCode: stu.studentCode || stu.registrationNumber || stu.id.toUpperCase(),
        fullName: (stu.fullName || `${stu.firstName || ''} ${stu.lastName || ''}`).trim(),
        fatherName: stu.fatherName || '',
        photo: stu.profilePicture || '',
        batchName: sessionMap.get(stu.academicSessionId) || activeSession?.name || '2025–2026',
        className: classMap.get(stu.classId) || stu.classId || '',
        sectionName: sectionMap.get(stu.sectionId) || '',
        rollNumber: stu.rollNumber || '-'
      });
    }

    if (rawType === 'teacher') {
      const tch = dbService.getTeacherById(rawId);
      if (!tch) {
        return res.status(404).json({ valid: false, reason: 'NOT_FOUND', message: 'No faculty record found for this ID card.' });
      }
      const status = tch.employmentStatus || 'active';
      const isPrincipal = /principal/i.test(tch.designation || '');
      return respondWithSecurityState({
        isActive: status === 'active',
        status,
        cardType: isPrincipal ? 'principal' : 'teacher',
        roleLabel: tch.designation || (isPrincipal ? 'Principal' : 'Faculty Member'),
        cardCode: tch.teacherCode || tch.id.toUpperCase(),
        fullName: tch.fullName,
        photo: tch.profilePicture || '',
        department: tch.department || 'Academics',
        designation: tch.designation || 'Teacher',
        batchName: activeSession?.name || '2025–2026'
      });
    }

    if (rawType === 'staff') {
      const st = dbService.getStaff().find((x) => x.id === rawId);
      if (!st) {
        return res.status(404).json({ valid: false, reason: 'NOT_FOUND', message: 'No staff record found for this ID card.' });
      }
      const status = st.employmentStatus || 'active';
      return respondWithSecurityState({
        isActive: status === 'active',
        status,
        cardType: 'staff',
        roleLabel: st.designation || st.department || 'Support Staff',
        cardCode: st.staffCode || st.id.toUpperCase(),
        fullName: st.fullName,
        photo: st.profilePicture || '',
        department: st.department || 'Administration',
        designation: st.designation || 'Staff',
        batchName: activeSession?.name || '2025–2026'
      });
    }

    if (rawType === 'principal' && school && (school.id === rawId || rawId === 'main')) {
      return respondWithSecurityState({
        isActive: true,
        status: 'active',
        cardType: 'principal',
        roleLabel: 'Principal',
        cardCode: 'SPS-PR-001',
        fullName: school.principalName || 'School Principal',
        photo: school.principalPhoto || school.principalImage || '',
        department: 'School Leadership',
        designation: 'Principal',
        batchName: activeSession?.name || '2025–2026'
      });
    }

    return res.status(404).json({ valid: false, reason: 'NOT_FOUND', message: 'ID card record could not be verified.' });
  });

  // =========================================================================
  // HIGH-LEVEL PROFESSIONAL PDF GENERATION ENGINE
  // =========================================================================
  app.post('/api/pdf/admission-form', (req, res) => {
    try {
      const formData = req.body || {};
      const school = dbService.getSchools()[0] || null;

      const pdfBuffer = PDFService.generateAdmissionFormPDF({
        schoolName: school?.name || formData.schoolName || 'Supreme Public School',
        schoolAddress: school?.address || formData.schoolAddress,
        schoolContact: school?.contactNumber || formData.schoolContact,
        schoolEmail: school?.email || formData.schoolEmail,
        schoolWebsite: school?.website || formData.schoolWebsite || 'Supremepublicschool.online',
        schoolRegNumber: school?.regNumber || formData.schoolRegNumber,
        ...formData
      });

      const filename = `Student_Admission_Form_${formData.studentName ? formData.studentName.replace(/\s+/g, '_') : 'SPS'}.pdf`;
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', pdfBuffer.length);
      return res.send(pdfBuffer);
    } catch (err: any) {
      console.error('PDF Generation error:', err);
      return res.status(500).json({ error: 'Failed to generate PDF on server: ' + err.message });
    }
  });

  app.get('/api/pdf/admission-form/:id', (req, res) => {
    try {
      const admission = dbService.getAdmissions().find(a => a.id === req.params.id || a.applicationNumber === req.params.id);
      const school = dbService.getSchools()[0] || null;
      const classes = dbService.getClasses();
      const sections = dbService.getSections();

      const matchedClass = classes.find(c => c.id === admission?.appliedClassId || c.name === admission?.appliedClassId);
      const matchedSection = sections.find(s => s.id === admission?.assignedSectionId);

      const pdfBuffer = PDFService.generateAdmissionFormPDF({
        schoolName: school?.name || 'Supreme Public School',
        schoolAddress: school?.address,
        schoolContact: school?.contactNumber,
        schoolEmail: school?.email,
        schoolWebsite: school?.website || 'Supremepublicschool.online',
        schoolRegNumber: school?.regNumber,
        applicationNumber: admission?.applicationNumber,
        studentName: admission?.studentName,
        dob: admission?.dob,
        gender: admission?.gender,
        cnicBForm: admission?.cnicBForm,
        religion: admission?.religion,
        nationality: admission?.nationality,
        bloodGroup: admission?.bloodGroup,
        className: matchedClass?.name || admission?.appliedClassId,
        previousSchool: admission?.previousSchool,
        previousClassCompleted: admission?.previousClassCompleted,
        previousMarksPercent: admission?.previousMarksPercent,
        fatherName: admission?.fatherName,
        fatherOccupation: admission?.fatherOccupation,
        fatherPhone: admission?.fatherPhone,
        motherName: admission?.motherName,
        emergencyPhone: (admission as any)?.emergencyPhone || admission?.emergencyContact?.phone,
        permanentAddress: admission?.permanentAddress,
        declarationDate: (admission as any)?.declarationDate || admission?.declaration?.date || ((admission as any)?.createdAt ? String((admission as any).createdAt).slice(0, 10) : ''),
        parentSignatureName: (admission as any)?.parentSignatureName || admission?.declaration?.parentSignatureName,
        applicantSignatureName: (admission as any)?.applicantSignatureName || admission?.declaration?.applicantSignatureName,
        sectionName: matchedSection?.name
      });

      const filename = `Admission_Application_${admission?.studentName ? admission.studentName.replace(/\s+/g, '_') : req.params.id}.pdf`;
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', pdfBuffer.length);
      return res.send(pdfBuffer);
    } catch (err: any) {
      console.error('PDF fetch error:', err);
      return res.status(500).json({ error: 'Failed to generate PDF: ' + err.message });
    }
  });

  // Cloudinary Configuration & Media Upload API
  app.get('/api/cloudinary/config', requireAdmin, (req, res) => {
    const cloudName = runtimeCloudinaryConfig.cloudName || process.env.CLOUDINARY_CLOUD_NAME || '';
    const apiKey = runtimeCloudinaryConfig.apiKey || process.env.CLOUDINARY_API_KEY || '';
    const apiSecret = runtimeCloudinaryConfig.apiSecret || process.env.CLOUDINARY_API_SECRET || '';
    const uploadPreset = runtimeCloudinaryConfig.uploadPreset || process.env.CLOUDINARY_UPLOAD_PRESET || '';

    const isConfigured = Boolean(cloudName && ((apiKey && apiSecret) || uploadPreset));

    res.json({
      cloudName,
      uploadPreset,
      isConfigured,
      hasApiKey: Boolean(apiKey),
      hasApiSecret: Boolean(apiSecret),
      apiKeyMasked: apiKey ? `${apiKey.slice(0, 4)}••••${apiKey.slice(-3)}` : ''
    });
  });

  app.post('/api/cloudinary/config', requireAdmin, (req, res) => {
    const { cloudName, apiKey, apiSecret, uploadPreset } = req.body;
    if (cloudName !== undefined) runtimeCloudinaryConfig.cloudName = cloudName.trim();
    if (apiKey !== undefined) runtimeCloudinaryConfig.apiKey = apiKey.trim();
    if (apiSecret !== undefined) runtimeCloudinaryConfig.apiSecret = apiSecret.trim();
    if (uploadPreset !== undefined) runtimeCloudinaryConfig.uploadPreset = uploadPreset.trim();

    const isConfigured = Boolean(
      runtimeCloudinaryConfig.cloudName &&
      ((runtimeCloudinaryConfig.apiKey && runtimeCloudinaryConfig.apiSecret) || runtimeCloudinaryConfig.uploadPreset)
    );

    res.json({
      success: true,
      message: 'Cloudinary configuration updated successfully',
      isConfigured,
      cloudName: runtimeCloudinaryConfig.cloudName,
      uploadPreset: runtimeCloudinaryConfig.uploadPreset
    });
  });

  // Cloudinary Upload Endpoint (proxies securely to Cloudinary or falls back to local data URL)
  app.post(['/api/upload/cloudinary', '/api/upload'], async (req, res) => {
    try {
      const { file, image, data, folder = 'supremepublicschool/general', public_id, upload_preset } = req.body;
      const fileData = file || image || data;

      if (!fileData) {
        return res.status(400).json({ error: 'No image or file data provided for upload' });
      }

      const cloudName = runtimeCloudinaryConfig.cloudName || process.env.CLOUDINARY_CLOUD_NAME;
      const apiKey = runtimeCloudinaryConfig.apiKey || process.env.CLOUDINARY_API_KEY;
      const apiSecret = runtimeCloudinaryConfig.apiSecret || process.env.CLOUDINARY_API_SECRET;
      const preset = upload_preset || runtimeCloudinaryConfig.uploadPreset || process.env.CLOUDINARY_UPLOAD_PRESET;

      // 1. If signed Cloudinary credentials are available
      if (cloudName && apiKey && apiSecret) {
        const timestamp = Math.floor(Date.now() / 1000);
        
        // Build query string for signing alphabetically
        let paramsToSign: Record<string, any> = {
          folder,
          timestamp
        };
        if (public_id) paramsToSign.public_id = public_id;

        const sortedKeys = Object.keys(paramsToSign).sort();
        const signString = sortedKeys.map(k => `${k}=${paramsToSign[k]}`).join('&') + apiSecret;
        const signature = crypto.createHash('sha1').update(signString).digest('hex');

        const cloudinaryPayload = {
          file: fileData,
          api_key: apiKey,
          timestamp,
          signature,
          folder,
          ...(public_id ? { public_id } : {})
        };

        const cloudRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(cloudinaryPayload)
        });

        if (cloudRes.ok) {
          const cloudData = await cloudRes.json();
          return res.json({
            url: cloudData.secure_url || cloudData.url,
            secure_url: cloudData.secure_url,
            public_id: cloudData.public_id,
            format: cloudData.format,
            bytes: cloudData.bytes,
            width: cloudData.width,
            height: cloudData.height,
            provider: 'cloudinary',
            message: 'Successfully uploaded to Cloudinary CDN!'
          });
        } else {
          const errData = await cloudRes.json().catch(() => ({}));
          console.warn('Cloudinary API error, falling back:', errData);
          // Return fallback with note
          return res.json({
            url: fileData,
            secure_url: fileData,
            public_id: `fallback_${Date.now()}`,
            provider: 'local_fallback',
            message: `Cloudinary response: ${errData?.error?.message || 'Failed'}. Stored in local preview.`
          });
        }
      }

      // 2. If unsigned upload preset is available
      if (cloudName && preset) {
        const cloudRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            file: fileData,
            upload_preset: preset,
            folder
          })
        });

        if (cloudRes.ok) {
          const cloudData = await cloudRes.json();
          return res.json({
            url: cloudData.secure_url || cloudData.url,
            secure_url: cloudData.secure_url,
            public_id: cloudData.public_id,
            format: cloudData.format,
            bytes: cloudData.bytes,
            width: cloudData.width,
            height: cloudData.height,
            provider: 'cloudinary',
            message: 'Successfully uploaded to Cloudinary via preset!'
          });
        }
      }

      // 3. Fallback: Return data URL / optimized local preview
      return res.json({
        url: fileData,
        secure_url: fileData,
        public_id: `sps_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        provider: 'local_fallback',
        message: 'Image ready! (To use live Cloudinary CDN, set CLOUDINARY_CLOUD_NAME in Settings or .env)'
      });
    } catch (e: any) {
      console.error('Upload handler error:', e);
      return res.status(500).json({ error: e.message || 'Failed to process image upload' });
    }
  });

  // User Management & RBAC API (Zero-Trust Protected: Non-admin/principal see only self)
  app.get('/api/users', requireAuth, (req, res) => {
    const actor = (req as any).user;
    const role = req.query.role as string;
    const search = req.query.search as string;
    let users = dbService.getUsers();
    if (actor.role !== 'admin' && actor.role !== 'principal') {
      users = users.filter(u => u.id === actor.id);
    }
    if (role && role !== 'all') {
      users = users.filter(u => u.role === role);
    }
    if (search) {
      const q = search.toLowerCase().trim();
      users = users.filter(u =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        (u.phone && u.phone.includes(q))
      );
    }
    // Prevent plaintext password leakage by sanitizing all user objects
    res.json(users.map(sanitizeUser));
  });

  app.get('/api/users/:id', requireAuth, (req, res) => {
    const actor = (req as any).user;
    if (actor.role !== 'admin' && actor.role !== 'principal' && actor.id !== req.params.id) {
      return res.status(403).json({ error: 'Access Denied: You can only view your own user profile.' });
    }
    const user = dbService.getUserById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(sanitizeUser(user));
  });

  app.post('/api/users', requireAdmin, (req, res) => {
    const actor = (req as any).user || getSessionUser(req);
    const user = dbService.saveUser(req.body);
    dbService.logAudit({
      userId: actor?.id || 'usr-02',
      userName: actor?.name || 'Admin',
      userRole: actor?.role || 'admin',
      action: 'CREATE_USER',
      module: 'RBAC Security',
      recordId: user.id,
      description: `Created user account "${user.name}" (${user.username}) with role ${user.role}.`,
      ipAddress: req.ip || '127.0.0.1'
    });
    res.json(sanitizeUser(user));
  });

  app.put('/api/users/:id', requireAuth, (req, res) => {
    const actor = (req as any).user || getSessionUser(req);
    // Non-admin can only edit their own profile, and cannot elevate permissions or change their own role
    if (actor.role !== 'admin' && actor.id !== req.params.id) {
      return res.status(403).json({ error: 'Access Denied: You cannot modify other users profiles.' });
    }
    const updatePayload = { ...req.body, id: req.params.id };
    if (actor.role !== 'admin') {
      delete updatePayload.role;
      delete updatePayload.permissions;
      delete updatePayload.status;
    }
    const user = dbService.saveUser(updatePayload);
    dbService.logAudit({
      userId: actor?.id || 'usr-02',
      userName: actor?.name || 'Admin',
      userRole: actor?.role || 'admin',
      action: 'UPDATE_USER',
      module: 'RBAC Security',
      recordId: user.id,
      description: `Updated account details for "${user.name}" (${user.username}).`,
      ipAddress: req.ip || '127.0.0.1'
    });
    res.json(sanitizeUser(user));
  });

  app.delete('/api/users/:id', requireAdmin, (req, res) => {
    const actor = (req as any).user || getSessionUser(req);
    if (req.params.id === 'usr-02' || req.params.id === 'usr-01') {
      return res.status(400).json({ error: 'Security Exception: Cannot delete primary superadmin account.' });
    }
    const success = dbService.deleteUser(req.params.id);
    if (success) {
      dbService.logAudit({
        userId: actor?.id || 'usr-02',
        userName: actor?.name || 'Admin',
        userRole: actor?.role || 'admin',
        action: 'DELETE_USER',
        module: 'RBAC Security',
        recordId: req.params.id,
        description: `Deleted user account ID ${req.params.id}.`,
        ipAddress: req.ip || '127.0.0.1'
      });
    }
    res.json({ success });
  });

  app.put('/api/users/:id/permissions', requireAdmin, (req, res) => {
    const actor = (req as any).user || getSessionUser(req);
    const { permissions } = req.body;
    if (!Array.isArray(permissions)) {
      return res.status(400).json({ error: 'Permissions must be an array of strings' });
    }
    const user = dbService.updateUserPermissions(req.params.id, permissions);
    if (!user) return res.status(404).json({ error: 'User not found' });
    dbService.logAudit({
      userId: actor?.id || 'usr-02',
      userName: actor?.name || 'Admin',
      userRole: actor?.role || 'admin',
      action: 'UPDATE_PERMISSIONS',
      module: 'RBAC Security',
      recordId: user.id,
      description: `Updated RBAC permissions for "${user.name}" (${user.username}). Total active rules: ${permissions.length}.`,
      ipAddress: req.ip || '127.0.0.1'
    });
    res.json(sanitizeUser(user));
  });

  app.post('/api/users/:id/change-password', requireAuth, (req, res) => {
    const actor = (req as any).user || getSessionUser(req);
    const targetUser = dbService.getUserById(req.params.id);
    if (!targetUser) return res.status(404).json({ error: 'User not found' });

    // Non-admin can only change their own password, and must verify their current password
    if (actor.role !== 'admin' && actor.id !== req.params.id) {
      return res.status(403).json({ error: 'Access Denied: You cannot change another user password.' });
    }

    const { newPassword, oldPassword } = req.body;
    if (!newPassword || typeof newPassword !== 'string' || newPassword.trim().length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    if (actor.role !== 'admin') {
      const currentExpected = targetUser.password || 'password123';
      if (!oldPassword || oldPassword !== currentExpected) {
        return res.status(401).json({ error: 'Current password verification failed. Please check your existing password.' });
      }
    }

    const user = dbService.changeUserPassword(req.params.id, newPassword.trim());
    if (!user) return res.status(404).json({ error: 'User not found' });
    dbService.logAudit({
      userId: actor?.id || user.id,
      userName: actor?.name || user.name,
      userRole: actor?.role || user.role,
      action: 'PASSWORD_CHANGE',
      module: 'Security & Auth',
      recordId: user.id,
      description: `Password updated securely for user "${user.name}" (${user.username}).`,
      ipAddress: req.ip || '127.0.0.1'
    });
    res.json({ success: true, message: 'Password updated successfully!', user: sanitizeUser(user) });
  });

  // System Reset (Admin Only Gate)
  app.post('/api/system/reset', requireAdmin, (req, res) => {
    const actor = (req as any).user || getSessionUser(req);
    const result = dbService.resetToDefault();
    dbService.logAudit({
      userId: actor?.id || 'usr-02',
      userName: actor?.name || 'Admin',
      userRole: 'admin',
      action: 'SYSTEM_FACTORY_RESET',
      module: 'System Administration',
      category: 'admin',
      severity: 'danger',
      threatLevel: 'HIGH',
      description: 'System database restored to default seed state by authorized administrator.',
      ipAddress: req.ip || '127.0.0.1'
    });
    res.json(result);
  });

  // Advanced Financial Ledger Summary (Restricted: admin, principal, staff)
  app.get('/api/reports/financial-summary', requireRole('admin', 'principal', 'staff'), (req, res) => {
    const summary = dbService.getFinancialLedgerSummary();
    res.json(summary);
  });

  // Advanced Student Progression Evaluation API
  app.post('/api/students/evaluate-progression', requirePrincipalOrAdmin, (req, res) => {
    const { classId, targetClassId } = req.body;
    if (!classId || !targetClassId) {
      return res.status(400).json({ error: 'Both classId and targetClassId are required' });
    }
    const evaluation = dbService.evaluateStudentProgression(classId, targetClassId);
    res.json(evaluation);
  });

  // Advanced Security Threat Scan API (Restricted: Principal & Admin only)
  app.get('/api/security/threat-scan', requirePrincipalOrAdmin, (req, res) => {
    const scan = dbService.scanSystemSecurityThreats();
    res.json(scan);
  });

  // Vite middleware for development vs static serve for production (skipped for serverless functions)
  if (!options.isServerless) {
    if (process.env.NODE_ENV !== 'production') {
      const viteModuleName = 'vite';
      const { createServer: createViteServer } = await import(viteModuleName);
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      const distPath = path.join(process.cwd(), 'dist');
      app.use(express.static(distPath));
      app.get('*', (req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }

    app.listen(Number(PORT), '0.0.0.0', () => {
      console.log(`EduCore School Management ERP server running at http://0.0.0.0:${PORT}`);
    });
  }

  // Final Express error middleware to ensure structured JSON responses
  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[Express Error]', err);
    if (res.headersSent) return;
    const status = Number(err?.status || err?.statusCode || 500);
    res.status(status).json({ error: err?.message || 'Internal server error' });
  });

  return app;
}

const isServerlessRuntime = Boolean(
  process.env.VERCEL ||
  process.env.VERCEL_ENV ||
  process.env.NOW_REGION ||
  process.env.AWS_LAMBDA_FUNCTION_NAME
);
const isDirectServerEntry = Boolean(
  process.argv[1] && /(?:server\.ts|server\.cjs|server\.js)$/.test(process.argv[1].replace(/\\/g, '/'))
);

if (!isServerlessRuntime && isDirectServerEntry) {
  createExpressApp();
}

