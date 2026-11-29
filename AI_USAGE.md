# VECTRA — AI Usage & Assistance Disclosure

**Project:** VECTRA — Enterprise Warehouse Management System  
**Assessment:** IIT Bombay Full-Stack Software Engineer Assessment  
**Repository:** `D:\Vectra`  

---

## 1. Overview & Purpose

This document provides a transparent, comprehensive record of AI assistance utilized during the engineering, architecture, and verification of the VECTRA platform across Phases 1 through 6.

In accordance with academic and engineering integrity standards, all AI-generated code, architectural recommendations, and configuration proposals were rigorously verified, tested, and audited by automated regression suites and interactive inspection before integration.

---

## 2. Summary of AI-Assisted Tasks by Phase

### Phase 1: Backend Configuration
- **AI Tool / Model:** Antigravity (Google DeepMind)
- **Assisted Areas:**
  - Django 5.2 settings configuration with `python-dotenv`.
  - Environment-based `SQLITE_PATH`, `SECRET_KEY`, `DEBUG`, `DJANGO_ALLOWED_HOSTS`, and `CORS_ALLOWED_ORIGINS`.
  - Registration of `rest_framework`, `corsheaders`, and `drf_spectacular`.
  - Unauthenticated `/health/` readiness endpoint.
- **Verification:** System check and curl endpoint verification.

### Phase 1.1: Security Hardening & Evaluator Compatibility
- **AI Tool / Model:** Antigravity (Google DeepMind)
- **Assisted Areas:**
  - Simple JWT configuration (15-min access tokens, 7-day refresh tokens, rotation, blacklisting).
  - Removal of wildcard host defaults.
  - Creation of `evaluation.json`.
- **Verification:** Migration execution and evaluator readiness probe.

### Phase 2 & 2.1: Database Models & Database Integrity Hardening
- **AI Tool / Model:** Antigravity (Google DeepMind)
- **Assisted Areas:**
  - `StorageLocation`, `Pallet`, `StockMovement`, and `Shuttle` model design.
  - Bidirectional transfer point database CheckConstraint (A1 is strictly the only transfer point).
  - Chronological pallet timestamp CheckConstraint (`unloaded_at >= loaded_at`).
  - Coordinate consistency CheckConstraint (`code == column || row`).
- **Verification:** 46 automated model tests executed with 100% pass rate.

### Phase 3: Authentication, RBAC & Administrator User Management
- **AI Tool / Model:** Antigravity (Google DeepMind)
- **Assisted Areas:**
  - Role-based authorization (`Admin`, `Auditor`, `Technician`) using Django's built-in User and Group models.
  - Custom DRF permission classes (`HasApplicationRole`, `IsAdmin`, `IsAuditorOrAdmin`, `IsTechnicianOrAdmin`).
  - Authentication endpoints (`login`, `refresh`, `logout`, `me`).
  - Admin user management CRUD, safe self-deactivation prevention, password resets.
- **Verification:** 26 automated authorization and authentication tests.

### Phase 4: Warehouse Business Logic & Concurrency Hardening
- **AI Tool / Model:** Antigravity (Google DeepMind)
- **Assisted Areas:**
  - Atomic load and unload transactional service routines.
  - `select_for_update()` locking on single-table queries.
  - Domain exception hierarchy mapping to HTTP 400, 404, 409.
- **Verification:** Warehouse operations test suite (56 tests).

### Phase 5: Analytics, Shuttle Monitoring, Demo Seeding & Backend Completion
- **AI Tool / Model:** Antigravity (Google DeepMind)
- **Assisted Areas:**
  - `UserAuthState` token versioning to preserve passwords during deactivation while permanently invalidating stale tokens.
  - SQLite lock contention handling returning HTTP 503 with `Retry-After: 1`.
  - `/api/v1/analytics/summary/` and 7-day `/api/v1/analytics/history/` in `Asia/Kolkata`.
  - Shuttle monitoring API `GET /api/v1/shuttle/`.
  - Idempotent demo seeding command `seed_demo` generating 25 slots, 3 evaluator users, shuttle, and 12 active / 2 historical pallets.
- **Verification:** Complete 112 automated backend tests, drf-spectacular OpenAPI validation (0 warnings, 0 errors), and temporary database verification via `SQLITE_PATH`.

### Phase 6: React Frontend Foundation, Design System & Authentication
- **AI Tool / Model:** Antigravity (Google DeepMind)
- **Assisted Areas:**
  - Vite + React 18 + TypeScript strict scaffold directly at `vectra-ui` root.
  - Cross-platform `npm start` runner respecting `HOST` and `PORT`.
  - Multi-env API base URL resolution (`VITE_API_BASE_URL`, `REACT_APP_API_BASE_URL`, `API_BASE_URL`).
  - Locally bundled Fontsource typography (Space Grotesk, Manrope, IBM Plex Mono).
  - Monochromatic CRESEM-inspired design tokens and original geometric VECTRA monogram.
  - Complete TypeScript contracts matching DRF serializers.
  - Axios client with single-flight token refresh mutex.
  - Responsive desktop sidebar, mobile navigation drawer, and 2-column login page.
  - Live dashboard with real API integration and 3-second data polling.
- **Verification:** Production build compilation (`npm run build`), ESLint verification (`npm run lint`), TypeScript strict check (`tsc -b`), and automated browser verification with screenshot captures.

### Phase 7: Complete Warehouse Operations, Inventory, Analytics, User Management & Cross-Session Synchronization
- **AI Tool / Model:** Antigravity (Google DeepMind)
- **Assisted Areas:**
  - Physical 5×5 interactive warehouse grid component (`A1` transfer point + 24 storage locations, rows 1–5, columns A–E) with keyboard accessibility.
  - Pallet and location inspection modal (`LocationDetailDialog`) with role-aware contextual action triggers.
  - Pallet load dialog (`LoadPalletDialog`) with React Hook Form, Zod schema validation, and destination filtering.
  - Pallet unload confirmation dialog (`UnloadPalletDialog`) sending location and pallet_id with query invalidation.
  - Searchable pallet inventory page (`/inventory`) with multi-field search (pallet number, barcode, product, location) and active/unloaded status filters.
  - 7-day occupancy Recharts bar chart (`OccupancyChart`) and accessible tabular records in `Asia/Kolkata` timezone (`/analytics`).
  - Administrator user management page (`/users`) with account provisioning, role reassignment (Auditor/Technician), safe deactivation/reactivation preserving passwords, and token-invalidating password resets.
  - Multi-session synchronization architecture leveraging TanStack Query 3-second background polling and focus-driven refetching.
- **Verification:**
  - Zero TypeScript compiler errors (`tsc -b`).
  - Zero ESLint errors or warnings (`eslint . --max-warnings 0`).
  - Clean production build (`npm run build`).
  - All 112 backend regression tests passing.
  - Complete browser QA execution across Administrator, Auditor, and Technician roles with screenshot verification.
  - Real-world cross-session synchronization measured: Load sync in 0.222s, Unload sync in 0.685s (both far below the 5-second mandatory requirement).

### Phase 8A: Playwright Testing, Final Regression Verification & Evaluator Readiness
- **AI Tool / Model:** Antigravity (Google DeepMind)
- **Assisted Areas:**
  - Installed Playwright `@playwright/test` and bundled Chromium browser engine.
  - Implemented evaluator-compatible `playwright.config.ts` supporting single-worker deterministic execution, dynamic URL resolution (`UI_BASE_URL` -> `BASE_URL` -> `http://localhost:5173`; `API_BASE_URL` -> `http://127.0.0.1:8000`), and official JSON output reporting via `PLAYWRIGHT_JSON_OUTPUT_FILE`.
  - Authored comprehensive test helper modules (`tests/helpers/auth.ts`, `tests/helpers/api.ts`, `tests/helpers/warehouse.ts`) reading evaluator environment credentials (`EVAL_*_USERNAME`, `EVAL_*_PASSWORD`).
  - Developed 22 automated end-to-end Playwright tests across 7 spec suites:
    1. `authentication.spec.ts`: Anonymous redirection, invalid credentials error handling, role-based login (Admin, Auditor, Technician), browser reload session restoration, logout cleanup, concurrent token refresh mutex under expired access tokens.
    2. `permissions.spec.ts`: Administrator full-system access, Auditor read-only UI enforcement and backend 403 API blocking, Technician warehouse operations with analytics/user route blocking and backend 403 enforcement.
    3. `warehouse.spec.ts`: 25 physical grid coordinates verification (A1–E5), A1 transfer point vs 24 storage locations, pallet detail modal inspection, complete Load and Unload operational lifecycle with immediate inventory count synchronization.
    4. `synchronization.spec.ts`: Multi-session synchronization between two independent browser contexts (Technician mutating, Auditor observing) measuring Load sync and Unload sync latency across two sequential iterations (all under 3 seconds, well within the 5-second mandatory threshold).
    5. `analytics.spec.ts`: Capacity math verification (Occupied + Free == 24), 7-day historical records, shuttle telemetry verification (SH-001, status, battery percentage), and Technician dashboard request audit (0 requests to `/api/v1/analytics/`).
    6. `user-management.spec.ts`: Complete user provisioning lifecycle (Technician/Auditor creation, role reassignment, deactivation blocking login, reactivation restoring access with preserved password, password reset invalidating stale sessions).
    7. `responsive.spec.ts`: Cross-viewport verification across 1440px Desktop, 1024px Laptop, 768px Tablet, and 390px Mobile viewports with zero horizontal overflow and mobile navigation drawer validation.
  - Fresh Evaluator Simulation: Automated setup and verification on an isolated temporary SQLite database (`SQLITE_PATH`), verified migration execution and `seed_demo` idempotency, started isolated backend (port 8001) and frontend (port 5174), executed Playwright test suite, verified JSON report generation, and confirmed clean teardown.
- **Verification:**
  - 100% Playwright pass rate: 22/22 tests passing in 52.7s.
  - Official Playwright JSON reporter output verified with 0 failures, 0 skips, 0 unexpected results.
  - Full backend quality suite passing: `manage.py check` (0 issues), `migrate` (clean), `makemigrations --check` (clean), `test` (112 tests passing), `spectacular --validate` (valid OpenAPI 3.0.3 schema).
  - Full frontend quality suite passing: `eslint . --max-warnings 0` (0 errors, 0 warnings), `tsc -b` (0 type errors), `npm run build` (successful production bundle).

### Phase 8B.1: Final Repository Preparation & GitHub Publishing
- **AI Tool / Model:** Antigravity (Google DeepMind)
- **Assisted Areas:**
  - Repository hygiene and security audit (verified zero committed secrets, `.env` gitignored, strict `.gitignore`).
  - Seeded local demo accounts with reproducible developer credentials.
  - Removed assessment branding text from login view footer per design review.
  - Comprehensive documentation updates for evaluator automation.
- **Verification:**
  - Git remote push to `https://github.com/krishna-hasare13/vectra-api` and `https://github.com/krishna-hasare13/vectra-ui`.
  - Confirmed repository commit history and cleanliness.

### Phase 8B.2: Production Deployment Preparation & Live Application Hosting
- **AI Tool / Model:** Antigravity (Google DeepMind)
- **Assisted Areas:**
  - Backend production infrastructure: Dual database routing (`dj-database-url` + `psycopg 3` for Neon PostgreSQL with SSL enforcement, preserving SQLite for local/evaluator runs), Gunicorn WSGI runner, WhiteNoise static storage (`CompressedStaticFilesStorage`), reverse-proxy SSL header configuration (`SECURE_PROXY_SSL_HEADER`), and Render startup orchestration script (`bin/render-start.sh`).
  - Frontend production infrastructure: SPA routing and immutable asset cache headers via `vercel.json`, Vercel production build validation guard in `vite.config.ts`, 45-second cold-start timeout in Axios client, cold-start error messaging in `src/lib/error-parser.ts`, and resilient session preservation in `src/features/auth/auth-context.tsx`.
  - Production security: Cryptographically secure disposable hosted credential generation (`scripts/generate_hosted_credentials.py`).
  - Complete regression audit: Full backend test suite (112/112 passed), OpenAPI validation, frontend lint, strict typecheck, production build, and isolated Playwright regression simulation.
- **Verification:**
  - All 112 backend tests passed without warnings or deprecations.
  - Zero TypeScript compiler errors (`tsc -b`).
  - Zero ESLint warnings or errors (`eslint . --max-warnings 0`).
  - Production build completed successfully in 7.08s.
  - Evaluator simulation with isolated SQLite passed all 22 Playwright tests with official JSON output.

---

## 3. Human Review & Verification Confirmation

- All database constraints, migrations, and schema definitions were reviewed for SQLite and PostgreSQL compatibility.
- All API contracts were cross-checked against backend serializers to ensure zero contract drift.
- Security practices (token storage tradeoffs, password hashing, no secret commits) were verified.
- *Developer Signature / Confirmation:* [Confirmed by engineering assessment developer]
