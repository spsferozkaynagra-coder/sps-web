/**
 * Supreme Public School — Lightweight Cloudflare Worker (Zero Node Deps, Pure Web Crypto)
 * Handles only secret-requiring operations that cannot run safely in browsers or mobile apps:
 *   1. GET  /api/health
 *   2. POST /api/cloudinary/sign          (signed browser -> Cloudinary uploads)
 *   3. POST /api/admin/create-user        (Admin creates Firebase Auth users without logging out)
 *   4. POST /api/admin/reset-password     (Admin resets Firebase Auth password)
 *   5. GET  /api/public/verify-card       (HMAC-SHA256 QR verification + zero-PII Firestore lookup)
 *   6. POST /api/id-cards/revoke          (Admin/Principal revokes lost ID card)
 *   7. POST /api/id-cards/reissue         (Admin/Principal reissues ID card with bumped version + HMAC sig)
 */

export interface Env {
  OFFICIAL_VERIFY_ORIGIN: string;
  ALLOWED_ORIGINS: string;
  FIREBASE_PROJECT_ID: string;
  FIREBASE_DATABASE_ID?: string;
  ID_CARD_SECRET: string;
  CLOUDINARY_CLOUD_NAME?: string;
  CLOUDINARY_API_KEY?: string;
  CLOUDINARY_API_SECRET?: string;
  FIREBASE_SERVICE_ACCOUNT_JSON?: string;
}

interface ServiceAccount {
  client_email: string;
  private_key: string;
  project_id: string;
  token_uri?: string;
}

interface VerifiedAuthUser {
  uid: string;
  email?: string;
  role: string;
  emailVerified: boolean;
}

// =========================================================================
// Helpers: CORS, JSON, Base64URL, Web Crypto HMAC & RS256
// =========================================================================
function corsHeaders(req: Request, env: Env): Record<string, string> {
  const origin = req.headers.get('Origin') || '';
  const allowed = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const allowOrigin =
    allowed.includes(origin) || origin.endsWith('.pages.dev') ? origin : allowed[0] || '*';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    'X-Content-Type-Options': 'nosniff'
  };
}

function json(data: unknown, status: number, req: Request, env: Env): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders(req, env) }
  });
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + pad;
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const clean = pem
    .replace(/-----BEGIN [^-]+-----/g, '')
    .replace(/-----END [^-]+-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

function bytesToHex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function hmacSha256Hex16Bytes(secret: string, message: string): Promise<string> {
  if (!secret || secret.length < 16) {
    throw new Error('ID_CARD_SECRET secret is missing or too short (set via wrangler secret put ID_CARD_SECRET).');
  }
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return bytesToHex(sig).slice(0, 32).toLowerCase();
}

async function sha1Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(input));
  return bytesToHex(digest);
}

// =========================================================================
// Google OAuth2 Access Token (Service Account -> Firestore & Identity Toolkit)
// =========================================================================
let cachedAccessToken: { token: string; expiresAt: number } | null = null;

async function getGoogleAccessToken(env: Env): Promise<string> {
  if (cachedAccessToken && cachedAccessToken.expiresAt > Date.now() + 60_000) {
    return cachedAccessToken.token;
  }
  if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON secret is not configured on Worker.');
  }
  const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON) as ServiceAccount;
  const nowSec = Math.floor(Date.now() / 1000);
  const header = toBase64Url(new TextEncoder().encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
  const claim = toBase64Url(
    new TextEncoder().encode(
      JSON.stringify({
        iss: sa.client_email,
        scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/identitytoolkit',
        aud: sa.token_uri || 'https://oauth2.googleapis.com/token',
        iat: nowSec,
        exp: nowSec + 3600
      })
    )
  );
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(sa.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(`${header}.${claim}`));
  const assertion = `${header}.${claim}.${toBase64Url(new Uint8Array(sigBuf))}`;

  const tokenRes = await fetch(sa.token_uri || 'https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion
    })
  });
  const tokenJson = (await tokenRes.json()) as { access_token?: string; expires_in?: number; error?: string };
  if (!tokenRes.ok || !tokenJson.access_token) {
    throw new Error(`OAuth token exchange failed: ${tokenJson.error || tokenRes.status}`);
  }
  cachedAccessToken = {
    token: tokenJson.access_token,
    expiresAt: Date.now() + (tokenJson.expires_in || 3600) * 1000
  };
  return tokenJson.access_token;
}

// =========================================================================
// Verify Firebase ID Token (RS256 via Google Public Certs JWK)
// =========================================================================
let cachedJwks: { keys: any[]; expiresAt: number } | null = null;

async function getFirebaseJwks(): Promise<any[]> {
  if (cachedJwks && cachedJwks.expiresAt > Date.now()) {
    return cachedJwks.keys;
  }
  const res = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
  const data = (await res.json()) as { keys: any[] };
  cachedJwks = { keys: data.keys || [], expiresAt: Date.now() + 3600_000 };
  return cachedJwks.keys;
}

function firestoreDocUrl(env: Env, col: string, id: string): string {
  const dbId = env.FIREBASE_DATABASE_ID && env.FIREBASE_DATABASE_ID.trim() ? env.FIREBASE_DATABASE_ID.trim() : '(default)';
  return `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/${dbId}/documents/${col}/${encodeURIComponent(id)}`;
}

function toFirestoreFields(obj: Record<string, any>): Record<string, any> {
  const fields: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue;
    if (v === null) fields[k] = { nullValue: null };
    else if (typeof v === 'boolean') fields[k] = { booleanValue: v };
    else if (typeof v === 'number') {
      fields[k] = Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
    } else if (typeof v === 'string') fields[k] = { stringValue: v };
    else if (Array.isArray(v)) {
      fields[k] = {
        arrayValue: {
          values: v.map((item) => ({ stringValue: String(item) }))
        }
      };
    }
  }
  return fields;
}

function fromFirestoreDoc(docJson: any): Record<string, any> | null {
  if (!docJson?.fields) return null;
  const out: Record<string, any> = {};
  for (const [k, val] of Object.entries<any>(docJson.fields)) {
    if ('stringValue' in val) out[k] = val.stringValue;
    else if ('booleanValue' in val) out[k] = val.booleanValue;
    else if ('integerValue' in val) out[k] = Number(val.integerValue);
    else if ('doubleValue' in val) out[k] = Number(val.doubleValue);
    else if ('nullValue' in val) out[k] = null;
    else if ('arrayValue' in val) out[k] = (val.arrayValue.values || []).map((x: any) => x.stringValue ?? x.integerValue ?? x);
  }
  return out;
}

async function verifyFirebaseAuth(req: Request, env: Env): Promise<VerifiedAuthUser | null> {
  const authHeader = req.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const header = JSON.parse(new TextDecoder().decode(fromBase64Url(parts[0])));
  const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(parts[1])));
  const nowSec = Math.floor(Date.now() / 1000);

  if (payload.aud !== env.FIREBASE_PROJECT_ID) return null;
  if (payload.iss !== `https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}`) return null;
  if (!payload.sub || payload.exp <= nowSec || payload.iat > nowSec + 60) return null;

  const jwks = await getFirebaseJwks();
  const jwk = jwks.find((k) => k.kid === header.kid);
  if (!jwk) return null;

  const key = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );
  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    key,
    fromBase64Url(parts[2]),
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
  );
  if (!valid) return null;

  let role = typeof payload.role === 'string' ? payload.role : '';
  if (!role && env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    try {
      const accessToken = await getGoogleAccessToken(env);
      const userDocRes = await fetch(firestoreDocUrl(env, 'users', payload.sub), {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (userDocRes.ok) {
        const userDoc = fromFirestoreDoc(await userDocRes.json());
        if (userDoc?.status === 'active' && userDoc?.role) role = String(userDoc.role);
      }
      if (!role) {
        const adminRes = await fetch(firestoreDocUrl(env, 'admins', payload.sub), {
          headers: { Authorization: `Bearer ${accessToken}` }
        });
        if (adminRes.ok) role = 'admin';
      }
    } catch {
      // Leave role empty on lookup failure (fail closed)
    }
  }

  return {
    uid: payload.sub,
    email: payload.email,
    role,
    emailVerified: Boolean(payload.email_verified)
  };
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// =========================================================================
// Main Worker Fetch Handler
// =========================================================================
export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(req, env) });
    }

    const url = new URL(req.url);
    const path = url.pathname;

    try {
      // 1. Health Check
      if (path === '/api/health' && req.method === 'GET') {
        return json({ status: 'ok', runtime: 'cloudflare-worker', timestamp: new Date().toISOString() }, 200, req, env);
      }

      // 2. Signed Cloudinary Upload Parameters (keeps CLOUDINARY_API_SECRET off the browser)
      if (path === '/api/cloudinary/sign' && req.method === 'POST') {
        const user = await verifyFirebaseAuth(req, env);
        if (!user) return json({ error: 'Authentication required.' }, 401, req, env);
        if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
          return json({ error: 'Cloudinary secrets are not configured on Worker.' }, 503, req, env);
        }
        const body = (await req.json().catch(() => ({}))) as { folder?: string };
        const folder = String(body.folder || 'supremepublicschool/general').replace(/[^a-zA-Z0-9_/\-]/g, '');
        const timestamp = Math.floor(Date.now() / 1000);
        const signature = await sha1Hex(`folder=${folder}&timestamp=${timestamp}${env.CLOUDINARY_API_SECRET}`);
        return json({ cloudName: env.CLOUDINARY_CLOUD_NAME, apiKey: env.CLOUDINARY_API_KEY, timestamp, signature, folder }, 200, req, env);
      }

      // 3. Admin: Create Firebase Auth User + Custom Role Claim + Firestore Profile
      if (path === '/api/admin/create-user' && req.method === 'POST') {
        const actor = await verifyFirebaseAuth(req, env);
        if (!actor || actor.role !== 'admin') {
          return json({ error: 'Admin access required.' }, 403, req, env);
        }
        const body = (await req.json()) as Record<string, any>;
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '').trim();
        const role = String(body.role || 'student').trim();
        if (!email || !email.includes('@') || password.length < 6) {
          return json({ error: 'Valid email and password (min 6 chars) are required.' }, 400, req, env);
        }

        const accessToken = await getGoogleAccessToken(env);
        const createRes = await fetch(
          `https://identitytoolkit.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/accounts`,
          {
            method: 'POST',
            headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email,
              password,
              displayName: String(body.name || email.split('@')[0]),
              emailVerified: false,
              disabled: false
            })
          }
        );
        const created = (await createRes.json()) as { localId?: string; error?: { message?: string } };
        if (!createRes.ok || !created.localId) {
          return json({ error: created.error?.message || 'Failed to create Firebase Auth account.' }, 400, req, env);
        }
        const uid = created.localId;

        // Set custom claim role on Firebase Auth token
        await fetch(
          `https://identitytoolkit.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/accounts:update`,
          {
            method: 'POST',
            headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              localId: uid,
              customAttributes: JSON.stringify({ role })
            })
          }
        );

        const nowIso = new Date().toISOString();
        const profile = {
          id: uid,
          username: String(body.username || email.split('@')[0]),
          email,
          name: String(body.name || email.split('@')[0]),
          role,
          avatar: String(body.avatar || ''),
          phone: String(body.phone || ''),
          schoolId: String(body.schoolId || 'sch-01'),
          linkedEntityId: body.linkedEntityId ? String(body.linkedEntityId) : '',
          status: 'active',
          permissions: Array.isArray(body.permissions) ? body.permissions : [],
          createdAt: nowIso.slice(0, 10),
          updatedAt: nowIso
        };

        await fetch(firestoreDocUrl(env, 'users', uid), {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ fields: toFirestoreFields(profile) })
        });

        return json({ user: profile }, 201, req, env);
      }

      // 4. Admin: Reset User Password via Identity Toolkit
      if (path === '/api/admin/reset-password' && req.method === 'POST') {
        const actor = await verifyFirebaseAuth(req, env);
        if (!actor || actor.role !== 'admin') {
          return json({ error: 'Admin access required.' }, 403, req, env);
        }
        const body = (await req.json()) as { userId?: string; newPassword?: string };
        if (!body.userId || !body.newPassword || body.newPassword.length < 6) {
          return json({ error: 'Valid userId and newPassword (min 6 chars) are required.' }, 400, req, env);
        }
        const accessToken = await getGoogleAccessToken(env);
        const updRes = await fetch(
          `https://identitytoolkit.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/accounts:update`,
          {
            method: 'POST',
            headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ localId: body.userId, password: body.newPassword })
          }
        );
        if (!updRes.ok) {
          const err = (await updRes.json().catch(() => ({}))) as any;
          return json({ error: err?.error?.message || 'Password reset failed.' }, 400, req, env);
        }
        return json({ success: true, message: 'Password updated in Firebase Auth.' }, 200, req, env);
      }

      // 5. Public QR Card Verification (HMAC-SHA256 + Firestore zero-PII lookup)
      if (path === '/api/public/verify-card' && req.method === 'GET') {
        const cardKey = (url.searchParams.get('card') || '').trim();
        const sig = (url.searchParams.get('sig') || '').toLowerCase().trim();
        const scannedVersion = Math.max(1, Math.floor(Number(url.searchParams.get('v') || 1)));
        if (!/^(student|teacher|staff|principal):[a-zA-Z0-9_\-]+$/.test(cardKey) || !/^[a-f0-9]{32}$/.test(sig)) {
          return json({ valid: false, reason: 'INVALID_FORMAT', message: 'Invalid ID card reference.' }, 400, req, env);
        }
        const expected = await hmacSha256Hex16Bytes(env.ID_CARD_SECRET, `${cardKey}:v${scannedVersion}`);
        if (!timingSafeEqual(expected, sig)) {
          return json({ valid: false, reason: 'INVALID_SIGNATURE', message: 'Security signature mismatch.' }, 403, req, env);
        }
        const accessToken = await getGoogleAccessToken(env);
        const pubRes = await fetch(firestoreDocUrl(env, 'public_card_verifications', sig), {
          headers: { Authorization: `Bearer ${accessToken}` }
        });
        const pubDoc = pubRes.ok ? fromFirestoreDoc(await pubRes.json()) : null;
        if (!pubDoc) {
          return json({ valid: true, cardKey, cardVersion: scannedVersion, isActive: true, verifiedAt: new Date().toISOString() }, 200, req, env);
        }
        return json({ valid: true, ...pubDoc, verifiedAt: new Date().toISOString() }, 200, req, env);
      }

      // 6. Admin/Principal: Revoke ID Card
      if (path === '/api/id-cards/revoke' && req.method === 'POST') {
        const actor = await verifyFirebaseAuth(req, env);
        if (!actor || !['admin', 'principal'].includes(actor.role)) {
          return json({ error: 'Admin or Principal access required.' }, 403, req, env);
        }
        const body = (await req.json()) as { cardKey?: string; reason?: string };
        const cardKey = String(body.cardKey || '').trim();
        if (!/^(student|teacher|staff|principal):[a-zA-Z0-9_\-]+$/.test(cardKey)) {
          return json({ error: 'Invalid cardKey.' }, 400, req, env);
        }
        const docId = cardKey.replace(/[^a-zA-Z0-9_\-]/g, '_');
        const revokedAt = new Date().toISOString();
        const reason = String(body.reason || 'Revoked by administration').slice(0, 200);
        const accessToken = await getGoogleAccessToken(env);
        const entry = {
          id: docId,
          cardKey,
          isRevoked: true,
          revokedReason: reason,
          revokedAt,
          revokedBy: actor.email || actor.uid,
          updatedAt: revokedAt
        };
        await fetch(firestoreDocUrl(env, 'id_card_registry', docId), {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ fields: toFirestoreFields(entry) })
        });
        return json({ success: true, cardKey, revoked: { reason, revokedAt, revokedBy: entry.revokedBy }, registryEntry: entry }, 200, req, env);
      }

      // 7. Admin/Principal: Reissue ID Card with new HMAC-SHA256 Version
      if (path === '/api/id-cards/reissue' && req.method === 'POST') {
        const actor = await verifyFirebaseAuth(req, env);
        if (!actor || !['admin', 'principal'].includes(actor.role)) {
          return json({ error: 'Admin or Principal access required.' }, 403, req, env);
        }
        const body = (await req.json()) as { cardKey?: string };
        const cardKey = String(body.cardKey || '').trim();
        if (!/^(student|teacher|staff|principal):[a-zA-Z0-9_\-]+$/.test(cardKey)) {
          return json({ error: 'Invalid cardKey.' }, 400, req, env);
        }
        const docId = cardKey.replace(/[^a-zA-Z0-9_\-]/g, '_');
        const accessToken = await getGoogleAccessToken(env);
        const curRes = await fetch(firestoreDocUrl(env, 'id_card_registry', docId), {
          headers: { Authorization: `Bearer ${accessToken}` }
        });
        const curDoc = curRes.ok ? fromFirestoreDoc(await curRes.json()) : null;
        const nextVersion = Math.max(1, Number(curDoc?.cardVersion || 1)) + 1;
        const sig = await hmacSha256Hex16Bytes(env.ID_CARD_SECRET, `${cardKey}:v${nextVersion}`);
        const [cardType, ...rest] = cardKey.split(':');
        const verifyPath = `/verify/${encodeURIComponent(cardType)}/${encodeURIComponent(rest.join(':'))}/${sig}/v${nextVersion}`;
        const updatedAt = new Date().toISOString();
        const entry = {
          id: docId,
          cardKey,
          cardVersion: nextVersion,
          isRevoked: false,
          revokedReason: '',
          updatedAt
        };
        await fetch(firestoreDocUrl(env, 'id_card_registry', docId), {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ fields: toFirestoreFields(entry) })
        });
        return json({
          success: true,
          cardKey,
          cardVersion: nextVersion,
          sig,
          verifyPath,
          verifyUrl: `${env.OFFICIAL_VERIFY_ORIGIN.replace(/\/+$/, '')}${verifyPath}`,
          registryEntry: entry
        }, 200, req, env);
      }

      return json({ error: 'Route not found.' }, 404, req, env);
    } catch (err: any) {
      return json({ error: err?.message || 'Internal worker error' }, 500, req, env);
    }
  }
};
