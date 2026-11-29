# BolBill Deployment Guide

## 1. Hosting Architecture

### Option A: Single-Service Node/Express (Recommended — Simplest)
Host both the built React frontend (`frontend/dist`) and the Express API (`/api/*`) on a single **Render** (via `render.yaml` Blueprint) or **Railway** Web Service:
- Express automatically serves `frontend/dist` and handles SPA client-side routing fallback when `NODE_ENV=production` or `SERVE_FRONTEND=true`.
- No cross-origin CORS configuration is required because the frontend and `/api` share the same origin.
- `render.yaml` at the repo root is pre-configured for Render (`healthCheckPath: /health`, single-service build & start).

**Build Command:**
```bash
cd frontend && npm install && npm run build && cd ../backend && npm install
```

**Start Command:**
```bash
cd backend && npm start
```

### Option B: Split Deployment (Vercel Frontend + Render/Railway Backend)
1. **Backend (Render — `https://biobill.onrender.com`):**
   - Build: `cd backend && npm install`
   - Start: `cd backend && npm start`
   - Set `ALLOWED_ORIGINS=https://your-vercel-domain.vercel.app` (comma-separated if multiple)
2. **Frontend (Vercel):**
   - Root Directory: `frontend`
   - Install Command: `npm install`
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - `frontend/vercel.json` handles SPA rewrites (`/(.*) -> /index.html`).
   - Set `VITE_API_BASE_URL=https://biobill.onrender.com` (normalized automatically to `https://biobill.onrender.com/api`).

---

## 2. Required Environment Variables

### Backend (`backend/.env` / Hosting Dashboard)
| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | Yes (default `3001`) | Server listening port |
| `NODE_ENV` | Yes (`production`) | Enables production mode, hides stack traces, enforces strict CORS |
| `SERVE_FRONTEND` | Option A (`true`) | Serves `frontend/dist` from Express |
| `ALLOWED_ORIGINS` | Option B | Comma-separated allowed frontend URLs (if unset in `production`, only same-origin is allowed) |
| `GEMINI_API_KEY` | Recommended | Google Gemini API key for `@google/genai` voice assistant (falls back to local parser if unavailable) |
| `GEMINI_MODEL` | Optional | Primary Gemini model (default `gemini-3.1-flash-lite`, fallback `gemini-3.8-flash`) |
| `GEMINI_TIMEOUT_MS` | Optional | Gemini API request timeout in ms (default `25000`) |
| `DEMO_ACCESS_USER` | Required in prod | HTTP Basic Auth username protecting all pages and `/api/*` (except `/health`) |
| `DEMO_ACCESS_PASSWORD` | Required in prod | HTTP Basic Auth password protecting all pages and `/api/*` (fail-closed `503` if unset in `production`) |
| `FIREBASE_PROJECT_ID` | Recommended | Firebase project ID for Firestore persistence |
| `FIREBASE_CLIENT_EMAIL` | Recommended | Firebase service account email |
| `FIREBASE_PRIVATE_KEY` | Recommended | Firebase service account private key (`\n`-escaped) |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Alternative | Full service account JSON string (alternative to the 3 `FIREBASE_*` vars above) |

### Frontend (`frontend/.env`)
| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Option B | API base URL (defaults to `/api` for single-service / Vite proxy) |

---

## 3. Persistence Strategy & Cloud Storage Warning

> **IMPORTANT:** When Firebase Firestore is not configured, BolBill runs in **Local Persistent Demo Mode** and stores data in `backend/src/data/store.json`. On ephemeral cloud containers (Render free tier, Railway, Heroku, etc.), local filesystem changes are **wiped on every redeploy or container restart**.

Before production use:
1. Provision a Firebase project with Firestore enabled and configure `FIREBASE_*` credentials in your backend environment.
2. Optionally seed Firestore from your local demo store using the idempotent migration script:
   ```bash
   cd backend && node src/scripts/migrateToFirestore.js
   ```
3. Verify `/api/health` reports `"storageMode": "firestore"` and `"storageLabel": "Firebase Firestore Connected"`.

---

## 4. Security Notice

- **Single-User Demo Mode:** BolBill currently has **no multi-user authentication or per-user authorization**; all `/api/*` routes operate on a shared data store.
- **Simulated Payments:** All bill payments are simulated (`SIM-*` references) and never process real UPI/bank transactions.
- Before exposing to the public internet, keep the app clearly labeled as a demo and restrict public access (e.g., via platform-level access control, VPN, or adding Firebase Auth middleware).
