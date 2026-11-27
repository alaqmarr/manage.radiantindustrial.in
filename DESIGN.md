# RadiantManage Design System

Design system and UI/UX specification for **RadiantManage** (Radiant Industrial Company ERP & Supply Chain Platform).

Mode: **Operate** (high-density commercial, procurement, inventory, and financial workflows).

---

## 1. Visual Identity & Color Tokens

RadiantManage uses a crisp **Light B2B SaaS** surface hierarchy designed for daytime warehouse, office, and mobile operations.

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--background` | `#f8fafc` (`slate-50`) | App canvas behind cards and tables |
| `--surface` | `#ffffff` | Primary cards, modals, navigation chrome, data tables |
| `--surface-subtle` | `#f1f5f9` (`slate-100`) | Table headers, secondary badges, recessed panels |
| `--foreground` | `#0f172a` (`slate-900`) | Primary headings, numbers, body text |
| `--foreground-muted` | `#475569` (`slate-600`) | Secondary descriptions, table metadata |
| `--foreground-subtle` | `#64748b` (`slate-500`) | Column headers, field hints (minimum WCAG AA contrast on light surfaces) |
| `--border` | `#e2e8f0` (`slate-200`) | Hairline card borders, dividers, input borders |
| `--border-strong` | `#cbd5e1` (`slate-300`) | Interactive control borders, hover borders |
| `--accent` | `#ea580c` (`orange-600`) | Primary brand CTA, active nav indicator, focus rings, caret |
| `--accent-hover` | `#c2410c` (`orange-700`) | Primary button hover state |
| `--accent-tint` | `#fff7ed` (`orange-50`) | Active sidebar item, highlight pills |

### Semantic Status Palette
- **Success / Accepted / Paid / Cleared**: `emerald-50` bg · `emerald-700` text · `emerald-200` border
- **Info / Pending / Issued**: `blue-50` bg · `blue-700` text · `blue-200` border
- **Warning / Partial / Unprocured**: `amber-50` bg · `amber-800` text · `amber-200` border
- **Danger / Unpaid / Overdue / Destructive**: `rose-50` bg · `rose-700` text · `rose-200` border

---

## 2. Typography

- **Primary Sans**: `Outfit` (`--font-outfit`) — UI copy, form labels, navigation, table content.
- **Heading Font**: `Montserrat` (`--font-montserrat`) — Page titles (`h1`), modal headers, section headings.
- **Monospace / Financial Figures**: System monospace with **`font-variant-numeric: tabular-nums`** enforced on all prices, currency values (`₹`), GST totals, invoice numbers, quantities, dates, and KPI counters so columns align vertically and never jitter.
- **Tracking & Leading**:
  - Page `h1`: `text-2xl font-bold tracking-tight text-slate-900`
  - Body text: `text-sm` (`14px`) desktop, `leading-relaxed` (`1.6`)
  - Form inputs on touch devices (`@media (pointer: coarse)`): `font-size: 16px` minimum to prevent iOS Safari auto-zoom without disabling pinch-zoom.

---

## 3. Layout, Spacing & Surface Hierarchy

- **Full-Width Viewport Utilization**: Dashboard workspace expands edge-to-edge (`w-full max-w-none min-w-0`) alongside the collapsible desktop sidebar (`w-64` expanded / `w-18` collapsed).
- **Mobile Navigation**: Below `md` (`768px`), the sidebar transitions into an accessible off-canvas slide-over drawer (`100dvh`) with backdrop dim and swipe-to-dismiss gesture support. Main content takes `ml-0 md:ml-64`.
- **Safe Overflow**: `overflow-x: clip` on `html` and `body` preserves `position: sticky` action bars while preventing accidental document horizontal scrollbars (`0px` horizontal overflow).
- **Scroll Containment**: Inner scroll regions (tables, modals, command palette, drawer nav) apply `overscroll-behavior: contain` (`.scroll-contain`).
- **Radii & Elevation**:
  - Cards & Containers: `rounded-xl` (`12px`) or `rounded-2xl` (`16px`) with `border border-slate-200 shadow-xs`
  - Controls & Inputs: `rounded-lg` (`8px`) or `rounded-xl` (`12px`)
  - Modals & Command Palette: `rounded-2xl` with `shadow-2xl` and `z-index` layering (`z-30` sticky chrome, `z-40` sidebar, `z-50` mobile drawer, `z-[100]` modals/palette, `z-[9999]` sileo toasts)

---

## 4. Motion & Tactile Ergonomics

- **Timing Tokens**:
  - `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` — Entrances, popovers, drawers, button feedback
  - `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)` — On-screen transitions
  - `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)` — Mobile navigation drawer / bottom sheets
- **Performance Guardrails**:
  - **Zero `transition-all`**: Transitions always name explicit compositor-friendly properties (`transition-colors`, `transition-transform`, `transition-opacity`, `transition-[background-color,border-color,box-shadow]`).
  - **Zero Animation on High-Frequency Keyboard Triggers**: `⌘K` Command Palette opens/closes instantaneously (`0ms`).
  - **Press Micro-Feedback**: Interactive buttons use `active:scale-[0.98]` (`100-150ms` ease-out).
  - **Pointer Hover Gating**: Hover transforms/elevations sit inside `@media (hover: hover) and (pointer: fine)` so touch devices never get stuck hover states.

---

## 5. Accessibility & Edge-Case Resilience

- **Keyboard Navigation**:
  - First focusable link on dashboard pages is a **Skip to main content** anchor (`#main-content`).
  - Visible focus ring (`outline: 2px solid #ea580c; outline-offset: 2px`) on `:focus-visible`.
  - All modals, drawers, and dropdowns close on `Escape` and declare `role="dialog"` / `aria-modal="true"`.
  - No native `window.confirm()`, `window.alert()`, or `window.prompt()` — destructive actions use accessible confirmation dialogs (`ConfirmDeleteModal`).
- **Touch Targets**: Mobile controls maintain minimum `40px–44px` hit areas and `touch-action: manipulation` (zero 300ms tap delay).
- **Reduced Motion & Transparency**: Full global `@media (prefers-reduced-motion: reduce)` and `@media (prefers-reduced-transparency: reduce)` rules.
- **Worst-Case Data Resilience**: Flex/grid text columns enforce `min-w-0` and `[overflow-wrap:anywhere]` for long GSTINs, emails, and industrial part specifications.
