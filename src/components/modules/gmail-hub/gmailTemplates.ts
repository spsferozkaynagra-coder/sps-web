import type { CloudCenterCategory } from '../../../services/cloudCenterService';
import type { DriveFolderCategory } from '../../../utils/driveFolderPath';

export interface GmailCategoryMeta {
  id: CloudCenterCategory;
  label: string;
  shortLabel: string;
  driveCategory: DriveFolderCategory;
  driveScope: 'class' | 'school' | 'staff' | 'system';
  defaultSubject: string;
  defaultBody: string;
  badgeClass: string;
}

export const GMAIL_CATEGORIES: GmailCategoryMeta[] = [
  {
    id: 'promotion_done',
    label: 'Promotion Completed (Promoted)',
    shortLabel: 'Promoted',
    driveCategory: 'Class Reports',
    driveScope: 'class',
    defaultSubject: 'Congratulations! Student Promoted to Next Class',
    defaultBody: 'Assalam-o-Alaikum,\nWe are pleased to inform you that your ward has successfully been promoted to the next academic class for the upcoming session at Supreme Public School.',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
  },
  {
    id: 'promotion_stage',
    label: 'Promotion Stage / Under Review',
    shortLabel: 'Promotion Stage',
    driveCategory: 'Class Reports',
    driveScope: 'class',
    defaultSubject: 'Promotion Stage Update — Academic Review in Progress',
    defaultBody: 'Assalam-o-Alaikum,\nThis is to notify you that your ward is currently in the promotion review stage. Final academic assessment and clearance are being processed by the administration.',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30'
  },
  {
    id: 'promotion_state',
    label: 'Promotion State (Retained / Hold / Graduated)',
    shortLabel: 'Promotion State',
    driveCategory: 'Class Reports',
    driveScope: 'class',
    defaultSubject: 'Important: Student Promotion Status Notification',
    defaultBody: 'Assalam-o-Alaikum,\nPlease find the updated promotion state for your ward. Kindly contact the school office if you would like to discuss the academic roadmap or next steps.',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30'
  },
  {
    id: 'elevation',
    label: 'Class Elevation / Session Upgrade',
    shortLabel: 'Elevation',
    driveCategory: 'Class Reports',
    driveScope: 'class',
    defaultSubject: 'Academic Session Elevation & Section Placement',
    defaultBody: 'Assalam-o-Alaikum,\nYour ward has been elevated in the new academic session roster. Updated class, section, and timetable details are available on the school portal.',
    badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
  },
  {
    id: 'fee_voucher',
    label: 'Fee Voucher / Challan',
    shortLabel: 'Fee Voucher',
    driveCategory: 'Fee Vouchers',
    driveScope: 'class',
    defaultSubject: 'Supreme Public School — Monthly Fee Voucher',
    defaultBody: 'Assalam-o-Alaikum,\nYour official school fee voucher is attached and archived to Google Drive. Kindly clear dues before the due date to avoid late fee charges.',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
  },
  {
    id: 'student_card',
    label: 'Student ID Card',
    shortLabel: 'Student Card',
    driveCategory: 'ID Cards',
    driveScope: 'class',
    defaultSubject: 'Supreme Public School — Official Student ID Card',
    defaultBody: 'Assalam-o-Alaikum,\nYour verified digital CR80 Student ID Card PDF is attached with its official QR verification link.',
    badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-500/30'
  },
  {
    id: 'result_card',
    label: 'Result Card / Exam Transcript',
    shortLabel: 'Result Card',
    driveCategory: 'Result Cards',
    driveScope: 'class',
    defaultSubject: 'Supreme Public School — Official Result Card',
    defaultBody: 'Assalam-o-Alaikum,\nPlease find the official examination result card / progress transcript attached and archived to Google Drive.',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/30'
  },
  {
    id: 'salary_card',
    label: 'Salary Slip / Staff Card',
    shortLabel: 'Salary / Staff',
    driveCategory: 'Salary Slips',
    driveScope: 'staff',
    defaultSubject: 'Supreme Public School — Staff Salary Slip / Card',
    defaultBody: 'Assalam-o-Alaikum,\nPlease find your official salary slip / staff document attached for your records.',
    badgeClass: 'bg-teal-500/15 text-teal-300 border-teal-500/30'
  },
  {
    id: 'slc',
    label: 'School Leaving Certificate (SLC)',
    shortLabel: 'SLC',
    driveCategory: 'Leaving Certificates',
    driveScope: 'class',
    defaultSubject: 'Supreme Public School — School Leaving Certificate (SLC)',
    defaultBody: 'Assalam-o-Alaikum,\nYour official School Leaving Certificate (SLC) PDF is attached and permanently archived in our Google Drive records.',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
  },
  {
    id: 'class_report',
    label: 'Class Incharge Report',
    shortLabel: 'Class Report',
    driveCategory: 'Class Reports',
    driveScope: 'class',
    defaultSubject: 'Supreme Public School — Class Incharge Daily Report',
    defaultBody: 'Assalam-o-Alaikum,\nPlease review your class attendance, student ratio, and fee status report attached with this email.',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30'
  },
  {
    id: 'announcement',
    label: 'School Announcement / Circular',
    shortLabel: 'Announcement',
    driveCategory: 'Announcements & Policies',
    driveScope: 'system',
    defaultSubject: 'Official Notice — Supreme Public School',
    defaultBody: 'Assalam-o-Alaikum,\nPlease take note of the following important announcement from the administration of Supreme Public School.',
    badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/30'
  }
];

export const getGmailCategoryMeta = (id?: string): GmailCategoryMeta | undefined => {
  if (!id) return undefined;
  const normalized = id === 'report_card' ? 'result_card' : id === 'id_card' ? 'student_card' : id === 'announcement_pdf' ? 'announcement' : id;
  return GMAIL_CATEGORIES.find((c) => c.id === normalized);
};
