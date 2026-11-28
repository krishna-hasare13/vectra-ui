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

---

## 3. Human Review & Verification Confirmation

- All database constraints, migrations, and schema definitions were reviewed for SQLite and PostgreSQL compatibility.
- All API contracts were cross-checked against backend serializers to ensure zero contract drift.
- Security practices (token storage tradeoffs, password hashing, no secret commits) were verified.
- *Developer Signature / Confirmation:* [Confirmed by engineering assessment developer]
