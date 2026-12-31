import { cloudCenterService } from '../../../services/cloudCenterService';
import { buildDriveFolderSegments, normalizeSessionLabel } from '../../../utils/driveFolderPath';
import type { IdCardData } from '../../common/SchoolIdCard';

export async function syncIdCardToCloudCenter(params: {
  card: IdCardData;
  pdfBase64?: string;
  actionLabel?: string;
  uploadedBy?: string;
  notifyEmail?: string;
}) {
  const { card, pdfBase64, actionLabel = 'ID Card Sync', uploadedBy = 'Admin', notifyEmail } = params;
  const sessionName = normalizeSessionLabel(card.batchName || '2026-2027');
  const isStudent = card.cardType === 'student';
  const className = isStudent ? card.className || 'General Class' : 'Staff Records';
  const sectionName = isStudent ? card.sectionName || 'All Sections' : '';
  const safeName = card.fullName.replace(/[^a-zA-Z0-9_-]+/g, '_');
  const fileName = `ID_CARD_${card.cardCode}_v${card.cardVersion || 1}_${safeName}.pdf`;

  const folderSegments = buildDriveFolderSegments({
    session: sessionName,
    className: isStudent ? className : undefined,
    sectionName: isStudent ? sectionName : undefined,
    category: 'ID Cards',
    scope: isStudent ? 'class' : 'staff'
  });

  return cloudCenterService.syncArtifact({
    category: isStudent ? 'student_card' : 'id_card',
    title: `${actionLabel} — ${card.fullName} (${card.cardCode} v${card.cardVersion || 1})`,
    fileName,
    studentId: isStudent ? card.id : undefined,
    classId: card.classId,
    sessionName,
    className: isStudent ? className : 'Staff',
    sectionName: isStudent ? sectionName : '',
    folderSegments,
    pdfBase64,
    visibility: isStudent ? 'student' : 'staff',
    uploadedBy,
    notifyEmail: notifyEmail?.includes('@') ? notifyEmail.trim() : undefined,
    recipientName: card.fullName,
    recipientRole: card.cardType,
    emailSubject: `Official School ID Card — ${card.fullName} (${card.cardCode} v${card.cardVersion || 1})`,
    emailBody: `Assalam-o-Alaikum ${card.fullName},\nYour official CR80 School ID Card (${card.cardCode}, Version ${card.cardVersion || 1}) has been issued and synced to the Supreme Public School Cloud Center.`,
    metadata: {
      cardCode: card.cardCode,
      cardType: card.cardType,
      cardVersion: card.cardVersion || 1,
      isRevoked: Boolean(card.isRevoked),
      actionLabel
    }
  });
}
