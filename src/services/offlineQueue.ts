import { doc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { firestoreSync } from './firestoreService';
import { localCache, OfflineQueueItem, OfflineTaskKind, SEVEN_DAYS_MS } from './localCache';

export interface OfflineSyncState {
  isOnline: boolean;
  isFlushing: boolean;
  pendingApiCount: number;
  pendingFirestoreCount: number;
  totalPendingCount: number;
  retentionDays: number;
  oldestPendingAt: string | null;
  expiredCount: number;
  lastSyncedAt: string | null;
  lastSyncedCount: number;
  lastError: string | null;
}

let isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
let isFlushing = false;
let started = false;
let lastSyncedAt: string | null = null;
let lastSyncedCount = 0;
let lastError: string | null = null;
let cachedQueueItems: OfflineQueueItem[] = [];
let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<(state: OfflineSyncState) => void>();

function getSnapshot(): OfflineSyncState {
  const fbPending = firestoreSync.getAutoSyncState().pendingCount;
  const diskOrIdbCount = cachedQueueItems.length;
  const oldest = cachedQueueItems.reduce<string | null>((min, x) => {
    if (!min || (x.createdAt && x.createdAt < min)) return x.createdAt || min;
    return min;
  }, null);
  const expiredCount = cachedQueueItems.filter((x) => {
    const exp = Date.parse(x.expiresAt || '');
    return Number.isFinite(exp) && exp < Date.now();
  }).length;

  return {
    isOnline,
    isFlushing,
    pendingApiCount: diskOrIdbCount,
    pendingFirestoreCount: fbPending,
    totalPendingCount: fbPending + diskOrIdbCount,
    retentionDays: 7,
    oldestPendingAt: oldest,
    expiredCount,
    lastSyncedAt,
    lastSyncedCount,
    lastError
  };
}

function notify() {
  const snap = getSnapshot();
  listeners.forEach((cb) => {
    try {
      cb(snap);
    } catch {
      // ignore listener errors
    }
  });
}

async function loadAllQueuedItems(): Promise<OfflineQueueItem[]> {
  const idbItems = await localCache.listQueue();
  const desktopBridge = typeof window !== 'undefined' ? (window.spsDesktop as any) : undefined;
  if (desktopBridge?.queueList) {
    try {
      const diskItems = (await desktopBridge.queueList()) as OfflineQueueItem[];
      const map = new Map<string, OfflineQueueItem>();
      [...idbItems, ...(Array.isArray(diskItems) ? diskItems : [])].forEach((it) => {
        if (it?.id) map.set(it.id, it);
      });
      return Array.from(map.values()).sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
    } catch {
      return idbItems;
    }
  }
  return idbItems;
}

async function removeQueuedEverywhere(id: string): Promise<void> {
  await localCache.deleteQueueItem(id).catch(() => {});
  const desktopBridge = typeof window !== 'undefined' ? (window.spsDesktop as any) : undefined;
  if (desktopBridge?.queueRemove) {
    await desktopBridge.queueRemove(id).catch(() => {});
  }
}

async function executeQueuedItem(item: OfflineQueueItem): Promise<void> {
  const desktopBridge = typeof window !== 'undefined' ? window.spsDesktop : undefined;

  if (item.kind === 'firestore_set') {
    const { collectionName, docId, data } = item.payload;
    await setDoc(doc(db, collectionName, docId), data, { merge: true });
    return;
  }

  if (item.kind === 'drive_upload') {
    if (!desktopBridge?.uploadPdfToDrive) {
      throw new Error('Waiting for Desktop Engine to upload queued PDF to Google Drive.');
    }
    const res = await desktopBridge.uploadPdfToDrive({
      fileName: item.payload.fileName,
      base64: item.payload.base64,
      folderSegments: item.payload.folderSegments,
      makeLinkReadable: item.payload.makeLinkReadable,
      mimeType: item.payload.mimeType || 'application/pdf'
    });
    if (!res.ok) throw new Error(res.message || 'Drive upload failed');
    if (item.payload.indexDocId && res.viewUrl) {
      await setDoc(
        doc(db, 'drive_documents', item.payload.indexDocId),
        {
          id: item.payload.indexDocId,
          fileName: item.payload.fileName,
          folderPath: res.folderPath || (item.payload.folderSegments || []).join('/'),
          category: item.payload.category || 'general',
          driveFileId: res.fileId || '',
          viewUrl: res.viewUrl,
          downloadUrl: res.downloadUrl || res.viewUrl,
          studentId: item.payload.studentId || '',
          sessionName: item.payload.sessionName || '',
          className: item.payload.className || '',
          sectionName: item.payload.sectionName || '',
          visibility: item.payload.visibility || 'staff',
          uploadedBy: item.payload.uploadedBy || 'Desktop Engine',
          createdAt: item.createdAt
        },
        { merge: true }
      );
    }
    return;
  }

  if (item.kind === 'smtp_email') {
    if (!desktopBridge?.sendEmail) {
      throw new Error('Waiting for Desktop Engine to send queued Gmail SMTP message.');
    }
    const res = await desktopBridge.sendEmail(item.payload as any);
    if (!res.ok) throw new Error(res.message || 'SMTP email failed');
    await setDoc(
      doc(db, 'email_logs', item.payload.logId || `eml-${Date.now()}`),
      {
        to: Array.isArray(item.payload.to) ? item.payload.to.join(', ') : item.payload.to,
        recipientName: item.payload.recipientName || '',
        recipientRole: item.payload.recipientRole || '',
        category: item.payload.category || 'general',
        className: item.payload.className || '',
        sectionName: item.payload.sectionName || '',
        sessionName: item.payload.sessionName || '',
        subject: item.payload.subject,
        status: 'sent',
        message: 'Delivered from 7-day offline queue',
        sentBy: item.payload.sentBy || 'Desktop Engine',
        createdAt: new Date().toISOString()
      },
      { merge: true }
    ).catch(() => {});
  }
}

export function isOfflineQueueableMutation(_endpoint: string, _method: string): boolean {
  return false;
}
export function isCacheableGet(_endpoint: string): boolean {
  return false;
}
export function isNetworkOfflineError(err: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  const msg = String((err as any)?.message || err || '').toLowerCase();
  return msg.includes('offline') || msg.includes('network') || msg.includes('failed to fetch');
}

let onlineHandler: (() => void) | null = null;
let offlineHandler: (() => void) | null = null;
let autoSyncUnsub: (() => void) | null = null;

export const offlineQueue = {
  getState: getSnapshot,

  subscribe: (callback: (state: OfflineSyncState) => void) => {
    listeners.add(callback);
    callback(getSnapshot());
    return () => {
      listeners.delete(callback);
    };
  },

  getPendingItems: async (): Promise<OfflineQueueItem[]> => {
    cachedQueueItems = await loadAllQueuedItems();
    notify();
    return cachedQueueItems;
  },

  /**
   * Queue any Firestore write, Drive PDF upload, or Gmail SMTP dispatch for up to 7 full days offline.
   * Items are stored in IndexedDB (Web) AND crash-safe disk JSON (Electron Desktop).
   */
  enqueueTask: async (kind: OfflineTaskKind, label: string, payload: Record<string, any>): Promise<OfflineQueueItem> => {
    const now = Date.now();
    const item: OfflineQueueItem = {
      id: `q_${now}_${Math.random().toString(36).slice(2, 8)}`,
      kind,
      label,
      payload,
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + SEVEN_DAYS_MS).toISOString(),
      attempts: 0
    };
    await localCache.putQueueItem(item);
    const desktopBridge = typeof window !== 'undefined' ? (window.spsDesktop as any) : undefined;
    if (desktopBridge?.queueEnqueue) {
      await desktopBridge.queueEnqueue(item).catch(() => {});
    }
    cachedQueueItems = await loadAllQueuedItems();
    notify();
    return item;
  },

  start: () => {
    if (started || typeof window === 'undefined') return;
    started = true;

    void loadAllQueuedItems().then((items) => {
      cachedQueueItems = items;
      notify();
      if (isOnline && items.length > 0) void offlineQueue.flush();
    });

    onlineHandler = () => {
      isOnline = true;
      notify();
      void offlineQueue.flush();
    };
    offlineHandler = () => {
      isOnline = false;
      notify();
    };

    window.addEventListener('online', onlineHandler);
    window.addEventListener('offline', offlineHandler);

    // Periodic retry every 60s when back online so queued items never stall
    heartbeatTimer = setInterval(() => {
      if (isOnline && !isFlushing && (cachedQueueItems.length > 0 || firestoreSync.getAutoSyncState().pendingCount > 0)) {
        void offlineQueue.flush();
      }
    }, 60_000);

    autoSyncUnsub = firestoreSync.subscribeAutoSync(() => notify());
  },

  stop: () => {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    if (typeof window !== 'undefined') {
      if (onlineHandler) {
        window.removeEventListener('online', onlineHandler);
        onlineHandler = null;
      }
      if (offlineHandler) {
        window.removeEventListener('offline', offlineHandler);
        offlineHandler = null;
      }
    }
    if (autoSyncUnsub) {
      autoSyncUnsub();
      autoSyncUnsub = null;
    }
    started = false;
  },

  flush: async (): Promise<{ uploaded: number; error?: string }> => {
    if (!isOnline || isFlushing) return { uploaded: 0 };
    isFlushing = true;
    lastError = null;
    notify();

    let uploaded = 0;
    try {
      // 1. Flush Firestore auto-sync queue if signed in
      if (firestoreSync.getCurrentUser() && firestoreSync.isAutoSyncEnabled()) {
        const res = await firestoreSync.flushPendingQueue();
        uploaded += res.flushed;
        if (res.error) lastError = res.error;
      }

      // 2. Flush 7-day persistent IndexedDB + Desktop Disk queue
      cachedQueueItems = await loadAllQueuedItems();
      for (const item of cachedQueueItems) {
        try {
          await executeQueuedItem(item);
          await removeQueuedEverywhere(item.id);
          uploaded += 1;
        } catch (err: any) {
          const msg = err?.message || 'Retry pending';
          lastError = `${item.label}: ${msg}`;
          const updated: OfflineQueueItem = {
            ...item,
            attempts: (item.attempts || 0) + 1,
            lastError: msg
          };
          await localCache.putQueueItem(updated).catch(() => {});
          const desktopBridge = typeof window !== 'undefined' ? (window.spsDesktop as any) : undefined;
          if (desktopBridge?.queueMarkError) {
            await desktopBridge.queueMarkError(item.id, msg).catch(() => {});
          }
          // Stop Drive/SMTP loop if offline or not configured on Web
          if (isNetworkOfflineError(err)) break;
        }
      }

      cachedQueueItems = await loadAllQueuedItems();
      lastSyncedCount = uploaded;
      if (uploaded > 0) lastSyncedAt = new Date().toISOString();
      return { uploaded, error: lastError || undefined };
    } catch (err: any) {
      lastError = err?.message || 'Offline sync flush failed';
      return { uploaded, error: lastError };
    } finally {
      isFlushing = false;
      notify();
    }
  },

  cacheGetResponse: (_endpoint: string, _data: any) => {},
  getCachedResponse: <T>(_endpoint: string): T | null => null,
  enqueueMutation: async <T>(_endpoint: string, _method: 'POST' | 'PUT' | 'DELETE', _body?: string): Promise<T> => {
    throw new Error('Use offlineQueue.enqueueTask() for 7-day zero-loss sync.');
  }
};
