import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { OFFICIAL_SCHOOL_DOMAIN, sanitizeVerifyOrigin } from './SchoolIdCard';

interface DocumentVerifyQrProps {
  docType: 'slc' | 'result_yearly' | 'result_monthly' | 'result_weekly';
  docId: string;
  studentCode?: string;
  label?: string;
  verificationDomain?: string;
  size?: number;
}

/**
 * Generates a compact tamper-evident verification QR code for official printable
 * School Leaving Certificates (SLC) and Examination Result Cards.
 */
export function shortChecksum(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

export const DocumentVerifyQr: React.FC<DocumentVerifyQrProps> = ({
  docType,
  docId,
  studentCode,
  label = 'Scan to Verify',
  verificationDomain,
  size = 64
}) => {
  const [dataUrl, setDataUrl] = useState<string>('');

  const { verifyUrl, checksum } = useMemo(() => {
    const origin = sanitizeVerifyOrigin(verificationDomain || OFFICIAL_SCHOOL_DOMAIN);
    const sig = shortChecksum(`${docType}:${docId}:${studentCode || ''}:SPS`);
    const url = `${origin}/?verify_doc=${encodeURIComponent(docType)}&ref=${encodeURIComponent(docId)}&code=${encodeURIComponent(studentCode || '')}&sig=${sig}`;
    return { verifyUrl: url, checksum: sig };
  }, [docType, docId, studentCode, verificationDomain]);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(verifyUrl, {
      margin: 1,
      width: size * 2,
      color: { dark: '#050b18', light: '#ffffff' }
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [verifyUrl, size]);

  return (
    <div className="inline-flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 shrink-0">
      {dataUrl ? (
        <img
          src={dataUrl}
          alt="Document Verification QR"
          style={{ width: size, height: size }}
          className="rounded-sm border border-slate-200"
        />
      ) : (
        <div
          style={{ width: size, height: size }}
          className="bg-slate-100 border border-slate-200 rounded-sm flex items-center justify-center text-[8px] font-mono text-slate-400"
        >
          QR
        </div>
      )}
      <div className="text-left leading-tight">
        <span className="block text-[11px] font-black uppercase tracking-wider text-blue-950">{label}</span>
        <span className="block text-[8px] font-mono text-slate-600">REF: {docId.slice(0, 14)}</span>
        <span className="block text-[8px] font-mono text-slate-500">CHK: {checksum}</span>
      </div>
    </div>
  );
};
