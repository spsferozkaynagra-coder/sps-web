import { UserRole, UserPermissionModule, RolePermissionDefinition } from '../types';

export const RBAC_MODULES: UserPermissionModule[] = [
  {
    id: 'admissions',
    name: 'Admissions Pipeline',
    category: 'Academics & Enrollment',
    description: 'Manage online & in-person admission inquiries, applicant verification, and approval workflow.',
    actions: [
      { key: 'admissions.view', label: 'View Admissions', description: 'Browse submitted admission inquiries and status' },
      { key: 'admissions.create', label: 'Register New Applicant', description: 'Submit student admission application form' },
      { key: 'admissions.edit', label: 'Edit Applicant Info', description: 'Modify details, uploaded documents, or contact' },
      { key: 'admissions.approve', label: 'Approve / Enroll Student', description: 'Grant official admission and assign class & roll number' },
      { key: 'admissions.delete', label: 'Delete / Reject Record', description: 'Remove or archive rejected admission inquiries' }
    ]
  },
  {
    id: 'students',
    name: 'Student Management',
    category: 'Academics & Enrollment',
    description: 'Comprehensive student registry, emergency contacts, B-Form verification, and academic history.',
    actions: [
      { key: 'students.view', label: 'View Student Directory', description: 'Access student records, search, and profiles' },
      { key: 'students.create', label: 'Add / Register Student', description: 'Enroll new students manually into class' },
      { key: 'students.edit', label: 'Edit Student Profile', description: 'Update guardian details, roll number, or status' },
      { key: 'students.delete', label: 'Delete Student', description: 'Permanently remove or transfer student records' },
      { key: 'students.export', label: 'Export Student Records', description: 'Download CSV / Excel / Printable student lists' },
      { key: 'students.credentials', label: 'Issue Login Credentials', description: 'Generate portal credentials card for parents' }
    ]
  },
  {
    id: 'teachers',
    name: 'Faculty & Teachers',
    category: 'Human Resources',
    description: 'Teaching staff profiles, assigned classes, subject allocation, and qualifications.',
    actions: [
      { key: 'teachers.view', label: 'View Teachers Directory', description: 'Browse faculty profiles, qualifications, and schedules' },
      { key: 'teachers.create', label: 'Hire New Teacher', description: 'Add new faculty member with subject assignment' },
      { key: 'teachers.edit', label: 'Edit Teacher Info', description: 'Update qualifications, salary, or subjects' },
      { key: 'teachers.delete', label: 'Remove / Terminate Faculty', description: 'Delete or archive teacher profile' }
    ]
  },
  {
    id: 'staff_mgmt',
    name: 'Administrative & Support Staff',
    category: 'Human Resources',
    description: 'Accountants, bursars, lab attendants, security, and administrative personnel.',
    actions: [
      { key: 'staff.view', label: 'View Staff Directory', description: 'Browse non-teaching staff and designations' },
      { key: 'staff.create', label: 'Hire Staff Member', description: 'Register new clerk, accountant, or operator' },
      { key: 'staff.edit', label: 'Edit Staff Profile', description: 'Modify designation, salary, or assigned modules' },
      { key: 'staff.delete', label: 'Remove Staff Record', description: 'Deactivate or delete staff profile' }
    ]
  },
  {
    id: 'classes',
    name: 'Classes, Sections & Subjects',
    category: 'Academics & Curriculum',
    description: 'Academic grade levels from Playgroup to Matric, section divisions, and curriculum subjects.',
    actions: [
      { key: 'classes.view', label: 'View Classes & Subjects', description: 'View curriculum structure and class lists' },
      { key: 'classes.manage', label: 'Create / Edit Classes & Subjects', description: 'Add sections, define subjects, assign passing marks' },
      { key: 'classes.delete', label: 'Delete Class / Subject', description: 'Remove grade levels or subject definitions' }
    ]
  },
  {
    id: 'attendance',
    name: 'Attendance Tracking',
    category: 'Daily Operations',
    description: 'Daily student and faculty attendance register with SMS alerts and monthly percentages.',
    actions: [
      { key: 'attendance.view', label: 'View Attendance Records', description: 'Inspect daily presence, late arrivals, and absent lists' },
      { key: 'attendance.mark', label: 'Mark / Update Attendance', description: 'Take class attendance and submit register' },
      { key: 'attendance.export', label: 'Export Attendance Reports', description: 'Generate monthly attendance sheets for printing' }
    ]
  },
  {
    id: 'examinations',
    name: 'Examinations & Report Cards',
    category: 'Academics & Evaluation',
    description: 'Term exams, mark sheets, grade calculation, and generation of official Gazette & Progress Cards.',
    actions: [
      { key: 'examinations.view', label: 'View Exam Schedules & Marks', description: 'Browse term exams and student grades' },
      { key: 'examinations.create', label: 'Schedule New Exam Term', description: 'Create exam series and date sheets' },
      { key: 'examinations.enter_marks', label: 'Enter & Edit Student Marks', description: 'Input subject marks, remarks, and practicals' },
      { key: 'examinations.publish', label: 'Publish Results & Report Cards', description: 'Generate printable Gazette and student Report Cards' },
      { key: 'examinations.delete', label: 'Delete Exam Term', description: 'Cancel scheduled exam term' }
    ]
  },
  {
    id: 'fees',
    name: 'Fee Management & Accounts',
    category: 'Finance & Accounts',
    description: 'Custom fee structures, 3-copy bank vouchers, discount concessions, and payment collection.',
    actions: [
      { key: 'fees.view', label: 'View Fee Records & Dues', description: 'Monitor pending challans, ledger, and collected revenue' },
      { key: 'fees.generate_vouchers', label: 'Generate Batch Fee Vouchers', description: 'Issue monthly 3-copy fee challans for students' },
      { key: 'fees.collect_payment', label: 'Collect & Record Payment', description: 'Mark vouchers paid, input receipt #, print payment receipt' },
      { key: 'fees.manage_structures', label: 'Configure Fee Structures & Funds', description: 'Set monthly tuition, admission, and lab fees per class' }
    ]
  },
  {
    id: 'timetable',
    name: 'Timetable & Routines',
    category: 'Organization & Scheduling',
    description: 'Weekly period schedule for all classes, break timings, and teacher room allocation.',
    actions: [
      { key: 'timetable.view', label: 'View Timetable', description: 'Inspect class-wise and teacher-wise routines' },
      { key: 'timetable.manage', label: 'Create & Modify Timetables', description: 'Assign period slots, teachers, and timings' }
    ]
  },
  {
    id: 'announcements',
    name: 'Announcements & Circulars',
    category: 'Communication',
    description: 'Official school notices, holiday circulars, parent notices, and emergency alerts.',
    actions: [
      { key: 'announcements.view', label: 'Read Announcements', description: 'View published news and notice board' },
      { key: 'announcements.create', label: 'Publish New Announcement', description: 'Post targeted notices to teachers, students, or all' },
      { key: 'announcements.delete', label: 'Delete / Expire Notice', description: 'Remove announcements from notice board' }
    ]
  },
  {
    id: 'reports',
    name: 'Analytics & Strategic Reports',
    category: 'Intelligence',
    description: 'Enrollment demographics, financial collection reports, grade distributions, and performance graphs.',
    actions: [
      { key: 'reports.view', label: 'View Performance Analytics', description: 'Explore interactive charts and summary metrics' },
      { key: 'reports.export', label: 'Export Executive Reports', description: 'Download executive PDF and spreadsheet reports' }
    ]
  },
  {
    id: 'documents',
    name: 'Documents & Certificates',
    category: 'Repository',
    description: 'School policies, syllabus PDFs, character certificates, leaving certificates, and sample papers.',
    actions: [
      { key: 'documents.view', label: 'Browse & Download Files', description: 'Access uploaded circulars, templates, and materials' },
      { key: 'documents.upload', label: 'Upload Documents', description: 'Upload syllabus, guidelines, or student certificates' },
      { key: 'documents.delete', label: 'Delete Files', description: 'Remove files from digital repository' }
    ]
  },
  {
    id: 'audit_logs',
    name: 'Security Audit Trail',
    category: 'Governance & Security',
    description: 'Tamper-proof event logs recording every login, grade modification, fee payment, and deletion.',
    actions: [
      { key: 'audit_logs.view', label: 'View System Audit Logs', description: 'Audit all system actions, IP addresses, and timestamps' },
      { key: 'audit_logs.export', label: 'Export Security Trail', description: 'Download security audit trail for compliance' }
    ]
  },
  {
    id: 'settings',
    name: 'System Settings & RBAC',
    category: 'Governance & Security',
    description: 'Academic session management, institution branding, Cloudinary CDN, user permissions, and database backup.',
    actions: [
      { key: 'settings.view', label: 'View System Settings', description: 'Inspect institutional profile and active term' },
      { key: 'settings.manage', label: 'Update School Profile & Cloudinary', description: 'Modify school logo, motto, address, and Cloudinary keys' },
      { key: 'settings.sessions_manage', label: 'Manage Academic Sessions', description: 'Create, archive, and switch active academic terms' },
      { key: 'settings.rbac_manage', label: 'Manage RBAC Roles & Permissions', description: 'Assign granular access rights to users and roles' },
      { key: 'settings.system_reset', label: 'Reset System Database', description: 'Restore seed state for demonstration' }
    ]
  }
];

export const ROLE_DEFINITIONS: Record<UserRole, RolePermissionDefinition> = {
  admin: {
    role: 'admin',
    displayName: 'Super Administrator',
    description: 'Full institutional control, system settings, academic cycle configuration, and user permissions.',
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    defaultPermissions: ['*']
  },
  principal: {
    role: 'principal',
    displayName: 'Principal / Head of Institution',
    description: 'Executive academic authority, admission approvals, staff viewing, timetable & exam publishing, reports generation, and financial overview.',
    badgeColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
    defaultPermissions: [
      'admissions.view',
      'admissions.create',
      'admissions.edit',
      'admissions.approve',
      'students.view',
      'students.create',
      'students.edit',
      'students.export',
      'students.credentials',
      'teachers.view',
      'staff.view',
      'classes.view',
      'classes.manage',
      'attendance.view',
      'attendance.mark',
      'attendance.export',
      'examinations.view',
      'examinations.create',
      'examinations.enter_marks',
      'examinations.publish',
      'fees.view',
      'timetable.view',
      'timetable.manage',
      'announcements.view',
      'announcements.create',
      'announcements.delete',
      'reports.view',
      'reports.export',
      'documents.view',
      'documents.upload',
      'documents.delete',
      'audit_logs.view'
    ]
  },
  teacher: {
    role: 'teacher',
    displayName: 'Teaching Faculty',
    description: 'Classroom leadership, daily student attendance for assigned class, subject-specific examination marks entry, student progress & fee record viewing.',
    badgeColor: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
    defaultPermissions: [
      'students.view',
      'classes.view',
      'attendance.view',
      'attendance.mark',
      'examinations.view',
      'examinations.enter_marks',
      'fees.view',
      'timetable.view',
      'announcements.view',
      'documents.view',
      'documents.upload'
    ]
  },
  student: {
    role: 'student',
    displayName: 'Student / Parent Portal',
    description: 'Self-service academic access: personal report cards, attendance calendar, monthly fee challans & receipts, and timetables.',
    badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
    defaultPermissions: [
      'students.view_own',
      'attendance.view_own',
      'examinations.view_own',
      'fees.view_own',
      'timetable.view',
      'announcements.view',
      'documents.view'
    ]
  },
  staff: {
    role: 'staff',
    displayName: 'Accounts & Administrative Staff',
    description: 'Front-desk operations, fee voucher generation, payment collection, student registration, and repository document management.',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    defaultPermissions: [
      'admissions.view',
      'admissions.create',
      'admissions.edit',
      'students.view',
      'students.create',
      'students.edit',
      'students.export',
      'fees.view',
      'fees.generate_vouchers',
      'fees.collect_payment',
      'fees.manage_structures',
      'attendance.view',
      'timetable.view',
      'announcements.view',
      'documents.view',
      'documents.upload',
      'reports.view'
    ]
  }
};

export function checkUserPermission(user: { role: UserRole; permissions: string[] } | null, requiredPermission: string): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (user.permissions.includes('*')) return true;
  if (user.permissions.includes(requiredPermission)) return true;

  // Check wildcard module match, e.g. "admissions.*" or "admissions.view"
  const [moduleKey] = requiredPermission.split('.');
  if (user.permissions.includes(`${moduleKey}.*`) || user.permissions.includes(moduleKey)) return true;

  // Fallback to role default permissions
  const roleDef = ROLE_DEFINITIONS[user.role];
  if (roleDef && roleDef.defaultPermissions.includes(requiredPermission)) {
    return true;
  }
  if (roleDef && roleDef.defaultPermissions.includes('*')) {
    return true;
  }

  return false;
}
