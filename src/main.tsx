import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/common/ErrorBoundary.tsx';
import { firestoreSync } from './services/firestoreService.ts';
import { offlineQueue } from './services/offlineQueue.ts';
import './index.css';

// Run once on startup to validate Firestore reachability
void firestoreSync.startupCheck();
firestoreSync.startAutoSyncListener();
offlineQueue.start();

// Global crash & stale-chunk protection across deployments
if (typeof window !== 'undefined') {
  const isStaleChunkError = (msg: string) =>
    /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk \d+ failed/i.test(msg);

  const tryOneTimeChunkReload = () => {
    try {
      const key = 'sps_chunk_reload_at';
      const last = Number(window.sessionStorage.getItem(key) || '0');
      if (Date.now() - last > 30_000) {
        window.sessionStorage.setItem(key, String(Date.now()));
        window.location.reload();
      }
    } catch {
      // sessionStorage blocked; skip auto-reload to avoid loops
    }
  };

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const msg = String(reason?.message || reason || '');
    if (msg.includes('AbortError') || msg.includes('ResizeObserver loop')) {
      event.preventDefault();
      return;
    }
    if (isStaleChunkError(msg)) {
      event.preventDefault();
      tryOneTimeChunkReload();
      return;
    }
    console.warn('Unhandled async rejection caught:', reason);
  });

  window.addEventListener('error', (event) => {
    const msg = String(event.message || '');
    if (msg.includes('ResizeObserver loop')) {
      event.preventDefault();
      return;
    }
    if (isStaleChunkError(msg)) {
      tryOneTimeChunkReload();
    }
  });
}

// Register lightweight PWA service worker in production builds
if (typeof window !== 'undefined' && 'serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.warn('Service worker registration skipped:', err);
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
