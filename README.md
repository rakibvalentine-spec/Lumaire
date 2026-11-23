# Lumière Beauty Studio — Website, Booking System & Admin Portal

Production-ready beauty salon and wellness studio web application for **Lumière Beauty Studio** (Los Angeles, CA), built with React, TypeScript, Vite, Tailwind CSS, React Router, and Firebase (Authentication, Firestore, Hosting).

## Architecture Overview
- **Public Website (`index.html` → `src/main.tsx` → `src/App.tsx`)**: Single-page smooth-scroll experience with Hero (including toggleable promo card), About Us bento grid, Services & Pricing carousel, Gallery with Lightbox, Team, Customer Reviews, 6-step Online Appointment Booking + safe status lookup, Contact & embedded Google Map, CTA banner, and Newsletter Footer.
- **Hidden Admin Portal (`admin.html` → `src/admin/main.tsx` → `src/admin/AdminApp.tsx`)**: Served at `/admin` with `<meta name="robots" content="noindex, nofollow">` and `X-Robots-Tag: noindex, nofollow`. Zero links or references to `/admin` exist in the public site.
- **Zero-PII Double-Booking Prevention**: Customer bookings run inside a Firestore `runTransaction` that atomically reserves time blocks in `/slots/{date}_{time}_{staffId}` and writes a non-PII status check record in `/booking_lookups/{sha256_hash}`. Full guest PII in `/bookings` is readable only by verified admins.

---

## 1. Firebase Project Setup

1. Create or select a Firebase project in the [Firebase Console](https://console.firebase.google.com/).
2. Enable **Firestore Database** in Native/Enterprise mode.
3. Enable **Authentication** providers:
   - Go to **Build → Authentication → Sign-in method**.
   - Enable **Email/Password** (keep public sign-up disabled in your app UI; admins are added manually).
   - Optionally enable **Google** if admins also want Google Sign-In.
4. Copy your Web App Firebase config into `.env` (or use `firebase-applet-config.json`):
   ```env
   VITE_FIREBASE_API_KEY="your-api-key"
   VITE_FIREBASE_AUTH_DOMAIN="your-project.firebaseapp.com"
   VITE_FIREBASE_PROJECT_ID="your-project-id"
   VITE_FIREBASE_STORAGE_BUCKET="your-project.firebasestorage.app"
   VITE_FIREBASE_MESSAGING_SENDER_ID="your-sender-id"
   VITE_FIREBASE_APP_ID="your-app-id"
   VITE_FIREBASE_FIRESTORE_DATABASE_ID="(default)"
   ```

---

## 2. Creating the First Admin Account (Manual Step)

Public sign-up is intentionally disabled. To grant administrator access:

1. In the Firebase Console, open **Authentication → Users** and click **Add user**.
2. Enter the admin email and a strong password, then click **Add user**.
3. Copy the newly created user's **User UID**.
4. Open **Firestore Database** and create a document in the **`admins`** collection:
   - Collection ID: `admins`
   - Document ID: `<paste-user-UID>`
   - Fields:
     - `email` (string): `admin@lumierebeautystudio.com`
     - `role` (string): `admin`
     - `createdAt` (timestamp): current timestamp
5. Visit `/admin` in your browser and sign in with that email and password.

---

## 3. Seeding Business Data

1. Sign in at `/admin`.
2. On the **Dashboard**, click **Seed Business Data** (visible when `services` is empty, or via the re-seed link at the bottom of the Dashboard).
3. This populates Firestore with:
   - 13 services across 4 categories (*Haircut & Styling*, *Facial & Skincare*, *Nails & Manicure*, *Brows & Lashes*)
   - 3 team specialists with working schedules
   - 4 approved client reviews
   - 8 gallery items
   - Studio hours, Los Angeles contact details, and promo card settings in `settings/public`

---

## 4. Local Development & Verification

```bash
npm install
npm run dev       # Starts Vite on http://localhost:3000 (serves / and /admin)
npm run lint      # TypeScript check
npx eslint firestore.rules
npm run build     # Multi-page production bundle in dist/
```

---

## 5. Deploying to Firebase

Install the Firebase CLI (`npm i -g firebase-tools`) and authenticate (`firebase login`), update `.firebaserc` with your project ID, then deploy:

```bash
npm run build
firebase deploy --only firestore:rules,firestore:indexes,hosting
```
