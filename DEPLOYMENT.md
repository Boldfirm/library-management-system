# Deployment Guide

This guide walks through deploying the **Sovereign Library Management System** backend (NestJS + Prisma + Neon PostgreSQL) to **Render** or **Railway**, and the frontend (React + Vite + Tailwind CSS v4) to **Vercel** or **Netlify**.

## Live Production URLs

- **Frontend (Vercel):** https://library-management-system-eosin-nine.vercel.app
- **Backend API (Render):** https://library-management-system-api-q0km.onrender.com

---

## 1. Database Preparation (Neon PostgreSQL)

1. Create a PostgreSQL project on [Neon](https://neon.tech) and copy the pooled connection string (`DATABASE_URL`).
2. Confirm SSL mode is enabled in the connection string (`?sslmode=require`).
3. Ensure all Prisma migrations in `prisma/migrations/` are committed to `main`.

---

## 2. Backend Deployment (Render or Railway)

### Option A: Render (Web Service)
1. Click **New + → Web Service** and connect your GitHub repository (`Boldfirm/library-management-system`).
2. Configure the service settings:
   - **Root Directory:** `.` (repository root)
   - **Runtime:** Node
   - **Build Command:**
     ```bash
     npm install --include=dev && npx prisma generate && npm run build
     ```
   - **Start Command:**
     ```bash
     npx prisma migrate deploy && node dist/main.js
     ```
3. Add the required **Environment Variables** on Render:
   | Variable | Value | Notes |
   | --- | --- | --- |
   | `DATABASE_URL` | `postgresql://user:pass@host/neondb?sslmode=require` | Neon PostgreSQL pooled connection string |
   | `JWT_SECRET` | `<strong-random-64-char-secret>` | Used to sign and verify Bearer JWTs |
   | `PORT` | `3000` | Render overrides `PORT` automatically |
   | `FRONTEND_URL` | `https://library-management-system-eosin-nine.vercel.app` | Allowed CORS origin(s) (comma-separated if multiple) |
4. Deploy and verify `GET https://library-management-system-api-q0km.onrender.com/spaces` returns the 4 seeded study spaces.

### Option B: Railway
1. Create a new project from the GitHub repository.
2. Under **Settings → Build**, set:
   - **Build Command:** `npm install --include=dev && npx prisma generate && npm run build`
   - **Start Command:** `npx prisma migrate deploy && node dist/main.js`
3. Configure `DATABASE_URL`, `JWT_SECRET`, and `FRONTEND_URL=https://library-management-system-eosin-nine.vercel.app` under **Variables**.
4. Generate a public domain under **Settings → Networking**.

---

## 3. Frontend Deployment (Vercel or Netlify)

### Option A: Vercel
1. Import the GitHub repository in [Vercel](https://vercel.com).
2. Set **Root Directory** to `client`.
3. Confirm build settings:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add Environment Variable on Vercel:
   - `VITE_API_URL` = `https://library-management-system-api-q0km.onrender.com` (no trailing slash)
5. SPA routing is already configured in `client/vercel.json`:
   ```json
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
   }
   ```
   This prevents `404 Not Found` errors when refreshing deep routes like `/books/1`, `/reading-list`, `/book-space`, or `/admin`.

### Option B: Netlify
1. Connect the repository in [Netlify](https://www.netlify.com).
2. Set **Base directory** to `client`, **Build command** to `npm run build`, and **Publish directory** to `dist`.
3. Add `VITE_API_URL=https://library-management-system-api-q0km.onrender.com` under **Site configuration → Environment variables**.
4. SPA fallback routing is preconfigured via `client/public/_redirects`:
   ```text
   /* /index.html 200
   ```

---

## 4. CORS Configuration

The backend (`src/main.ts` and `api/src/main.ts`) reads `FRONTEND_URL` and splits comma-separated origins:

```ts
app.enableCors({
  origin: process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(',').map((origin) => origin.trim())
    : true,
  credentials: true,
});
```

On Render, set:
```text
FRONTEND_URL=https://library-management-system-eosin-nine.vercel.app
```
and redeploy the backend so browser preflight requests from Vercel succeed cleanly.

---

## 5. Troubleshooting

- **CORS Errors in Browser Console:**
  Verify `FRONTEND_URL` matches the exact frontend protocol and domain with no trailing `/` (e.g., `https://my-app.vercel.app`, not `https://my-app.vercel.app/`).
- **404 on Direct Navigation (`/books/1` or `/admin`):**
  Confirm `client/vercel.json` (Vercel) or `client/public/_redirects` (Netlify) is included in the deployed `client/` directory.
- **Prisma Client Out of Sync / Missing Table Errors:**
  Ensure the build step runs `npx prisma generate` and the start command executes `npx prisma migrate deploy` before `node dist/main.js`.
- **Empty Study Spaces Dropdown:**
  `BookingsService.onModuleInit` automatically seeds the 4 default study spaces on first boot if the `Space` table is empty. Check backend startup logs if `GET /spaces` returns an error.
- **401 Unauthorized After Redeploy:**
  Ensure `JWT_SECRET` stays consistent across backend restarts; changing it invalidates existing browser `localStorage` tokens (signing out and back in resolves this).
