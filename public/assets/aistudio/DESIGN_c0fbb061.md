---
name: GoiásFomento Enterprise Console
colors:
  surface: '#f9f9ff'
  surface-dim: '#cfdaf2'
  surface-bright: '#f9f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f0f3ff'
  surface-container: '#e7eeff'
  surface-container-high: '#dee8ff'
  surface-container-highest: '#d8e3fb'
  on-surface: '#111c2d'
  on-surface-variant: '#41484b'
  inverse-surface: '#263143'
  inverse-on-surface: '#ecf1ff'
  outline: '#71787b'
  outline-variant: '#c1c8cb'
  surface-tint: '#3c6471'
  primary: '#002028'
  on-primary: '#ffffff'
  primary-container: '#073642'
  on-primary-container: '#779fad'
  inverse-primary: '#a4cddc'
  secondary: '#855300'
  on-secondary: '#ffffff'
  secondary-container: '#feb962'
  on-secondary-container: '#754900'
  tertiary: '#00184c'
  on-tertiary: '#ffffff'
  tertiary-container: '#002a79'
  on-tertiary-container: '#6e94ff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#c0e9f8'
  primary-fixed-dim: '#a4cddc'
  on-primary-fixed: '#001f27'
  on-primary-fixed-variant: '#234c58'
  secondary-fixed: '#ffddb8'
  secondary-fixed-dim: '#feb962'
  on-secondary-fixed: '#2a1700'
  on-secondary-fixed-variant: '#653e00'
  tertiary-fixed: '#dbe1ff'
  tertiary-fixed-dim: '#b4c5ff'
  on-tertiary-fixed: '#00174b'
  on-tertiary-fixed-variant: '#003ea8'
  background: '#f9f9ff'
  on-background: '#111c2d'
  surface-variant: '#d8e3fb'
typography:
  display-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: 0em
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.03em
  code-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 18px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 1rem
  gutter-lg: 1.5rem
  margin: 1.5rem
  margin-lg: 2rem
  space-2xs: 0.125rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 0.75rem
  space-lg: 1rem
  space-xl: 1.5rem
  space-2xl: 2rem
---

## Brand & Style

### Personality & Purpose
The design system establishes an institutional, high-trust digital environment engineered specifically for critical public-financial operations. As the operational backbone for the "Tirador de Certidões" within GoiásFomento, the interface projects procedural precision, compliance rigor, and administrative clarity. The emotional atmosphere is calm, authoritative, and frictionless—eliminating visual fatigue during high-volume document queries, status tracking, and batch PDF emissions.

### Aesthetic Movement: Corporate Modern / Functional Precision
Drawing from modern corporate fintech and structured institutional software:
- **High-Information Density:** Balanced micro-spacing and clear cell hierarchy allow operators to scan tabular data, compliance expiration dates, and multi-agency query logs swiftly.
- **Restraint and Focus:** Visual noise, heavy gradients, and arbitrary decorations are eliminated. Hierarchy is conveyed through strict border definitions, semantic typography weights, and disciplined state badges.
- **Compliance & Accessibility:** All visual contrasts adhere to strict WCAG 2.1 AA specifications (ensuring minimum 4.5:1 for body and 3:1 for large graphical components), establishing reliable readability across varying government display hardware.

## Colors

The color architecture directly incorporates the authoritative identity of GoiásFomento, balancing deep petroleum teal with refined institutional ochre, bolstered by dedicated functional states.

### Core Brand Tokens
- **Primary (`#073642` - Brand Navy / Deep Teal):** Used for top-level structural navigation, primary action buttons, table headers, and dominant interface anchors.
- **Secondary (`#B87D2B` - Brand Ochre / Refined Gold):** Applied selectively to institutional badges, verified certificate highlights, key metrics, and accent iconography.
- **Tertiary (`#2563EB` - Processing Blue):** Dedicated to active asynchronous queries, download operations, and standard informational elements.
- **Neutral Dark (`#1E293B` - Slate Core):** The primary text color, delivering crisp typographic clarity against white and light slate canvases.

### Surface & Border Hierarchy
- **Canvas / App Background (`#F8FAFB`):** Soft, neutral cool canvas reducing eye strain across extended usage sessions.
- **Surface Elevation 0 / Card Containers (`#FFFFFF`):** High-clarity white background reserved for form panels, data tables, and modal dialogs.
- **Dividers & Structural Borders (`#E2E8F0`):** Crisp 1px structural boundaries keeping tables and data cards distinctly defined without visual heaviness.
- **Secondary Text / Metadata (`#64748B`):** Supporting labels, timestamp captions, and unselected states.

### Functional Status Hierarchy
Each functional status pairs an accessible foreground token (exceeding WCAG AA 4.5:1 against its background) with a tinted container:
- **Success / Válida (`#059669` text on `#ECFDF5` background):** Valid certificates, operational APIs, completed requests.
- **In Progress / Processando (`#2563EB` text on `#EFF6FF` background):** Active web crawling, live government portal polling.
- **Warning / Atenção (`#D97706` text on `#FFFBEB` background):** Certificates expiring within 5 days, slow portal responses.
- **Danger / Vencida ou Erro (`#DC2626` text on `#FEF2F2` background):** Expired certificates, negative clearances with active debts, timeout errors.

## Typography

The type system standardizes on **Plus Jakarta Sans**, offering a clean, contemporary geometric grotesque with open counters and tall x-heights suited for alphanumeric dense administrative screens (such as CNPJ, CPF, protocol numbers, and timestamps).

### Hierarchy & Function
- **Displays & Headlines (`display-lg`, `headline-lg`, `headline-md`):** Reserved for screen titles, module sections, and aggregate count counters. Rendered in weights `600` and `700` with slight negative tracking to preserve horizontal space.
- **Body (`body-lg`, `body-md`, `body-sm`):** Standard data display, table cell records, and descriptions. Uses `body-md` (`14px`) as the primary workhorse size for all data grids, ensuring exceptional density without sacrificing clarity.
- **Labels & Status (`label-lg`, `label-md`, `label-sm`):** Rendered in weight `600` with subtle letter tracking for form labels, action controls, table header keys, and certificate status pill badges.
- **Monospace Equivalence (`code-sm`):** Handled cleanly with tabular figures (`font-variant-numeric: tabular-nums`) applied across all ID fields, protocol strings, and financial timestamps to maintain column alignment.

## Layout & Spacing

### Layout Architecture
The design system implements a 12-column responsive fluid grid with maximum constrained content widths tailored for desktop productivity:
- **Max Content Container:** `1440px` centered for desktop consoles, with fixed side navigation at `256px` (or collapsible to `64px`).
- **Data Table Grids:** Fluid width filling 100% of the active canvas with horizontal scroll safeguards for dense multi-field records.

### Responsive Breakpoints
- **Desktop (≥ 1280px):** 12 columns, `gutter-lg` (`1.5rem`), outer padding `margin-lg` (`2rem`). Simultaneous multi-pane view (filter sidebar + data grid + quick preview drawer).
- **Tablet / Laptop (768px – 1279px):** 8 columns, `gutter` (`1rem`), outer padding `margin` (`1.5rem`). Filter bar stacks vertically or opens in a drawer overlay.
- **Mobile (< 768px):** 4 columns, `gutter` (`1rem`), outer padding `1rem`. Table records collapse into distinct certificate summary cards.

### Spacing Density Rhythm
Standard components use a strict 4px/8px modular base rhythm:
- Compact interior form and table cell padding: `space-sm` (`8px`) vertical, `space-lg` (`16px`) horizontal.
- Inter-field gaps within input groups: `space-md` (`12px`).
- Section module spacing: `space-xl` (`24px`).

## Elevation & Depth

Visual hierarchy relies on structural borders and subtle, tinted ambient layers rather than heavy drop shadows, reinforcing a modern administrative aesthetic.

### Layer Tiers
- **Tier 0 (Base Canvas):** `#F8FAFB`. Flat background layer providing a soft contrast against content blocks.
- **Tier 1 (Surface / Card Layer):** `#FFFFFF` paired with a 1px border (`#E2E8F0`). Used for operational panels, query filters, search bars, and tabular wrappers. No shadow in resting state.
- **Tier 2 (Interactive Floating / Hover):** Applied to active rows, hovering card components, and subtle action dropdowns.
  - *Shadow:* `0 4px 6px -1px rgba(7, 54, 66, 0.05), 0 2px 4px -2px rgba(7, 54, 66, 0.05)`
  - *Border:* `#CBD5E1`
- **Tier 3 (Modals, Slide-over Drawers & Popovers):** Applied when previewing a retrieved certificate PDF or executing bulk operations.
  - *Shadow:* `0 20px 25px -5px rgba(7, 54, 66, 0.08), 0 8px 10px -6px rgba(7, 54, 66, 0.04)`
  - *Overlay Backdrop:* `rgba(7, 54, 66, 0.40)` with `backdrop-filter: blur(2px)`

### Structural Separation
Horizontal rules and table borders consistently utilize `#E2E8F0` at 1px thickness. Subtle header shading (`#F8FAFB`) clearly delineates table headers from active data rows without needing thick dividing lines.

## Shapes

The interface embraces a disciplined, soft geometry (`roundedness: 1`), keeping edge radii restrained between 6px and 8px. This maintains maximum information density and reinforces a dependable, institutional software structure.

### Radius Assignments
- **Corner Base (`0.25rem` / 4px):** Checkboxes, radio inner indicators, inline tags, code/protocol tags.
- **Corner Medium (`0.375rem` / 6px):** Standard text inputs, select triggers, buttons, table row hover indicators, status pills.
- **Corner Large (`0.5rem` / 8px):** Primary content cards, data containers, modal windows, preview slide-outs.
- **Pill (`9999px`):** Used exclusively for high-priority notification counter badges and circular avatar fallbacks.

## Components

### Buttons
- **Primary:** Background `#073642`, text `#FFFFFF`, border none, radius `6px`. Height `40px` (dense: `32px`). Hover: `#0B3B4C`. Active: `#05262F`. Focus: `2px` ring `#B87D2B` with `2px` offset.
- **Secondary / Institutional:** Background `#B87D2B`, text `#FFFFFF`, radius `6px`. Hover: `#A56F24`.
- **Outline / Neutral:** Background `#FFFFFF`, text `#1E293B`, border `1px solid #E2E8F0`, radius `6px`. Hover: background `#F8FAFB`, border `#CBD5E1`.
- **Destructive:** Background `#DC2626`, text `#FFFFFF`, radius `6px`. Hover: `#B91C1C`.
- **Ghost:** Background transparent, text `#64748B`, radius `6px`. Hover: background `#F1F5F9`, text `#1E293B`.

### Status Badges & Chips
Status badges communicate the state of each certificate (e.g., CND Federal, FGTS, CADIN, CNDT, Receita Estadual) with high clarity:
- **Structure:** Height `24px`, padding `0 10px`, radius `6px`, font size `12px`, weight `600`, display inline-flex, alignment center.
- **Emissão Regular / Válida:** Background `#ECFDF5`, border `1px solid #A7F3D0`, text `#059669`. Includes a `6px` solid `#059669` circle dot on the left.
- **Em Processamento:** Background `#EFF6FF`, border `1px solid #BFDBFE`, text `#2563EB`. Supports animated spinner or pulsing dot.
- **Atenção / A Vencer:** Background `#FFFBEB`, border `1px solid #FDE68A`, text `#D97706`.
- **Vencida / Irregular / Falha:** Background `#FEF2F2`, border `1px solid #FECACA`, text `#DC2626`.

### Inputs & Form Fields
- **Container:** Height `40px` (compact: `32px`), background `#FFFFFF`, border `1px solid #CBD5E1`, radius `6px`, padding `0 12px`, text color `#1E293B`, placeholder `#94A3B8`.
- **Focus State:** Border `#073642`, box-shadow `0 0 0 1px #073642`.
- **Invalid State:** Border `#DC2626`, box-shadow `0 0 0 1px #DC2626`.
- **Labels:** Rendered in `label-sm` (`12px`, weight `600`, color `#1E293B`), positioned above the input with `4px` gap. Optional/required indicator styled in `#64748B`.

### Checkboxes & Radio Controls
- **Checkbox:** `16px` × `16px`, radius `4px`, border `1.5px solid #94A3B8`, background `#FFFFFF`. When checked: background `#073642`, border `#073642`, checkmark icon in `#FFFFFF`.
- **Radio:** `16px` × `16px`, circular radius, border `1.5px solid #94A3B8`. When selected: border `#073642`, interior `6px` solid dot in `#073642`.

### Data Tables (Certidão Query Grid)
- **Header:** Height `40px`, background `#F8FAFB`, bottom border `1px solid #E2E8F0`. Text formatted in `label-sm` (`11px`), uppercase, weight `600`, color `#64748B`.
- **Rows:** Height `48px` (dense mode: `40px`), background `#FFFFFF`, bottom border `1px solid #F1F5F9`. Hover state: background `#F8FAFB`.
- **Columns:** Standardized alignment (Left: Razão Social/CNPJ, Center: Órgão Emissor, Center: Status Badge, Right: Data de Validade & Ações).

### Cards & Container Panels
- **Standard Card:** Background `#FFFFFF`, border `1px solid #E2E8F0`, radius `8px`, padding `16px` or `24px`.
- **Metric / KPI Summary Card:** Contains an upper label (`label-sm`, `#64748B`), large quantitative counter (`headline-lg`, `#073642`), and status indicator bar with top/left accent border colored in `#073642` or `#B87D2B`.