# Project Scope — NMIXX Branding Site

## 1. What this is

A single-page brand experience for the K-pop group **NMIXX**, built with React + Next.js (a static export; it was a Vite SPA before).
The visual language is a **blueprint / terminal HUD**: blueprint grid backgrounds, corner
brackets on every panel, monospace display type, scanlines, and a boot-sequence intro.

The site ships a full brand presentation and nothing else: **one page, no routes**.
Commerce is out of scope — see §5.

## 2. Audience & goals

| Goal | How the site serves it |
| --- | --- |
| Establish the brand identity | Boot-sequence hero, wordmark, tagline, MIXX POP framing |
| Explain the concept | Concept section: IDENTITY / MIXX POP PROTOCOL / NSWER panels |
| Introduce the group | Member roster with six unit cards |
| Surface the discography | Album carousel with per-album track listings |
| Surface the photography | Gallery reel — scroll-pinned full-bleed slides that hold on each one |

## 3. Information architecture

```
LoadingScreen (full viewport, covers everything below until the boot gate lifts)

Nav (fixed, 60px)  ── NMIXX wordmark (scroll-to-top) · meta label · theme toggle
  │
  └─ HomePage
       SectionBar (fixed, 48px) ── 01 VISUAL · 02 CONCEPT · 03 MEMBERS · 04 ALBUMS · 05 GALLERY
         ├─ 01 AnimationSection  Boot terminal, wordmark, tagline, badge, HUD readouts
         ├─ 02 ConceptSection    3 copy panels + orbital diagram + 6-cell stat bar
         ├─ 03 MembersSection    6 member cards + credit bar
         ├─ MarqueeBand          Full-bleed divider band (not a section, not a tab)
         ├─ 04 AlbumsSection     3D album ring + track-listing popover
         └─ 05 GallerySection    Pinned reel: vertical scroll drives six full-bleed
                                 slides that dwell on each one, layouts varying per
                                 slide. Rises over a pinned ALBUMS.

Footer
```

There is **no navigation state at all** — no pages to switch between, no router, no
deep-linking. Sections are anchor-scrolled by element `id`. The nav, section bar and footer
are hidden until the loading gate lifts, through the `loaded:` CSS variant rather than React
state.

## 4. Feature inventory (built)

### Theming
- Light and dark themes, toggled from the nav.
- First visit follows the OS `prefers-color-scheme`; any manual toggle is persisted to
  `localStorage` under `nmixx-theme` and thereafter wins.
- An inline script in `src/app/layout.tsx` resolves and applies the theme **before first paint**, so
  there is no flash of the wrong theme.
- While no explicit choice is stored, the app keeps following live OS theme changes.

### Scroll tracking
- One `IntersectionObserver` watches all five home sections and marks whichever one
  **crosses the probe line** active in the section bar. Not "most visible": a pinned ALBUMS
  reads as fully visible even while GALLERY is painted over it.
- Section tabs smooth-scroll to their target; `scroll-margin-top` offsets the fixed chrome.

### Motion
- Boot sequence (staged terminal reveal), scanline sweep, wordmark glitch, rotating orbital
  rings, blinking live indicators, member-card hover sweep.
- All decorative motion is disabled under `prefers-reduced-motion: reduce`.

### 3D hero (VISUAL section)
- `mechanical-submarine.glb` rendered with three.js, starting centred on the
  `SYS.LOG :: TERMINAL` panel. Hidden while the boot log prints; once the last line lands
  the log fades out and the submarine takes its place.
- It does not stay there. Scrolling flies it out to the left until half the hull hangs off
  the edge of the viewport, then back and down onto the CONCEPT section's orbital diagram in
  a banking arc, like an aircraft on final approach. It docks at 1.15x the diagram's width,
  facing the viewer and yawed 45 degrees left, and loiters whenever the page goes still. It
  is visible for the whole flight, and scrolling back up retraces it exactly. The canvas
  therefore lives in a document-level layer rendered from `App`, not inside the VISUAL
  section.
- The arrival is a landing: the approach flattens out and the nose comes up as you scroll
  in, then the sub takes its weight with a short compression and rebound — about a 12px
  drop, spent inside a second — before the loiter takes over.
- On the way down it passes *behind* the concept copy and *in front of* the diagram, so the
  text always reads.
- Parked, the model is a square the width of the panel (42rem), so it overflows well above
  and below it and paints over the panel chrome and the `NMIXX` wordmark. The panel keeps
  its border, corner brackets and label underneath. That parked size is also the canvas
  box's fixed size — the flight only ever scales *down* from it, so the canvas never
  upscales and its drawing buffer is never reallocated mid-flight.
- The panel does not change size across the handoff — the log and the model share one grid
  cell and the canvas is absolutely positioned, so nothing else on the page moves.
- Parked, it auto-rotates and can be dragged horizontally with the pointer. The layer only
  accepts pointer events while parked, and `touch-action: pan-y` keeps a one-finger vertical
  swipe scrolling the page. There are no orbit controls. Decorative, `aria-hidden`.
- Lighting follows the theme; `three` and the 5.9 MB model are both lazily fetched, during
  the boot sequence so the model is ready on cue.
- Under `prefers-reduced-motion: reduce` there is no idle spin and no loiter, and the
  handoff is an instant cut — but the flight still tracks the scroll, since that is direct
  manipulation rather than autonomous motion, and dragging still works. The render loop
  sleeps once the model is off-screen and the page has been still for half a second; any
  scroll wakes it.

### Accessibility
- One `<h1>` per page; sections use `<section>`, nav uses `<nav aria-label>`.
- `aria-current` on the active section tab; `aria-pressed` + `aria-label` on the theme
  toggle; decorative elements marked `aria-hidden`.
- Visible `:focus-visible` outline (the design otherwise suppresses outlines).
- Stat and metadata groups use `<dl>/<dt>/<dd>`.

## 5. Out of scope (deliberately not built)

These are **known gaps**, not oversights. Commerce — catalogue, product pages, cart state,
checkout, payment, inventory — is not built and has no placeholder: the site is a brand
presentation only.

Also out of scope today:

- A second page of any kind, a router, real URLs, deep-linking
- Any backend, API, or auth
- Real photography — member portraits are typographic placeholders
- SEO metadata beyond the static tags in `src/app/layout.tsx`

Two entries left this list rather than being annotated. **i18n** is built: the site runs in
English, 繁體中文 and 한국어, with the deliberate exclusions recorded in `data/site.ts` and
`data/ui.ts`. **Tests** exist: Vitest over the four pure modules and Playwright over the
scroll-linked behaviour at two viewports, gated in CI. Both are described in `CLAUDE.md`.

## 6. Content ownership

All NMIXX names, the album cover art in `public/img/albums/`, and the embedded video belong
to **JYP Entertainment**. This is a fan/branding exercise. The `data/` directory is the
single source of truth for all copy — see §7 of `tech-stack.md`.

## 7. Constraints

- **A standalone Next.js app.** `npm install`, then `npm run dev` to run it on `$PORT`
  (default 8443). Check for a running server first.
- npm is the package manager; `package-lock.json` is the only lockfile.
- Requires Node >= 22.12, recorded in `package.json` under `engines`.

## 8. Deployment

Published to **Cloudflare Pages** at <https://mixxtopia.pages.dev>, built from the
git connection on every push to `main`. Every other branch gets a preview URL.

**One host, serving from the domain root.** `src/base.ts` hard-codes `BASE_URL = '/'`, which must equal `next.config.ts`'s `basePath`.
It used to derive that from `GITHUB_REPOSITORY`, because the site was also a GitHub
Pages project site on the `/mixxtopia-front/` subpath, with a `process.env.VERCEL`
guard beside it for a third host. Both are retired. Asset URLs still go through
`BASE_URL` from `@/base` — it costs nothing at `/` and is what would let a subpath
host work again without rewriting them all.

**Caching lives in `public/_headers`.** Cloudflare Pages caches *nothing* by default —
every path comes back `max-age=0, must-revalidate`, the content-hashed bundle
included. That file grants `immutable` to `/_next/static/`, `/img/`, `/video/` and
`/models/`, and deliberately leaves the HTML alone, since the document carries the
hashed asset names and a cached one would pin a visitor to a stale deploy forever.

**Consequence worth knowing:** `/img/`, `/video/` and `/models/` filenames are not
content-hashed, so **replacing one of those files in place is invisible to a returning
visitor for a year.** Rename on replace and update the reference in `data/`.

The site keeps its `noindex, nofollow` robots meta: reachable by link, absent from search
results — a deliberate choice given the content ownership noted in §6.

Run a deploy with the `deploy-cloudflare` skill, which also verifies the live result —
including the cache headers, which cannot be checked locally.
