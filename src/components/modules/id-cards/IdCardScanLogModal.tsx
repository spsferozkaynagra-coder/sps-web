import React from 'react';
import { History, X, Loader2 } from 'lucide-react';
import type { api } from '../../../services/api';

type ScanLogRow = Awaited<ReturnType<typeof api.getIdCardScanLog>>['scans'][number];

interface IdCardScanLogModalProps {
  loading: boolean;
  logs: ScanLogRow[];
  onClose: () => void;
}

export const IdCardScanLogModal: React.FC<IdCardScanLogModalProps> = ({ loading, logs, onClose }) => {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-slate-900 border border-white/10 shadow-2xl p-6 space-y-4 max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <History className="w-5 h-5 text-blue-400" />
            <div>
              <h3 className="text-base font-bold text-white">Recent QR Gate Scan Log</h3>
              <p className="text-xs text-slate-400">Latest verification checks across campus &amp; public scans.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 rounded-xl border border-white/10 bg-slate-950/60 divide-y divide-white/5">
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading scan history...
            </div>
          ) : logs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">No QR scans recorded yet.</div>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-white truncate">
                    {log.fullName} <span className="text-slate-400 font-normal">· {log.roleLabel}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono">
                    {log.cardCode} · v{log.version} · {new Date(log.scannedAt).toLocaleString()}
                  </div>
                </div>
                <span
                  className={`text-[11px] font-bold uppercase shrink-0 ${
                    log.outcome === 'VERIFIED'
                      ? 'text-emerald-400'
                      : log.outcome === 'REVOKED' || log.outcome === 'INVALID'
                      ? 'text-rose-400'
                      : 'text-amber-400'
                  }`}
                >
                  {log.outcome}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
