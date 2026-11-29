# VECTRA — AI Assistance Disclosure

**Project:** VECTRA — Enterprise Warehouse Management System  
**Assessment:** IIT Bombay Full-Stack Software Engineer Assessment  
**Repository:** https://github.com/krishna-hasare13/vectra-ui (frontend), https://github.com/krishna-hasare13/vectra-api (backend)

---

## 1. Overview

This document is a transparent record of AI tools used during the development of VECTRA across Phases 1 through 8. It distinguishes AI-generated implementation, AI-executed verification steps, and work performed manually by the project owner.

AI assistance was used extensively for implementation. The project owner made architectural decisions, configured cloud infrastructure, performed manual testing on the hosted application, and reviewed outputs at key stages.

---

## 2. AI Tools Used

| Tool | Role in This Project |
|---|---|
| **ChatGPT** | Assessment planning, architecture discussion, phased implementation prompts, review of AI-generated implementation reports, debugging guidance, deployment configuration guidance, documentation review |
| **Antigravity (Google DeepMind)** | Primary implementation agent: wrote source code, tests, configuration files, documentation, and executed browser verification steps |
| **Claude Sonnet 4.6 (Thinking)** | Used during implementation and documentation phases |
| **Gemini 2.0 Flash** | Used during implementation phases |

> **Note:** The specific model versions used for individual implementation prompts were not consistently recorded. The project owner can confirm which models were active at particular phases if required.

---

## 3. Summary of AI Assistance by Phase

### Phase 1: Backend Configuration
- **Tool:** Antigravity
- **AI-generated:** Django 5.2 project structure, `settings.py` configuration (`python-dotenv`, `SQLITE_PATH`, `SECRET_KEY`, `DEBUG`, `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`), `rest_framework`, `corsheaders`, and `drf_spectacular` registration, unauthenticated `/health/` endpoint.
- **Owner actions:** Reviewed configuration, ran system check and endpoint verification.

### Phase 1.1: Security Hardening & Evaluator Compatibility
- **Tool:** Antigravity
- **AI-generated:** Simple JWT configuration (15-minute access tokens, 7-day refresh tokens, rotation, blacklisting), wildcard host removal, `evaluation.json` creation.
- **Owner actions:** Reviewed changes, ran migrations.

### Phase 2 & 2.1: Database Models & Integrity
- **Tool:** Antigravity
- **AI-generated:** `StorageLocation`, `Pallet`, `StockMovement`, and `Shuttle` model definitions, bidirectional transfer-point database constraint (A1 exclusively), chronological timestamp constraint (`unloaded_at >= loaded_at`), coordinate consistency constraint.
- **Owner actions:** Reviewed model design.

### Phase 3: Authentication, RBAC & User Management
- **Tool:** Antigravity
- **AI-generated:** Role groups (`Admin`, `Auditor`, `Technician`), custom DRF permission classes, authentication endpoints (`login`, `refresh`, `logout`, `me`), admin user management API (create, update role, deactivate, reset password), 26 automated tests.
- **Owner actions:** Reviewed role design decisions.

### Phase 4: Warehouse Business Logic & Concurrency
- **Tool:** Antigravity
- **AI-generated:** Atomic load and unload service functions, `select_for_update()` locking, domain exception hierarchy mapping to HTTP 400/404/409/503, warehouse view layer, 56 automated warehouse tests.
- **Owner actions:** Reviewed transaction design.

### Phase 5: Analytics, Shuttle Monitoring, Demo Seeding & Backend Completion
- **Tool:** Antigravity
- **AI-generated:** `UserAuthState` token versioning for stale token invalidation, SQLite lock contention handling (HTTP 503 with `Retry-After: 1`), analytics summary and 7-day history endpoints, shuttle monitoring endpoint, `seed_demo` management command, 112-test regression suite, OpenAPI validation.
- **Owner actions:** Reviewed seeding strategy and analytics date boundaries.

### Phase 6: React Frontend Foundation & Authentication
- **Tool:** Antigravity
- **AI-generated:** Vite + React 18 + TypeScript strict scaffold, `npm start` cross-platform launcher, multi-environment API base URL resolution, Fontsource font integration, Tailwind CSS configuration and design tokens, Axios client with single-flight token refresh mutex, login page, dashboard structure with real API integration, 3-second polling setup.
- **Verification:** Production build, ESLint, TypeScript strict check, automated browser screenshot capture.
- **Owner actions:** Reviewed design decisions, tested login UI.

### Phase 7: Warehouse Operations, Inventory, Analytics & User Management
- **Tool:** Antigravity
- **AI-generated:** 5×5 interactive warehouse grid component, location detail modal, load pallet dialog with Zod validation, unload confirmation dialog, inventory search page, 7-day occupancy Recharts chart, user management page (provision, role reassign, deactivate, reset password), multi-session synchronization via TanStack Query polling.
- **Verification:** TypeScript strict check, ESLint, production build, browser QA with screenshot evidence.
- **Owner actions:** Reviewed feature completeness, manually tested warehouse operations.

### Phase 8A: Playwright Testing & Evaluator Readiness
- **Tool:** Antigravity
- **AI-generated:** Playwright configuration (`playwright.config.ts`), test helper modules (`auth.ts`, `api.ts`, `warehouse.ts`), 22 automated end-to-end tests across 7 spec files, evaluator simulation script (`eval_sim.ps1`).
- **Verification (AI-executed):** 22/22 Playwright tests passed against isolated SQLite database; 112/112 backend tests passed; 0 TypeScript errors; 0 ESLint warnings; production build succeeded; OpenAPI schema validated.
- **Owner actions:** Reviewed test scenarios, verified evaluator simulation output.

### Phase 8B.1: Repository Preparation & GitHub Publishing
- **Tool:** Antigravity
- **AI-generated:** Repository security audit, `.gitignore` review, demo credential seeding, login footer label removal, documentation updates, Git commits.
- **Owner actions:** Provided GitHub repository URLs, reviewed commits before authorizing push.

### Phase 8B.2: Production Deployment Preparation
- **Tool:** Antigravity
- **AI-generated:** `dj-database-url` and `psycopg` integration, Gunicorn startup configuration, WhiteNoise static file serving, `bin/render-start.sh`, `render.yaml`, `vercel.json`, cold-start Axios timeout, cold-start error messages, session preservation logic, production build guard, documentation updates.
- **Verification (AI-executed):** 112/112 backend tests passed, 22/22 Playwright tests passed against isolated SQLite.
- **Owner actions:** Created Neon database project (AWS US East 2), created Render Web Service, configured all Render environment variables, deployed to Vercel with `VITE_API_BASE_URL`, set hosted credentials, manually verified the live application across all three roles.

### Phase 8C.1: Final Documentation Audit
- **Tool:** Claude Sonnet 4.6 (Thinking) via Antigravity
- **AI-generated:** Rewrites of all four Markdown documentation files incorporating actual deployment URLs, accurate source-verified technical details, corrected inaccuracies, and removal of placeholder content.
- **Owner actions:** Provided actual deployment URLs and credentials reference; reviewed documentation for accuracy.

---

## 4. Work Performed by the Project Owner

The following was performed by the project owner, not by AI:

- **Architecture decisions:** Phased implementation approach, choice of Django REST Framework, React with Vite, Simple JWT, TanStack Query.
- **Cloud configuration:** Created Neon PostgreSQL project (region: AWS US East 2, Ohio), created Render Free Web Service, entered all environment variable values in the Render dashboard, connected the GitHub repositories.
- **Vercel deployment:** Connected `vectra-ui` repository to Vercel, set `VITE_API_BASE_URL` to the Render backend URL, configured the production domain.
- **Hosted manual testing:** Verified the live application at `https://vectra-ui-three.vercel.app` across all three roles (Administrator, Auditor, Technician). Confirmed load, unload, inventory, analytics, shuttle monitoring, and user management workflows.
- **Credential management:** Generated and privately stored hosted assessment credentials. No passwords were committed to any repository.
- **Implementation review:** Read and approved AI-generated implementation reports at the end of each phase before authorizing the next.
- **Git authorization:** Reviewed and authorized all Git pushes to the remote repositories.

---

## 5. Limitations of AI Assistance

- AI-generated code was not independently line-reviewed by the project owner in its entirety. Verification relied primarily on automated test suite results, ESLint output, and TypeScript compilation.
- The automated test suite executed against SQLite locally. Full backend test suite execution against the hosted PostgreSQL database was not performed; hosted correctness was verified through manual browser testing.
- Database constraint behaviour on PostgreSQL vs SQLite has differences (notably `select_for_update()` locking). These were reviewed at the design level but not stress-tested under concurrent load.
- AI model outputs were accepted when automated verification (tests, type checks, lint, build) passed. Subtle logical errors that tests did not cover may remain undetected.
- Documentation accuracy was reviewed by the AI agent against source code files. Human review by the project owner is the final quality gate.
