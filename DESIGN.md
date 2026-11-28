# VECTRA — Enterprise Design System & Architecture Specification

## 1. Design Philosophy

VECTRA is an enterprise warehouse intelligence and automated shuttle coordination platform designed for high-throughput logistics operations. The interface departs from generic dashboard themes to establish an industrial, focused, and data-dense user experience engineered for operational clarity, low eye strain in industrial lighting, and instantaneous status comprehension.

---

## 2. Typography Hierarchy

VECTRA enforces a strict three-tier typographic system bundled locally via `@fontsource` to guarantee deterministic, zero-latency font rendering without external Google Fonts dependencies.

| Font Family | Weights | Role | Use Cases |
|---|---|---|---|
| **Space Grotesk** | 600, 700 | **Display / Structural** | Primary application headers, section titles, modal titles, branded headers. |
| **Manrope** | 400, 500, 600 | **Interface / Body** | Form labels, navigation links, table body cells, status badges, operational dialogs. |
| **IBM Plex Mono** | 400, 500, 600 | **Data / Telemetry** | Warehouse grid coordinates (`A1`–`E5`), pallet numbers (`PLT-XXXX`), barcodes, battery levels (`87%`), quantities, timestamps. |

---

## 3. Industrial Monochromatic Color Palette

The interface utilizes a precision-engineered monochromatic zinc and slate foundation, paired with a commanding deep navy primary accent and functional semantic indicators.

### 3.1 Foundation Colors
- **Canvas / Background:** `#F8FAFC` (`bg-canvas` / Slate 50)
- **Surface / Card Background:** `#FFFFFF` (`bg-surface` / Pure White)
- **Subtle Surface:** `#F1F5F9` (`bg-surface-subtle` / Slate 100)
- **Border Default:** `#E2E8F0` (`border-border` / Slate 200)
- **Border Strong:** `#CBD5E1` (`border-border-strong` / Slate 300)

### 3.2 Typography & Contrast Colors
- **Primary Text:** `#0F172A` (`text-text-primary` / Slate 900)
- **Secondary Text:** `#475569` (`text-text-secondary` / Slate 600)
- **Muted Text:** `#94A3B8` (`text-text-muted` / Slate 400)

### 3.3 Brand & Primary Accents
- **Primary Navy:** `#102A56` — Command and navigation accent, occupied occupancy chart bars.
- **Navy Hover:** `#0D2246`
- **Focus Ring:** `#102A56` (with `focus-visible:ring-2 focus-visible:ring-offset-2`)

### 3.4 5×5 Warehouse Grid States
The physical warehouse map represents 25 discrete positions (Columns A–E, Rows 1–5). Each state is visually distinct, tactile, and passes WCAG 2.1 AA contrast requirements:

| State | Coordinate / Condition | Fill Color | Border Color | Text Color | Functional Meaning |
|---|---|---|---|---|---|
| **Transfer Point** | `A1` | `#ECEEF2` (Slate Neutral) | `#CBD5E1` | `#334155` | Inbound / Outbound buffer. Pallets cannot be permanently stored here. |
| **Available Slot** | `A2`–`E5` (No Pallet) | `#E8F3E9` (Muted Mint) | `#86EFAC` | `#166534` | Free permanent storage location ready to accept pallets. |
| **Occupied Slot** | `A2`–`E5` (Pallet Loaded) | `#FCE8E8` (Muted Rose) | `#FCA5A5` | `#991B1B` | Occupied permanent storage slot holding an active pallet. |
| **Hover / Focus** | Any slot | State background | `#102A56` | State text | Interactive highlight with 2px solid navy border and subtle shadow. |

---

## 4. Physical 5×5 Grid Architecture & Capacity Math

- **Total Physical Positions:** 25 slots ($5 \times 5$, Columns A, B, C, D, E and Rows 1, 2, 3, 4, 5).
- **Dedicated Transfer Point:** Position `A1` is designated as the sole transfer point via bidirectional database constraints (`is_transfer_point=True` if and only if `code='A1'`).
- **Standard Storage Locations:** Positions `A2` through `E5` (24 slots) constitute the permanent warehouse storage capacity.
- **Capacity Calculations:**
  $$\text{Total Storage Capacity} = 24$$
  $$\text{Occupied Slots} + \text{Available Capacity} = 24$$
  $$\text{Occupancy Percentage} = \left(\frac{\text{Occupied Slots}}{24}\right) \times 100\%$$

---

## 5. User Interaction & Accessibility (WCAG 2.1 AA)

1. **Keyboard Operability:** Every grid location is a fully focusable semantic HTML `<button>` supporting `Tab` traversal and `Enter` / `Space` activation.
2. **Accessible Labels (`aria-label`):** Dynamic descriptive labels convey coordinates, transfer point status, occupancy status, pallet number, and product name (e.g., `Location A1: Transfer Point`, `Location B3: Occupied by Pallet PLT-2024-001 (Automotive Sensors)`).
3. **Location Detail Modal:** Clicking any location opens a keyboard-accessible modal (`role="dialog"`, `aria-modal="true"`) displaying slot metadata, current pallet information (if occupied), or available actions (`Load Pallet` or `Unload Pallet`).
4. **Contextual Action Visibility:**
   - **Administrator:** Full visibility of Load and Unload actions across all views.
   - **Technician:** Full operational visibility of Load and Unload dialogs.
   - **Auditor:** Strictly read-only; mutation buttons are omitted from the DOM, and direct API mutations return HTTP 403 Forbidden.

---

## 6. Real-Time Synchronization Architecture

To eliminate reliance on manual page reloads while maintaining high battery efficiency and low server overhead:
- **TanStack Query Polling:** Background query refetching executes on a 3,000ms (3-second) interval across the warehouse grid, inventory, analytics summary, and shuttle telemetry.
- **Window Focus Synchronization:** Queries automatically re-evaluate upon window or tab focus.
- **Targeted Cache Invalidation:** Mutation operations (Load, Unload, User Provisioning, Role Updates) trigger immediate query key invalidation (`['locations']`, `['pallets']`, `['analytics-summary']`, `['shuttle']`).
- **Verified Latency:** Cross-session state synchronization between independent browser contexts completes under 3 seconds without manual page reload.
