export type PageSize = 'A4' | 'Letter' | 'Voucher' | 'Auto';
export type PageOrientation = 'portrait' | 'landscape';

export interface PrintDocumentOptions {
  /** Target DOM element ID or direct HTMLElement to print */
  targetId?: string;
  element?: HTMLElement | null;
  /** Custom title for the printed document / PDF download header */
  documentTitle?: string;
  /** Page dimensions: 'A4' | 'Letter' | 'Voucher' | 'Auto' */
  pageSize?: PageSize;
  /** Orientation: 'portrait' | 'landscape' */
  orientation?: PageOrientation;
  /** Custom extra CSS rules to inject into dynamic print tag */
  customStyles?: string;
  /** Optional callback triggered before printing */
  onBeforePrint?: () => void;
  /** Optional callback triggered after printing completes */
  onAfterPrint?: () => void;
}

/**
 * Universal Document Printing Utility
 * Isolates the targeted printable document in print preview, hiding all non-printable UI
 * (sidebars, navbars, background modals, search inputs, action buttons, dashboard layouts).
 */
export const printDocument = (options: PrintDocumentOptions): boolean => {
  const {
    targetId,
    element: directElement,
    documentTitle,
    pageSize = 'A4',
    orientation = 'portrait',
    customStyles = '',
    onBeforePrint,
    onAfterPrint,
  } = options;

  // Resolve target element
  let targetEl: HTMLElement | null = null;
  if (directElement) {
    targetEl = directElement;
  } else if (targetId) {
    targetEl = document.getElementById(targetId);
  }

  if (onBeforePrint) {
    try {
      onBeforePrint();
    } catch (e) {
      console.warn('onBeforePrint callback error:', e);
    }
  }

  // Backup original document title
  const originalTitle = document.title;
  if (documentTitle) {
    document.title = documentTitle;
  }

  // Remove active target and ancestor classes from any previous print job
  document.querySelectorAll('.printable-active-target').forEach((el) => {
    el.classList.remove('printable-active-target');
  });
  document.querySelectorAll('.printable-ancestor').forEach((el) => {
    el.classList.remove('printable-ancestor');
  });

  if (targetEl) {
    targetEl.classList.add('printable-active-target');

    // Traverse ancestors up to body and tag them
    let parentNode: HTMLElement | null = targetEl.parentElement;
    while (parentNode && parentNode !== document.body) {
      parentNode.classList.add('printable-ancestor');
      parentNode = parentNode.parentElement;
    }
  }

  // Set data attributes on body for print CSS targeting
  document.body.setAttribute('data-printing', 'true');
  document.body.setAttribute('data-print-orientation', orientation);

  // Inject dynamic @page style tag
  let dynamicStyleTag = document.getElementById('dynamic-print-page-style') as HTMLStyleElement | null;
  if (!dynamicStyleTag) {
    dynamicStyleTag = document.createElement('style');
    dynamicStyleTag.id = 'dynamic-print-page-style';
    document.head.appendChild(dynamicStyleTag);
  }

  const pageMargin = pageSize === 'Voucher' ? '4mm' : '8mm';
  const sizeCSS = pageSize === 'Auto'
    ? `@page { size: auto ${orientation}; margin: ${pageMargin}; }`
    : `@page { size: ${pageSize.toLowerCase()} ${orientation}; margin: ${pageMargin}; }`;

  dynamicStyleTag.textContent = `
    ${sizeCSS}
    ${customStyles}
  `;

  // Cleanup handler
  const cleanup = () => {
    document.body.removeAttribute('data-printing');
    document.body.removeAttribute('data-print-orientation');
    document.querySelectorAll('.printable-active-target').forEach((el) => {
      el.classList.remove('printable-active-target');
    });
    document.querySelectorAll('.printable-ancestor').forEach((el) => {
      el.classList.remove('printable-ancestor');
    });
    if (documentTitle) {
      document.title = originalTitle;
    }
    if (dynamicStyleTag && dynamicStyleTag.parentNode) {
      dynamicStyleTag.textContent = '';
    }
    if (onAfterPrint) {
      try {
        onAfterPrint();
      } catch (e) {
        console.warn('onAfterPrint callback error:', e);
      }
    }
  };

  // Trigger print after microtask to ensure styles applied
  setTimeout(() => {
    window.print();
  }, 50);

  // Clean up on afterprint event or fallback timeout
  const handleAfterPrint = () => {
    cleanup();
    window.removeEventListener('afterprint', handleAfterPrint);
  };

  window.addEventListener('afterprint', handleAfterPrint);
  setTimeout(cleanup, 3000);

  return true;
};
