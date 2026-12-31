import { jsPDF } from 'jspdf';

interface AdmissionFormData {
  schoolName?: string;
  schoolUrduName?: string;
  schoolAddress?: string;
  schoolContact?: string;
  schoolEmail?: string;
  schoolWebsite?: string;
  schoolRegNumber?: string;
  schoolLogo?: string;
  applicationNumber?: string;
  session?: string;
  studentName?: string;
  dob?: string;
  gender?: string;
  cnicBForm?: string;
  religion?: string;
  nationality?: string;
  bloodGroup?: string;
  profilePicture?: string;
  className?: string;
  previousSchool?: string;
  previousClassCompleted?: string;
  previousMarksPercent?: string | number;
  fatherName?: string;
  fatherOccupation?: string;
  fatherPhone?: string;
  motherName?: string;
  motherOccupation?: string;
  motherPhone?: string;
  emergencyPhone?: string;
  permanentAddress?: string;
  declarationDate?: string;
  parentSignatureName?: string;
  applicantSignatureName?: string;
  sectionName?: string;
}

export class PDFService {
  /**
   * Generates a high-quality, professional single-page A4 Student Admission Application Form PDF
   */
  static generateAdmissionFormPDF(data: AdmissionFormData): Buffer {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true
    });

    const isFilled = Boolean(data.studentName?.trim() || data.fatherName?.trim());
    const pageWidth = 210;
    const pageHeight = 297;
    const margin = 8;
    const contentWidth = pageWidth - margin * 2;

    // Outer Decorative Border (Double Border)
    doc.setDrawColor(6, 78, 59); // Emerald 900
    doc.setLineWidth(0.8);
    doc.roundedRect(margin, margin, contentWidth, pageHeight - margin * 2, 2, 2);

    doc.setDrawColor(16, 185, 129); // Emerald 500
    doc.setLineWidth(0.3);
    doc.roundedRect(margin + 1.2, margin + 1.2, contentWidth - 2.4, pageHeight - margin * 2 - 2.4, 1.5, 1.5);

    let y = margin + 5;

    // Header: Bismillah Calligraphy text
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(6, 78, 59);
    doc.text('BISMILLAH-IR-RAHMAN-IR-RAHEEM (In the Name of Allah, Most Gracious, Most Merciful)', pageWidth / 2, y, { align: 'center' });
    y += 4;

    // Header: School Letterhead
    const schoolName = (data.schoolName || 'SUPREME PUBLIC SCHOOL').toUpperCase();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(6, 78, 59);
    doc.text(schoolName, margin + 5, y + 4);

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(data.schoolAddress || 'Feroz Kay Nagra, Tehsil Pasrur, District Sialkot, Punjab, Pakistan', margin + 5, y + 9);

    const contactLine = `Phone: ${data.schoolContact || '0347-1718129'}  |  Email: ${data.schoolEmail || 'sps.ferozkaynagra@gmail.com'}  |  Web: ${data.schoolWebsite || 'Supremepublicschool.online'}`;
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(contactLine, margin + 5, y + 13.5);

    // Photo Box on Top Right
    const photoWidth = 22;
    const photoHeight = 26;
    const photoX = pageWidth - margin - photoWidth - 4;
    const photoY = y - 2;

    doc.setDrawColor(6, 78, 59);
    doc.setLineWidth(0.5);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(photoX, photoY, photoWidth, photoHeight, 1, 1, 'FD');

    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text('AFFIX RECENT', photoX + photoWidth / 2, photoY + 11, { align: 'center' });
    doc.text('PASSPORT PHOTO', photoX + photoWidth / 2, photoY + 14.5, { align: 'center' });
    doc.text('(1.5 x 1.5 in)', photoX + photoWidth / 2, photoY + 18, { align: 'center' });

    y += 18;

    // Official Ribbon Banner
    doc.setFillColor(6, 78, 59);
    doc.roundedRect(margin + 2, y, contentWidth - 4, 7, 1, 1, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(255, 255, 255);
    doc.text('STUDENT ADMISSION APPLICATION FORM  (2025-2026)', margin + 6, y + 4.8);

    const formNumText = `Form #: ${data.applicationNumber || (isFilled ? 'ADM-2025' : 'NEW')}`;
    doc.setFontSize(8);
    doc.text(formNumText, pageWidth - margin - 6, y + 4.8, { align: 'right' });

    y += 9.5;

    // Helper to draw section box with clean grid
    const drawSectionHeader = (title: string, sectionCode: string) => {
      doc.setFillColor(241, 245, 249);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.3);
      doc.rect(margin + 2, y, contentWidth - 4, 5.2, 'FD');

      // Emerald left accent bar
      doc.setFillColor(6, 78, 59);
      doc.rect(margin + 2, y, 1.5, 5.2, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text(title, margin + 6, y + 3.8);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text(sectionCode, pageWidth - margin - 6, y + 3.8, { align: 'right' });

      y += 5.2;
    };

    const drawGridRow = (
      cols: { label: string; value: string; flex?: number; isMono?: boolean; isHighlight?: boolean }[],
      rowHeight: number = 7.5
    ) => {
      const totalFlex = cols.reduce((sum, c) => sum + (c.flex || 1), 0);
      let currentX = margin + 2;
      const totalW = contentWidth - 4;

      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.2);

      cols.forEach((col) => {
        const colW = (totalW * (col.flex || 1)) / totalFlex;
        doc.setFillColor(255, 255, 255);
        doc.rect(currentX, y, colW, rowHeight, 'FD');

        // Label
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(5.5);
        doc.setTextColor(100, 116, 139);
        doc.text(col.label.toUpperCase(), currentX + 1.5, y + 2.5);

        // Value
        doc.setFont('helvetica', col.isHighlight ? 'bold' : 'bold');
        doc.setFontSize(7.5);
        if (col.isHighlight) {
          doc.setTextColor(6, 78, 59);
        } else {
          doc.setTextColor(15, 23, 42);
        }

        const displayVal = col.value || '_______________________';
        doc.text(displayVal, currentX + 1.5, y + 6);

        currentX += colW;
      });

      y += rowHeight;
    };

    // --- SECTION 1: Personal Particulars ---
    drawSectionHeader('1. STUDENT PARTICULARS (Personal Information)', 'Section A');
    drawGridRow([
      { label: 'Full Name of Student', value: data.studentName || '', flex: 2 },
      { label: 'Date of Birth', value: data.dob || (isFilled ? '2015-05-12' : '___ / ___ / ______'), flex: 1 },
      { label: 'Gender', value: data.gender ? `${data.gender} [X]` : 'Male [  ]  Female [  ]', flex: 1 }
    ]);
    drawGridRow([
      { label: 'Student B-Form / CNIC Number', value: data.cnicBForm || (isFilled ? '34603-1234567-1' : '_____-________-_'), flex: 2 },
      { label: 'Religion / Nationality', value: `${data.religion || (isFilled ? 'Islam' : '_______')} / ${data.nationality || (isFilled ? 'Pakistani' : '_______')}`, flex: 1 },
      { label: 'Blood Group', value: data.bloodGroup || (isFilled ? 'B+' : '____'), flex: 1 }
    ]);

    y += 1.5;

    // --- SECTION 2: Academic Record & Target Class ---
    drawSectionHeader('2. ACADEMIC RECORD & ADMISSION TARGET', 'Section B');
    drawGridRow([
      {
        label: 'Admission In Class',
        value: data.className ? data.className : (isFilled ? 'Class 5th' : '__________________'),
        flex: 1.2,
        isHighlight: Boolean(data.className)
      },
      {
        label: 'Previous School Attended',
        value: data.previousSchool || '',
        flex: 1.8
      },
      {
        label: 'Last Class & Score',
        value: data.previousClassCompleted
          ? `${data.previousClassCompleted} (${data.previousMarksPercent || '___'}%)`
          : (isFilled ? 'Class 4th (88%)' : 'Class: _______ (____%)'),
        flex: 1
      }
    ]);

    y += 1.5;

    // --- SECTION 3: Parents & Guardian Particulars ---
    drawSectionHeader('3. PARENTS & GUARDIAN PARTICULARS', 'Section C');
    drawGridRow([
      { label: "Father's Full Name", value: data.fatherName || '', flex: 1 },
      { label: 'Father Profession / Occupation', value: data.fatherOccupation || '', flex: 1 },
      { label: 'Father Mobile / WhatsApp #', value: data.fatherPhone || (isFilled ? '+92 345 1234567' : '+92 3__ _________'), flex: 1 }
    ]);
    drawGridRow([
      { label: "Mother's Full Name", value: data.motherName || '', flex: 1 },
      { label: 'Mother Profession / Mobile', value: data.motherOccupation || data.motherPhone || '', flex: 1 },
      { label: 'Emergency Contact Mobile #', value: data.emergencyPhone || (isFilled ? '+92 347 1718129' : '+92 3__ _________'), flex: 1 }
    ]);
    drawGridRow([
      {
        label: 'Permanent Residential Address',
        value: data.permanentAddress || (isFilled ? 'Main Bazaar, Feroz Kay Nagra, Pasrur' : '__________________________________________________________________________________'),
        flex: 3
      }
    ]);

    y += 1.5;

    // --- SECTION 4: Attached Documents Checklist ---
    drawSectionHeader('4. ATTACHED DOCUMENTS CHECKLIST', 'Section D');
    doc.setFillColor(240, 253, 244);
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin + 2, y, contentWidth - 4, 6, 'FD');

    const checklistItems = [
      `[${isFilled ? 'X' : ' '}] B-Form Copy`,
      `[${isFilled ? 'X' : ' '}] Birth Certificate`,
      `[${isFilled ? 'X' : ' '}] Report Card`,
      `[${isFilled ? 'X' : ' '}] 4 Photos`,
      `[${isFilled ? 'X' : ' '}] Father CNIC`,
      `[${isFilled ? 'X' : ' '}] Leaving Cert`
    ];

    const checkColW = (contentWidth - 4) / checklistItems.length;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(22, 101, 52);
    checklistItems.forEach((item, idx) => {
      doc.text(item, margin + 4 + idx * checkColW, y + 4);
    });

    y += 7.5;

    // --- SECTION 5: Declaration & Undertaking ---
    drawSectionHeader('5. DECLARATION & UNDERTAKING', 'Section E');
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin + 2, y, contentWidth - 4, 18, 'FD');

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(5.5);
    doc.setTextColor(71, 85, 105);
    const declarationStatement =
      '"I solemnly declare that all particulars stated in this admission application are correct and true to the best of my knowledge. I promise to abide by all the rules, discipline, uniform standards, and fee policies of Supreme Public School, Feroz Kay Nagra, Pasrur."';
    doc.text(declarationStatement, margin + 4, y + 3.5, { maxWidth: contentWidth - 8 });

    // Signature lines
    const sigY = y + 14;
    const sigW = (contentWidth - 16) / 3;

    // Sig 1: Parent
    doc.setDrawColor(100, 116, 139);
    doc.line(margin + 4, sigY, margin + 4 + sigW, sigY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6);
    doc.setTextColor(15, 23, 42);
    doc.text(data.parentSignatureName || (isFilled ? (data.fatherName || 'Parent') : ''), margin + 4 + sigW / 2, sigY - 1, { align: 'center' });
    doc.text('SIGNATURE OF PARENT / GUARDIAN', margin + 4 + sigW / 2, sigY + 2.5, { align: 'center' });

    // Sig 2: Date
    doc.line(margin + 8 + sigW, sigY, margin + 8 + sigW * 2, sigY);
    doc.text(data.declarationDate || (isFilled ? '2026-09-24' : ''), margin + 8 + sigW * 1.5, sigY - 1, { align: 'center' });
    doc.text('DATE OF APPLICATION', margin + 8 + sigW * 1.5, sigY + 2.5, { align: 'center' });

    // Sig 3: Student
    doc.line(margin + 12 + sigW * 2, sigY, margin + 12 + sigW * 3, sigY);
    doc.text(data.applicantSignatureName || (isFilled ? (data.studentName || 'Applicant') : ''), margin + 12 + sigW * 2.5, sigY - 1, { align: 'center' });
    doc.text('SIGNATURE OF STUDENT', margin + 12 + sigW * 2.5, sigY + 2.5, { align: 'center' });

    y += 19.5;

    // --- SECTION 6: Office Use & Student ERP Portal Access Slip ---
    const bottomBoxH = 18;
    const halfW = (contentWidth - 6) / 2;

    // Left Box: Office Desk Only
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin + 2, y, halfW, bottomBoxH, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(6, 78, 59);
    doc.text('FOR OFFICE / ADMISSION DESK ONLY:', margin + 4, y + 3.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(51, 65, 85);
    doc.text(`Class Granted: ${data.className || (isFilled ? 'Class 5th' : '_______')}  |  Section: ${data.sectionName || (isFilled ? 'A' : '___')}`, margin + 4, y + 7.5);
    doc.text(`Adm Date: ${data.declarationDate || (isFilled ? '2026-09-24' : '____/____/2026')}  |  Fee Status: ${isFilled ? 'Verified [X]' : '[  ] Paid  [  ] Due'}`, margin + 4, y + 11.5);

    // Principal Stamp line
    doc.setDrawColor(148, 163, 184);
    doc.line(margin + halfW - 24, y + 13.5, margin + halfW - 3, y + 13.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Principal Signature & Seal', margin + halfW - 13.5, y + 16, { align: 'center' });

    // Right Box: Student ERP Portal Access Slip
    const rightBoxX = margin + 4 + halfW;
    doc.setFillColor(239, 246, 255);
    doc.setDrawColor(147, 197, 253);
    doc.rect(rightBoxX, y, halfW, bottomBoxH, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(30, 58, 138);
    doc.text('STUDENT ERP PORTAL ACCESS SLIP (SPS ERP)', rightBoxX + 2, y + 3.5);

    // 3 small credential pill boxes
    const credBoxW = (halfW - 4) / 3;
    const credBoxH = 10;
    const credY = y + 5.5;

    // Student ID
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(191, 219, 254);
    doc.rect(rightBoxX + 1, credY, credBoxW - 1, credBoxH, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5);
    doc.setTextColor(100, 116, 139);
    doc.text('STUDENT ID:', rightBoxX + 2, credY + 3);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.5);
    doc.setTextColor(30, 58, 138);
    const stdId = data.studentName
      ? `student_${data.studentName.trim().split(' ')[0].toLowerCase().replace(/[^a-z0-9]/g, '')}`
      : (isFilled ? 'student_sps' : '_______________');
    doc.text(stdId, rightBoxX + 2, credY + 7.5);

    // Password
    doc.rect(rightBoxX + 1 + credBoxW, credY, credBoxW - 1, credBoxH, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5);
    doc.setTextColor(100, 116, 139);
    doc.text('DEFAULT PASS:', rightBoxX + 2 + credBoxW, credY + 3);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.5);
    doc.setTextColor(6, 78, 59);
    doc.text(isFilled ? 'password123' : '_______________', rightBoxX + 2 + credBoxW, credY + 7.5);

    // Portal URL
    doc.rect(rightBoxX + 1 + credBoxW * 2, credY, credBoxW - 1, credBoxH, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5);
    doc.setTextColor(100, 116, 139);
    doc.text('WEB PORTAL:', rightBoxX + 2 + credBoxW * 2, credY + 3);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5);
    doc.setTextColor(29, 78, 216);
    doc.text('Supremepublicschool.online', rightBoxX + 2 + credBoxW * 2, credY + 7.5);

    // Footer Watermark
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.5);
    doc.setTextColor(148, 163, 184);
    doc.text('Supreme Public School ERP • Official Academic Record • Generated via Supremepublicschool.online', pageWidth / 2, pageHeight - margin + 2, { align: 'center' });

    return Buffer.from(doc.output('arraybuffer'));
  }
}
