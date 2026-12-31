# Supreme Public School ERP & LMS — Free Production Deployment Guide
**Architecture:** `Cloudflare Pages (Web)` + `Firebase Auth & Firestore (Asia Region)` + `Cloudinary (Media)` + `Cloudflare Worker (HMAC QR & Admin Auth)`

---

## 1. Firebase Setup (100% Free Spark Tier)
1. **Region Check (Speed for Pakistan):** Open Firebase Console → Firestore Database. For maximum speed in Pakistan, use **Mumbai (`asia-south1`)** or **Singapore (`asia-southeast1`)**. *(Existing database ID is inside `firebase-applet-config.json` — keep it or create a fresh Asia-region DB and set `VITE_FIREBASE_DATABASE_ID=""`.)*
2. **Enable Authentication:** Firebase Console → Authentication → Sign-in method → Enable **Email/Password** (and **Google** if needed).
3. **Create First Admin User:**
   - Authentication → Users → **Add user** (use your real admin email + strong **new** password — do NOT reuse the old leaked password!).
   - Copy the generated **UID**.
   - Firestore Database → Create collection `users` → Document ID = `<UID>`:
     ```json
     {
       "id": "<UID>",
       "username": "admin",
       "email": "your-admin-email@domain.com",
       "name": "School Administrator",
       "role": "admin",
       "status": "active",
       "schoolId": "sch-01",
       "permissions": ["*"],
       "createdAt": "2026-12-30"
     }
     ```
4. **Deploy Security Rules:**
   ```bash
   npx firebase-tools deploy --only firestore:rules
   ```
   *(The upgraded `firestore.rules` enforces strict 5-role RBAC: `admin`, `principal`, `teacher`, `staff`, `student`, plus zero-PII public QR card lookups and no plaintext passwords.)*

---

## 2. Cloudinary Setup (Free Media CDN)
1. Create/open your free Cloudinary account.
2. Go to **Settings → Upload → Upload presets → Add upload preset**.
3. Set **Signing Mode** to `Unsigned`, folder to `supremepublicschool`, save the preset name.
4. *(Optional for signed uploads via Worker):* Note your `Cloud name`, `API Key`, and `API Secret` from Dashboard.

---

## 3. Deploy Website on Cloudflare Pages ($0/mo, Unlimited Bandwidth)
1. Push this project folder to a **GitHub** repo (do NOT commit `.env.local` or service account keys!).
2. Open **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
3. Build settings:
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Add Environment Variables (from `.env.example`):
   - `VITE_CLOUDINARY_CLOUD_NAME`
   - `VITE_CLOUDINARY_UPLOAD_PRESET`
   - `VITE_WORKER_API_URL` *(after Step 4 below)*
   - *(Optional)* `VITE_FIREBASE_*` overrides if switching to a new Asia-region Firebase project.
5. Deploy! `public/_redirects` handles SPA routes (`/dashboard`, `/verify/...`) and `public/_headers` enables security + edge caching automatically.
6. Attach your custom domain `www.supremepublicschool.online` inside Cloudflare Pages → Custom domains.

---

## 4. Deploy Cloudflare Worker (Optional — Only for HMAC QR Signing & Admin User Creation)
```bash
cd worker
npm install
npx wrangler login

# Set private secrets (never commit these!)
npx wrangler secret put ID_CARD_SECRET               # e.g. openssl rand -hex 32
npx wrangler secret put CLOUDINARY_CLOUD_NAME
npx wrangler secret put CLOUDINARY_API_KEY
npx wrangler secret put CLOUDINARY_API_SECRET
npx wrangler secret put FIREBASE_SERVICE_ACCOUNT_JSON # paste Firebase Service Account JSON

npx wrangler deploy
```
Copy the deployed `https://sps-edge-worker.<subdomain>.workers.dev` URL into `VITE_WORKER_API_URL` on Cloudflare Pages and redeploy Pages.

---

## 5. Connecting the Future Mobile App (Flutter / React Native)
- Point your **Flutter** or **React Native (Expo)** app at the **exact same Firebase project + Firestore database** and `VITE_WORKER_API_URL` endpoints.
- Enable **Firebase Cloud Messaging (FCM)** for free Android & iOS push notifications (attendance alerts, daily diary homework, fee reminders, exam results).
- Because `daily_diary`, `timetable_slots`, and `teacher_lectures` are now stored in Firestore, everything teachers post on web or mobile syncs instantaneously across all devices!

---

## Security Checklist Before Going Live
- [ ] Rotate the old admin password (`server/mockData.ts` & `server/database.json` contained legacy demo passwords — never upload `server/` data with real credentials!).
- [ ] Delete legacy `server/` folder & `vercel.json` once you confirm live Firestore production runs cleanly.
- [ ] Generate a fresh random `ID_CARD_SECRET` on the Worker before printing official QR ID cards.
