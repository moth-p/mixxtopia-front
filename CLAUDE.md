@AGENTS.md

# CLAUDE.md — NMIXX Branding Site

Project memory. Read this before making changes.
Companion docs: **`project-scope.md`** (what exists / what doesn't) and
**`tech-stack.md`** (design system + conventions, the detailed reference).

---

## What this is

A single-page NMIXX brand site running inside **Figma Make**: React 19 + TypeScript +
Tailwind CSS v4 + Vite 8. Blueprint / terminal-HUD aesthetic. Light and dark themes.

One page, four scroll-linked sections (VISUAL, CONCEPT, MEMBERS, MEDIA), behind a boot
loading gate. There are no other routes — see `project-scope.md` §5 for what is out of scope.

---

## The one rule that matters most

> **Never put a colour value in a `.tsx` file.**

All colour, spacing-chrome, typography, and motion values are CSS tokens in
**`src/index.css`**. Components use Tailwind utilities generated from those tokens
(`bg-page`, `text-ink`, `border-line`, `font-title`, `animate-glitch`, …).

This project was refactored *out of* ~120 inline `style={{}}` props driven by two 33-key
JavaScript colour objects. Do not reintroduce that pattern. If you need a new colour, add a
token to `index.css` — both themes — and use the generated utility.

`grep -rn "#[0-9a-fA-F]\{3,6\}" src/` should match **only `index.css`**.

**The submarine flies.** It is rendered from `App.tsx`, not from a section: a
document-positioned layer whose transform and z-index are written from the render loop.
Scroll carries it along one continuous cubic Bezier — out to the left until half the hull
hangs off the edge of the viewport, then back and down onto `ConceptSection`'s MixxDiagram,
shrinking as it goes. It is visible the whole way and never fades. Both ends are measured
from empty marker elements (`flight/anchors.ts`) — never hard-coded, and never
`position: fixed`, which would make the docked sub swim against the diagram on every
scroll. All the tuning knobs live in `flight/path.ts`, which is pure and has no DOM in it.

**Everything is a pure function of scroll progress** — no accumulators anywhere. That is
what makes scrubbing back up the page retrace the flight exactly, and it is worth
protecting: the first version accumulated the heading and drifted.

**The one exception is the touchdown spring**, and it is deliberate. The landing flare is
scroll-linked like everything else, but the compression that follows runs on real time from
a latch, because a spring that only springs as fast as you scroll is not a spring. It
re-arms below `RE_ARM_P`, so landing again replays it.

**The arrival is a runway landing.** `APPROACH_ANGLE` is shallow (18°) so the curve *flattens*
into the dock rather than steepening, `FLARE_START` brings the nose up as you scroll in, and
the spring takes the weight. Nose-up is a **negative** rotation about `+X` — the loiter's own
pitch term oscillates, so its sign never showed that error; this one does.

**The render loop must never be woken by something that depends on the loop.** It used to
be gated on an `IntersectionObserver` watching the layer — but the layer's position is
written *by* the loop, so once the flight carried it off-screen the loop paused and it could
never come back. Sleeping is now decided from the computed pose (both axes), and `onScroll`
always calls `play()`.

**Orientation is a world-space attitude, not a screen-space roll.** The nose is aimed along
the path tangent and the craft levelled against world up, so `up . WORLD_UP >= 0` always and
flying inverted is unreachable. That is also what lets it bank into turns. The cross-product
order in `aimInto` is load-bearing: the other order is an equally valid rotation that
happens to be this one upside down. Bank comes from the path's *curvature*, not from scroll
speed, so it is reversible too.

**Its z-index moves.** It is over everything in the hero and behind the concept copy by the
time it lands, switched at a progress where it is over open background between the two
sections. That is why `ConceptSection`'s text-bearing children carry `relative z-10` and its
diagram deliberately does not.

**The one exception**: `components/three/SubmarineCanvas.tsx` reads the `--model-*` tokens
with `getComputedStyle`, because a WebGL light cannot consume a CSS custom property. It is
the only component that subscribes to `useTheme()` and the only one a theme switch
re-renders. The hex values still live only in `index.css`, so the grep invariant holds —
keep it that way.

---

## Design system essentials

Two layers, both in `src/index.css`:

```css
:root                { --surface-page: #f4f6ff; }   /* Layer 1: raw, light  */
[data-theme='dark']  { --surface-page: #050a14; }   /* Layer 1: raw, dark   */

@theme inline {                                      /* Layer 2: registration */
  --color-page: var(--surface-page);                 /* -> bg-page, text-page */
}
```

### ⚠️ `@theme inline` is load-bearing

Plain `@theme` **snapshots values at build time**. A themed colour declared that way
compiles to a fixed hex and will **silently stop responding to dark mode**. Always use
`@theme inline` for anything that must follow the theme.

### How theming switches

`ThemeProvider` writes `data-theme` on `<html>`. That's it — CSS does the rest, and
**a theme switch re-renders nothing**. No component reads a colour in JS.

Theme resolution order: `localStorage['nmixx-theme']` → OS `prefers-color-scheme` → light.
An inline script in `index.html` applies it **before first paint** (no flash). While no
explicit choice is stored, the app keeps following live OS changes.

### Brand accents are slots, not strings

`Accent = 'brand' | 'brand-mid' | 'brand-light'`. `data/` stores the slot;
`accentVar()` (`theme/accent.ts`) resolves it to `var(--brand-*)`. Keeps content free of
presentation values.

### `wire-corners`

The signature corner brackets. Eight background gradients on **one** `::before` — not four
`<div>`s. Tune with `--wire-color`, `--wire-size`, `--wire-weight`. Use via `<WireBox>`.

---

## Layout

```
src/
  App.tsx          ThemeProvider + Shell (page state, nav, main, footer)
  index.css        ★ the entire design system
  types.ts         shared types
  theme/           ThemeProvider.tsx, accent.ts
  data/            ★ all copy — site.ts, members.ts
  hooks/           useActiveSection.ts (scroll-spy)
  flight/          path.ts (pure choreography maths) + anchors.ts (the two marker ids)
  components/ui/   WireBox, GridLabel, SectionHeader, ScanLine, Dot
  components/three/   SubmarineCanvas (WebGL sub — rendered from App, not a section)
  components/layout/  Nav, SectionBar, Footer, ThemeToggle
  sections/        AnimationSection, ConceptSection, MembersSection, YouTubeSection
  pages/           HomePage
public/
  models/          mechanical-submarine.glb — 3D assets live here, not in src/
```

Layering: `pages → sections → components → {data, theme, hooks, types}`. Never upward.

---

## Conventions

- Named exports everywhere **except `App.tsx`** (default export — Figma Make expects it).
- Import via the **`@/` alias**, never `../../`.
- **Copy lives in `data/`**, not JSX. (Exception: `ConceptSection`'s panels contain markup.)
- **Pure-visual state belongs in CSS**, not React. Use `group` / `group-hover:`.
- **Apostrophes**: double-quote the string (`"We're here"`) or escape it — an unescaped
  apostrophe in a single-quoted string breaks the build.
- Every effect cleans up; dependency arrays are honest (hoist constant arrays to module
  scope rather than passing `[]` and hoping).
- **Do not create `tailwind.config.js`.** Tailwind v4 is configured in CSS only.

---

## Gotchas

- **Utility collisions.** A component default (`size-2`) and a caller override (`size-1.5`)
  are resolved by CSS source order, *not* prop order. Expose a prop instead — this bit us
  once already with `Dot`.
- **Figma Make markers.** `index.html` has `<!-- figma:* -->` comments and `vite.config.ts`
  has Figma plugins. Don't remove either. Custom `<head>` content goes *after*
  `<!-- figma:head-end -->`.
- **The dev server is already running** on `$PORT` (default 8443), managed by the platform.
  Don't start it.
- **There is no navigation.** One page, no routes, no router, no URLs, no deep links. The
  nav bar is a wordmark (scroll-to-top) and the theme toggle. Adding a second page is a real
  decision, not a drive-by change.
- **Chrome hides behind the boot gate.** Nav, section bar and footer are all `opacity-0`
  until `loaded:` flips (see `index.css`'s `@custom-variant loaded`). Nav also carries
  `invisible`, to stay out of the tab order while the loading screen is up.
- **Scrollbars are hidden globally** (`scrollbar-width: none`) — a deliberate design choice
  with an accessibility cost. Keyboard focus rings were added to partly offset it.

---

## Verification

```bash
pnpm typecheck   # tsc --noEmit — must be clean
pnpm build       # typechecks, then builds — must succeed
```

No test suite exists. Verify manually in the Figma Make preview. When touching theming,
check **both themes** and a reload with `localStorage` cleared.

---

## Deliberately absent

Router · backend/API/auth · state library · UI kit · icon package · tests · i18n ·
commerce of any kind · real member photography.

There are exactly **two** runtime dependencies beyond React, and both follow the same rule:
**dynamically imported**, so each lands in its own Vite chunk rather than the initial bundle.

- `three` — the VISUAL section's 3D hero (`await import('three')`). `@types/three` is a dev
  dependency because `three@0.185` ships no type declarations of its own. Nothing around it —
  no `@react-three/fiber`, no `drei`.
- `gsap` — ScrambleTextPlugin, for the boot terminal's text decode. Loaded through the promise
  singleton in `components/ui/ScrambleText.tsx`, so all eight call sites share one fetch and one
  `registerPlugin`. Needs **≥ 3.13**, where the former Club plugins became free on public npm.
  GSAP ships its own types; there is no `@types/gsap`.

Keep it at two without a concrete reason.
