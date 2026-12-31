const DB_NAME = 'sps_cloud_cache_v1';
const DB_VERSION = 1;
const STORE_CACHE = 'kv_cache';
const STORE_QUEUE = 'offline_queue_7d';

export const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export interface CacheEntry<T = any> {
  key: string;
  value: T;
  updatedAt: string;
}

export type OfflineTaskKind = 'firestore_set' | 'drive_upload' | 'smtp_email' | 'cloudinary_upload';

export interface OfflineQueueItem {
  id: string;
  kind: OfflineTaskKind;
  label: string;
  payload: Record<string, any>;
  createdAt: string;
  expiresAt: string; // 7-day retention window (never silently dropped — flagged if exceeded)
  attempts: number;
  lastError?: string;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB unavailable'));
  }
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_CACHE)) {
        db.createObjectStore(STORE_CACHE, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_QUEUE)) {
        db.createObjectStore(STORE_QUEUE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error || new Error('Failed to open IndexedDB'));
    };
  });
  return dbPromise;
}

export const localCache = {
  async get<T>(key: string): Promise<CacheEntry<T> | null> {
    try {
      const db = await openDb();
      return await new Promise<CacheEntry<T> | null>((resolve) => {
        const tx = db.transaction(STORE_CACHE, 'readonly');
        const req = tx.objectStore(STORE_CACHE).get(key);
        req.onsuccess = () => resolve((req.result as CacheEntry<T>) || null);
        req.onerror = () => resolve(null);
      });
    } catch {
      return null;
    }
  },

  async set<T>(key: string, value: T): Promise<void> {
    try {
      const db = await openDb();
      const entry: CacheEntry<T> = {
        key,
        value,
        updatedAt: new Date().toISOString()
      };
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_CACHE, 'readwrite');
        tx.objectStore(STORE_CACHE).put(entry);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      // Non-fatal cache write failure
    }
  },

  async remove(key: string): Promise<void> {
    try {
      const db = await openDb();
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_CACHE, 'readwrite');
        tx.objectStore(STORE_CACHE).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      // ignore
    }
  },

  async listQueue(): Promise<OfflineQueueItem[]> {
    try {
      const db = await openDb();
      return await new Promise<OfflineQueueItem[]>((resolve) => {
        const tx = db.transaction(STORE_QUEUE, 'readonly');
        const req = tx.objectStore(STORE_QUEUE).getAll();
        req.onsuccess = () => {
          const rows = (req.result as OfflineQueueItem[]) || [];
          resolve(rows.sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || '')));
        };
        req.onerror = () => resolve([]);
      });
    } catch {
      return [];
    }
  },

  async putQueueItem(item: OfflineQueueItem): Promise<void> {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_QUEUE, 'readwrite');
      tx.objectStore(STORE_QUEUE).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Queue write failed'));
    });
  },

  async deleteQueueItem(id: string): Promise<void> {
    const db = await openDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_QUEUE, 'readwrite');
      tx.objectStore(STORE_QUEUE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  },

  /**
   * Load-once persistent cache helper:
   * returns cached value immediately when present, and refreshes in the background if online.
   */
  async readThrough<T>(key: string, fetcher: () => Promise<T>, maxAgeMs = 15_000): Promise<T> {
    const cached = await localCache.get<T>(key);
    const isFresh = cached ? Date.now() - Date.parse(cached.updatedAt) < maxAgeMs : false;
    const online = typeof navigator === 'undefined' ? true : navigator.onLine;

    if (cached && (!online || isFresh)) {
      return cached.value;
    }

    if (cached && online) {
      // Serve cached value instantly on subsequent logins, refresh silently in background
      void fetcher()
        .then((fresh) => localCache.set(key, fresh))
        .catch(() => {});
      return cached.value;
    }

    const fresh = await fetcher();
    await localCache.set(key, fresh);
    return fresh;
  }
};
