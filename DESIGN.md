# VECTRA — Frontend Design System & Visual Specification

**Product Name:** VECTRA  
**Tagline:** Precision in every movement.  
**Product Positioning:** Enterprise Warehouse Intelligence & Operations Platform  
**Target Domain:** Automated Storage & Retrieval System (ASRS), High-Throughput Warehouse Management  

---

## 1. Design Philosophy

VECTRA is conceived as a bespoke, mission-critical industrial intelligence platform rather than a generic administrative template. The visual design is guided by four foundational principles:

1. **Precision & Architectural Discipline:** Warehouse coordination is an exact mathematical science. Grid layouts, coordinate labels, and alignment cues reflect spatial accuracy.
2. **Monochromatic Restraint (CRESEM Inspiration):** Inspired by high-end enterprise platforms, VECTRA rejects frivolous gradients, saturated neon badges, and heavy decorative shadows. Color is reserved exclusively for meaningful operational state.
3. **Typography as Structure:** Typography establishes clear hierarchy. A three-tier type system separates brand statements, operational prose, and machine identifiers.
4. **Information Density & Legibility:** Warehouse technicians and supervisors require instant situational awareness. Cards, tables, and statuses prioritize data legibility over ornamentation.

---

## 2. Color Palette & Design Tokens

### Primary Canvas & Surfaces
| Token | Hex Code | Purpose |
|---|---|---|
| `charcoal` | `#111417` | Navigation sidebar, primary brand wordmark, dark interactive surfaces |
| `canvas` | `#F8F8F8` | Application background workspace canvas |
| `surface` | `#FFFFFF` | Content card surfaces, modals, top header |
| `text-primary` | `#111417` | Primary text and major metric numbers |
| `text-secondary` | `#475569` | Secondary supporting labels, table column headers |
| `border` | `#E2E4E8` | Subtle card borders, dividers, component boundaries |
| `navy` | `#102A56` | Primary brand accent for focus rings, selected controls, progress indicators |

### Operational Warehouse Status Palette
Color communicates live inventory state with accessible foreground-background contrast:

| Status | Background | Foreground Text | Border | Operational Meaning |
|---|---|---|---|---|
| **Free Storage** | `#E8F3E9` | `#1B5E20` | `#C8E6C9` | Available storage slot ready for pallet placement |
| **Occupied Storage** | `#FCE8E8` | `#B71C1C` | `#FFCDD2` | Slot occupied by active inventory pallet |
| **Transfer Point (A1)** | `#ECEEF2` | `#2C3440` | `#D3D7DF` | Ingress/egress shuttle staging coordinate |

*Accessibility Rule:* Status is never communicated by color alone. Every status badge or grid cell pairs color with explicit text labels ("FREE", "OCCUPIED", "TRANSFER") and coordinate metadata.

---

## 3. Custom Typography Hierarchy

All typography is bundled locally within the repository via `@fontsource` packages. The platform makes zero external network calls to Google Fonts or third-party CDNs.

```css
/* Locally Bundled Typography */
@import '@fontsource-variable/space-grotesk';
@import '@fontsource-variable/manrope';
@import '@fontsource/ibm-plex-mono/400.css';
@import '@fontsource/ibm-plex-mono/500.css';
@import '@fontsource/ibm-plex-mono/600.css';
```

### Font System Breakdown

#### 1. Display Font — Space Grotesk Variable
- **Font Family:** `font-display` (`"Space Grotesk Variable", "Space Grotesk", sans-serif`)
- **Usage:** VECTRA wordmark, major page titles, section headings, high-impact numerical metric figures.
- **Characteristics:** Geometric grotesk with distinctive architectural incisions, wide aperture, and built-in tabular numbers (`tabular-nums`) for aligned dashboard metrics.
- **Weights:** 600 (Semibold) for dashboard metrics, 700 (Bold) for page titles and brand wordmark.

#### 2. Interface Body Font — Manrope Variable
- **Font Family:** `font-body` (`"Manrope Variable", "Manrope", sans-serif`)
- **Usage:** Primary application text, navigation links, form labels, input text, dialogs, button labels, notifications.
- **Characteristics:** Clean, contemporary sans-serif engineered for optimal screen readability, balanced x-height, and neutral geometric geometry.
- **Weights:** 400 (Regular) for body text, 500 (Medium) for supporting labels, 600 (Semibold) for buttons and navigation items.

#### 3. Technical Monospace Font — IBM Plex Mono
- **Font Family:** `font-mono` (`"IBM Plex Mono", monospace`)
- **Usage:** Pallet serial numbers (`PLT-DEMO-001`), barcodes (`BC-DEMO-001`), grid coordinates (`A1`, `C3`), shuttle identifiers (`SH-001`), timestamps.
- **Characteristics:** Engineered for industrial clarity, unambiguous character shapes (e.g. slashed zeros, clear distinctions between `1`, `l`, and `I`).
- **Weights:** 500 (Medium) for technical identifiers, 600 (Semibold) for warehouse coordinates.

---

## 4. Spacing, Geometry & Radii

### 4px Mathematical Grid
All spacing, padding, and margins strictly adhere to a 4px scale:
- `4px` (`gap-1`) — Micro spacing (status dots, icon-label gap)
- `8px` (`p-2`, `gap-2`) — Component internal padding
- `12px` (`py-3`) — Input and button vertical sizing
- `16px` (`p-4`) — Standard container padding
- `20px` (`gap-5`) — Grid gap between dashboard cards
- `24px` (`p-6`) — Card and modal interior padding
- `32px` (`p-8`) — Section and page padding

### Controlled Border Radii
- Small controls / badges: `6px` (`rounded-md`)
- Input fields & buttons: `8px` (`rounded-lg`)
- Content cards & containers: `10px`–`12px` (`rounded-xl`)
- Pill badges: `9999px` (`rounded-full`)

*Anti-Pattern Note:* Oversized pill cards, full-round rectangular buttons, and excessive neumorphic shadows are prohibited.

---

## 5. Component Styling Principles

- **Borders over Shadows:** Depth is established primarily through subtle 1px borders (`#E2E4E8`) and contrast between the `#F8F8F8` canvas and `#FFFFFF` cards, accompanied by minimal micro-shadows (`shadow-card`).
- **Restrained Motion:** Animations are functional and subtle (e.g., pulsing status indicator dots, smooth progress bar width transitions, dropdown fade-ins). Excessive decorative animations that impair operational efficiency are avoided.
- **Focus Rings:** Accessible keyboard navigation uses a high-contrast navy ring (`focus:ring-2 focus:ring-navy focus:ring-offset-2`).

---

## 6. Responsive Layout Breakpoints

- **Desktop (>= 1024px):** Fixed 240px dark charcoal sidebar (`#111417`), top header with user profile badge, 4-column metrics grid.
- **Tablet (768px – 1023px):** Compact sidebar or responsive 2-column metrics grid.
- **Mobile (< 768px):** Top charcoal header with brand logo and hamburger toggle, full-screen slide-down navigation drawer, single-column stacked metric cards.
- **Login View:** 2-column balanced layout on desktop (dark left brand panel with architectural vector linework; clean white right form panel); stacked single-column layout on mobile prioritizing immediate credential entry.
