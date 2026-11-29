# BolBill – Your Voice-First Bill & Expense Assistant

**Your bills. Your language. Your voice.**

[![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Node.js-Express_4.21-339933?logo=node.js&logoColor=white)](https://expressjs.com/)
[![Gemini AI](https://img.shields.io/badge/Google_Gemini-3.1_Flash_Lite-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)
[![Status](https://img.shields.io/badge/Status-Hackathon_Demo_(Restricted_Access)-indigo)](#-deployment)

BolBill is a voice-first, multilingual monthly bill and expense management assistant built for everyday users in India. It combines a clean fintech dashboard with conversational voice commands across eight Indian languages, data-grounded Gemini AI explanations, and a clearly labeled simulated UPI payment workflow.

---

## Table of Contents

- [Project Introduction](#-project-introduction)
- [Problem Statement](#-problem-statement)
- [Features](#-features)
- [Technology Stack](#-technology-stack)
- [System Architecture](#-system-architecture)
- [Screenshots](#-screenshots)
- [Installation and Local Setup](#-installation-and-local-setup)
- [Environment Variables](#-environment-variables)
- [Deployment](#-deployment)
- [Security and Responsible Payment Design](#-security-and-responsible-payment-design)
- [Future Enhancements](#-future-enhancements)
- [Contribution and License](#-contribution-and-license)

---

## 📌 Project Introduction

Managing monthly household bills and daily expenses should not require navigating dense menus or reading English-only financial jargon. BolBill is designed around natural spoken queries so users can check upcoming dues, understand bill increases, set reminders, and walk through simulated bill payments simply by speaking or typing in their preferred language.

BolBill is built with a focus on:
- **Everyday users** managing recurring utility, internet, mobile, and gas bills.
- **Small shop owners** tracking routine utility and operating expenses.
- **Gig workers** monitoring irregular daily cash and UPI outflows.
- **Homemakers** organizing household budgets, groceries, and due dates.
- **Elderly users** and anyone who prefers speaking rather than navigating complex multi-screen apps.

---

## 🎯 Problem Statement

People managing household finances in India frequently run into practical hurdles:
- **Forgetting due dates** across electricity, water, cooking gas, broadband, DTH, and mobile bills—leading to late fees or service disruptions.
- **Losing track of daily expenses** spread across UPI, cards, and cash.
- **Unexpected bill spikes** with no quick way to compare the current bill against previous payments.
- **Fragmented utility portals** across multiple providers and billing cycles.
- **Complex interfaces** that bury simple answers behind charts and forms.
- **Language barriers** in financial tools that do not support regional Indian languages or Hinglish code-switching.

**How BolBill helps:** Users can ask *"When is my electricity bill due?"*, *"Why did my electricity bill increase?"*, or *"Mera is mahine ka total kharch aur bijli ka bill batao"* and receive immediate, data-grounded answers spoken aloud—alongside a structured dashboard for full manual control.

---

## ✨ Features

### Implemented Features

| Area | Capabilities | Status |
| --- | --- | --- |
| **Dashboard** | Live monthly spending totals, pending/paid bill counts, budget remaining, 6-month Recharts spending chart, recent activity, quick actions, and upcoming reminders widget | Implemented |
| **Bills Management** | Add, edit, and delete bills; search and filter by category/status (`pending`, `upcoming`, `overdue`, `paid`); recurring indicator; duplicate bill prevention | Implemented |
| **Expense Tracking** | Add, edit, and delete expenses; category-wise Recharts breakdown; automatic monthly total recalculation | Implemented |
| **Reminders** | Create, edit, toggle completion, and delete reminders linked to bills with date, time, and priority | Implemented |
| **Payment History & CSV** | Payment overview (total due, pending, overdue, deadlines), completed payment log, search/filters, and downloadable CSV export (with formula-injection neutralization) | Implemented |
| **Voice Assistant** | Web Speech API (`SpeechRecognition`) + `SpeechSynthesis` playback, replay/stop/mute controls, session conversation history, follow-up chips, and manual text fallback | Implemented |
| **8-Language Support** | `en-IN` (English India), `hi-IN` (Hindi + Hinglish), `kn-IN` (Kannada), `ta-IN` (Tamil), `te-IN` (Telugu), `mr-IN` (Marathi), `bn-IN` (Bengali), `gu-IN` (Gujarati) | Implemented |
| **Gemini AI & Fallback** | Server-side `@google/genai` (`gemini-3.1-flash-lite`) structured intent/NLU, multi-turn context, bill increase explanations, and automatic `local-parser` fallback on API errors/timeouts | Implemented |
| **Simulated UPI Payment** | Multi-step UPI-style review, explicit confirmation modal, processing state, `SIM-...` transaction reference, duplicate/amount checks, and printable/downloadable HTML receipt | Implemented |
| **Demo Access Protection** | Server-side HTTP Basic Auth (`DEMO_ACCESS_USER` / `DEMO_ACCESS_PASSWORD`), runtime `DemoAuthModal` on `401`, and explicit CORS origin allowlist | Implemented |

### Architectural / Partial Integrations

| Area | Current State | Notes |
| --- | --- | --- |
| **Persistence** | Local persistent JSON store (`backend/src/data/store.json`) | `firebase-admin` CRUD and `migrateToFirestore.js` are implemented in code, but Firestore is **not configured** in the current demo deployment |
| **User Accounts** | Single-user restricted demo (HTTP Basic Auth) | Multi-user authentication and per-user data isolation are planned for a future release |

---

## 🛠 Technology Stack

Verified from [`frontend/package.json`](frontend/package.json) and [`backend/package.json`](backend/package.json):

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 5, Tailwind CSS 3.4, React Router DOM 6, Axios, Recharts, Lucide React, `clsx`, `date-fns` |
| **Backend** | Node.js, Express 4.21, Helmet, CORS, Express Rate Limit, Morgan, `dotenv` |
| **AI & NLU** | Google GenAI SDK (`@google/genai`) with `gemini-3.1-flash-lite` + deterministic multilingual local intent parser |
| **Voice** | Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) and `SpeechSynthesis` API |
| **Data Storage** | Local JSON file store (`store.json`) with `firebase-admin` Firestore adapter ready for future configuration |
| **Hosting** | Vercel (Frontend) + Render (Backend) |

---

## 🏗 System Architecture

### Overall Request & Data Flow

```mermaid
flowchart LR
    U["User (Browser / Mobile)"] --> FE["React + Vite Frontend<br/>(Vercel)"]
    FE -->|"HTTPS + Basic Auth<br/>(VITE_API_BASE_URL)"| API["Express REST API<br/>(Render)"]
    API --> CORS["CORS Allowlist<br/>& Rate Limiter"]
    CORS --> AUTH["HTTP Basic Auth<br/>Middleware"]
    AUTH --> ROUTES["API Routes<br/>/bills /expenses /reminders<br/>/payments /dashboard /voice /preferences"]
    ROUTES --> AI["Gemini AI (@google/genai)<br/>with Local Intent Parser Fallback"]
    ROUTES --> STORE["Data Store<br/>Local JSON (store.json)<br/>Firestore-ready adapter"]
```

### Voice Interaction & Simulated Payment Flow

```mermaid
sequenceDiagram
    participant User
    participant UI as VoiceAssistant (React)
    participant API as Express /api/voice & /api/bills
    participant Engine as Gemini / Local Parser
    participant Store as Local JSON Store

    User->>UI: Speaks or types command (8 languages / Hinglish)
    UI->>API: POST /api/voice/process (+ last 8 turns)
    API->>Store: Load live bills, expenses, reminders, payments
    API->>Engine: Classify intent & generate grounded reply
    Engine-->>API: Structured JSON (intent, response, proposedAction)
    API-->>UI: Grounded response + confirm_payment action
    UI-->>User: Speaks reply & opens UpiPaymentModal (SIMULATED)
    User->>UI: Explicitly clicks "Confirm Simulated Payment"
    UI->>API: POST /api/bills/:id/pay (confirmed: true, expectedAmount)
    API->>Store: Atomic lock -> mark bill paid + record SIM-* payment
    API-->>UI: Updated bill + simulated payment receipt
```

---

## 📷 Screenshots

No screenshot image files are currently stored in the repository. Add captured screenshots under `docs/screenshots/` and update the links below before your hackathon presentation:

| View | Placement Path | Description |
| --- | --- | --- |
| **Dashboard Overview** | `docs/screenshots/dashboard.png` | Monthly spending chart, pending/paid stats, recent transactions, and upcoming reminders |
| **Voice Assistant** | `docs/screenshots/voice-assistant.png` | 8-language selector, pulsing mic button, live transcript, conversation history, and text fallback |
| **Simulated UPI Payment & Receipt** | `docs/screenshots/upi-payment-receipt.png` | Simulated UPI review modal and printable/downloadable transaction receipt |
| **Bills & Expenses** | `docs/screenshots/bills-expenses.png` | Bill management filters and category-wise expense breakdown chart |

---

## 💻 Installation and Local Setup

### Prerequisites

- **Node.js** (v22+ recommended; `backend/package.json` uses `--use-system-ca` for Windows TLS compatibility)
- **npm** (v9+)
- **Git**

### 1. Clone the Repository

```bash
git clone https://github.com/Rahul-2006ra/BioBill.git
cd BioBill
```

### 2. Install Backend Dependencies & Configure Environment

```bash
cd backend
npm install
```

Create `backend/.env` from [`backend/.env.example`](backend/.env.example):

```bash
cp .env.example .env
```

Update `backend/.env` with your local settings (at minimum `GEMINI_API_KEY` if you want live Gemini responses; without it, the local parser handles voice queries automatically).

### 3. Install Frontend Dependencies & Configure Environment

```bash
cd ../frontend
npm install
```

Create `frontend/.env` from [`frontend/.env.example`](frontend/.env.example) (optional for local dev; defaults to `/api` which Vite proxies to `http://localhost:3001`):

```bash
cp .env.example .env
```

### 4. Start Backend and Frontend

In terminal 1 (Backend):

```bash
cd backend
npm run dev
```

In terminal 2 (Frontend):

```bash
cd frontend
npm run dev
```

### 5. Local Development URLs

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:3001`
- **Backend Health Check:** `http://localhost:3001/health`

---

## 🔐 Environment Variables

Never commit `.env` files or real credentials. See [`backend/.env.example`](backend/.env.example) and [`frontend/.env.example`](frontend/.env.example).

### Backend (Render Dashboard / `backend/.env`)

| Variable | Purpose |
| --- | --- |
| `PORT` | Port the Express server listens on (default `3001`; automatically provided by Render) |
| `NODE_ENV` | Set to `production` on Render to enforce strict CORS, fail-closed auth checks, and production error handling |
| `SERVE_FRONTEND` | Set to `true` only for single-service hosting where Express serves `frontend/dist` |
| `ALLOWED_ORIGINS` | Comma-separated list of allowed frontend origins (e.g., `https://bio-bill-wine.vercel.app`) |
| `GEMINI_API_KEY` | Server-side Google Gemini API key (never exposed to the frontend) |
| `GEMINI_MODEL` | Gemini model identifier (default `gemini-3.1-flash-lite`) |
| `GEMINI_TIMEOUT_MS` | Timeout in milliseconds for Gemini API requests (default `25000`) |
| `DEMO_ACCESS_USER` | Username required for HTTP Basic Auth on protected pages and `/api/*` routes |
| `DEMO_ACCESS_PASSWORD` | Password required for HTTP Basic Auth on protected pages and `/api/*` routes |

### Frontend (Vercel Dashboard / `frontend/.env`)

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | Backend base URL for Axios requests (`https://biobill.onrender.com` on Vercel; normalized to `/api`) |

---

## 🚀 Deployment

BolBill uses a split deployment architecture:

- **Frontend (Vercel):** `https://bio-bill-wine.vercel.app`
  - **Root Directory:** `frontend`
  - **Install Command:** `npm install`
  - **Build Command:** `npm run build`
  - **Output Directory:** `dist`
  - **SPA Routing:** Configured in [`frontend/vercel.json`](frontend/vercel.json) (`/(.*) -> /index.html`) so direct visits and browser refreshes on all routes (`/dashboard`, `/bills`, `/expenses`, `/reminders`, `/payments`, `/voice`, `/settings`) work cleanly.
  - **Environment Variable:** `VITE_API_BASE_URL=https://biobill.onrender.com`

- **Backend (Render):** `https://biobill.onrender.com`
  - **Root / Build:** `cd backend && npm install`
  - **Start Command:** `cd backend && npm start`
  - **Health Check:** `/health` (returns service status without exposing secrets)
  - **Demo Access:** Protected by HTTP Basic Auth (`DEMO_ACCESS_USER` and `DEMO_ACCESS_PASSWORD`). When accessing the Vercel frontend, a session sign-in modal prompts for the demo credentials upon receiving `401` from the backend.

> **Persistence Note:** Firestore is currently not configured, so the Render backend runs in **Local Persistent Demo Mode** (`backend/src/data/store.json`). Because Render's standard container filesystem is ephemeral, any bills, expenses, reminders, or simulated payments added during a live session may reset when the Render service restarts, sleeps, or redeploys.

For additional deployment notes, see [`DEPLOYMENT.md`](DEPLOYMENT.md).

---

## 🛡 Security and Responsible Payment Design

- **Server-Side AI Credentials:** `GEMINI_API_KEY` is stored and used exclusively on the Express backend. No API keys or backend secrets are bundled into `frontend/dist`.
- **Demo Access Restriction:** All `/api/*` endpoints (and Express-served pages) require HTTP Basic Auth (`DEMO_ACCESS_USER` / `DEMO_ACCESS_PASSWORD`) using constant-time SHA-256 comparison (`crypto.timingSafeEqual`). Only `/health` and CORS `OPTIONS` preflight requests are exempt.
- **Explicit CORS Allowlist:** Production CORS allows only origins listed in `ALLOWED_ORIGINS` (no wildcard `*` origin).
- **Simulated Payments Only:** Every payment flow is clearly labeled **`SIMULATED PAYMENT`**. No real money is moved, and BolBill **never** collects UPI PINs, OTPs, or banking passwords.
- **Explicit User Confirmation & Server Validation:** Voice commands and UI buttons cannot complete a payment without explicit user confirmation in `UpiPaymentModal`. The backend validates `confirmed === true`, checks `expectedAmount` against the stored bill, prevents duplicate/already-paid bill payments (`409 Conflict`), and uses an atomic write lock.
- **Data-Grounded AI Responses:** Gemini is used for natural-language understanding and explanation phrasing only; all amounts, due dates, and statuses are loaded from and validated against the backend data store.
- **Scope Disclaimer:** BolBill is a single-user hackathon demonstration without multi-user authentication or role-based access control and should remain access-restricted until production authentication is added.

---

## 🔭 Future Enhancements

The following capabilities are **planned** and not yet implemented:
- **Production User Authentication:** Firebase Auth or OAuth/JWT login with per-user isolated workspaces.
- **Live Firestore Persistence:** Connecting production Firebase credentials and running [`backend/src/scripts/migrateToFirestore.js`](backend/src/scripts/migrateToFirestore.js) for durable cloud storage.
- **Improved Speech Recognition:** Server-assisted ASR/TTS for browsers and devices with limited Web Speech API support.
- **Expanded Indian Language Support:** Additional regional languages (e.g., Malayalam, Punjabi, Odia) and richer dialect handling.
- **Advanced Financial Analytics:** Recurring bill anomaly alerts, monthly category budgets, and multi-month trend forecasting.
- **Production Notification Delivery:** Scheduled push, SMS, or WhatsApp bill reminders.
- **Multi-User & Household Sharing:** Shared family/shop bill spaces with role permissions.

---

## 🤝 Contribution and License

### Contributing

1. Fork the repository (`https://github.com/Rahul-2006ra/BioBill`).
2. Create a feature branch:
   ```bash
   git checkout -b feature/your-feature-name
   ```
3. Commit your changes (ensure `.env` files and `store.json` are not staged):
   ```bash
   git commit -m "Describe your change"
   ```
4. Push to your fork and open a Pull Request against `main`.

### License

This repository currently has **no specified open-source license** (no `LICENSE` file is present). Please contact the repository owner before redistributing or using the code commercially.
