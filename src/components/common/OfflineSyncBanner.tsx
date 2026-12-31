import React, { useEffect, useState } from 'react';
import { WifiOff, RefreshCw, CheckCircle2, AlertCircle, ShieldCheck } from 'lucide-react';
import { offlineQueue, OfflineSyncState } from '../../services/offlineQueue';

function formatAge(iso: string | null): string {
  if (!iso) return '';
  const diffHrs = Math.floor((Date.now() - Date.parse(iso)) / 3_600_000);
  if (diffHrs < 1) return 'just saved';
  if (diffHrs < 24) return `${diffHrs}h queued`;
  const days = Math.floor(diffHrs / 24);
  return `${days}d queued`;
}

export const OfflineSyncBanner: React.FC = () => {
  const [state, setState] = useState<OfflineSyncState>(() => offlineQueue.getState());
  const [justSyncedCount, setJustSyncedCount] = useState<number>(0);

  useEffect(() => {
    let prevPending = offlineQueue.getState().totalPendingCount;
    let hideTimer: ReturnType<typeof setTimeout> | null = null;

    const unsub = offlineQueue.subscribe((next) => {
      if (prevPending > 0 && next.totalPendingCount === 0 && next.isOnline && !next.isFlushing && next.lastSyncedCount > 0) {
        setJustSyncedCount(next.lastSyncedCount);
        if (hideTimer) clearTimeout(hideTimer);
        hideTimer = setTimeout(() => setJustSyncedCount(0), 4500);
      }
      prevPending = next.totalPendingCount;
      setState(next);
    });

    return () => {
      unsub();
      if (hideTimer) clearTimeout(hideTimer);
    };
  }, []);

  const showOffline = !state.isOnline;
  const showPending = state.isOnline && state.totalPendingCount > 0;
  const showSuccess = state.isOnline && state.totalPendingCount === 0 && justSyncedCount > 0;

  if (!showOffline && !showPending && !showSuccess) {
    return null;
  }

  if (showOffline) {
    return (
      <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-2 text-xs text-amber-200 flex flex-wrap items-center justify-center gap-2 shrink-0">
        <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span className="font-medium text-center">
          Offline — <strong>7-Day Zero-Loss Queue active</strong>. Entries, vouchers &amp; PDFs stay safely saved on disk
          {state.totalPendingCount > 0 ? ` (${state.totalPendingCount} waiting${state.oldestPendingAt ? ` · ${formatAge(state.oldestPendingAt)}` : ''})` : ''}. Net aate hi auto-upload ho jayenge!
        </span>
      </div>
    );
  }

  if (showPending) {
    const hasExpired = state.expiredCount > 0;
    return (
      <div
        className={`border-b px-4 py-2 text-xs flex flex-wrap items-center justify-center gap-3 shrink-0 ${
          hasExpired || state.lastError
            ? 'bg-rose-500/15 border-rose-500/30 text-rose-200'
            : 'bg-blue-500/15 border-blue-500/30 text-blue-200'
        }`}
      >
        <div className="flex items-center gap-2">
          {hasExpired || state.lastError ? (
            <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          ) : (
            <RefreshCw className={`w-3.5 h-3.5 text-blue-400 shrink-0 ${state.isFlushing ? 'animate-spin' : ''}`} />
          )}
          <span className="font-medium">
            {state.isFlushing
              ? `Uploading ${state.totalPendingCount} queued items to Cloud Center...`
              : hasExpired
              ? `${state.expiredCount} item(s) older than 7 days need manual sync (${state.totalPendingCount} total)`
              : state.lastError
              ? `${state.lastError} (${state.totalPendingCount} safely retained for 7d)`
              : `${state.totalPendingCount} offline item(s) ready to sync${state.oldestPendingAt ? ` (${formatAge(state.oldestPendingAt)})` : ''}.`}
          </span>
        </div>
        {!state.isFlushing && (
          <button
            type="button"
            onClick={() => void offlineQueue.flush()}
            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] transition-colors cursor-pointer whitespace-nowrap"
          >
            Sync Now
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="bg-emerald-500/15 border-b border-emerald-500/30 px-4 py-2 text-xs text-emerald-200 flex items-center justify-center gap-2 shrink-0">
      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
      <span className="font-medium">
        All {justSyncedCount} queued item(s) synced safely to Cloud Center (DB + Drive + Gmail)!
      </span>
    </div>
  );
};
