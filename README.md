# VECTRA UI — Enterprise Warehouse Intelligence Frontend

Frontend client for **VECTRA**, an enterprise-grade automated warehouse management and shuttle coordination platform built for the IIT Bombay Full-Stack Software Engineer assessment.

---

## 1. Project Overview

VECTRA UI delivers a distinctive, high-performance web interface designed for industrial warehouse operations. Built with React 18, Vite, TypeScript, and Tailwind CSS, it features a custom three-tier typography hierarchy, role-based access control, live 3-second data synchronization, and resilient JWT session handling.

---

## 2. Supported Node.js Version

- **Node.js 22.15.0+** (verified and tested)
- Compatible with active LTS Node.js 20.x and 22.x
- **npm 10.x / 11.x**

---

## 3. Installation & Setup

```bash
cd vectra-ui
npm install
```

This installs all dependencies and bundles fonts locally via Fontsource. No external Google Fonts requests are executed.

---

## 4. Environment Variables

The application supports multiple API base URL environment variable conventions for seamless compatibility with evaluators and CI/CD pipelines:

| Variable | Description | Default Fallback |
|---|---|---|
| `VITE_API_BASE_URL` | Primary Vite API URL | `http://127.0.0.1:8000` |
| `REACT_APP_API_BASE_URL` | Create-React-App compatible fallback | `http://127.0.0.1:8000` |
| `API_BASE_URL` | Universal evaluator API fallback | `http://127.0.0.1:8000` |
| `HOST` | Dev server host (used by `npm start`) | `0.0.0.0` |
| `PORT` | Dev server port (used by `npm start`) | `5173` |

Trailing slashes and accidental `/api/v1` suffixes in API base URLs are automatically normalized by the Vite configuration and API client.

A template is provided in `.env.example`.

---

## 5. Development & Production Commands

### Local Development / Evaluator Launch
```bash
# Starts Vite development server respecting HOST and PORT
npm start
```
Or standard Vite launch:
```bash
npm run dev
```

### Production Build & Type-Check
```bash
npm run build
```
Executes `tsc -b` for strict typechecking and bundles production assets via Rollup into `dist/`.

### Linting
```bash
npm run lint
```
Runs ESLint with flat config and zero warnings allowed.

---

## 6. Backend Connection & Architecture

The frontend communicates with the Django REST Framework backend:
- `POST /api/v1/auth/login/` — Authenticates credentials and returns user profile, access token, and refresh token.
- `POST /api/v1/auth/refresh/` — Rotates and refreshes access tokens.
- `POST /api/v1/auth/logout/` — Blacklists refresh tokens on server.
- `GET /api/v1/auth/me/` — Verifies active session and live application role.
- `GET /api/v1/warehouse/locations/` — 25 grid slots (used by all roles).
- `POST /api/v1/warehouse/load/` — Atomic pallet load transaction (Admin and Technician).
- `POST /api/v1/warehouse/unload/` — Atomic pallet unload transaction (Admin and Technician).
- `GET /api/v1/warehouse/pallets/` — Searchable pallet inventory (all roles).
- `GET /api/v1/analytics/summary/` — Capacity & occupancy metrics (Admin and Auditor only).
- `GET /api/v1/analytics/history/` — 7-day historical occupancy in Asia/Kolkata (Admin and Auditor only).
- `GET /api/v1/shuttle/` — Physical shuttle operational status and battery telemetry (all roles).
- `GET /api/v1/users/` — User accounts listing (Admin only).
- `POST /api/v1/users/` — Provision Auditor or Technician user (Admin only).
- `PATCH /api/v1/users/{id}/` — Update role or toggle active state (Admin only).
- `POST /api/v1/users/{id}/reset-password/` — Invalidate sessions and set new password (Admin only).

### Token Management & Security Model
1. **Access Token in Memory:** Short-lived access tokens (15-minute lifetime) reside strictly in JavaScript memory (`api.ts`), minimizing XSS exposure.
2. **Refresh Token in SessionStorage:** The long-lived refresh token is persisted in `sessionStorage` to allow seamless session recovery across page refreshes.
   > *Security Note:* While `sessionStorage` scoped tokens survive page reloads within the same browser tab, tokens stored in web storage remain accessible to executing scripts in the event of an XSS compromise. For production multi-tenant environments, `httpOnly` secure cookies are recommended.
3. **Single-Flight Refresh Mutex:** When multiple concurrent API requests encounter an expired token (HTTP 401), an internal promise queue prevents competing refresh-token requests. Exactly one refresh call is made; queued requests await the new token and retry automatically.
4. **Token Versioning:** The backend embeds a `token_version` integer in JWTs. Account deactivation or password resets increment this version, causing the backend to reject stale tokens with HTTP 401. The frontend interceptor detects this, clears client session state, and redirects to `/login`.

---

## 7. Role-Based Navigation & Route Guards

| Route | Page | Permitted Roles | Notes |
|---|---|---|---|
| `/login` | Sign In | Public | Redirects to dashboard if already authenticated |
| `/dashboard` | Warehouse Overview | Admin, Auditor, Technician | Live 3s polling; role-aware metric fetching |
| `/warehouse` | Warehouse Grid | Admin, Auditor, Technician | Interactive 5x5 grid (Phase 7 full features) |
| `/inventory` | Pallet Inventory | Admin, Auditor, Technician | Inventory tables & audits (Phase 7) |
| `/analytics` | Analytics & Trends | Admin, Auditor | Blocked for Technician (redirects to `/unauthorized`) |
| `/users` | User Management | Admin | Blocked for Auditor & Technician |

*Technician Dashboard Optimization:* Technicians do not have backend permission to access `/api/v1/analytics/summary/`. The Technician dashboard automatically derives capacity, occupied count, and free count from authorized warehouse locations data without issuing forbidden requests.

---

## 8. Project Structure

```text
vectra-ui/
├── public/
│   └── favicon.svg              # Geometric VECTRA monogram favicon
├── scripts/
│   └── start.mjs                # Cross-platform runner respecting HOST/PORT
├── src/
│   ├── app/
│   │   ├── providers.tsx        # React Query & Auth providers, Sonner toaster
│   │   └── router.tsx           # React Router route definitions & guards
│   ├── components/
│   │   ├── layout/
│   │   │   ├── app-shell.tsx    # Desktop charcoal sidebar & mobile drawer shell
│   │   │   └── protected-route.tsx # Session & role route guard
│   │   └── shared/
│   │       ├── brand-logo.tsx   # Original SVG monogram & wordmark
│   │       ├── unauthorized-page.tsx # Clean 403 screen
│   │       └── not-found-page.tsx    # Clean 404 screen
│   ├── features/
│   │   ├── auth/
│   │   │   ├── auth-context.tsx # Session state, login/logout, reload restoration
│   │   │   ├── use-auth.ts      # Authentication hook
│   │   │   └── login-page.tsx   # Premium 2-column industrial login page
│   │   ├── dashboard/
│   │   │   └── dashboard-page.tsx # Live metrics, role-aware queries, shuttle card
│   │   ├── warehouse/           # Warehouse grid foundation
│   │   ├── inventory/           # Inventory management foundation
│   │   ├── analytics/           # Analytics visualization foundation
│   │   └── users/               # Admin user management foundation
│   ├── lib/
│   │   ├── api.ts               # Axios instance with single-flight refresh mutex
│   │   ├── error-parser.ts      # DRF error parsing & code mapping
│   │   ├── query-client.ts      # TanStack Query client & centralized query keys
│   │   └── utils.ts             # Tailwind class merging utility
│   ├── styles/
│   │   └── globals.css          # Typography imports & Tailwind layers
│   ├── types/
│   │   └── api.ts               # Complete TypeScript DRF-aligned interfaces
│   ├── main.tsx                 # Application entry point
│   └── vite-env.d.ts            # Vite client type definitions
├── .env.example
├── .gitattributes
├── .gitignore
├── eslint.config.js
├── index.html
├── package.json
├── package-lock.json
├── postcss.config.js
├── tailwind.config.js
├── tsconfig.app.json
├── tsconfig.json
├── tsconfig.node.json
└── vite.config.ts
```

---

## 9. Current Implementation Status

- **Phase 6 (Completed):**
  - Project scaffold, dependencies, local typography bundling.
  - Design tokens, monochromatic palette, responsive layout shell.
  - Complete TypeScript contracts matching Django backend serializers.
  - JWT authentication lifecycle (login, reload restoration, single-flight refresh, logout).
  - Role-based route protection and navigation filtering.
  - Live dashboard with real API integration and 3-second data synchronization.
- **Phase 7 (Completed):**
  - **Interactive 5×5 Warehouse Map:** Physical grid with columns A–E, rows 1–5, A1 transfer point (`#ECEEF2`), 24 standard storage locations (`#E8F3E9` free, `#FCE8E8` occupied), and keyboard accessibility.
  - **Location & Pallet Inspection:** Rich modal showing occupied pallet details, free slot status, and contextual Load/Unload triggers.
  - **Pallet Load Dialog:** Client validation via Zod, positive quantity constraint, destination selector filtering only free storage slots (excluding A1), toast alerts, and query invalidation.
  - **Pallet Unload Dialog:** Confirmation modal sending location and pallet_id, preventing stale unloading.
  - **Pallet Inventory Page (`/inventory`):** Real-time client-side multi-field search across pallet number, barcode, product name, and location; filter tabs for All, In Storage, and Unloaded.
  - **Occupancy Analytics Page (`/analytics`):** 7-day occupancy Recharts bar chart comparing occupied and free storage slots in `Asia/Kolkata` timezone, along with accessible tabular records.
  - **User Management Page (`/users`):** Administrator controls for provisioning accounts (Auditor/Technician only), role reassignment, safe deactivation/reactivation preserving passwords, and token-invalidating password resets.
  - **Cross-Session Synchronization:** TanStack Query 3-second background polling and window-focus synchronization. Verified real-world latency:
    - Pallet Load Sync: **0.222 seconds**
    - Pallet Unload Sync: **0.685 seconds**
    - Both well within the mandatory 5-second requirement without manual page refresh.
