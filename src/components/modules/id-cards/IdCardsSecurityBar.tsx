import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CreditCard,
  Printer,
  Download,
  QrCode,
  Search,
  Eye,
  EyeOff,
  CheckSquare,
  Square,
  ShieldCheck,
  ShieldAlert,
  ExternalLink,
  X,
  Loader2,
  Copy,
  Check,
  ScanLine,
  History,
  FileSpreadsheet,
  RefreshCw,
  ImageOff,
  Ban,
  Cloud,
  CloudOff,
  PenTool,
  Upload,
  Trash2
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { api } from '../../../services/api';
import { firestoreSync } from '../../../services/firestoreService';
import { printDocument } from '../../../utils/printDocument';
import { processSignatureImage } from '../../../utils/processSignatureImage';
import {
  SchoolIdCard,
  IdCardData,
  IdCardSchoolMeta,
  CardOrientation,
  CardTheme,
  OFFICIAL_SCHOOL_DOMAIN,
  sanitizeVerifyOrigin,
  getVerifyUrl
} from '../../common/SchoolIdCard';
import { QrScannerModal } from '../../common/QrScannerModal';
import { IdCardPreviewModal } from '../id-cards/IdCardPreviewModal';
import { IdCardScanLogModal } from '../id-cards/IdCardScanLogModal';
import { IdCardPrintSheet } from '../id-cards/IdCardPrintSheet';
import { IdCardsFiltersPanel } from '../id-cards/IdCardsFiltersPanel';
import { syncIdCardToCloudCenter } from '../id-cards/idCardCloudSync';

export const IdCardsSecurityBar: React.FC<{ ctx: any }> = ({ ctx }) => {
  const { cards, cloudUserEmail, counts, domainError, handleCloudSync, handleDomainChange, handleSaveVerifyDomain, isAdmin, lastCloudSyncAt, role, safeVerifyOrigin, savingDomain, syncingCloud, verifyBaseUrl } = ctx;
  return (
    <>
      {/* Security & Official Domain Bar */}
      <div className="rounded-xl bg-slate-900/70 border border-white/10 p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-xs text-slate-300">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>
            <strong className="text-white">Versioned Signed QR:</strong> Zero CNIC/phone/address stored in QR. Reissuing a card permanently invalidates old printed QR codes.
            {counts.revoked > 0 && (
              <span className="ml-2 text-rose-300 font-semibold">· {counts.revoked} revoked</span>
            )}
          </span>
        </div>

        <div className="flex flex-col items-start lg:items-end gap-1 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <button
                onClick={() => void handleCloudSync()}
                disabled={syncingCloud}
                title={
                  cloudUserEmail
                    ? `Signed in as ${cloudUserEmail} — Click to sync & restore registry with Firestore`
                    : 'Sign in with admin Google account to sync revoked cards & scan logs to Firestore'
                }
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 ${
                  cloudUserEmail
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                    : 'bg-slate-950 border-white/15 text-slate-300 hover:border-blue-500/50 hover:text-white'
                }`}
              >
                {syncingCloud ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : cloudUserEmail ? (
                  <Cloud className="w-3.5 h-3.5" />
                ) : (
                  <CloudOff className="w-3.5 h-3.5 text-slate-400" />
                )}
                <span>
                  {syncingCloud
                    ? 'Syncing...'
                    : cloudUserEmail
                    ? lastCloudSyncAt
                      ? `Synced ${lastCloudSyncAt}`
                      : 'Sync Cloud Registry'
                    : 'Connect Cloud Sync'}
                </span>
              </button>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-[11px] text-slate-400 whitespace-nowrap">QR Domain:</label>
              {role === 'admin' ? (
                <>
                  <input
                    id="id-cards-qr-domain-input"
                    type="url"
                    value={verifyBaseUrl}
                    onChange={(e) => handleDomainChange(e.target.value)}
                    placeholder={OFFICIAL_SCHOOL_DOMAIN}
                    className={`w-full sm:w-64 px-2.5 py-1.5 rounded-lg bg-slate-950 border text-[11px] text-slate-200 font-mono focus:outline-none ${
                      domainError ? 'border-rose-500/60' : 'border-emerald-500/30'
                    }`}
                  />
                  <button
                    type="button"
                    id="id-cards-save-qr-domain-btn"
                    disabled={savingDomain || Boolean(domainError)}
                    onClick={() => void handleSaveVerifyDomain()}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {savingDomain ? 'Saving...' : 'Save Domain'}
                  </button>
                </>
              ) : (
                <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-emerald-500/30 text-[11px] text-emerald-300 font-mono break-all">
                  {safeVerifyOrigin}
                </span>
              )}
            </div>
          </div>
          {domainError && <span className="text-[10px] text-rose-400">{domainError}</span>}
        </div>
      </div>
    </>
  );
};
