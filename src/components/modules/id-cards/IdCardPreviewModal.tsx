import React, { useState } from 'react';
import { X, ExternalLink, Download, Printer, Ban, RefreshCw, Loader2, Mail, CloudUpload } from 'lucide-react';
import { SchoolIdCard, type IdCardData, type IdCardSchoolMeta, type CardOrientation, type CardTheme } from '../../common/SchoolIdCard';

interface IdCardPreviewModalProps {
  card: IdCardData;
  school: IdCardSchoolMeta | null;
  orientation: CardOrientation;
  themePreset: CardTheme;
  showFullCnic: boolean;
  verifyBaseUrl: string;
  canManageSecurity: boolean;
  revokeReason: string;
  setRevokeReason: (v: string) => void;
  actionBusy: boolean;
  downloadingPdf: boolean;
  onClose: () => void;
  onOpenVerify: (card: IdCardData) => void;
  onDownloadPdf: (card: IdCardData) => void;
  onEmailAndSyncCard: (card: IdCardData, email: string) => Promise<void>;
  onPrintBoth: (card: IdCardData) => void;
  onRevoke: (card: IdCardData) => void;
  onReissue: (card: IdCardData) => void;
}

export const IdCardPreviewModal: React.FC<IdCardPreviewModalProps> = ({
  card,
  school,
  orientation,
  themePreset,
  showFullCnic,
  verifyBaseUrl,
  canManageSecurity,
  revokeReason,
  setRevokeReason,
  actionBusy,
  downloadingPdf,
  onClose,
  onOpenVerify,
  onDownloadPdf,
  onEmailAndSyncCard,
  onPrintBoth,
  onRevoke,
  onReissue
}) => {
  const [targetEmail, setTargetEmail] = useState((card as any).email || '');
  const [syncingMail, setSyncingMail] = useState(false);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl rounded-2xl bg-slate-900 border border-white/10 shadow-2xl p-6 space-y-5 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <span>{card.fullName}</span>
              <span className="text-xs font-mono text-slate-400">v{card.cardVersion || 1}</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {card.cardCode} · {card.roleLabel}
              {card.cardType === 'student' && card.className
                ? ` · ${card.className}${card.sectionName ? ` (${card.sectionName})` : ''} · Roll ${card.rollNumber}`
                : ''}
              {` · ${card.batchName}`}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6 bg-slate-950/60 border border-white/5 rounded-2xl p-6">
          <div className="flex flex-col items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Front</span>
            <SchoolIdCard
              id={`preview-card-front-${card.id}`}
              card={card}
              school={school}
              side="front"
              orientation={orientation}
              themePreset={themePreset}
              showFullCnic={showFullCnic}
              verifyBaseUrl={verifyBaseUrl}
            />
          </div>
          <div className="flex flex-col items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Back</span>
            <SchoolIdCard
              id={`preview-card-back-${card.id}`}
              card={card}
              school={school}
              side="back"
              orientation={orientation}
              themePreset={themePreset}
              showFullCnic={showFullCnic}
              verifyBaseUrl={verifyBaseUrl}
            />
          </div>
        </div>

        {/* Auto-Sync to Cloud Center & Email Card */}
        {canManageSecurity && (
          <div className="rounded-xl bg-blue-500/10 border border-blue-500/30 p-3.5 flex flex-col sm:flex-row sm:items-center gap-2.5">
            <CloudUpload className="w-4 h-4 text-blue-400 shrink-0" />
            <input
              type="email"
              value={targetEmail}
              onChange={(e) => setTargetEmail(e.target.value)}
              placeholder="Recipient Gmail to send ID Card PDF (optional for Drive-only sync)"
              className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-xs text-white"
            />
            <button
              type="button"
              disabled={syncingMail}
              onClick={async () => {
                setSyncingMail(true);
                try {
                  await onEmailAndSyncCard(card, targetEmail.trim());
                } finally {
                  setSyncingMail(false);
                }
              }}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              {syncingMail ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
              <span>{targetEmail.trim().includes('@') ? 'Sync Drive & Email' : 'Sync to Drive'}</span>
            </button>
          </div>
        )}

        {/* Admin / Principal Card Revocation & Reissue Controls */}
        {canManageSecurity && (
          <div className="rounded-xl bg-slate-950/60 border border-white/10 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex-1 space-y-1">
              <div className="text-xs font-semibold text-white">Card Lifecycle Security (Lost Card Protection)</div>
              {card.isRevoked ? (
                <p className="text-[11px] text-rose-300">
                  Revoked: {card.revokedReason || 'Cancelled'}. Click <strong>Reissue v{(card.cardVersion || 1) + 1}</strong> to generate a new valid QR card (the old printed QR stays permanently blocked).
                </p>
              ) : (
                <input
                  type="text"
                  value={revokeReason}
                  onChange={(e) => setRevokeReason(e.target.value)}
                  placeholder="Reason (e.g., Lost on bus)"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/10 text-xs text-slate-200 focus:outline-none focus:border-rose-500"
                />
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {!card.isRevoked && (
                <button
                  onClick={() => onRevoke(card)}
                  disabled={actionBusy}
                  className="px-3 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>Revoke Lost Card</span>
                </button>
              )}
              <button
                onClick={() => onReissue(card)}
                disabled={actionBusy}
                className="px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${actionBusy ? 'animate-spin' : ''}`} />
                <span>Reissue v{(card.cardVersion || 1) + 1}</span>
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
          <button
            onClick={() => onOpenVerify(card)}
            className="px-3.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Test Live Verification Page</span>
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onDownloadPdf(card)}
              disabled={downloadingPdf}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              {downloadingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>{downloadingPdf ? 'Exporting & Syncing...' : 'Download PDF & Auto-Sync'}</span>
            </button>
            <button
              onClick={() => onPrintBoth(card)}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
