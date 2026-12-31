import React from 'react';
import { Phone, Mail } from 'lucide-react';

interface SchoolOfficialHeaderProps {
  className?: string;
  showRegNumber?: boolean;
  referenceNumber?: string;
  dateStr?: string;
  showBorderBottom?: boolean;
  compact?: boolean;
}

export const SchoolOfficialHeader: React.FC<SchoolOfficialHeaderProps> = ({
  className = '',
  showRegNumber = true,
  referenceNumber,
  dateStr,
  showBorderBottom = true,
  compact = false
}) => {
  return (
    <div
      className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
        showBorderBottom ? 'border-b-2 border-slate-900 pb-4 mb-5' : ''
      } ${className}`}
    >
      {/* Brand Identity & Logo Block */}
      <div className="flex items-center gap-3.5 sm:gap-4">
        {/* Supreme Public School Official Logo */}
        <div
          className={`${
            compact ? 'w-14 h-14' : 'w-16 h-16 sm:w-20 sm:h-20'
          } rounded-2xl overflow-hidden shadow-md border border-slate-200/90 shrink-0 relative bg-white flex items-center justify-center p-1`}
        >
          <img
            src="/logo.jpg"
            alt="Supreme Public School Logo"
            className="w-full h-full object-contain rounded-xl"
          />
        </div>

        {/* Text Details Hierarchy */}
        <div className="space-y-0.5 sm:space-y-1">
          {/* Main School Heading in Forest Green */}
          <h1
            className={`${
              compact ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl lg:text-[24px]'
            } font-black uppercase tracking-tight text-[#004d30] leading-none`}
            style={{ color: '#004d30' }}
          >
            SUPREME PUBLIC SCHOOL
          </h1>

          {/* Campus Location */}
          <p className="text-[11px] sm:text-xs font-semibold text-[#1e293b] tracking-normal leading-tight">
            Freoz Kay Nagra, Tehsil Pasrur, District Sialkot, Punjab, Pakistan
          </p>

          {/* Contact Line + Registration Info */}
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[10.5px] sm:text-[11.5px] text-slate-700 pt-0.5">
            {/* Phone */}
            <div className="inline-flex items-center gap-1 font-semibold text-[#1e293b]">
              <Phone className="w-3 h-3 text-[#1e293b] fill-current" />
              <span>03471718129</span>
            </div>

            {/* Email */}
            <div className="inline-flex items-center gap-1 font-medium text-slate-700">
              <Mail className="w-3.5 h-3.5 text-[#38bdf8]" />
              <span className="hover:underline">sps.ferozkaynagra@gmail.com</span>
            </div>

            {/* Reg # */}
            {showRegNumber && (
              <div className="inline-flex items-center gap-1">
                <span className="font-semibold text-slate-600">Reg #:</span>
                <strong className="text-[#004d30] font-black tracking-tight" style={{ color: '#004d30' }}>
                  SPS-REG-2018-7821
                </strong>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Optional Right Reference & Generated Timestamp Block */}
      {(referenceNumber || dateStr) && (
        <div className="text-left sm:text-right shrink-0">
          {referenceNumber && (
            <div className="inline-block px-3 py-1 bg-slate-100 border border-slate-300 rounded text-[11px] font-mono text-slate-800 font-bold">
              {referenceNumber}
            </div>
          )}
          {dateStr && (
            <p className="text-[11px] text-slate-500 mt-1 font-medium">
              Generated: {dateStr}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
