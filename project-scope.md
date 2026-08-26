# Project Scope — NMIXX Branding Site

## 1. What this is

A single-page brand experience for the K-pop group **NMIXX**, built as a Figma Make app.
The visual language is a **blueprint / terminal HUD**: blueprint grid backgrounds, corner
brackets on every panel, monospace display type, scanlines, and a boot-sequence intro.

The site ships a full brand presentation plus **placeholder shells for a Shop and Cart**
that are scoped but not yet implemented.

## 2. Audience & goals

| Goal | How the site serves it |
| --- | --- |
| Establish the brand identity | Boot-sequence hero, wordmark, tagline, MIXX POP framing |
| Explain the concept | Concept section: IDENTITY / MIXX POP PROTOCOL / NSWER panels |
| Introduce the group | Member roster with six unit cards |
| Surface media | Embedded featured music video |
| Sell merchandise | **Not yet built** — see §5 |

## 3. Information architecture

```
Nav (fixed, 60px)  ── HOME · SHOP · CART · theme toggle
  │
  ├─ HOME
  │    SectionBar (fixed, 48px) ── 01 VISUAL · 02 CONCEPT · 03 MEMBERS · 04 MEDIA
  │      ├─ 01 AnimationSection  Boot terminal, wordmark, tagline, badge, HUD readouts
  │      ├─ 02 ConceptSection    3 copy panels + orbital diagram + 6-cell stat bar
  │      ├─ 03 MembersSection    6 member cards + credit bar
  │      └─ 04 YouTubeSection    Featured MV embed + 3 metadata cards
  │
  ├─ SHOP  PlaceholderPage — "COMING SOON"
  └─ CART  PlaceholderPage — "COMING SOON"

Footer (all pages)
```

Navigation is **state-driven, not URL-driven**. `App.tsx` holds a `page` state value; there
is no router and no deep-linking. Home sections are anchor-scrolled by element `id`.

## 4. Feature inventory (built)

### Theming
- Light and dark themes, toggled from the nav.
- First visit follows the OS `prefers-color-scheme`; any manual toggle is persisted to
  `localStorage` under `nmixx-theme` and thereafter wins.
- An inline script in `index.html` resolves and applies the theme **before first paint**, so
  there is no flash of the wrong theme.
- While no explicit choice is stored, the app keeps following live OS theme changes.

### Scroll tracking
- One `IntersectionObserver` watches all four home sections and marks the **most visible**
  one active in the section bar.
- Section tabs smooth-scroll to their target; `scroll-margin-top` offsets the fixed chrome.

### Motion
- Boot sequence (staged terminal reveal), scanline sweep, wordmark glitch, rotating orbital
  rings, blinking live indicators, member-card hover sweep.
- All decorative motion is disabled under `prefers-reduced-motion: reduce`.

### 3D hero (VISUAL section)
- `mechanical-submarine.glb` rendered with three.js, centred on the `SYS.LOG :: TERMINAL`
  panel. Hidden while the boot log prints; once the last line lands the log fades out and
  the submarine takes its place.
- The canvas is a square the width of the panel (42rem), so it overflows well above and
  below it and paints over the panel chrome and the `NMIXX` wordmark (`z-20`). The panel
  keeps its border, corner brackets and label underneath.
- The panel does not change size across the handoff — the log and the model share one grid
  cell and the canvas is absolutely positioned, so nothing else on the page moves.
- Auto-rotate only — the canvas is `pointer-events-none`, so there are no orbit controls and
  page scroll is never captured. Decorative, `aria-hidden`.
- Lighting follows the theme; `three` and the 5.9 MB model are both lazily fetched, during
  the boot sequence so the model is ready on cue.
- Under `prefers-reduced-motion: reduce` the model holds a static pose and the handoff is an
  instant cut. The render loop stops entirely while the section is off-screen.

### Accessibility
- One `<h1>` per page; sections use `<section>`, nav uses `<nav aria-label>`.
- `aria-current="page"` on the active nav item; `aria-pressed` + `aria-label` on the theme
  toggle; decorative elements marked `aria-hidden`.
- Visible `:focus-visible` outline (the design otherwise suppresses outlines).
- Stat and metadata groups use `<dl>/<dt>/<dd>`.

## 5. Out of scope (deliberately not built)

These are **known gaps**, not oversights. The Shop and Cart render a shared
`PlaceholderPage`. Building them out would require:

- Product data model and catalogue source
- Product grid, product detail, variant/size selection
- Cart state (context + reducer), quantity controls, persistence
- Checkout, payment provider, order confirmation
- Inventory, tax, shipping

Also out of scope today:

- A router / real URLs / deep-linking (nav is `useState`)
- Any backend, API, or auth
- i18n — copy is hardcoded English + Korean member names
- Real photography — member portraits are typographic placeholders
- Tests — no test runner is installed
- SEO metadata beyond what Figma Make injects

## 6. Content ownership

All NMIXX names, imagery references, and the embedded video belong to **JYP Entertainment**.
This is a fan/branding exercise. The `data/` directory is the single source of truth for all
copy — see §7 of `tech-stack.md`.

## 7. Constraints

- **Runs inside Figma Make.** `index.html` contains `<!-- figma:* -->` markers and
  `vite.config.ts` carries Figma Make plugins. Do not remove either.
- The Vite dev server is managed by the platform on `$PORT` (default 8443) — do not start it
  manually.
- Toolchain is pinned in `.mise.toml` (Node 22, pnpm 10.34.3).
