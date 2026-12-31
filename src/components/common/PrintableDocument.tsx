import React from 'react';
import { PageOrientation, PageSize } from '../../utils/printDocument';

export interface PrintableDocumentProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Unique ID for targeting print isolation */
  id: string;
  children: React.ReactNode;
  /** Document orientation */
  orientation?: PageOrientation | string;
  /** Document page dimensions */
  pageSize?: PageSize | string;
  className?: string;
}

/**
 * Universal Printable Document Container Wrapper
 * Enforces standard printable layout classes, prevents unwanted page breaks inside document blocks,
 * and attaches metadata attributes for the Universal Document Printing System.
 */
export const PrintableDocument: React.FC<PrintableDocumentProps> = ({
  id,
  children,
  orientation = 'portrait',
  pageSize = 'A4',
  className = '',
  ...props
}) => {
  return (
    <div
      id={id}
      data-printable-document="true"
      data-print-orientation={orientation}
      data-print-size={pageSize}
      className={`printable-document ${orientation === 'landscape' ? 'print-landscape' : 'print-portrait'} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
