import { initializeApp, getApps } from 'firebase/app';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  Firestore
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import appletConfig from '../../firebase-applet-config.json';

const env = import.meta.env;

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || appletConfig.apiKey,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || appletConfig.authDomain,
  projectId: env.VITE_FIREBASE_PROJECT_ID || appletConfig.projectId,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || appletConfig.storageBucket,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || appletConfig.messagingSenderId,
  appId: env.VITE_FIREBASE_APP_ID || appletConfig.appId,
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID || appletConfig.measurementId || undefined
};

export const FIRESTORE_DATABASE_ID: string | undefined =
  env.VITE_FIREBASE_DATABASE_ID !== undefined
    ? env.VITE_FIREBASE_DATABASE_ID || undefined
    : (appletConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId || undefined;

// Optional Cloudflare Worker base URL (for HMAC QR signing, admin user creation, signed Cloudinary uploads)
export const WORKER_API_URL: string = (env.VITE_WORKER_API_URL || '').replace(/\/+$/, '');

// Direct Cloudinary client upload config (unsigned preset; never put API secrets in VITE_*)
export const CLOUDINARY_CLIENT_CONFIG = {
  cloudName: (env.VITE_CLOUDINARY_CLOUD_NAME || '').trim(),
  uploadPreset: (env.VITE_CLOUDINARY_UPLOAD_PRESET || '').trim()
};

export const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);

function createFirestoreInstance(): Firestore {
  try {
    const settings = {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
      ignoreUndefinedProperties: true
    };
    return FIRESTORE_DATABASE_ID
      ? initializeFirestore(app, settings, FIRESTORE_DATABASE_ID)
      : initializeFirestore(app, settings);
  } catch {
    return FIRESTORE_DATABASE_ID ? getFirestore(app, FIRESTORE_DATABASE_ID) : getFirestore(app);
  }
}

export const db = createFirestoreInstance();
export const auth = getAuth(app);
