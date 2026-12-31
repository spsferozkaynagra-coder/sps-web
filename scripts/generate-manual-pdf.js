import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import fs from 'fs';
import path from 'path';

console.log('Generating Supreme Public School ERP User Manual PDF...');

const doc = new jsPDF({
  orientation: 'portrait',
  unit: 'mm',
  format: 'a4'
});

const pageWidth = doc.internal.pageSize.getWidth();
const pageHeight = doc.internal.pageSize.getHeight();
const margin = 15;
const contentWidth = pageWidth - margin * 2;

// Primary Brand Colors
const primaryBlue = [37, 99, 235];   // #2563EB
const darkNavy = [15, 23, 42];       // #0F172A
const accentGreen = [16, 185, 129];  // #10B981
const textDark = [30, 41, 59];       // #1E293B
const lightBg = [248, 250, 252];     // #F8FAFC
const borderGray = [226, 232, 240];  // #E2E8F0

let pageNumber = 1;

function addHeaderFooter(doc, title = 'SUPREME PUBLIC SCHOOL — SYSTEM USER MANUAL') {
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    
    // Skip header and footer on cover page
    if (i === 1) continue;

    // Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(title, margin, 10);
    doc.setFont('helvetica', 'normal');
    doc.text('Version 1.0 (2026)', pageWidth - margin, 10, { align: 'right' });
    doc.setDrawColor(...borderGray);
    doc.setLineWidth(0.3);
    doc.line(margin, 12, pageWidth - margin, 12);

    // Footer
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('Supreme Public School • Feroz Kay Nagra, Pasrur, Sialkot', margin, pageHeight - 8);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 8, { align: 'right' });
  }
}

// -------------------------------------------------------------
// PAGE 1: COVER PAGE
// -------------------------------------------------------------

// Cover Dark Background Banner
doc.setFillColor(...darkNavy);
doc.rect(0, 0, pageWidth, pageHeight, 'F');

// Decorative Top Gradient Line
doc.setFillColor(...primaryBlue);
doc.rect(0, 0, pageWidth, 8, 'F');
doc.setFillColor(...accentGreen);
doc.rect(0, 8, pageWidth, 3, 'F');

// Logo Badge
doc.setFillColor(...primaryBlue);
doc.roundedRect(margin, 35, 28, 28, 5, 5, 'F');
doc.setTextColor(255, 255, 255);
doc.setFont('helvetica', 'bold');
doc.setFontSize(18);
doc.text('SPS', margin + 14, 52, { align: 'center' });

// Header Titles
doc.setFont('helvetica', 'bold');
doc.setFontSize(26);
doc.setTextColor(255, 255, 255);
doc.text('SUPREME PUBLIC SCHOOL', margin, 78);

doc.setFontSize(14);
doc.setTextColor(59, 130, 246); // #3B82F6
doc.text('School ERP & Institutional Management System', margin, 86);

doc.setDrawColor(51, 65, 85);
doc.setLineWidth(0.5);
doc.line(margin, 94, pageWidth - margin, 94);

// Main Manual Title Card
doc.setFillColor(30, 41, 59);
doc.roundedRect(margin, 104, contentWidth, 55, 4, 4, 'F');
doc.setDrawColor(59, 130, 246);
doc.setLineWidth(0.8);
doc.roundedRect(margin, 104, contentWidth, 55, 4, 4, 'S');

doc.setFontSize(18);
doc.setTextColor(255, 255, 255);
doc.text('ADMINISTRATOR & USER MANUAL', margin + 10, 122);

doc.setFontSize(10);
doc.setFont('helvetica', 'normal');
doc.setTextColor(203, 213, 225);
doc.text('Comprehensive Operational Guide, Architecture Reference, & Module Handbook', margin + 10, 132);

doc.setFillColor(16, 185, 129);
doc.roundedRect(margin + 10, 140, 45, 8, 2, 2, 'F');
doc.setFontSize(8);
doc.setFont('helvetica', 'bold');
doc.setTextColor(255, 255, 255);
doc.text('OFFICIAL DOCUMENT', margin + 32.5, 145.5, { align: 'center' });

// System Metadata Box
doc.setFillColor(15, 23, 42);
doc.roundedRect(margin, 170, contentWidth, 65, 3, 3, 'F');
doc.setDrawColor(51, 65, 85);
doc.setLineWidth(0.4);
doc.roundedRect(margin, 170, contentWidth, 65, 3, 3, 'S');

doc.setFontSize(10);
doc.setFont('helvetica', 'bold');
doc.setTextColor(59, 130, 246);
doc.text('DOCUMENT INFORMATION & SYSTEM METADATA', margin + 8, 180);

doc.setFont('helvetica', 'normal');
doc.setFontSize(9);
doc.setTextColor(226, 232, 240);

const metadata = [
  ['Institution:', 'Supreme Public School, Pasrur'],
  ['Location:', 'Feroz Kay Nagra, Tehsil Pasrur, District Sialkot, Punjab'],
  ['Document Version:', 'Version 1.0 (Production Release)'],
  ['Academic Session:', '2025–2026'],
  ['Release Date:', 'August 2026'],
  ['Target Audience:', 'Administrators, Principals, Teachers, Staff & Students']
];

let metaY = 188;
metadata.forEach(([label, value]) => {
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(148, 163, 184);
  doc.text(label, margin + 8, metaY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(255, 255, 255);
  doc.text(value, margin + 48, metaY);
  metaY += 6;
});

// Footer Cover Note
doc.setFontSize(8);
doc.setTextColor(148, 163, 184);
doc.text('© 2026 Supreme Public School. All rights reserved.', margin, pageHeight - 20);
doc.text('Empowering Learning. Powering Success.', margin, pageHeight - 15);


// -------------------------------------------------------------
// HELPER FOR NEW PAGES
// -------------------------------------------------------------
let currentY = margin;

function startNewPage() {
  doc.addPage();
  currentY = 20;
}

function checkY(neededSpace = 25) {
  if (currentY + neededSpace > pageHeight - 20) {
    startNewPage();
  }
}

function renderSectionHeader(numberStr, titleStr) {
  checkY(20);
  doc.setFillColor(...primaryBlue);
  doc.roundedRect(margin, currentY, 8, 8, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text(numberStr, margin + 4, currentY + 5.5, { align: 'center' });

  doc.setFontSize(13);
  doc.setTextColor(...darkNavy);
  doc.text(titleStr, margin + 12, currentY + 6);

  currentY += 10;
  doc.setDrawColor(...primaryBlue);
  doc.setLineWidth(0.5);
  doc.line(margin, currentY, pageWidth - margin, currentY);
  currentY += 6;
}

function renderSubHeader(titleStr) {
  checkY(15);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...primaryBlue);
  doc.text(titleStr, margin, currentY);
  currentY += 5;
}

function renderParagraph(textStr) {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...textDark);
  const lines = doc.splitTextToSize(textStr, contentWidth);
  checkY(lines.length * 4.5 + 4);
  doc.text(lines, margin, currentY);
  currentY += lines.length * 4.5 + 3;
}

function renderNoteBox(titleStr, bodyStr, type = 'info') {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const lines = doc.splitTextToSize(bodyStr, contentWidth - 12);
  const boxHeight = lines.length * 4 + 10;
  checkY(boxHeight + 4);

  let bgColor = [239, 246, 255]; // light blue
  let borderColor = [59, 130, 246];
  let titleColor = [29, 78, 216];

  if (type === 'warning') {
    bgColor = [254, 243, 199];
    borderColor = [245, 158, 11];
    titleColor = [180, 83, 9];
  } else if (type === 'success') {
    bgColor = [236, 253, 245];
    borderColor = [16, 185, 129];
    titleColor = [4, 120, 87];
  }

  doc.setFillColor(...bgColor);
  doc.roundedRect(margin, currentY, contentWidth, boxHeight, 2, 2, 'F');
  doc.setDrawColor(...borderColor);
  doc.setLineWidth(0.4);
  doc.roundedRect(margin, currentY, contentWidth, boxHeight, 2, 2, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...titleColor);
  doc.text(titleStr, margin + 6, currentY + 5.5);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...textDark);
  doc.text(lines, margin + 6, currentY + 10);

  currentY += boxHeight + 4;
}

function renderModuleCard({ name, purpose, whoCanAccess, features, steps, actions, notes }) {
  checkY(40);
  renderSubHeader(`Module: ${name}`);
  renderParagraph(`• Purpose: ${purpose}`);
  renderParagraph(`• Who Can Access: ${whoCanAccess}`);
  
  if (features && features.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...darkNavy);
    doc.text('Key Features:', margin, currentY);
    currentY += 4.5;

    features.forEach(feat => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...textDark);
      const featLines = doc.splitTextToSize(`- ${feat}`, contentWidth - 5);
      checkY(featLines.length * 4);
      doc.text(featLines, margin + 3, currentY);
      currentY += featLines.length * 4;
    });
    currentY += 2;
  }

  if (steps && steps.length > 0) {
    checkY(15);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...darkNavy);
    doc.text('Step-by-Step Usage Instructions:', margin, currentY);
    currentY += 4.5;

    steps.forEach((step, idx) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...textDark);
      const stepLines = doc.splitTextToSize(`${idx + 1}. ${step}`, contentWidth - 5);
      checkY(stepLines.length * 4);
      doc.text(stepLines, margin + 3, currentY);
      currentY += stepLines.length * 4;
    });
    currentY += 2;
  }

  if (actions && actions.length > 0) {
    checkY(15);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...darkNavy);
    doc.text('Available Buttons & Actions:', margin, currentY);
    currentY += 4.5;

    actions.forEach(action => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...textDark);
      const actLines = doc.splitTextToSize(`• [ ${action.label} ]: ${action.description}`, contentWidth - 5);
      checkY(actLines.length * 4);
      doc.text(actLines, margin + 3, currentY);
      currentY += actLines.length * 4;
    });
    currentY += 2;
  }

  if (notes) {
    renderNoteBox('Important Note', notes, 'info');
  }
  currentY += 4;
}


// -------------------------------------------------------------
// PAGE 2: TABLE OF CONTENTS & INTRODUCTION
// -------------------------------------------------------------
startNewPage();

renderSectionHeader('TOC', 'Table of Contents');

const tocItems = [
  ['1', 'Project Introduction', 'Page 3'],
  ['2', 'System Overview & Architecture', 'Page 3'],
  ['3', 'Key Features & Capabilities', 'Page 3'],
  ['4', 'Getting Started & Portal Access', 'Page 4'],
  ['5', 'Login & Authentication Workflows', 'Page 4'],
  ['6', 'User Roles & Permissions (RBAC)', 'Page 4'],
  ['7', 'Dashboard Overview & Metrics', 'Page 5'],
  ['8', 'Admissions Management Module', 'Page 5'],
  ['9', 'Student Management Module', 'Page 6'],
  ['10', 'Teacher Management Module', 'Page 6'],
  ['11', 'Staff Management Module', 'Page 7'],
  ['12', 'Academic Management & Classes/Sections', 'Page 7'],
  ['13', 'Subjects & Curriculum Allocation', 'Page 8'],
  ['14', 'Timetable & Period Schedule', 'Page 8'],
  ['15', 'Attendance Management (Student & Teacher)', 'Page 8'],
  ['16', 'Examination Management & Date Sheets', 'Page 9'],
  ['17', 'Results, Marks Entry & Transcripts', 'Page 9'],
  ['18', 'Fee Management & Structures', 'Page 10'],
  ['19', 'Fee Vouchers & WhatsApp Proof Flow', 'Page 10'],
  ['20', 'Notices & Priority Announcements', 'Page 11'],
  ['21', 'School Leaving & Staff Service Certificates', 'Page 11'],
  ['22', 'Institutional Document Repository', 'Page 12'],
  ['23', 'Reports, Analytics & Transcripts', 'Page 12'],
  ['24', 'Settings, Profile & Realtime Cloud Sync', 'Page 13'],
  ['25', 'Audit Logs & Security Threat Matrix', 'Page 13'],
  ['26', 'Role-Based Access Control (RBAC) Grid', 'Page 14'],
  ['27', 'Important End-to-End System Workflows', 'Page 14'],
  ['28', 'Troubleshooting & Support Guide', 'Page 15'],
  ['29', 'Frequently Asked Questions (FAQ) & Technical Specs', 'Page 15']
];

autoTable(doc, {
  startY: currentY,
  head: [['Sec #', 'Section Title', 'Page Reference']],
  body: tocItems,
  theme: 'striped',
  headStyles: { fillColor: primaryBlue, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
  bodyStyles: { fontSize: 8, textColor: textDark },
  columnStyles: { 0: { cellWidth: 15 }, 1: { cellWidth: 130 }, 2: { cellWidth: 30, halign: 'right' } },
  margin: { left: margin, right: margin }
});

currentY = doc.lastAutoTable.finalY + 10;

// -------------------------------------------------------------
// SECTION 1: PROJECT INTRODUCTION
// -------------------------------------------------------------
renderSectionHeader('1', 'Project Introduction');
renderParagraph(
  'Supreme Public School Management System (SPS ERP v1.0) is a premier institutional software platform engineered for Supreme Public School, Feroz Kay Nagra, Tehsil Pasrur, District Sialkot. The system unifies admissions, student academic histories, teacher assignments, daily attendance roll call, term examinations, fee voucher generation, certificate issuance, and real-time cloud data synchronization under one dark-theme, responsive interface.'
);
renderParagraph(
  'Guided by the institutional tagline "Empowering Learning. Powering Success.", this software empowers school administrators, principals, teachers, staff members, and parents to execute daily administrative and academic routines with complete transparency, role-based security, and zero data friction.'
);

// -------------------------------------------------------------
// SECTION 2: SYSTEM OVERVIEW
// -------------------------------------------------------------
renderSectionHeader('2', 'System Overview & Tech Stack');
renderParagraph(
  'The ERP application is built upon a high-performance modern web framework stack:'
);
renderParagraph('• Frontend: React 18+, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, and Motion transitions.');
renderParagraph('• Backend: Node.js Express server handling server-side rendering, routing proxy, and secure API endpoints.');
renderParagraph('• Persistence Layer: Dual-mode architecture supporting local offline state and Realtime Firebase Firestore cloud persistence.');
renderParagraph('• Cloud Assets: Cloudinary image CDN integration for student photos, staff documents, and official institutional uploads.');
renderParagraph('• PWA Mobile Support: Native Progressive Web App manifest enabling 1-tap installation on Android and iOS home screens.');

// -------------------------------------------------------------
// SECTION 3: KEY FEATURES
// -------------------------------------------------------------
renderSectionHeader('3', 'Key Features & Capabilities');
renderParagraph('1. Multi-Role Portals: Custom tailored dashboards for Admin, Principal, Teacher, Student, and Staff roles.');
renderParagraph('2. Automated Student & Teacher Code Generation: Format SPS-2025-001 for students and TCH-101 for teachers.');
renderParagraph('3. Direct Fee Voucher & WhatsApp Gateway: Generate itemized monthly fee bills and dispatch payment proofs directly to WhatsApp.');
renderParagraph('4. Examination & Printable Result Cards: Automatic percentage & grade computation with A4 printable report card templates.');
renderParagraph('5. School Leaving & Staff Certificates: Instant issuance of official School Leaving Certificates (SLC) and Staff Resignation/Service Certificates.');
renderParagraph('6. Security & Audit Logging: Realtime tracking of user actions, threat detection levels, and IP logs.');

// -------------------------------------------------------------
// SECTION 4: GETTING STARTED
// -------------------------------------------------------------
startNewPage();
renderSectionHeader('4', 'Getting Started & Portal Access');
renderParagraph(
  'To access the Supreme Public School ERP System, open your web browser (Google Chrome, Microsoft Edge, Mozilla Firefox, or Apple Safari) and navigate to the portal address.'
);
renderParagraph(
  'For smartphone users, tap the "Install App" button in the header bar or select "Add to Home Screen" from your browser menu to install the SPS Mobile App shortcut.'
);

// -------------------------------------------------------------
// SECTION 5: LOGIN & AUTHENTICATION
// -------------------------------------------------------------
renderSectionHeader('5', 'Login & Authentication Workflows');
renderParagraph(
  '1. Open the login page and select your designated role (Admin, Principal, Teacher, Student, or Staff).'
);
renderParagraph('2. Enter your authorized Email or Username along with your Password.');
renderParagraph('3. Click "Sign In to ERP Portal". Upon verification, you will be redirected to your specific portal dashboard.');
renderParagraph('4. For student login, credentials can be obtained from the Student Management module or Student Credentials Modal.');

renderNoteBox(
  'Security Notice',
  'Passphrases and portal credentials should never be shared across roles. Super Admins can reset user passwords anytime through the User Management module.',
  'warning'
);

// -------------------------------------------------------------
// SECTION 6: USER ROLES & PERMISSIONS
// -------------------------------------------------------------
renderSectionHeader('6', 'User Roles & Permissions (RBAC)');
const roleTableData = [
  ['Super Admin', 'Full system access, user creation, RBAC configuration, audit logs, database sync & settings.'],
  ['Admin', 'Admissions review, student/teacher directory management, fee voucher generation, examination control.'],
  ['Principal', 'Academic oversight, teacher class assignment review, examination publishing, certificate approvals.'],
  ['Teacher', 'Daily class attendance roll call, entering subject test/exam marks, viewing assigned timetables.'],
  ['Student / Parent', 'Viewing personal attendance records, downloading fee vouchers, checking result cards & announcements.'],
  ['Staff', 'Module access based on department (Accountant, Librarian, Receptionist, IT Staff).']
];

autoTable(doc, {
  startY: currentY,
  head: [['Role Title', 'Authorized Responsibilities & Scope']],
  body: roleTableData,
  theme: 'grid',
  headStyles: { fillColor: darkNavy, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
  bodyStyles: { fontSize: 8, textColor: textDark },
  columnStyles: { 0: { cellWidth: 35, fontStyle: 'bold' }, 1: { cellWidth: 140 } },
  margin: { left: margin, right: margin }
});
currentY = doc.lastAutoTable.finalY + 8;

// -------------------------------------------------------------
// SECTION 7: DASHBOARD OVERVIEW
// -------------------------------------------------------------
renderSectionHeader('7', 'Dashboard Overview & Operational Metrics');
renderParagraph(
  'The Admin & Principal Operational Dashboard presents real-time institutional metrics at a glance:'
);
renderParagraph('• Active Student Count: Total currently enrolled active students.');
renderParagraph('• Today\'s Attendance %: Combined percentage of present students and faculty members.');
renderParagraph('• Pending Admissions: Incoming applications requiring review and document verification.');
renderParagraph('• Fee Revenue Collection: Total collected PKR vs pending outstanding balance.');
renderParagraph('• Operational Shortcuts: 1-tap navigation to Enroll Student, Mark Attendance, Fee Vouchers, Admissions, Examinations, and Announcements.');

// -------------------------------------------------------------
// SECTION 8: ADMISSIONS MANAGEMENT
// -------------------------------------------------------------
startNewPage();
renderSectionHeader('8', 'Admissions Management Module');
renderModuleCard({
  name: 'Admissions Management',
  purpose: 'Streamline incoming student registration, online application reviews, document uploads, and enrollment.',
  whoCanAccess: 'Super Admin, Admin, Principal, Staff (Receptionist)',
  features: [
    'Online Admission Form submission with candidate photo upload.',
    '7-Section detailed applicant profile: Personal, Contact, Academic, Guardian, Emergency, Document Checklist, Declaration.',
    'Cloudinary CDN integration for proof documents (B-Form, Leaving Certificate, Report Cards).',
    'Application status pipeline: Pending ➔ Under Review ➔ Approved / Rejected ➔ Enrolled.',
    'Automatic portal credentials generation (Username, Password, Student Code) upon enrollment.'
  ],
  steps: [
    'Navigate to Admissions module from sidebar.',
    'Click "+ New Admission Form" to open the 7-step admission modal.',
    'Fill student personal details, father/mother information, and select applied class.',
    'Upload student profile photo and attach scanned verification documents.',
    'Click "Submit Admission Application".',
    'In the application list, review pending files and click "Approve & Enroll Student".',
    'Assign Class, Section, and Roll Number, then click "Complete Enrollment".'
  ],
  actions: [
    { label: '+ New Admission Form', description: 'Opens new applicant entry form.' },
    { label: 'Review / View Profile', description: 'Examines applicant data and attached documents.' },
    { label: 'Approve & Enroll', description: 'Promotes applicant to active student status and assigns roll number.' },
    { label: 'Print Admission Slip', description: 'Generates official A4 admission slip for parents.' }
  ],
  notes: 'Enrolling a student automatically provisions a student portal account and generates an official student code (e.g. SPS-2025-001).'
});

// -------------------------------------------------------------
// SECTION 9: STUDENT MANAGEMENT
// -------------------------------------------------------------
renderSectionHeader('9', 'Student Management Module');
renderModuleCard({
  name: 'Student Management',
  purpose: 'Central directory for searching, managing, promoting, and editing all student profiles and credentials.',
  whoCanAccess: 'Super Admin, Admin, Principal, Teacher (Read-only for assigned classes)',
  features: [
    'Comprehensive filter by Class, Section, Academic Session, and Search by Name or Roll Number.',
    'Student Portal Credentials Card generator with single-click credentials reset.',
    'Academic History tracker displaying past class performance, attendance, and grades.',
    'Status management: Active, Graduated, Transferred, Withdrawn, or Suspended.'
  ],
  steps: [
    'Select "Students" from the main navigation menu.',
    'Use top filter dropdowns to select Class (e.g. Class 9) and Section (e.g. Section A).',
    'Click any student row or "View Profile" to inspect full guardian and contact details.',
    'Click "Portal Credentials" button to view or print the student\'s login slip.',
    'Click "Edit Profile" to update contact details, address, or guardian phone numbers.'
  ],
  actions: [
    { label: '+ Add Student', description: 'Manual direct student creation.' },
    { label: 'Portal Credentials', description: 'Displays username, default password, and student login URL.' },
    { label: 'Academic History', description: 'Opens historic session progress and annual report cards.' },
    { label: 'Print Student Card', description: 'Generates official laminated student ID card layout.' }
  ]
});

// -------------------------------------------------------------
// SECTION 10: TEACHER MANAGEMENT
// -------------------------------------------------------------
startNewPage();
renderSectionHeader('10', 'Teacher Management Module');
renderModuleCard({
  name: 'Teacher / Faculty Management',
  purpose: 'Manage school faculty directory, designations, qualifications, subject assignments, and class allocations.',
  whoCanAccess: 'Super Admin, Admin, Principal',
  features: [
    'Teacher profile management with unique teacher codes (e.g. TCH-101).',
    'Multi-subject and multi-class assignment allocation (e.g. Math in Class 9A, Physics in Class 10B).',
    'Employment status tracking: Active, On Leave, Inactive.',
    'Contact directory with CNIC, qualification, and experience details.'
  ],
  steps: [
    'Open Teachers module from sidebar.',
    'Click "+ Register New Teacher" to enter a new faculty member.',
    'Fill full name, email, phone number, qualification, experience, and designation.',
    'In the Subject Assignment section, select target classes and subjects.',
    'Click "Save Teacher Profile".'
  ],
  actions: [
    { label: '+ Register New Teacher', description: 'Creates a new faculty account and profile.' },
    { label: 'Assign Classes', description: 'Maps teacher to specific subjects, classes, and sections.' },
    { label: 'View Schedule', description: 'Displays teacher\'s weekly assigned timetable.' }
  ]
});

// -------------------------------------------------------------
// SECTION 11: STAFF MANAGEMENT
// -------------------------------------------------------------
renderSectionHeader('11', 'Staff Management Module');
renderModuleCard({
  name: 'Administrative Staff Management',
  purpose: 'Manage non-teaching administrative staff including Accountants, Librarians, IT Staff, and Security personnel.',
  whoCanAccess: 'Super Admin, Admin, Principal',
  features: [
    'Staff registration with department categories: Accountant, Receptionist, Librarian, IT Staff, Clerk, Security.',
    'Module permission mapping based on staff duties.',
    'Staff Hiring Form modal and automatic Staff Resignation / Service Certificate generation.'
  ],
  steps: [
    'Navigate to "Staff Management" from sidebar.',
    'Click "+ Hire Staff Member" to open hiring modal.',
    'Enter staff details, department, designation, and salary.',
    'Save profile. When a staff member resigns, click "Issue Service Certificate" to generate an official exit document.'
  ],
  actions: [
    { label: '+ Hire Staff Member', description: 'Registers non-teaching employee.' },
    { label: 'Issue Service Certificate', description: 'Generates official printable experience & service certificate.' }
  ]
});

// -------------------------------------------------------------
// SECTION 12: ACADEMIC MANAGEMENT
// -------------------------------------------------------------
startNewPage();
renderSectionHeader('12', 'Academic Management & Classes/Sections');
renderModuleCard({
  name: 'Classes & Sections Management',
  purpose: 'Configure institutional academic hierarchy, grade levels, class sections, room numbers, and capacity limits.',
  whoCanAccess: 'Super Admin, Admin, Principal',
  features: [
    'Class creation (e.g. Playgroup, Nursery, Prep, Class 1 through Class 10).',
    'Multiple sections per class (e.g. Section A, Section B, Section C).',
    'Max student capacity enforcement and classroom room number allocation.',
    'Class Teacher designation mapping.'
  ],
  steps: [
    'Open "Classes & Sections" module.',
    'Click "+ Add Class" or select an existing class to view sections.',
    'Click "+ Add Section", enter section name (e.g. Section A), max capacity (e.g. 40), and room number.',
    'Select a Class Teacher from the faculty dropdown and click "Save Section".'
  ],
  actions: [
    { label: '+ Add Class', description: 'Creates a new grade level.' },
    { label: '+ Add Section', description: 'Creates a section within a class.' },
    { label: 'Assign Class Teacher', description: 'Designates lead teacher for the section.' }
  ]
});

// -------------------------------------------------------------
// SECTION 13: SUBJECTS MANAGEMENT
// -------------------------------------------------------------
renderSectionHeader('13', 'Subjects & Curriculum Allocation');
renderModuleCard({
  name: 'Subjects Management',
  purpose: 'Define class curriculum, core vs elective subjects, subject codes, total marks, and passing criteria.',
  whoCanAccess: 'Super Admin, Admin, Principal',
  features: [
    'Subject code assignment (e.g. MTH-09, PHY-10, ENG-08).',
    'Default total marks (e.g. 100) and passing marks threshold (e.g. 33 or 40).',
    'Subject teacher allocation per section.'
  ],
  steps: [
    'Navigate to "Subjects" tab in Academic module.',
    'Select target Class from the filter dropdown.',
    'Click "+ Add Subject", specify subject name, code, total marks, and passing percentage.',
    'Assign default subject teacher and click "Save Subject".'
  ],
  actions: [
    { label: '+ Add Subject', description: 'Registers a new course subject for a class.' },
    { label: 'Edit Marks Scheme', description: 'Updates total or passing marks.' }
  ]
});

// -------------------------------------------------------------
// SECTION 14: TIMETABLE MANAGEMENT
// -------------------------------------------------------------
renderSectionHeader('14', 'Timetable & Period Schedule');
renderModuleCard({
  name: 'Timetable & Class Schedule',
  purpose: 'Construct weekly period timetables for all classes and view teacher master schedules.',
  whoCanAccess: 'Super Admin, Admin, Principal, Teacher, Student',
  features: [
    'Support for 8 daily periods + Morning Assembly and Break/Recess slots.',
    'Day-wise schedule view (Monday through Saturday).',
    'Conflict checking to prevent double-booking teachers or rooms.',
    'Printable A4 Class Timetable and Teacher Timetable layouts.'
  ],
  steps: [
    'Open "Timetable" module.',
    'Select Class and Section, or filter by Teacher Name.',
    'Click on any empty period slot to assign subject, teacher, and room number.',
    'Click "Save Timetable Slot". Click "Print Timetable" for wall posting.'
  ],
  actions: [
    { label: 'Add Slot', description: 'Maps a subject/teacher to a specific period.' },
    { label: 'Print Timetable', description: 'Generates clean printable weekly schedule.' }
  ]
});

// -------------------------------------------------------------
// SECTION 15: ATTENDANCE MANAGEMENT
// -------------------------------------------------------------
startNewPage();
renderSectionHeader('15', 'Attendance Management (Student & Teacher)');
renderModuleCard({
  name: 'Attendance Management',
  purpose: 'Record daily morning roll call for students and log faculty check-in/check-out status.',
  whoCanAccess: 'Super Admin, Admin, Principal, Teacher (Assigned classes)',
  features: [
    'Status options: Present, Absent, Late, Leave.',
    'Class-wise batch roll call grid with 1-click "Mark All Present".',
    'Automatic attendance percentage calculation per student per month.',
    'Teacher & Staff daily attendance sheet with check-in timestamps.',
    'Absentee summary alerts.'
  ],
  steps: [
    'Navigate to "Attendance" module.',
    'Select Date (defaults to today), Class, and Section.',
    'The student list will populate. Mark status toggles for each student.',
    'Add optional remarks for absent or leave students.',
    'Click "Submit Attendance Sheet". Attendance figures immediately sync to student progress analytics.'
  ],
  actions: [
    { label: 'Mark All Present', description: 'Quick-fills all students as Present.' },
    { label: 'Submit Attendance Sheet', description: 'Saves daily roll call records.' },
    { label: 'Teacher Attendance Tab', description: 'Switches to faculty check-in log.' }
  ]
});

// -------------------------------------------------------------
// SECTION 16: EXAMINATION MANAGEMENT
// -------------------------------------------------------------
renderSectionHeader('16', 'Examination Management & Date Sheets');
renderModuleCard({
  name: 'Examination Management',
  purpose: 'Schedule academic exam terms (Midterm, Final, Monthly Test, Weekly Quiz), build date sheets, and allocate rooms.',
  whoCanAccess: 'Super Admin, Admin, Principal, Teacher',
  features: [
    'Exam types: Weekly Test, Monthly Test, Mid Term, Final Term, Annual Exam.',
    'Date Sheet builder mapping exam dates, start/end times, and room numbers per subject.',
    'Live Exam Banner integration alerting users of ongoing active exams.',
    'Printable Date Sheet for distribution to students.'
  ],
  steps: [
    'Open "Examinations" module.',
    'Click "+ Schedule New Exam", enter exam title, select session, and set start/end dates.',
    'Click "Manage Date Sheet" for the scheduled exam.',
    'Add exam slots for each subject, setting date, time (e.g. 08:30 AM - 11:30 AM), and room number.',
    'Click "Publish Date Sheet" to make it visible across student portals.'
  ],
  actions: [
    { label: '+ Schedule New Exam', description: 'Creates a new examination term.' },
    { label: 'Build Date Sheet', description: 'Configures subject exam schedule.' },
    { label: 'Print Date Sheet', description: 'Generates official printable examination schedule.' }
  ]
});

// -------------------------------------------------------------
// SECTION 17: RESULTS & MARKS ENGINE
// -------------------------------------------------------------
startNewPage();
renderSectionHeader('17', 'Results, Marks Entry & Report Cards');
renderModuleCard({
  name: 'Results & Marks Engine',
  purpose: 'Record subject exam marks, compute total percentages, assign grades (A+, A, B, C, F), and generate printable report cards.',
  whoCanAccess: 'Super Admin, Admin, Principal, Teacher (Assigned subjects)',
  features: [
    'Subject-wise batch marks entry matrix with total marks validation.',
    'Automatic grade assignment logic:',
    '  - 90% and above ➔ A+ (Outstanding)',
    '  - 80% to 89% ➔ A (Excellent)',
    '  - 70% to 79% ➔ B (Good)',
    '  - 50% to 69% ➔ C (Satisfactory)',
    '  - Below 50% ➔ F (Fail)',
    'Individual student Printable Report Card with subject breakdown, position in class, teacher remarks, and principal signoff.',
    'Batch Report Card Generator for printing entire class result cards in one click.'
  ],
  steps: [
    'Navigate to "Results & Marks" in Examinations module.',
    'Select Exam Term, Class, Section, and Subject.',
    'Enter obtained marks for each student in the grid.',
    'Click "Save & Calculate Grades".',
    'To print report cards, click "Batch Print Report Cards" or select an individual student and click "Print Result Card".'
  ],
  actions: [
    { label: 'Save Marks Sheet', description: 'Stores subject marks and updates overall percentages.' },
    { label: 'Print Result Card', description: 'Opens single-student A4 printable transcript.' },
    { label: 'Batch Report Cards', description: 'Generates printable result cards for the entire class.' }
  ]
});

// -------------------------------------------------------------
// SECTION 18: FEE MANAGEMENT
// -------------------------------------------------------------
renderSectionHeader('18', 'Fee Management & Structures');
renderModuleCard({
  name: 'Fee Management & Class Structures',
  purpose: 'Define monthly fee structures per class and track fee collections vs outstanding balances.',
  whoCanAccess: 'Super Admin, Admin, Principal, Staff (Accountant)',
  features: [
    'Itemized fee breakdown: Tuition Fee, Admission Fee, Exam Fee, Transport Fee, Library Fee, Lab Fee, Other Charges.',
    'Class-wise fee structure templates.',
    'Late payment daily fine rules.'
  ],
  steps: [
    'Open "Fee Management" module.',
    'Click "Fee Structures" tab and click "+ Define Fee Structure".',
    'Select Class and specify monthly tuition fee, lab charges, exam fee, etc.',
    'Click "Save Fee Structure". This structure will be used for auto voucher generation.'
  ],
  actions: [
    { label: '+ Define Fee Structure', description: 'Creates fee billing template for a class.' },
    { label: 'Edit Structure', description: 'Updates tuition or facility fees.' }
  ]
});

// -------------------------------------------------------------
// SECTION 19: FEE VOUCHERS & WHATSAPP
// -------------------------------------------------------------
startNewPage();
renderSectionHeader('19', 'Fee Vouchers & Payment Workflows');
renderModuleCard({
  name: 'Fee Vouchers & Payment Gateway',
  purpose: 'Issue monthly student fee vouchers, record payments (Cash, Bank, JazzCash, Easypaisa), and dispatch pre-filled WhatsApp receipts.',
  whoCanAccess: 'Super Admin, Admin, Principal, Staff (Accountant), Student (View & Pay)',
  features: [
    'Bulk Fee Voucher Generator for entire school or selected class.',
    '3-Copy Official Fee Voucher layout (School Copy, Bank Copy, Student Copy).',
    'Multi-method payment options: Cash, Bank Transfer, JazzCash, Easypaisa, Credit Card.',
    'Pre-filled WhatsApp payment dispatch button opening WhatsApp Web/App with student fee details and payment instructions.',
    'Partial payment tracking and receipt issuance.'
  ],
  steps: [
    'In Fee Management module, click "Generate Monthly Vouchers".',
    'Select Billing Month (e.g. August 2026), Issue Date, and Due Date.',
    'Click "Generate Vouchers for All Active Students".',
    'When a parent submits payment proof, open voucher and click "Record Payment".',
    'Enter amount, payment method, and transaction reference #.',
    'Click "Save Payment & Send WhatsApp Proof" to notify the parent.'
  ],
  actions: [
    { label: 'Generate Monthly Vouchers', description: 'Bulk creates fee bills for all students.' },
    { label: 'Record Payment', description: 'Logs payment received and updates voucher status.' },
    { label: 'Send via WhatsApp', description: 'Launches WhatsApp with pre-filled payment acknowledgment.' },
    { label: 'Print 3-Copy Voucher', description: 'Prints A4 3-part bank/school fee voucher.' }
  ]
});

// -------------------------------------------------------------
// SECTION 20: NOTICES & ANNOUNCEMENTS
// -------------------------------------------------------------
renderSectionHeader('20', 'Notices & Announcements');
renderModuleCard({
  name: 'Notices & Circular Announcements',
  purpose: 'Publish institutional circulars, holiday notices, urgent alerts, and target specific audiences.',
  whoCanAccess: 'Super Admin, Admin, Principal',
  features: [
    'Priority levels: Urgent (Red alert), High (Amber), Normal (Blue).',
    'Target audience filtering: All Users, Teachers Only, Students Only, Staff Only, Specific Class.',
    'Expiry date configuration for automated archiving.'
  ],
  steps: [
    'Open "Announcements" module.',
    'Click "+ Post New Announcement".',
    'Enter title, detailed body description, select priority and target audience.',
    'Click "Publish Notice". Notice immediately displays on target user dashboards.'
  ],
  actions: [
    { label: '+ Post New Announcement', description: 'Creates new circular notice.' },
    { label: 'Archive Notice', description: 'Removes notice from active board.' }
  ]
});

// -------------------------------------------------------------
// SECTION 21: SCHOOL LEAVING CERTIFICATES
// -------------------------------------------------------------
startNewPage();
renderSectionHeader('21', 'School Leaving & Staff Service Certificates');
renderModuleCard({
  name: 'Leaving & Service Certificates',
  purpose: 'Generate official, tamper-proof printable School Leaving Certificates (SLC) for graduating/transferring students and Staff Service Certificates.',
  whoCanAccess: 'Super Admin, Admin, Principal',
  features: [
    'Official School Leaving Certificate format with registration #, conduct rating, cause of leaving, and promotion remarks.',
    'Staff Resignation & Service Certificate format detailing tenure, designation, conduct, and performance.',
    'Certificate Archive & Verification log storing all issued certificates.'
  ],
  steps: [
    'Open "Leaving Certificates" module.',
    'Click "+ Issue School Leaving Certificate".',
    'Select student from dropdown. System auto-fills admission date, class, and guardian info.',
    'Fill conduct evaluation (e.g. "Excellent"), reason for leaving (e.g. "Parent Transfer"), and promotion status.',
    'Click "Generate & Print Certificate".'
  ],
  actions: [
    { label: '+ Issue SLC', description: 'Opens student leaving certificate builder.' },
    { label: '+ Issue Staff Certificate', description: 'Opens staff service certificate builder.' },
    { label: 'Print Certificate', description: 'Outputs formal A4 framed certificate.' }
  ]
});

// -------------------------------------------------------------
// SECTION 22: DOCUMENTS REPOSITORY
// -------------------------------------------------------------
renderSectionHeader('22', 'Institutional Document Repository');
renderModuleCard({
  name: 'Documents Repository',
  purpose: 'Store institutional policies, syllabus PDFs, exam papers, and student/staff uploaded verification documents.',
  whoCanAccess: 'Super Admin, Admin, Principal, Teacher, Staff',
  features: [
    'Categorized document storage: Student Docs, Teacher Docs, Admission Docs, Institutional Policy.',
    'Role-based download permissions.',
    'Cloudinary CDN backing for fast file delivery.'
  ],
  steps: [
    'Navigate to "Documents" module.',
    'Select category tab (e.g. Institutional Policy or Student Records).',
    'Click "Upload New Document", select file, title, and access permissions.',
    'Click "Upload File".'
  ],
  actions: [
    { label: 'Upload Document', description: 'Adds file to institutional vault.' },
    { label: 'Download File', description: 'Fetches document from CDN.' }
  ]
});

// -------------------------------------------------------------
// SECTION 23: REPORTS & ANALYTICS
// -------------------------------------------------------------
startNewPage();
renderSectionHeader('23', 'Reports, Analytics & Transcripts');
renderModuleCard({
  name: 'Reports & Analytics Module',
  purpose: 'Generate comprehensive analytical reports covering academic pass rates, fee collection graphs, and attendance trends.',
  whoCanAccess: 'Super Admin, Admin, Principal',
  features: [
    'Academic Performance Analytics: Class-wise pass/fail ratios, top rankers, subject averages.',
    'Financial Intelligence: Fee collection bar charts, outstanding due reports, monthly revenue totals.',
    'Attendance Trends: Monthly student and teacher attendance percentage graphs.',
    'Export capabilities for offline review.'
  ],
  steps: [
    'Select "Reports & Analytics" from sidebar.',
    'Choose report type: Academic Summary, Financial Ledger, or Attendance Analytics.',
    'Select date range / academic session and click "Generate Report".',
    'Review interactive charts or click "Export / Print Report".'
  ],
  actions: [
    { label: 'Generate Academic Report', description: 'Calculates class performance metrics.' },
    { label: 'Financial Summary', description: 'Displays fee collections vs dues.' },
    { label: 'Export Data', description: 'Prints or saves analytical summaries.' }
  ]
});

// -------------------------------------------------------------
// SECTION 24: SETTINGS & REALTIME CLOUD SYNC
// -------------------------------------------------------------
renderSectionHeader('24', 'Settings, Profile & Realtime Cloud Sync');
renderModuleCard({
  name: 'Settings & Cloud Synchronization',
  purpose: 'Configure institutional school profile, logo, academic sessions, and manage Realtime Firebase Cloud Sync.',
  whoCanAccess: 'Super Admin, Admin',
  features: [
    'School Profile Management: Name, Address, Contact Phones, Email, Registration Number, Principal Name.',
    'Academic Session Controller: Switch current session (e.g. 2025–2026), set term dates.',
    'Firebase Firestore Cloud Sync: Realtime database synchronization modal showing sync progress, cloud backup, and status indicators.'
  ],
  steps: [
    'Open "Settings" from main menu.',
    'Update school official address, contact details, or motto.',
    'To sync data with Firebase Firestore, click "Sync Data to Cloud".',
    'Monitor sync progress bar until 100% completed.'
  ],
  actions: [
    { label: 'Save Settings', description: 'Updates institutional profile.' },
    { label: 'Sync Data to Cloud', description: 'Triggers Firebase Firestore real-time sync.' },
    { label: 'Switch Academic Session', description: 'Changes current active academic year.' }
  ]
});

// -------------------------------------------------------------
// SECTION 25: AUDIT LOGS & SECURITY THREAT MATRIX
// -------------------------------------------------------------
startNewPage();
renderSectionHeader('25', 'Audit Logs & Security Threat Matrix');
renderModuleCard({
  name: 'Audit Logs & System Security',
  purpose: 'Track all administrative and user actions across the system, log IP addresses, detect suspicious activity, and monitor threat levels.',
  whoCanAccess: 'Super Admin, Admin',
  features: [
    'Real-time Audit Trail logging user ID, user name, role, action taken, target module, IP address, and timestamp.',
    'Threat Severity Levels: INFO (Blue), WARNING (Amber), DANGER (Rose), CRITICAL (Red).',
    'Suspicious Activity Flagging: Automatic flagging of unauthorized login attempts or rapid data alterations.',
    'Filter logs by User, Action, Module, or Threat Level.'
  ],
  steps: [
    'Navigate to "Audit Logs" in Settings menu.',
    'Filter logs by module (e.g. Admissions, Fee Management, User Security) or severity level.',
    'Click on any log row to inspect detailed previous vs new value diffs and IP address.',
    'Click "Export Audit Log" for compliance archiving.'
  ],
  actions: [
    { label: 'Filter Logs', description: 'Narrows logs by module or threat level.' },
    { label: 'Flag Activity', description: 'Marks event for administrator security review.' },
    { label: 'Export Audit Log', description: 'Downloads audit log entries.' }
  ]
});

// -------------------------------------------------------------
// SECTION 26: ROLE-BASED ACCESS CONTROL MATRIX
// -------------------------------------------------------------
renderSectionHeader('26', 'Role-Based Access Control (RBAC) Matrix');
renderParagraph(
  'The following matrix defines module access rights across all 5 system roles:'
);

const rbacMatrixData = [
  ['Admissions Review', 'Full', 'Full', 'Read', 'None', 'None'],
  ['Student Management', 'Full', 'Full', 'Read (Class)', 'Own Profile', 'None'],
  ['Teacher Directory', 'Full', 'Full', 'Read', 'Read', 'None'],
  ['Attendance Logging', 'Full', 'Full', 'Create/Edit', 'Own View', 'Read'],
  ['Marks Entry', 'Full', 'Full', 'Create/Edit', 'Own View', 'None'],
  ['Fee Vouchers', 'Full', 'Full', 'None', 'Own View', 'Manage (Acc)'],
  ['Announcements', 'Create/Delete', 'Create/Delete', 'Read', 'Read', 'Read'],
  ['Certificates (SLC)', 'Create/Print', 'Create/Print', 'None', 'None', 'None'],
  ['User Accounts & RBAC', 'Full', 'None', 'None', 'None', 'None'],
  ['Audit Logs & Sync', 'Full', 'None', 'None', 'None', 'None']
];

autoTable(doc, {
  startY: currentY,
  head: [['Module / Function', 'Super Admin', 'Admin / Principal', 'Teacher', 'Student / Parent', 'Staff']],
  body: rbacMatrixData,
  theme: 'grid',
  headStyles: { fillColor: primaryBlue, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
  bodyStyles: { fontSize: 7.5, textColor: textDark },
  columnStyles: {
    0: { cellWidth: 45, fontStyle: 'bold' },
    1: { cellWidth: 26 },
    2: { cellWidth: 28 },
    3: { cellWidth: 26 },
    4: { cellWidth: 28 },
    5: { cellWidth: 27 }
  },
  margin: { left: margin, right: margin }
});
currentY = doc.lastAutoTable.finalY + 8;

// -------------------------------------------------------------
// SECTION 27: IMPORTANT SYSTEM WORKFLOWS
// -------------------------------------------------------------
startNewPage();
renderSectionHeader('27', 'Important System Workflows');

renderSubHeader('Workflow A: Student Admission to Active Enrollment');
renderParagraph('1. Parent submits Online Admission Form or Receptionist enters applicant details in Admissions module.');
renderParagraph('2. Candidate photo and verification documents are uploaded to Cloudinary.');
renderParagraph('3. Administrator reviews application, verifies B-Form and previous report card.');
renderParagraph('4. Admin clicks "Approve & Enroll Student", selects Class, Section, and assigns Roll Number.');
renderParagraph('5. System automatically provisions student credentials (Username: student_code, Password) and creates student profile.');

renderSubHeader('Workflow B: Examination, Marks Entry & Result Card Printing');
renderParagraph('1. Principal/Admin schedules examination (e.g. Midterm Exam 2026) and builds subject date sheet.');
renderParagraph('2. Teachers conduct exam and log in to Teacher Portal ➔ Results & Marks module.');
renderParagraph('3. Teacher selects Class, Subject, and enters obtained marks for students.');
renderParagraph('4. System auto-calculates total percentage, grade (A+, A, B, C, F), and pass/fail status.');
renderParagraph('5. Admin or Teacher clicks "Batch Report Cards" to print A4 official transcripts for parents.');

renderSubHeader('Workflow C: Monthly Fee Billing & WhatsApp Payment Proof');
renderParagraph('1. Accountant/Admin generates monthly fee vouchers in bulk for the active academic session.');
renderParagraph('2. Vouchers are printed (3-copy bank format) or viewed by parents on Student Portal.');
renderParagraph('3. Parent pays via Cash, Bank Transfer, JazzCash, or Easypaisa.');
renderParagraph('4. Accountant records payment in Fee Management and clicks "Send via WhatsApp".');
renderParagraph('5. System launches WhatsApp with pre-filled payment acknowledgment and updated zero-balance receipt.');

// -------------------------------------------------------------
// SECTION 28: TROUBLESHOOTING GUIDE
// -------------------------------------------------------------
renderSectionHeader('28', 'Troubleshooting & Support Guide');

const troubleData = [
  ['Unable to log in / Invalid Credentials', 'Ensure correct role is selected. Contact Admin to reset password via User Management module.'],
  ['Student or Teacher photo not loading', 'Verify internet connectivity for Cloudinary CDN assets. Re-upload photo via edit modal.'],
  ['Attendance sheet submission error', 'Check if roll call for the selected date, class, and section was already marked.'],
  ['Fee voucher total amount incorrect', 'Check Fee Structure template for the class in Fee Management module.'],
  ['PWA shortcut install not appearing', 'Use Chrome/Edge menu (3 dots) and tap "Add to Home Screen" or click "Install App" in header.']
];

autoTable(doc, {
  startY: currentY,
  head: [['Issue Description', 'Recommended Resolution']],
  body: troubleData,
  theme: 'striped',
  headStyles: { fillColor: darkNavy, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
  bodyStyles: { fontSize: 8, textColor: textDark },
  columnStyles: { 0: { cellWidth: 60, fontStyle: 'bold' }, 1: { cellWidth: 120 } },
  margin: { left: margin, right: margin }
});
currentY = doc.lastAutoTable.finalY + 8;

// -------------------------------------------------------------
// SECTION 29: FREQUENTLY ASKED QUESTIONS & TECH SPECS
// -------------------------------------------------------------
startNewPage();
renderSectionHeader('29', 'Frequently Asked Questions (FAQ) & Technical Overview');

renderSubHeader('Frequently Asked Questions');
renderParagraph('Q: How do I backup system data?');
renderParagraph('A: Go to Settings module and click "Sync Data to Cloud". All local records are synced to Firebase Firestore.');
renderParagraph('Q: Can teachers edit marks after saving?');
renderParagraph('A: Yes, teachers can update marks until the examination is officially marked as "Published" by the Principal.');
renderParagraph('Q: Is the system compatible with mobile devices?');
renderParagraph('A: Yes! The system is fully responsive and supports PWA home screen installation on Android and iOS.');

renderSubHeader('Technical Specs & Production Architecture');
renderParagraph('• Framework: Next.js / React 18 with Vite bundling & Node Express server.');
renderParagraph('• Database: Realtime Firebase Firestore & Local Storage synchronization.');
renderParagraph('• Storage CDN: Cloudinary for secure asset hosting.');
renderParagraph('• Document Engine: A4 vector document generation for Vouchers, SLCs, and System Manuals.');

renderNoteBox(
  'Institutional Compliance',
  'This user manual is property of Supreme Public School, Pasrur. Unauthorized reproduction or redistribution is prohibited. Supreme Public School ERP v1.0 (2026).',
  'success'
);

// Add Page Headers and Footers to all pages
addHeaderFooter(doc);

// Output Directory Path
const publicDir = path.join(process.cwd(), 'public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

const outputPath = path.join(publicDir, 'Supreme_Public_School_ERP_User_Manual.pdf');
const pdfBuffer = Buffer.from(doc.output('arraybuffer'));
fs.writeFileSync(outputPath, pdfBuffer);

console.log(`PDF Manual successfully generated at: ${outputPath}`);
console.log(`File size: ${(pdfBuffer.length / 1024).toFixed(2)} KB`);
