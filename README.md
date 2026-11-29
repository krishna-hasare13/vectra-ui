# VECTRA UI — Enterprise Warehouse Intelligence Platform

Frontend client for **VECTRA**, an enterprise-grade automated warehouse management and shuttle coordination platform built for the IIT Bombay Full-Stack Software Engineer assessment.

---

## 1. Project Overview & Features

VECTRA is an industrial-grade warehouse intelligence platform engineered for high-throughput logistics, autonomous shuttle monitoring, and real-time inventory management. Built with React 18, TypeScript, Vite, and Tailwind CSS, it features an interactive 5×5 physical grid, sub-three-second cross-browser synchronization, and granular role-based access control (RBAC).

### Key Features
- **Interactive 5×5 Warehouse Map:** Real-time visual layout representing 25 physical positions (Columns A–E, Rows 1–5). Position `A1` serves as the dedicated inbound/outbound transfer point; remaining 24 slots represent permanent storage locations.
- **Location & Pallet Inspection:** Interactive modal detailing pallet number, barcode, product name, quantity, and loaded timestamp, with contextual action buttons.
- **Transactional Load / Unload Workflows:** Zod-validated dialogs allowing technicians and administrators to dispatch pallets to available slots or unload active pallets with optimistic feedback.
- **Searchable Inventory Audit:** Real-time multi-field search across pallet numbers, barcodes, product names, and slot coordinates for active inventory.
- **Occupancy Analytics & Historical Trends:** Seven-day chronological occupancy trends rendered in Recharts with accessible tabular records in the `Asia/Kolkata` timezone.
- **Autonomous Shuttle Telemetry:** Live monitoring of shuttle `SH-001` including operational state (`IDLE`, `BUSY`, `OFFLINE`, `ERROR`) and battery level.
- **Administrator User Management:** Provisioning of Auditor and Technician accounts, role reassignment, safe deactivation/reactivation preserving passwords, and token-invalidating password resets.
- **Live 3-Second Synchronization:** Automatic TanStack Query background polling ensuring multi-user state consistency across independent sessions under 3 seconds without manual page reloads.

---

## 2. Technology Stack

- **Framework:** React 18 with Vite 6
- **Language:** TypeScript 5.7+ (strict mode enabled)
- **Styling & Design System:** Tailwind CSS 3.4 with custom monochromatic industrial design tokens
- **Typography:** Locally bundled Fontsource webfonts (Space Grotesk, Manrope, IBM Plex Mono)
- **State & Server Cache:** TanStack Query v5 with 3,000ms polling and window focus synchronization
- **Routing:** React Router v7 with declarative role-protected route guards
- **HTTP Client:** Axios with single-flight JWT refresh mutex
- **Forms & Validation:** React Hook Form + Zod
- **Data Visualization:** Recharts for 7-day occupancy trends
- **Icons & Notifications:** Lucide React & Sonner toast engine
- **End-to-End Testing:** Playwright Test (Chromium headless, single worker)

---

## 3. System Architecture & Backend Repository Reference

VECTRA is architected as a decoupled client-server platform:
- **Frontend Client (this repository):** [vectra-ui](https://github.com/krishna-hasare13/vectra-ui)
- **Backend REST API:** [vectra-api](https://github.com/krishna-hasare13/vectra-api)

### API Endpoints Consumed
- `POST /api/v1/auth/login/` — Authenticates credentials, returning access token, refresh token, and user role.
- `POST /api/v1/auth/refresh/` — Rotates and refreshes short-lived JWT access tokens.
- `POST /api/v1/auth/logout/` — Server-side token blacklisting.
- `GET /api/v1/auth/me/` — Current user identity and role re-verification.
- `GET /api/v1/warehouse/locations/` — 25 grid slots and nested pallet summaries.
- `POST /api/v1/warehouse/load/` — Atomic pallet load transaction (Admin and Technician only).
- `POST /api/v1/warehouse/unload/` — Atomic pallet unload transaction (Admin and Technician only).
- `GET /api/v1/warehouse/pallets/` — Searchable active pallet inventory.
- `GET /api/v1/analytics/summary/` — Storage capacity, occupied count, free count, and occupancy percentage.
- `GET /api/v1/analytics/history/` — 7-day calendar history ending today in `Asia/Kolkata`.
- `GET /api/v1/shuttle/` — Shuttle unit telemetry (`SH-001`).
- `GET /api/v1/users/` — User management listing (Admin only).
- `POST /api/v1/users/` — User account provisioning (Admin only).
- `PATCH /api/v1/users/{id}/` — Role reassignment and activation toggle (Admin only).
- `POST /api/v1/users/{id}/reset-password/` — Password reset with token version invalidation (Admin only).

---

## 4. Role Permission Matrix

| Feature / Action | Route / Endpoint | Administrator | Auditor | Technician |
|---|---|:---:|:---:|:---:|
| **Sign In / Sign Out** | `/login`, `/auth/logout/` | Yes | Yes | Yes |
| **Warehouse Dashboard** | `/dashboard` | Full Metrics | Full Metrics | Operational Desk* |
| **5×5 Grid Inspection** | `/warehouse` | Full Inspection | Read-Only | Full Inspection |
| **Load Pallet Mutation** | `POST /warehouse/load/` | Enabled | Blocked (403) | Enabled |
| **Unload Pallet Mutation** | `POST /warehouse/unload/` | Enabled | Blocked (403) | Enabled |
| **Search Pallet Inventory** | `/inventory` | Accessible | Accessible | Accessible |
| **7-Day Occupancy Analytics** | `/analytics` | Accessible | Accessible | Blocked (403) |
| **Shuttle Monitoring** | `/dashboard`, `/shuttle/` | Accessible | Accessible | Accessible |
| **Admin User Management** | `/users` | Full Management | Blocked (403) | Blocked (403) |

*\*Note on Technician Dashboard Optimization:* Technicians do not have backend permission to access `/api/v1/analytics/summary/`. The Technician dashboard automatically derives capacity, occupied count, and free count from authorized warehouse locations data without issuing forbidden requests.

---

## 5. Supported Node.js & Environment Setup

- **Node.js:** 20.x or 22.x LTS (tested and verified on Node.js 22.15.0)
- **Package Manager:** npm 10.x or 11.x

### Installation
```bash
cd vectra-ui
npm install
```
This installs all client dependencies and bundles Fontsource typography locally. No external Google Fonts requests are made at runtime.

---

## 6. Environment Variables

The application supports multiple API base URL conventions for universal compatibility with evaluators, CI runners, and custom ports:

| Variable | Description | Evaluator Fallback |
|---|---|---|
| `VITE_API_BASE_URL` | Primary Vite API URL (checked first) | `http://127.0.0.1:8000` |
| `REACT_APP_API_BASE_URL` | Create-React-App compatible fallback | `http://127.0.0.1:8000` |
| `API_BASE_URL` | Universal evaluator fallback | `http://127.0.0.1:8000` |
| `HOST` | Dev server host (used by `npm start`) | `0.0.0.0` |
| `PORT` | Dev server port (used by `npm start`) | `5173` |

Trailing slashes and accidental `/api/v1` suffixes are automatically normalized.

---

## 7. Backend Setup, Migrations & Demo Seeding

To run the complete platform locally alongside the backend:

```bash
# In vectra-api directory:
cd ../vectra-api

# 1. Apply database migrations
python manage.py migrate --noinput

# 2. Seed deterministic demo data with evaluator credentials
EVAL_ADMIN_USERNAME=admin \
EVAL_ADMIN_PASSWORD=YourAdminPassword! \
EVAL_AUDITOR_USERNAME=auditor \
EVAL_AUDITOR_PASSWORD=YourAuditorPassword! \
EVAL_TECHNICIAN_USERNAME=tech \
EVAL_TECHNICIAN_PASSWORD=YourTechPassword! \
python manage.py seed_demo

# 3. Start Django development server
python manage.py runserver 127.0.0.1:8000
```

---

## 8. Development & Production Commands

```bash
# Start Vite development server respecting HOST and PORT
npm start

# Or standard dev server launch
npm run dev

# Compile production bundle into dist/ (runs tsc -b strict check)
npm run build

# Run ESLint with zero-warning threshold
npm run lint

# Run all 22 end-to-end Playwright tests non-interactively
npm test
```

---

## 9. Automated Testing with Playwright

Playwright runs in Chromium headless mode with a single worker (`workers: 1`) to ensure deterministic execution across state-changing warehouse mutations.

### Test Environment Variables

| Variable | Description | Default / Requirement |
|---|---|---|
| `UI_BASE_URL` | Frontend URL for test runner (checked first) | `http://localhost:5173` |
| `BASE_URL` | Universal frontend URL fallback | `http://localhost:5173` |
| `API_BASE_URL` | Backend URL for direct API validation | `http://127.0.0.1:8000` |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | Path where Playwright writes the official JSON report | *Optional / Disabled unless set* |
| `EVAL_ADMIN_USERNAME` | Administrator test username | Required via environment |
| `EVAL_ADMIN_PASSWORD` | Administrator test password | Required via environment |
| `EVAL_AUDITOR_USERNAME` | Auditor test username | Required via environment |
| `EVAL_AUDITOR_PASSWORD` | Auditor test password | Required via environment |
| `EVAL_TECHNICIAN_USERNAME` | Technician test username | Required via environment |
| `EVAL_TECHNICIAN_PASSWORD` | Technician test password | Required via environment |

### Running the Test Suite
```bash
EVAL_ADMIN_USERNAME=admin \
EVAL_ADMIN_PASSWORD=YourAdminPassword! \
EVAL_AUDITOR_USERNAME=auditor \
EVAL_AUDITOR_PASSWORD=YourAuditorPassword! \
EVAL_TECHNICIAN_USERNAME=tech \
EVAL_TECHNICIAN_PASSWORD=YourTechPassword! \
npm test
```

With custom ports and JSON reporting:
```bash
UI_BASE_URL=http://localhost:5174 \
API_BASE_URL=http://127.0.0.1:8001 \
PLAYWRIGHT_JSON_OUTPUT_FILE=test-results/report.json \
EVAL_ADMIN_USERNAME=admin \
EVAL_ADMIN_PASSWORD=YourAdminPassword! \
EVAL_AUDITOR_USERNAME=auditor \
EVAL_AUDITOR_PASSWORD=YourAuditorPassword! \
EVAL_TECHNICIAN_USERNAME=tech \
EVAL_TECHNICIAN_PASSWORD=YourTechPassword! \
npm test
```

### Verified Test Results (22 Scenarios across 7 Suites)
- **`authentication.spec.ts` (8 scenarios):** Anonymous access redirection, invalid credentials error handling, role-based login (Admin, Auditor, Technician), browser reload session restoration from `sessionStorage`, logout session clearance, concurrent token refresh mutex under expired access tokens.
- **`permissions.spec.ts` (3 scenarios):** Administrator full-system access, Auditor read-only UI enforcement and backend 403 API blocking, Technician warehouse operations with analytics/user route blocking and backend 403 enforcement.
- **`warehouse.spec.ts` (3 scenarios):** 25 physical grid coordinates verification (A1–E5), A1 transfer point vs 24 storage locations, pallet detail modal inspection, complete Load and Unload operational lifecycle with immediate inventory count synchronization.
- **`synchronization.spec.ts` (1 scenario, 2 iterations):** Multi-session synchronization between two independent browser contexts (Technician mutating, Auditor observing). Load sync latency: **2.8s**, Unload sync latency: **2.8s** (both $< 5.0\text{s}$ requirement).
- **`analytics.spec.ts` (2 scenarios):** Capacity math verification (Occupied + Free == 24), 7-day historical records, shuttle telemetry verification (SH-001, status, battery percentage), and Technician dashboard request audit (0 requests to `/api/v1/analytics/`).
- **`user-management.spec.ts` (1 scenario):** Complete user provisioning lifecycle (Technician/Auditor creation, role reassignment, deactivation blocking login, reactivation restoring access with preserved password, password reset invalidating stale sessions).
- **`responsive.spec.ts` (4 scenarios):** Cross-viewport verification across 1440px Desktop, 1024px Laptop, 768px Tablet, and 390px Mobile viewports with zero horizontal overflow and mobile navigation drawer validation.

**Result:** **22 / 22 Passed (100%)** in 52.7s.

---

## 10. Evaluator Compatibility & Simulation

The platform includes full compatibility for automated assessment harnesses:
1. **Dynamic Environment Evaluation:** Supports isolated SQLite databases via `SQLITE_PATH`, custom host/port combinations, and dynamic evaluator credentials.
2. **Setup Automation:** Cleanly handles `python manage.py migrate --noinput` followed by idempotent `python manage.py seed_demo`.
3. **Official JSON Output:** Supports `PLAYWRIGHT_JSON_OUTPUT_FILE` producing official Playwright JSON reports without third-party wrapper dependencies.
4. **Isolated Simulation:** Tested and verified on an isolated temporary SQLite database with backend port `8001` and frontend port `5174`, completing all 22 tests with exit code 0.

---

## 11. Known Architectural Considerations & Limitations

- **Single Worker Test Execution:** Playwright tests must be executed with `workers: 1` because operations (load pallet, unload pallet, user deactivation) mutate shared database state. Parallel execution would cause state collisions.
- **Token Storage Trade-offs:** Short-lived access tokens reside in JavaScript memory. Refresh tokens are stored in `sessionStorage` to survive page reloads within the same browser tab without hitting disk storage. In high-security multi-tenant production deployments, `httpOnly` secure cookies with strict CSRF protection are recommended.
- **SQLite Concurrency:** In high-concurrency production deployments with simultaneous database writers, PostgreSQL is recommended. Under SQLite, transaction retries with HTTP 503 (`Retry-After: 1`) are handled for write-lock contention.
- **Fixed Warehouse Dimensions:** The current operational grid is configured for a 5×5 matrix (25 physical positions, 24 storage locations, 1 transfer point). Scaling to larger bay/tier matrices requires parameterized grid coordinates.

---

## 12. Supporting Documentation Files

- [DESIGN.md](file:///D:/Vectra/vectra-ui/DESIGN.md) — Comprehensive design system specification, typography hierarchy, monochromatic palette, and accessibility standards.
- [AI_USAGE.md](file:///D:/Vectra/vectra-ui/AI_USAGE.md) — Transparent disclosure of AI assistance across all project phases.
- [vectra-api/README.md](file:///D:/Vectra/vectra-api/README.md) — Complete backend REST API documentation, database models, and service architecture.

---

## 13. Production Deployment (Vercel, Render & Neon)

VECTRA is prepared for zero-cost, enterprise-grade public deployment across top-tier cloud platforms:
- **Frontend Hosting:** Vercel (Hobby Free Tier)
- **Backend API Hosting:** Render Web Service (Free Tier)
- **Database Engine:** Neon Serverless PostgreSQL (Free Tier)

### 13.1 Production Architecture & Configuration

```
[ Browser / Client ]
        │
        ├─ HTTPS ──> [ Vercel Edge CDN ] ────> Static SPA Assets (React, Vite, Fonts)
        │
        └─ HTTPS ──> [ Render Proxy (TLS) ] ─> [ Gunicorn / WhiteNoise ] ─> [ Django REST Framework ]
                                                                                   │
                                                                   SSL / TLS (sslmode=require)
                                                                                   ▼
                                                                     [ Neon Serverless PostgreSQL ]
```

1. **SPA Client Routing (`vercel.json`):**
   React Router v7 client-side routes (`/dashboard`, `/warehouse`, `/inventory`, `/analytics`, `/users`) require fallback routing so deep links and hard page refreshes do not return HTTP 404. Configured in `vercel.json`:
   ```json
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }],
     "headers": [
       {
         "source": "/assets/(.*)",
         "headers": [
           { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }
         ]
       }
     ]
   }
   ```
2. **Production Build Guard (`vite.config.ts`):**
   When building on Vercel (`VERCEL=1`), the build script validates that `VITE_API_BASE_URL` is explicitly defined, preventing silent localhost fallback in production builds.
3. **Cold-Start Resilience & Free-Tier Optimization:**
   - **Render Free Web Service** spins down after 15 minutes of inactivity; **Neon Serverless PostgreSQL** suspends compute after 5 minutes. Initial cold-starts can take 30–50 seconds.
   - **Client Timeout:** Axios request timeout is tuned to 45,000ms (45 seconds) in `src/lib/api.ts`.
   - **Informative Error Messages:** `parseAPIError` in `src/lib/error-parser.ts` detects cold-start timeouts and returns user-friendly explanations indicating the backend service is spinning up.
   - **Session Preservation:** `auth-context.tsx` preserves user sessions during network or cold-start timeouts, strictly wiping `sessionStorage` tokens only upon an explicit HTTP 401 Unauthorized response from the backend.

### 13.2 Step-by-Step Vercel Deployment Guide

1. **Sign in to Vercel:** Navigate to [vercel.com](https://vercel.com) and log in with your GitHub account.
2. **Import Repository:** Click **Add New...** > **Project**, select the `vectra-ui` repository, and click **Import**.
3. **Configure Project Settings:**
   - **Framework Preset:** Vite
   - **Root Directory:** `./` (default)
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm install`
4. **Configure Environment Variables:**
   Under **Environment Variables**, add:
   - `VITE_API_BASE_URL`: The HTTPS URL of your Render backend (e.g., `https://vectra-api.onrender.com`).
5. **Deploy:** Click **Deploy**. Vercel will run `tsc -b`, build the production bundle, configure routing rewrites, and assign a production URL (e.g., `https://vectra-ui.vercel.app`).
6. **Cross-Origin Configuration:** Ensure your Vercel production domain is added to `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS` on the Render backend service, and verify `DJANGO_ALLOWED_HOSTS` includes the exact assigned Render hostname.
7. **Disable Initial Seeding:** Once the initial database seeding completes successfully, change `SEED_DEMO_ON_STARTUP` to `false` in Render environment variables.

