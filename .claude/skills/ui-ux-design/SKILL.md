---
name: ui-ux-design
description: >
  Visual and UX polish guide for the Lead Harbor publisher portal (this repo:
  Next.js static export, CSS Modules, zero UI dependencies). Use this skill
  whenever you are about to write or edit anything the user will see rendered —
  new pages, components, layout or style changes — and whenever the user says
  things like "make it look better / nicer / more professional / less generic",
  or mentions design, spacing, typography, colors, empty states, loading
  states, or polish. Read it BEFORE writing markup or CSS, not after a draft
  exists.
---

# UI/UX Design — Lead Harbor portal

## Design direction

This portal is a financial tool publishers open every day to check earnings.
The personality is **calm, precise, trustworthy** — a banking dashboard, not a
marketing site. The interface gets out of the way of the numbers:

- **Density over decoration.** Daily-use dashboards reward compactness. Keep
  paddings tight on data surfaces; save generous whitespace for entry points
  (login, register, empty states).
- **Neutrals carry the UI; color means something.** Ink grays on white/canvas
  do almost all the work. Green appears only where it encodes: the primary
  action, links, the active nav item, positive money. Semantic
  danger/warning/success have their own reserved tokens. A color with no
  meaning is noise — remove it.
- **One thing per view is loud.** Each screen gets exactly one primary
  (filled green) button and one visual entry point. If two elements compete,
  demote one to `secondary`/`ghost`.

## How styling works in this repo (read before editing)

- There is **no CSS framework and no UI library** — and that's deliberate
  (static export served by the ASP.NET backend, minimal dependencies). Never
  add Tailwind, a component kit, or an animation library to "improve" the UI.
- **Design tokens** live in `src/styles/globals.css` (`--green-*`, `--ink-*`,
  `--line`, `--surface`, `--canvas`, `--danger/-bg`, `--warning/-bg`,
  `--success/-bg`, `--radius*`, `--shadow*`, `--font`). Every color, radius,
  and shadow in any CSS Module must reference a token. A raw hex in a module
  file is a bug: it silently drifts from the palette and blocks future
  theming.
- **Shared primitives** live in `src/components/ui.tsx` (Card, Button, Field,
  Input, PasswordInput, Textarea, Select, Checkbox, CheckboxGroup, Alert,
  Empty, Tag, Skeleton, Spinner, Stat, Segmented, Tabs) and
  `src/components/Table.tsx` (sortable, paged). **Compose these first.**
  Reach for a new bespoke element only when no primitive fits — and if the
  new element is generic (used twice+), it belongs in `ui.tsx` with its
  styles in `ui.module.css`, not copy-pasted between page modules.
- Page-specific layout goes in the page's own `*.module.css`. Keep selectors
  flat (single class), name classes after the content role (`kpiRow`,
  `balanceCard`), not the appearance (`greenBox`).
- Changing a primitive in `ui.tsx`/`ui.module.css` changes every screen —
  that's the point, but eyeball at least two pages that use it afterward.

## Foundations

### Typography

- The scale is already set: body 14px, h1 28 / h2 22 / h3 18, weight 600 for
  headings. Do not introduce new font sizes casually — a view should use at
  most three sizes. Supporting text is 12–13px in `--ink-400/500`.
- Every number that can be compared vertically (tables, stat values, axis
  ticks) gets `font-variant-numeric: tabular-nums`. Proportional digits
  wobble and make columns unreadable.
- Big money figures (Stat values, balance): larger size + weight 600 +
  slight negative letter-spacing reads confident. Never letter-space digits
  apart.
- Labels sit **above** values in small muted type (see `Stat`) — the eye
  finds the label, then drops to the value.

### Spacing

- Stay on a 4px grid with a small vocabulary: 6–8px inside a cluster, 12–16px
  between siblings, 24–32px between page sections. Reusing the same few
  values is what makes a page feel designed rather than assembled.
- Whitespace is the grouping mechanism: related things sit close, unrelated
  things get double the gap. Don't rely on borders alone to group.

### Surfaces & elevation

- The language is **soft cards on a gray canvas**: `--surface` cards with
  `--line` hairline borders and `--shadow-sm`/`--shadow` on `--canvas`.
  Reserve `--shadow-lg` for floating layers (menus, dialogs).
- Use `--canvas-tint` or the `*-bg` semantic tokens to differentiate zones
  (table headers, callouts, code/postback boxes) instead of heavier borders.
- Radii: `--radius-sm` for small controls, `--radius` for inputs/buttons,
  `--radius-lg` for cards. Nested elements use an equal or smaller radius
  than their container.

## Dashboard patterns

### Tables of metrics (`Table.tsx`)

- Numeric columns right-aligned — header too — with `tabular-nums`; the
  dimension column (date, campaign) left-aligned. Money that drives decisions
  (Earnings) may be weight 500–600; keep other columns regular so it pops.
- Truncate long names (`text-overflow: ellipsis`) rather than wrapping; row
  height consistency beats showing every character.
- Column headers for metrics carry a `title=` tooltip with the definition
  (EPC = earnings ÷ clicks…) — never make users guess.
- Long tables get a totals/footer row and keep the existing paging.

### Stats / KPI rows (`Stat`)

- Order by importance left→right: money first, then volume, then efficiency
  ratios. Cap a row at 4–5 stats; past that, split or cut.
- A delta or comparison always names its period ("vs last week") — a bare
  +12% reads as marketing.

### Forms & settings (`Field`, `Input`, …)

- One column, labels above inputs; two-column only for tightly-related pairs
  (city/state/zip). Every non-obvious field gets one line of muted help text
  explaining consequences, not restating the label.
- Async saves: disable the button, swap the label to a progressive verb
  ("Saving…"), confirm with the Toast. Silent success feels broken.
- Validation errors inline next to the field via the `invalid` prop +
  `--danger` text; the Alert component is for form-level failures.

### Empty, loading, error states

- Skeletons must match the final layout's shape and height — layout shift on
  load is the cheapest fix and the most noticeable flaw. `Skeleton rows={n}`
  approximates tables; give cards a fixed-height skeleton.
- Empty states (the `Empty` component) say what the thing is for and offer
  the next action ("No campaigns yet — create one to get your tracking
  link"), never just "Nothing here yet".
- Error and 404 states keep the user moving: one short sentence + a link
  back somewhere useful.

## Micro-interactions

- Interactive elements look interactive: hover state, pointer cursor, and
  the global `:focus-visible` ring (never remove it).
- Transitions 150–200ms on hover/color only. No entrance animations on
  dashboard content — people open these pages dozens of times a day.
- Icon-only buttons need `title` + `aria-label`. Click targets ≥ 36px —
  add padding, not icon size.
- Charts are hand-drawn SVG (`EarningsChart.tsx`): single series in green,
  hairline gridlines in `--line`, axis text in `--ink-400`, and a hover
  crosshair/tooltip if interactivity is added. Don't add a chart library.

## Process — how to actually polish a screen

1. **Look first.** Screenshot the current state in the preview browser
   (demo mode: `Test@Publisher.com` / `Test@Publisher.com0`). Most "make it
   prettier" work is fixing inconsistency, not adding style: hunt for
   off-grid spacing, stray font sizes, misaligned numbers, colors that mean
   nothing, borders doing whitespace's job.
2. **Squint test.** Blur focus on the screenshot: visual weight should land
   on the one thing the page is about (the number, the chart, the form). If
   chrome wins — borders, badges, buttons — strip weight from it.
3. Edit, then **verify in the preview**: screenshot desktop (1280) and
   mobile (375). Compare before/after; share both when the change is
   significant.
4. Check the browser console after restyling — layout bugs surface as
   hydration warnings.

## What NOT to do

- No gradients, glassmorphism, glow, or entrance animations — wrong genre
  for a finance tool.
- No new dependencies, ever, without asking — this repo's whole architecture
  is "next, react, react-dom and nothing else".
- Don't fork a primitive's styles into a page module to tweak one instance —
  pass a `className` and extend, or grow the primitive if the change is
  general.
- Don't add color beyond the tokens; a rainbow dashboard reads as a toy, and
  this product's credibility depends on looking like money infrastructure.
