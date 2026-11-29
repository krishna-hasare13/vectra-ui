# VECTRA — Design System & Architecture Specification

---

## 1. Design Philosophy

VECTRA is a warehouse intelligence and shuttle coordination platform targeting operational environments where data clarity and system state legibility are more important than decorative aesthetics. The interface avoids common dashboard conventions in favour of a focused, industrial visual language using high-contrast typography, monochromatic foundations, and semantic colour strictly limited to functional state indicators.

---

## 2. Typography

Typography is bundled locally via `@fontsource` packages to avoid external CDN requests. This guarantees consistent rendering during local evaluation without network dependencies.

| Font Family | Tailwind Class | Weights | Role | Use Cases |
|---|---|---|---|---|
| **Space Grotesk Variable** | `font-display` | 600, 700 | Display / Structural | Page titles, section headers, card headings, modal titles, the VECTRA wordmark |
| **Manrope Variable** | `font-body` | 400, 500, 600 | Interface / Body | Navigation labels, form labels, table cells, button text, status badges, body prose |
| **IBM Plex Mono** | `font-mono` | 400, 500, 600 | Data / Telemetry | Grid coordinates (A1–E5), pallet numbers, barcodes, timestamps, battery percentage, quantities |

Font family declarations are in `tailwind.config.js`:

```js
fontFamily: {
  display: ["Space Grotesk Variable", "Space Grotesk", "sans-serif"],
  body:    ["Manrope Variable", "Manrope", "sans-serif"],
  mono:    ["IBM Plex Mono", "monospace"],
}
```

---

## 3. Colour Palette

The palette is defined in `tailwind.config.js` and used exclusively via Tailwind utility classes. Semantic colour is used conservatively and only for functional state communication.

### 3.1 Foundation

| Token | Hex | Tailwind Class | Use |
|---|---|---|---|
| Canvas | `#F8F8F8` | `bg-canvas` | Page background |
| Surface | `#FFFFFF` | `bg-surface` | Cards, sidebars, modals |
| Border Default | `#E2E4E8` | `border-border` | Dividers, input borders |
| Border Subtle | `#ECEEF2` | `border-border-subtle` | Lightweight separators |
| Border Strong | `#CFD3D9` | `border-border-strong` | Emphasis borders |

### 3.2 Text

| Token | Hex | Tailwind Class | Use |
|---|---|---|---|
| Primary | `#111417` | `text-text-primary` | Headings, body content |
| Secondary | `#475569` | `text-text-secondary` | Descriptions, secondary labels |
| Muted | `#64748B` | `text-text-muted` | Placeholders, timestamps, helper text |

### 3.3 Brand Accent

| Token | Hex | Tailwind Class | Use |
|---|---|---|---|
| Navy (primary) | `#102A56` | `bg-navy`, `text-navy-800` | Primary buttons, navigation active state, occupancy chart bars |
| Navy Hover | `#18396E` | `bg-navy-700` | Button hover state |
| Navy Light | `#EEF3FA` | `bg-navy-50` | Subtle highlights, role badges |

### 3.4 Charcoal Scale

A complete greyscale built from charcoal rather than neutral grey, providing warmth appropriate to an industrial context. Used for navigation backgrounds and dense data surfaces.

| Step | Hex |
|---|---|
| `charcoal-50` | `#F6F7F8` |
| `charcoal-100` | `#EAEBED` |
| `charcoal-200` | `#D3D5D9` |
| `charcoal-700` | `#22262E` |
| `charcoal-800` | `#181B21` |
| `charcoal-900` | `#111417` |
| `charcoal-950` | `#0B0D0F` |

### 3.5 Warehouse Grid State Colours

Each grid cell state is visually distinct and uses semantic colour to communicate occupancy at a glance:

| State | Fill | Border | Text | Meaning |
|---|---|---|---|---|
| **Transfer Point** (A1) | `#ECEEF2` (charcoal-subtle) | `#D3D7DF` | `#2C3440` | Transient staging area, not permanent storage |
| **Available** (A2–E5, unoccupied) | `#E8F3E9` (muted green) | `#C8E6C9` | `#1B5E20` | Storage location ready to accept a pallet |
| **Occupied** (A2–E5, with pallet) | `#FCE8E8` (muted rose) | `#FFCDD2` | `#B71C1C` | Storage location holding an active pallet |
| **Hover / Focus** | State fill | `#102A56` (navy) | State text | 2px solid navy border on interactive highlight |

The colours are defined in `tailwind.config.js` under the `warehouse` colour group and not shared with other UI components.

---

## 4. Warehouse Grid Architecture

### 4.1 Coordinate System

The warehouse uses a 5×5 physical grid. Columns are labelled A–E (left to right) and rows are numbered 1–5 (top to bottom). Position codes are `{Column}{Row}`, e.g. `A1`, `B3`, `E5`.

| Dimension | Values |
|---|---|
| Columns | A, B, C, D, E |
| Rows | 1, 2, 3, 4, 5 |
| Total positions | 25 |
| Transfer point | A1 (1 position) |
| Permanent storage | A2–E5 (24 positions) |

### 4.2 Why A1 is a Transfer Point

Position A1 is designated as the transfer point by a bidirectional database constraint enforced at the model level:

- `is_transfer_point=True` if and only if `code='A1'`
- No other position can be marked as a transfer point
- The load service explicitly rejects A1 as a destination: `"A1 is a transfer point and cannot hold a persistent pallet."`

The transfer point models a real-world staging buffer where pallets are physically placed during inbound and outbound handoffs with conveyor or forklift systems. It is not a permanent storage location and therefore excluded from storage capacity calculations.

### 4.3 Capacity Math

```
Total permanent storage = 24 (A2 through E5)
Occupied + Free = 24  (always)
Occupancy % = (Occupied / 24) × 100
```

The analytics summary endpoint excludes A1 from all capacity figures.

---

## 5. Layout and Responsive Behaviour

### 5.1 Desktop Sidebar (≥1024px)

A fixed-width left sidebar (`w-64`) contains the VECTRA wordmark, role badge, navigation links, and a sign-out control. The main content area occupies the remaining width with a scrollable column layout.

### 5.2 Mobile Navigation Drawer (<1024px)

Below 1024px, the sidebar is replaced by a mobile header bar with a hamburger menu. Tapping the icon opens a full-height slide-in drawer containing the same navigation items. The main content occupies the full viewport width with appropriate padding.

### 5.3 Verified Viewports

The responsive layout was tested at four breakpoints during Playwright responsive verification:

| Viewport | Width |
|---|---|
| Desktop | 1440px |
| Laptop | 1024px |
| Tablet | 768px |
| Mobile | 390px |

No horizontal overflow was observed at any of these viewports.

---

## 6. Architecture Decisions & Engineering Trade-offs

### 6.1 Polling Instead of WebSockets

VECTRA uses TanStack Query background polling at a 3,000ms interval instead of WebSocket or Server-Sent Events (SSE). This was an intentional assessment-scoped decision:

- Polling requires no server-side infrastructure changes (no Django Channels, no ASGI worker, no Redis pubsub).
- Polling integrates cleanly with the existing synchronous WSGI/Gunicorn setup.
- 3-second polling is sufficient for a warehouse environment where sub-second latency is not a business requirement.
- Cross-session synchronization was measured at under 3 seconds in both load and unload scenarios during Playwright testing. This satisfies the stated 5-second synchronization requirement.

In a production system with many concurrent users, Server-Sent Events or WebSockets would be preferable to reduce server load.

### 6.2 Token Storage

Short-lived access tokens (15-minute lifetime) are stored in JavaScript memory only. They are not written to `localStorage` or `sessionStorage` and are therefore lost on page close, which is the intended security behaviour.

Refresh tokens (7-day lifetime) are stored in `sessionStorage` to survive browser page reloads within the same tab without requiring a full re-login. They are automatically cleared on logout or on an explicit HTTP 401 Unauthorized response.

This is a pragmatic balance for an assessment application. For higher-security production deployments, `HttpOnly` cookies with CSRF protection would eliminate client-side token exposure entirely.

### 6.3 Single-Flight Refresh Mutex

The Axios response interceptor implements a mutex pattern for concurrent token refresh. If multiple requests return HTTP 401 simultaneously (e.g. after an access token expires), only a single `/auth/refresh/` call is made. All queued requests are replayed with the new access token once rotation completes.

### 6.4 SQLite for Local Evaluation, PostgreSQL for Production

The backend uses SQLite when `DATABASE_URL` is not set and `DEBUG=True`. This requires zero database configuration and runs entirely from the local filesystem, making evaluator setup straightforward. When `DATABASE_URL` is set, `dj-database-url` configures PostgreSQL with `select_for_update()` locking, providing true concurrent write safety that SQLite cannot guarantee.

### 6.5 Technician Dashboard Without Analytics API

The analytics summary endpoint (`GET /api/v1/analytics/summary/`) returns HTTP 403 for the Technician role. Rather than issuing a forbidden request and displaying an error, the Technician dashboard derives capacity, occupied, and free counts directly from the warehouse locations data that the Technician role is permitted to read. No blocked requests are made.

---

## 7. Authentication & Token Invalidation

The backend uses `VersionedJWTAuthentication`, a custom subclass of Simple JWT's `JWTAuthentication`. Every issued access token carries a `token_version` claim. On each authenticated request, the backend compares the claim to the current `token_version` stored in `UserAuthState` for that user.

**Events that increment `token_version` and immediately invalidate all previously issued tokens:**

- Password reset by an Administrator
- Account deactivation followed by reactivation

This means previously issued access tokens that have not yet expired are rejected on the next API call. The 15-minute access token lifetime limits the maximum window during which a compromised token could be valid.

---

## 8. Transaction Integrity

Pallet load and unload operations execute within `transaction.atomic()` blocks with `select_for_update()` row locking on `StorageLocation`. This prevents two concurrent requests from both successfully loading a pallet into the same slot.

Stale-unload protection: the unload request must supply the `pallet_id` currently at the location. If the location state has changed between when the client read it and when the unload request arrives, the backend returns HTTP 409 Conflict.

SQLite does not support `select_for_update()`. The service falls back gracefully in that case; unique database constraints still prevent double-occupancy but cannot prevent read-modify-write races under high concurrency. Under SQLite, concurrent write conflicts may result in HTTP 503 with `Retry-After: 1`.

---

## 9. Analytics and Data Boundaries

The 7-day occupancy history counts `StockMovement` records with `movement_type=LOAD` for each calendar day in the Asia/Kolkata timezone. The history records represent actual load events recorded in the database.

For the hosted instance, the history is populated by the `seed_demo` command, which creates a synthetic pattern of 12 active pallets and historical movements spread across the past 7 days. These values illustrate the chart shape; they do not represent real warehouse throughput.

---

## 10. Accessibility

VECTRA implements the following accessibility practices:

- All warehouse grid positions are rendered as `<button>` elements, making them keyboard-navigable with Tab and activatable with Enter or Space.
- Each grid button has a descriptive `aria-label` conveying coordinates, transfer point status, occupancy state, pallet number, and product name where applicable.
- The location detail modal uses `role="dialog"` and `aria-modal="true"`.
- Mutation action buttons (Load Pallet, Unload Pallet) are conditionally rendered based on role; they are absent from the DOM for Auditor users, not merely visually hidden.
- Focus rings use the navy accent colour (`focus-visible:ring-2 focus-visible:ring-offset-2`).

Formal WCAG 2.1 AA conformance has not been independently verified by an accessibility audit.
