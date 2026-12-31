import React from 'react';
import { Printer } from 'lucide-react';
import { printDocument, PageOrientation, PageSize } from '../../utils/printDocument';

export interface PrintButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Target HTML Element ID to print */
  targetId: string;
  /** Optional title for print job / PDF header */
  documentTitle?: string;
  /** Page size configuration */
  pageSize?: PageSize | string;
  /** Page orientation */
  orientation?: PageOrientation | string;
  /** Button label */
  label?: string;
  /** Custom Icon */
  icon?: React.ReactNode;
  /** Visual variant styling */
  variant?: 'emerald' | 'blue' | 'indigo' | 'primary' | 'secondary' | 'outline';
  /** Size variant */
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  onBeforePrint?: () => void;
  onAfterPrint?: () => void;
}

/**
 * Universal Print Button Component
 * Triggers printing of the isolated target document using the central Universal Printing System.
 * Automatically hidden from print output (`print:hidden`).
 */
export const PrintButton: React.FC<PrintButtonProps> = ({
  targetId,
  documentTitle,
  pageSize = 'A4',
  orientation = 'portrait',
  label = 'Print',
  icon,
  variant = 'emerald',
  size = 'md',
  className = '',
  onBeforePrint,
  onAfterPrint,
  onClick,
  ...props
}) => {
  const handlePrint = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (onClick) {
      onClick(e);
    }
    printDocument({
      targetId,
      documentTitle,
      pageSize: pageSize as PageSize,
      orientation: orientation as PageOrientation,
      onBeforePrint,
      onAfterPrint
    });
  };

  const variantStyles = {
    emerald: 'bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400/30 shadow-md',
    blue: 'bg-blue-600 hover:bg-blue-500 text-white border border-blue-400/30 shadow-md',
    indigo: 'bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-400/30 shadow-md',
    primary: 'bg-blue-600 hover:bg-blue-500 text-white shadow-md',
    secondary: 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10 shadow-md',
    outline: 'bg-transparent hover:bg-white/10 text-slate-300 border border-slate-600'
  };

  const sizeStyles = {
    sm: 'px-2.5 py-1.5 text-xs',
    md: 'px-3.5 py-2 text-xs',
    lg: 'px-4 py-2.5 text-sm'
  };

  return (
    <button
      type="button"
      onClick={handlePrint}
      className={`print:hidden inline-flex items-center gap-1.5 rounded-xl font-bold transition-all cursor-pointer ${variantStyles[variant] || variantStyles.emerald} ${sizeStyles[size] || sizeStyles.md} ${className}`}
      {...props}
    >
      {icon || <Printer className="w-4 h-4" />}
      {label && <span>{label}</span>}
    </button>
  );
};
