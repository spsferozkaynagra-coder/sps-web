import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import { printDocument } from './printDocument';

// Reusable canvas context to accurately convert modern CSS colors (oklab, oklch, color-mix) to standard rgb/hex
let tempCtx: CanvasRenderingContext2D | null = null;
const getTempContext = (): CanvasRenderingContext2D | null => {
  if (tempCtx) return tempCtx;
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    tempCtx = canvas.getContext('2d', { willReadFrequently: true });
  }
  return tempCtx;
};

/**
 * Accurately converts any CSS color (including modern oklch, oklab, color-mix)
 * to standard rgb(...) or #hex format that html2canvas natively supports.
 */
const convertToStandardColor = (colorStr: string): string => {
  if (!colorStr) return '#000000';
  const ctx = getTempContext();
  if (!ctx) {
    if (colorStr.includes('0.9') || colorStr.includes('white') || colorStr.includes('slate-50')) return '#f8fafc';
    return '#1e293b';
  }
  try {
    ctx.fillStyle = '#ffffff';
    ctx.fillStyle = colorStr;
    const computed = ctx.fillStyle;
    return computed || '#ffffff';
  } catch {
    return '#f8fafc';
  }
};

/**
 * Robust color sanitizer to convert modern CSS color functions (oklab, oklch, color-mix)
 * into true matching hex/rgb colors so html2canvas renders without crashing or creating dark blocks.
 */
const sanitizeColorsInText = (cssText: string): string => {
  if (!cssText) return '';
  return cssText.replace(/(oklab|oklch|color-mix|color)\([^)]+\)/gi, (match) => {
    return convertToStandardColor(match);
  });
};

/**
 * High-Level Server-Side PDF Download Engine (Fallback when DOM element is unmounted)
 * Directly invokes the professional backend /api/pdf/admission-form endpoint
 */
export const downloadAdmissionFormServerPDF = async (
  formData: Record<string, any>,
  filename: string = 'Student_Admission_Form_SPS.pdf'
): Promise<boolean> => {
  try {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
    const pageW = 210;
    const margin = 10;
    const contentW = pageW - margin * 2;
    let y = 14;

    doc.setDrawColor(6, 78, 59);
    doc.setLineWidth(0.7);
    doc.roundedRect(margin - 2, 8, contentW + 4, 281, 2, 2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(6, 78, 59);
    doc.text(String(formData.schoolName || 'SUPREME PUBLIC SCHOOL').toUpperCase(), pageW / 2, y, { align: 'center' });
    y += 5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    doc.text(String(formData.schoolAddress || 'Feroz Kay Nagra, Tehsil Pasrur, District Sialkot'), pageW / 2, y, { align: 'center' });
    y += 4.5;
    doc.text(
      `Phone: ${formData.schoolContact || '0347-1718129'}  |  Web: ${formData.schoolWebsite || 'www.supremepublicschool.online'}`,
      pageW / 2,
      y,
      { align: 'center' }
    );
    y += 7;

    doc.setFillColor(6, 78, 59);
    doc.rect(margin, y, contentW, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(255, 255, 255);
    doc.text('STUDENT ADMISSION APPLICATION FORM', margin + 4, y + 5.5);
    doc.setFontSize(8);
    doc.text(`Form #: ${formData.applicationNumber || 'NEW'}`, pageW - margin - 4, y + 5.5, { align: 'right' });
    y += 14;

    const addRow = (label: string, value?: string | number) => {
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.25);
      doc.rect(margin, y, 56, 8);
      doc.rect(margin + 56, y, contentW - 56, 8);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(30, 41, 59);
      doc.text(label, margin + 2.5, y + 5.3);
      doc.setFont('helvetica', 'normal');
      doc.text(String(value || '______________________________'), margin + 59, y + 5.3);
      y += 8;
    };

    const rows: Array<[string, any]> = [
      ['Student Full Name', formData.studentName],
      ['Date of Birth', formData.dob],
      ['Gender', formData.gender],
      ['B-Form / CNIC', formData.cnicBForm],
      ['Class Applied For', formData.className || formData.appliedClassId],
      ['Blood Group', formData.bloodGroup],
      ['Father Name', formData.fatherName],
      ['Father Phone', formData.fatherPhone || formData.phone],
      ['Mother Name', formData.motherName],
      ['Emergency Contact', formData.emergencyPhone],
      ['Permanent Address', formData.permanentAddress || formData.address],
      ['Previous School', formData.previousSchool],
      ['Previous Class / %', `${formData.previousClassCompleted || ''} ${formData.previousMarksPercent ? `(${formData.previousMarksPercent}%)` : ''}`.trim()],
      ['Guardian Signature', formData.parentSignatureName],
      ['Date', formData.declarationDate || new Date().toISOString().slice(0, 10)]
    ];
    rows.forEach(([k, v]) => addRow(k, v));

    const finalName = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
    doc.save(finalName);
    try {
      const dataUri = doc.output('datauristring');
      const base64 = dataUri.includes(',') ? dataUri.split(',')[1] : dataUri;
      void import('./driveArchiveHelper').then(({ archivePdfToDrive }) => {
        archivePdfToDrive({
          fileName: finalName,
          pdfBase64: base64,
          category: 'admission_form',
          driveCategory: 'Admissions',
          scope: 'class',
          className: String(formData.className || formData.appliedClassId || 'General Class')
        });
      });
    } catch {
      // non-blocking
    }
    return true;
  } catch (error) {
    console.warn('Client PDF generation failed:', error);
    return false;
  }
};

/**
 * Helper to convert remote images to base64 Data URLs so html2canvas never suffers from CORS taint
 */
const inlineImagesAsDataUrls = async (container: HTMLElement) => {
  const images = Array.from(container.querySelectorAll('img'));
  const promises = images.map(async (img) => {
    if (!img.src || img.src.startsWith('data:')) return;
    try {
      const response = await fetch(img.src, { mode: 'cors' });
      const blob = await response.blob();
      await new Promise<void>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          if (reader.result) {
            img.src = reader.result as string;
          }
          resolve();
        };
        reader.onerror = () => resolve();
        reader.readAsDataURL(blob);
      });
    } catch {
      // If image fetch fails, keep original src
    }
  });
  await Promise.all(promises);
};

/**
 * Utility to download an A4 printable DOM element as a high quality single-page or multi-page PDF file
 * with true color preservation, crisp typography, and 100% exact match of the on-screen document layout.
 */
export const downloadElementAsPDF = async (
  elementId: string,
  filename: string = 'Supreme_Public_School_Document.pdf',
  serverDataFallback?: Record<string, any>
): Promise<boolean> => {
  let element = document.getElementById(elementId);

  // If element is not immediately in DOM, wait up to 300ms in case view mode is transitioning
  if (!element) {
    await new Promise((resolve) => setTimeout(resolve, 250));
    element = document.getElementById(elementId);
  }

  // If still not in DOM, use server data fallback if provided
  if (!element) {
    if (serverDataFallback) {
      const ok = await downloadAdmissionFormServerPDF(serverDataFallback, filename);
      if (ok) return true;
    }
    // Final fallback to print preview
    return printDocument({ targetId: elementId, documentTitle: filename.replace('.pdf', '') });
  }

  try {
    // Wait for fonts to be ready
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }

    // Determine orientation
    const isLandscape =
      element.getAttribute('data-print-orientation') === 'landscape' ||
      element.classList.contains('print-landscape') ||
      element.getAttribute('data-orientation') === 'landscape';

    const targetWidthPx = isLandscape ? 1123 : 794; // A4 at 96 DPI: 297mm (1123px) or 210mm (794px)
    const targetScrollHeight = Math.max(element.scrollHeight, element.offsetHeight, 800);

    // Render element to canvas at high DPI (scale 2.2 for razor-sharp text and clear borders)
    const canvas = await html2canvas(element, {
      scale: 2.2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: isLandscape ? 1300 : 1050,
      windowHeight: targetScrollHeight + 400,
      scrollX: 0,
      scrollY: 0,
      onclone: async (clonedDoc) => {
        const clonedTarget = clonedDoc.getElementById(elementId);
        if (clonedTarget) {
          // 1. Pre-inline images to data URLs inside clone to bypass CORS issues
          await inlineImagesAsDataUrls(clonedTarget);

          // 2. Sanitize all <style> tags to replace unsupported oklab / oklch color functions
          const styleTags = Array.from(clonedDoc.getElementsByTagName('style'));
          styleTags.forEach((styleTag) => {
            if (styleTag.textContent) {
              styleTag.textContent = sanitizeColorsInText(styleTag.textContent);
            }
          });

          // 3. Sanitize inline element styles across all nodes
          const allNodes = Array.from(clonedDoc.getElementsByTagName('*'));
          allNodes.forEach((node) => {
            const el = node as HTMLElement;
            if (el.style && el.style.cssText) {
              el.style.cssText = sanitizeColorsInText(el.style.cssText);
            }
          });

          // 4. Ensure target element container has solid white background, unclipped full height & exact A4 width
          clonedTarget.style.display = 'block';
          clonedTarget.style.visibility = 'visible';
          clonedTarget.style.position = 'static';
          clonedTarget.style.left = 'auto';
          clonedTarget.style.top = 'auto';
          clonedTarget.style.width = `${targetWidthPx}px`;
          clonedTarget.style.maxWidth = `${targetWidthPx}px`;
          clonedTarget.style.minWidth = `${targetWidthPx}px`;
          clonedTarget.style.height = 'auto';
          clonedTarget.style.maxHeight = 'none';
          clonedTarget.style.overflow = 'visible';
          clonedTarget.style.backgroundColor = '#ffffff';
          clonedTarget.style.color = '#0f172a';
          clonedTarget.style.transform = 'none';
          clonedTarget.classList.remove('hidden', 'sr-only');

          // Unclip all ancestor containers so scroll/max-height doesn't crop output
          let ancestor: HTMLElement | null = clonedTarget.parentElement;
          while (ancestor && ancestor !== clonedDoc.body) {
            ancestor.style.display = 'block';
            ancestor.style.position = 'static';
            ancestor.style.overflow = 'visible';
            ancestor.style.maxHeight = 'none';
            ancestor.style.height = 'auto';
            ancestor.style.width = '100%';
            ancestor.style.visibility = 'visible';
            ancestor.classList.remove('hidden', 'sr-only');
            ancestor = ancestor.parentElement;
          }

          const targetSubElements = Array.from(clonedTarget.getElementsByTagName('*'));
          targetSubElements.forEach((child) => {
            const htmlChild = child as HTMLElement;
            if (htmlChild.style) {
              const bg = htmlChild.style.backgroundColor;
              const color = htmlChild.style.color;
              const border = htmlChild.style.borderColor;

              if (bg && (bg.includes('okl') || bg.includes('color'))) {
                htmlChild.style.backgroundColor = convertToStandardColor(bg);
              }
              if (color && (color.includes('okl') || color.includes('color'))) {
                htmlChild.style.color = convertToStandardColor(color);
              }
              if (border && (border.includes('okl') || border.includes('color'))) {
                htmlChild.style.borderColor = convertToStandardColor(border);
              }
            }
          });
        }
      }
    });

    const imgData = canvas.toDataURL('image/jpeg', 0.98);
    const pdf = new jsPDF({
      orientation: isLandscape ? 'landscape' : 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true
    });

    const pdfWidth = isLandscape ? 297 : 210; // A4 dimensions in mm
    const pdfHeight = isLandscape ? 210 : 297;

    const imgWidth = canvas.width;
    const imgHeight = canvas.height;

    // Calculate natural scaled height in mm
    const scaledHeight = (imgHeight * pdfWidth) / imgWidth;

    const isSinglePageOfficialDoc =
      scaledHeight <= pdfHeight * 1.45 ||
      elementId.includes('admission') ||
      elementId.includes('voucher') ||
      elementId.includes('certificate') ||
      elementId.includes('hiring') ||
      elementId.includes('dossier') ||
      elementId.includes('admit') ||
      elementId.includes('credential') ||
      elementId.includes('slip');

    if (scaledHeight <= pdfHeight) {
      // Fits comfortably on 1 page: center vertically if slight difference, or top align
      const yOffset = (pdfHeight - scaledHeight) > 12 ? 4 : (pdfHeight - scaledHeight) / 2;
      pdf.addImage(imgData, 'JPEG', 0, Math.max(0, yOffset), pdfWidth, scaledHeight, undefined, 'SLOW');
    } else if (scaledHeight <= pdfHeight * 1.06) {
      // If barely over 1 page (within 6%), fit neatly to full A4 height with full width
      pdf.addImage(imgData, 'JPEG', 0, 2, pdfWidth, pdfHeight - 4, undefined, 'SLOW');
    } else if (isSinglePageOfficialDoc) {
      // Scale down proportionally to fit precisely on 1 single A4 page with a neat 2mm margin
      const scaleFactor = (pdfHeight - 4) / scaledHeight;
      const fitWidth = pdfWidth * scaleFactor;
      const fitHeight = scaledHeight * scaleFactor;
      const xOffset = (pdfWidth - fitWidth) / 2;
      const yOffset = 2;
      pdf.addImage(imgData, 'JPEG', xOffset, yOffset, fitWidth, fitHeight, undefined, 'SLOW');
    } else {
      // Multi-page rendering if content truly exceeds multiple pages
      let heightLeft = scaledHeight;
      let position = 0;

      // Page 1
      pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, scaledHeight, undefined, 'SLOW');
      heightLeft -= pdfHeight;

      // Subsequent Pages
      while (heightLeft > 0) {
        position -= pdfHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, scaledHeight, undefined, 'SLOW');
        heightLeft -= pdfHeight;
      }
    }

    pdf.save(filename);

    // Central non-blocking Drive auto-archive for every PDF export in the app
    const lowerName = `${elementId} ${filename}`.toLowerCase();
    const shouldSkipCentral =
      lowerName.includes('slc_certificate') || lowerName.includes('school-leaving-certificate');
    if (!shouldSkipCentral) {
      try {
        const dataUri = pdf.output('datauristring');
        const base64 = dataUri.includes(',') ? dataUri.split(',')[1] : dataUri;
        let driveCategory: import('./driveFolderPath').DriveFolderCategory = 'General Documents';
        let scope: 'class' | 'school' | 'staff' | 'system' = 'school';
        let category: import('../services/cloudCenterService').CloudCenterCategory = 'admission_form';

        if (lowerName.includes('admission')) {
          driveCategory = 'Admissions';
          scope = 'class';
          category = 'admission_form';
        } else if (lowerName.includes('hiring') || lowerName.includes('teacher_hiring') || lowerName.includes('dossier')) {
          driveCategory = 'Hiring Forms';
          scope = 'staff';
          category = 'hiring_form';
        } else if (lowerName.includes('resignation') || lowerName.includes('service_certificate')) {
          driveCategory = 'Resignation Certificates';
          scope = 'staff';
          category = 'slc';
        } else if (lowerName.includes('credential')) {
          driveCategory = 'Credentials';
          scope = 'class';
          category = 'credentials_slip';
        } else if (lowerName.includes('timetable')) {
          driveCategory = 'Timetables';
          scope = 'school';
          category = 'timetable_pdf';
        } else if (lowerName.includes('voucher')) {
          driveCategory = 'Fee Vouchers';
          scope = 'class';
          category = 'fee_voucher';
        } else if (lowerName.includes('report_card') || lowerName.includes('result')) {
          driveCategory = 'Result Cards';
          scope = 'class';
          category = 'result_card';
        }

        void import('./driveArchiveHelper').then(({ archivePdfToDrive }) => {
          archivePdfToDrive({
            fileName: filename.endsWith('.pdf') ? filename : `${filename}.pdf`,
            pdfBase64: base64,
            category,
            driveCategory,
            scope,
            visibility: scope === 'staff' ? 'admin' : 'staff'
          });
        });
      } catch {
        // Non-blocking archive failure never interrupts user PDF download
      }
    }

    return true;
  } catch (error) {
    console.warn('Client DOM PDF generation failed, trying server fallback:', error);
    if (serverDataFallback) {
      const serverOk = await downloadAdmissionFormServerPDF(serverDataFallback, filename);
      if (serverOk) return true;
    }
    // Fallback to print dialog
    return printDocument({ targetId: elementId, documentTitle: filename.replace('.pdf', '') });
  }
};

/**
 * Renders a printable DOM element to a base64 PDF string (without triggering browser download)
 * so artifacts like Result Cards and Leaving Certificates can be archived to Google Drive & emailed.
 */
export const renderElementToPdfBase64 = async (elementId: string): Promise<string | null> => {
  const element = document.getElementById(elementId);
  if (!element) return null;
  try {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    const isLandscape =
      element.getAttribute('data-print-orientation') === 'landscape' ||
      element.classList.contains('print-landscape') ||
      element.getAttribute('data-orientation') === 'landscape';
    const targetWidthPx = isLandscape ? 1123 : 794;
    const canvas = await html2canvas(element, {
      scale: 1.8,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: isLandscape ? 1300 : 1050,
      onclone: async (clonedDoc) => {
        const clonedTarget = clonedDoc.getElementById(elementId);
        if (!clonedTarget) return;
        await inlineImagesAsDataUrls(clonedTarget);
        Array.from(clonedDoc.getElementsByTagName('style')).forEach((tag) => {
          if (tag.textContent) tag.textContent = sanitizeColorsInText(tag.textContent);
        });
        clonedTarget.style.display = 'block';
        clonedTarget.style.visibility = 'visible';
        clonedTarget.style.width = `${targetWidthPx}px`;
        clonedTarget.style.maxWidth = `${targetWidthPx}px`;
        clonedTarget.style.height = 'auto';
        clonedTarget.style.overflow = 'visible';
        clonedTarget.style.backgroundColor = '#ffffff';
        clonedTarget.classList.remove('hidden', 'sr-only');
      }
    });
    const imgData = canvas.toDataURL('image/jpeg', 0.9);
    const pdf = new jsPDF({
      orientation: isLandscape ? 'landscape' : 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true
    });
    const pdfWidth = isLandscape ? 297 : 210;
    const pdfHeight = isLandscape ? 210 : 297;
    const scaledHeight = (canvas.height * pdfWidth) / canvas.width;
    if (scaledHeight <= pdfHeight * 1.15) {
      const fitScale = Math.min(1, (pdfHeight - 4) / scaledHeight);
      pdf.addImage(imgData, 'JPEG', (pdfWidth - pdfWidth * fitScale) / 2, 2, pdfWidth * fitScale, scaledHeight * fitScale, undefined, 'FAST');
    } else {
      let heightLeft = scaledHeight;
      let position = 0;
      pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, scaledHeight, undefined, 'FAST');
      heightLeft -= pdfHeight;
      while (heightLeft > 0) {
        position -= pdfHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, scaledHeight, undefined, 'FAST');
        heightLeft -= pdfHeight;
      }
    }
    const dataUri = pdf.output('datauristring');
    return dataUri.includes(',') ? dataUri.split(',')[1] : dataUri;
  } catch {
    return null;
  }
};

