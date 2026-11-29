# VECTRA UI — Warehouse Management System

**Live Application:** https://vectra-ui-three.vercel.app

**Backend API:** https://vectra-api-1t1o.onrender.com  
**Health Endpoint:** https://vectra-api-1t1o.onrender.com/health/  
**API Documentation (Swagger):** https://vectra-api-1t1o.onrender.com/api/docs/

**Frontend Repository:** https://github.com/krishna-hasare13/vectra-ui  
**Backend Repository:** https://github.com/krishna-hasare13/vectra-api

> **Free-Tier Cold Starts:** The backend is hosted on Render Free Web Service and the database on Neon Free PostgreSQL. Both services suspend after a period of inactivity. The first request after a suspension may take 30–60 seconds to return a response. The client handles this with a 45-second request timeout and displays an informative message during wake-up.

---

## 1. Project Overview

VECTRA is a warehouse management and shuttle coordination platform built for the IIT Bombay Full-Stack Software Engineer assessment. It manages physical warehouse grid inventory, tracks autonomous shuttle telemetry, and enforces role-based access control across three distinct application roles.

The hosted instance uses **synthetic demonstration data** seeded by `python manage.py seed_demo`. The shuttle telemetry figures (status, battery level) are simulated state stored in the database; they do not represent real hardware sensor readings.

**Hosted credentials** are provided privately through the assessment submission. They are not published in this repository.

### Key Features

- **5×5 Warehouse Grid:** 25 physical positions (Columns A–E, Rows 1–5). Position A1 is the inbound/outbound transfer point; positions A2–E5 are the 24 permanent storage locations.
- **Pallet Load / Unload:** Transactional operations with select-for-update locking and stale-state protection.
- **Searchable Inventory:** Multi-field search across pallet number, barcode, product name, and location code.
- **7-Day Occupancy Analytics:** Calendar-day history rendered as a bar chart in the Asia/Kolkata timezone.
- **Shuttle Telemetry:** Live display of shuttle SH-001 operational state and battery level from the database.
- **User Management:** Administrator-only provisioning, role reassignment, deactivation and password reset.
- **3-Second Polling:** Background refetch via TanStack Query to keep multiple browser sessions in sync.

---

## 2. Technology Stack

| Layer | Library / Tool | Version |
|---|---|---|
| Framework | React | 18.3 |
| Language | TypeScript (strict) | ~5.7.3 |
| Build Tool | Vite | ^6.1.0 |
| Styling | Tailwind CSS | ^3.4.17 |
| State / Cache | TanStack Query v5 | ^5.66.0 |
| Routing | React Router DOM | ^6.29.0 |
| HTTP Client | Axios | ^1.7.9 |
| Forms | React Hook Form + Zod | ^7.92.0 / ^3.24.2 |
| Charts | Recharts | ^2.15.1 |
| Icons | Lucide React | ^0.475.0 |
| Toasts | Sonner | ^2.0.1 |
| E2E Testing | Playwright | ^1.65.1 |
| Fonts | Fontsource (Space Grotesk, Manrope, IBM Plex Mono) | ^5.2.5 |

---

## 3. System Architecture

VECTRA is a decoupled client-server application:

```
[ Browser ]
    ├── HTTPS → Vercel Edge CDN → React SPA (vectra-ui)
    └── HTTPS → Render Web Service → Django REST Framework (vectra-api)
                                          └── SSL → Neon PostgreSQL
```

The frontend communicates exclusively with the backend REST API over HTTPS. No direct database access occurs from the browser.

### API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/v1/auth/login/` | Authenticate and receive JWT tokens |
| `POST` | `/api/v1/auth/refresh/` | Rotate and refresh access token |
| `POST` | `/api/v1/auth/logout/` | Blacklist refresh token |
| `GET` | `/api/v1/auth/me/` | Current user identity and role |
| `GET` | `/api/v1/warehouse/locations/` | 25 grid positions with pallet summaries |
| `POST` | `/api/v1/warehouse/load/` | Load pallet into a storage location |
| `POST` | `/api/v1/warehouse/unload/` | Unload pallet from a storage location |
| `GET` | `/api/v1/warehouse/pallets/` | Active pallet inventory |
| `GET` | `/api/v1/analytics/summary/` | Current capacity, occupied, free, and percentage |
| `GET` | `/api/v1/analytics/history/` | 7-day calendar occupancy history |
| `GET` | `/api/v1/shuttle/` | Shuttle SH-001 telemetry |
| `GET` | `/api/v1/users/` | User list (Admin only) |
| `POST` | `/api/v1/users/` | Create user account (Admin only) |
| `PATCH` | `/api/v1/users/{id}/` | Update role or active status (Admin only) |
| `POST` | `/api/v1/users/{id}/reset-password/` | Reset password, invalidate tokens (Admin only) |

---

## 4. Role Permission Matrix

| Feature | Route | Administrator | Auditor | Technician |
|---|---|:---:|:---:|:---:|
| Sign In / Sign Out | `/login` | ✓ | ✓ | ✓ |
| Dashboard | `/dashboard` | Full metrics | Full metrics | Operational view¹ |
| 5×5 Grid View | `/warehouse` | Full | Read-only | Full |
| Load Pallet | `POST /warehouse/load/` | ✓ | ✗ (403) | ✓ |
| Unload Pallet | `POST /warehouse/unload/` | ✓ | ✗ (403) | ✓ |
| Inventory Search | `/inventory` | ✓ | ✓ | ✓ |
| Analytics & History | `/analytics` | ✓ | ✓ | ✗ (403) |
| Shuttle Telemetry | `/dashboard` | ✓ | ✓ | ✓ |
| User Management | `/users` | ✓ | ✗ (403) | ✗ (403) |

¹ The Technician dashboard derives capacity metrics from the warehouse locations API because the analytics summary endpoint returns HTTP 403 for that role. No forbidden requests are issued.

---

## 5. Local Development Setup

### Requirements

- **Node.js:** 20.x LTS or 22.x LTS (verified on Node.js 22.15.0)
- **npm:** 10.x or 11.x

### Installation

```bash
cd vectra-ui
npm install
```

This installs all dependencies including locally bundled Fontsource webfonts. No external Google Fonts CDN requests are made at runtime.

### Environment Variables

Create a `.env` file in the `vectra-ui` directory. All variables are optional for local evaluation with the default backend port:

| Variable | Description | Local Default |
|---|---|---|
| `VITE_API_BASE_URL` | Backend REST API base URL | `http://127.0.0.1:8000` |
| `REACT_APP_API_BASE_URL` | CRA-compatible alternative | `http://127.0.0.1:8000` |
| `API_BASE_URL` | Universal evaluator fallback | `http://127.0.0.1:8000` |
| `HOST` | Dev server bind address | `0.0.0.0` |
| `PORT` | Dev server port | `5173` |

Trailing slashes and accidental `/api/v1` suffixes in the URL are automatically stripped at runtime.

### Start Development Server

```bash
# Standard Vite dev server
npm run dev

# Evaluator-compatible launcher respecting HOST and PORT env vars
npm start
```

---

## 6. Backend Setup (Local)

The backend must be running before the frontend can communicate with the API.

```bash
cd vectra-api

# Create and activate virtual environment
python -m venv .venv
source .venv/bin/activate   # Linux / macOS
.venv\Scripts\activate      # Windows

# Install dependencies
pip install -r requirements.txt

# Apply database migrations
python manage.py migrate --noinput

# Seed demo data (requires EVAL_* credentials in environment or .env)
python manage.py seed_demo

# Start development server
python manage.py runserver 127.0.0.1:8000
```

---

## 7. Build

```bash
# Type-checks with tsc -b, then produces dist/ with Vite
npm run build
```

---

## 8. Code Quality

```bash
# ESLint with zero-warning threshold
npm run lint

# TypeScript strict compiler (no emit)
npx tsc -b --noEmit
```

---

## 9. Automated Testing with Playwright

The Playwright test suite exercises the full application from the browser. **Both the backend server and the frontend dev server must be running before running tests.** Tests do not start servers automatically.

### Install Chromium (required once)

```bash
npx playwright install chromium
```

### Environment Variables for Tests

| Variable | Description | Default |
|---|---|---|
| `UI_BASE_URL` | Frontend URL for Playwright | `http://localhost:5173` |
| `BASE_URL` | Alternative frontend URL | `http://localhost:5173` |
| `API_BASE_URL` | Backend URL for direct API calls | `http://127.0.0.1:8000` |
| `EVAL_ADMIN_USERNAME` | Administrator username | Required |
| `EVAL_ADMIN_PASSWORD` | Administrator password | Required |
| `EVAL_AUDITOR_USERNAME` | Auditor username | Required |
| `EVAL_AUDITOR_PASSWORD` | Auditor password | Required |
| `EVAL_TECHNICIAN_USERNAME` | Technician username | Required |
| `EVAL_TECHNICIAN_PASSWORD` | Technician password | Required |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | Optional JSON report output path | Disabled unless set |

### Run Tests

```bash
EVAL_ADMIN_USERNAME=admin \
EVAL_ADMIN_PASSWORD=YourAdminPassword! \
EVAL_AUDITOR_USERNAME=auditor \
EVAL_AUDITOR_PASSWORD=YourAuditorPassword! \
EVAL_TECHNICIAN_USERNAME=tech \
EVAL_TECHNICIAN_PASSWORD=YourTechPassword! \
npm test
```

With custom ports and JSON report:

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

### Test Suites (22 scenarios across 7 files)

| Spec File | Scenarios | Description |
|---|---|---|
| `authentication.spec.ts` | 8 | Anonymous redirection, invalid credentials, role login, session persistence, logout, token refresh mutex |
| `permissions.spec.ts` | 3 | Per-role UI enforcement and backend 403 verification |
| `warehouse.spec.ts` | 3 | Grid coordinates, transfer point distinction, load/unload lifecycle |
| `synchronization.spec.ts` | 1 | Multi-session cross-browser sync latency |
| `analytics.spec.ts` | 2 | Capacity math, 7-day history, shuttle telemetry, Technician request audit |
| `user-management.spec.ts` | 1 | Full user provisioning lifecycle |
| `responsive.spec.ts` | 4 | Viewport verification at 1440px, 1024px, 768px, 390px |

### Previously Recorded Test Results (Local SQLite, Isolated Ports)

The following results were recorded during the Phase 8A regression run against an isolated local SQLite database. They do not reflect execution against the hosted PostgreSQL instance.

- **Playwright:** 22 / 22 passed (Chromium headless, single worker, 52.7s)
- **Backend unit tests:** 112 / 112 passed (`python manage.py test`)
- **TypeScript:** 0 errors (`tsc -b`)
- **ESLint:** 0 errors, 0 warnings (`npm run lint`)
- **Production build:** Passed (`npm run build`)
- **OpenAPI validation:** 0 warnings, 0 errors (`drf-spectacular --validate`)

The hosted instance was subsequently verified manually by the project owner across all three roles.

---

## 10. Evaluator Compatibility

- **Dynamic API URL:** Resolved from `VITE_API_BASE_URL` → `REACT_APP_API_BASE_URL` → `API_BASE_URL` → `http://127.0.0.1:8000`.
- **Dynamic test URLs:** Playwright reads `UI_BASE_URL` → `BASE_URL` → `http://localhost:5173` and `API_BASE_URL` → `http://127.0.0.1:8000`.
- **Evaluator credentials:** Supplied via `EVAL_*` environment variables to both `seed_demo` and the test suite.
- **SQLite support:** The backend operates on SQLite when `DATABASE_URL` is not set and `DEBUG=True`, which is the default for local evaluation.
- **Official JSON reporter:** Enabled by setting `PLAYWRIGHT_JSON_OUTPUT_FILE`.
- **Isolated database simulation:** Verified with `SQLITE_PATH` pointing to a temporary file.
- **Idempotent seeding:** `seed_demo` can be run multiple times without duplicating data.

---

## 11. Known Limitations

- **Single-worker tests:** Playwright runs with `workers: 1` because load, unload, and user mutation tests share database state. Parallel execution would cause state collisions.
- **Token storage:** The short-lived access token (15-minute lifetime) lives in JavaScript memory. The refresh token (7-day lifetime) is stored in `sessionStorage`, which does not persist across distinct browser tabs. For higher-security production deployments, `HttpOnly` cookies with CSRF protection would be preferred.
- **SQLite concurrency:** Under high concurrent write loads on SQLite, the backend returns HTTP 503 with `Retry-After: 1`. This is expected behaviour; clients are expected to retry manually. The backend does not perform automatic retries on behalf of the client.
- **Fixed grid dimensions:** The warehouse is fixed at 5×5 (25 positions). Scaling to larger grids requires parameterized coordinate generation.
- **Free-tier spin-down:** Cold starts on Render Free and Neon Free can add 30–60 seconds of latency to the first request after a period of inactivity.

---

## 12. Production Deployment

The hosted instance is deployed as follows:

| Component | Platform | URL |
|---|---|---|
| Frontend | Vercel Hobby | https://vectra-ui-three.vercel.app |
| Backend | Render Free Web Service | https://vectra-api-1t1o.onrender.com |
| Database | Neon Free PostgreSQL | AWS US East 2 (Ohio) |

### Vercel Configuration (`vercel.json`)

Rewrites all paths to `index.html` for React Router SPA routing. Immutable cache headers are applied to Vite-generated hashed assets.

### Cold-Start Handling

- Axios timeout: 45,000ms
- 502/504 responses surface a user-readable "backend waking up" message via `parseAPIError`
- Session tokens are preserved across network errors; `sessionStorage` is cleared only on explicit HTTP 401

---

## 13. Supporting Documentation

- [DESIGN.md](./DESIGN.md) — Design system specification, typography, color palette, grid architecture
- [AI_USAGE.md](./AI_USAGE.md) — Transparent disclosure of AI assistance and human contributions
- [vectra-api README](https://github.com/krishna-hasare13/vectra-api#readme) — Backend API documentation, models, services, and deployment
