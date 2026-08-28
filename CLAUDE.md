# CLAUDE.md — NMIXX Branding Site

Project memory. Read this before making changes.
Companion docs: **`project-scope.md`** (what exists / what doesn't) and
**`tech-stack.md`** (design system + conventions, the detailed reference).

---

## What this is

A single-page NMIXX brand site: React 19 + TypeScript + Tailwind CSS v4 + Vite 8.
Blueprint / terminal-HUD aesthetic. Light and dark themes.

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

### The dialogs rise on `animate-rise-in`, not `animate__fadeInUp`

`MemberModal` and `AlbumPopover` open on a local keyframe (`riseIn` in `index.css`) that fades
in over `--rise-dist` (1.5rem). It is deliberately **not** animate.css's `fadeInUp`, which
translates `100%` of the element's *own* height — on a panel capped at `max-h-[80vh]` that is a
launch from the bottom of the screen rather than an entrance. Don't "simplify" it back to the
library class.

The `both` fill mode in the registration is load-bearing for the same reason `<Reveal>` drops
`opacity-0` itself: `prefers-reduced-motion` cuts every animation to 0.01ms, so the panel has to
land on the keyframe's `to` state rather than be faded up by it.

Duration is its own token, `--rise-duration` (0.28s), **not** the `--animate-duration` the scroll
reveals share. 0.7s is right for a reveal that starts below the fold and has a scroll-length to
play out in; a dialog opens on a click, in place, under the cursor, and at 0.7s that reads as lag
between the click and the panel. Both knobs — distance and duration — sit in the same `:root`
block as the Animate.css ones, so no motion number lands in a `.tsx`.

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
  data/            ★ all copy — site.ts, members.ts, albums.ts
  hooks/           useReveal.ts (scroll reveal), useCarousel.ts (album ring rotation),
                   useActiveSection.ts (scroll spy + jump), useHideOnScroll.ts,
                   useScrollToCentre.ts (centre a card before its panel opens),
                   viewport.ts (chromeHeight / prefersReducedMotion — not hooks)
  flight/          path.ts (pure choreography maths) + anchors.ts (the two marker ids)
  components/ui/   WireBox, GridLabel, SectionHeader, ScanLine, Dot, Reveal
  components/albums/  AlbumCarousel, AlbumCard, AlbumPopover (the 3D ring)
  components/three/   SubmarineCanvas (WebGL sub — rendered from App, not a section)
  components/layout/  Nav, SectionBar, Footer, ThemeToggle
  sections/        AnimationSection, ConceptSection, MembersSection, AlbumsSection,
                   YouTubeSection
  pages/           HomePage
public/
  models/          mechanical-submarine.glb — 3D assets live here, not in src/
```

Layering: `pages → sections → components → {data, theme, hooks, types}`. Never upward.

---

## Conventions

- Named exports everywhere **except `App.tsx`** (default export — `main.tsx` imports it as one).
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
- **The dev server.** `npm run dev` starts Vite on `$PORT` (default 8443). Check whether one
  is already running before starting another — the port is `strictPort`.
- **Production is served from a subpath.** GitHub Pages hosts this at
  `/mixxtopia-front/`, so a hard-coded leading-slash asset path resolves against the domain
  root and 404s. Build `public/` URLs from `import.meta.env.BASE_URL` (see `MODEL_URL` in
  `SubmarineCanvas.tsx`). `vite.config.ts` derives `base` from `GITHUB_REPOSITORY`, so this
  only bites in production — a local build looks fine. Deploy via the `deploy-pages` skill.
- **There are no routes, but there is navigation.** One page, no router, no URLs, no deep
  links — adding a second page is a real decision, not a drive-by change. What the top
  chrome *does* have is two fixed bars: `Nav` (wordmark scroll-to-top, a blinking LIVE
  status dot, theme toggle) at `z-50`, and `SectionBar` beneath it at `z-40`, five tabs that
  scroll-spy and jump between the sections. See the section-bar notes below.
- **Chrome hides behind the boot gate.** Nav, section bar and footer are all `opacity-0`
  until `loaded:` flips (see `index.css`'s `@custom-variant loaded`). Nav also carries
  `invisible`, to stay out of the tab order while the loading screen is up; the section bar
  does not need it, because it renders inside `<main inert>` while the gate is down.
- **Scrollbars are hidden globally** (`scrollbar-width: none`) — a deliberate design choice
  with an accessibility cost. Keyboard focus rings were added to partly offset it.

---

## Verification

```bash
npm run typecheck   # tsc --noEmit — must be clean
npm run build       # typechecks, then builds — must succeed
```

No test suite exists. Verify manually in the dev server. When touching theming,
check **both themes** and a reload with `localStorage` cleared.

---

## The section bar

Five tabs under the nav that scroll-spy the page and jump between sections. `HomePage` owns
the state — `useActiveSection` (which is in view, and the smooth-scroll jump) and
`useHideOnScroll` (whether the bar is showing) — and `SectionBar` stays presentational.

`--chrome-h` is `--nav-h + --sectionbar-h`, and it **never changes at runtime**. The bar
hides by translating, not by collapsing, because that one token feeds `main`'s
`pt-(--chrome-h)`, the `min-h-section` and `section-anchor` utilities, *and* the submarine's
arrival maths in `flight/anchors.ts`. A chrome height that moved on every scroll would make
the whole page — and the flight — jitter.

Five things a future change could easily break:

- **The travel is the full `--chrome-h`, not the bar's own height.** `-translate-y-full` is
  only 48px, which parks the bar exactly behind the nav — and `bg-nav` is translucent, so it
  would ghost through. It has to clear the viewport outright.
- **The boot fade and the scroll slide live on two nested elements.** They want different
  durations, and `duration-*` is a single declaration: put `duration-600` and `duration-300`
  on one element and CSS source order, not prop order, picks the winner. Same collision
  `Dot` hit. Outer box owns the `loaded:` opacity, inner box owns the transform.
- **Do not add a scroll-driven `opacity-0`.** It collides with `loaded:opacity-100`, a
  zero-specificity `:where()` variant resolved by source order. The translate alone is enough.
- **The outer box is `pointer-events-none`, the inner one re-enables them.** Otherwise the
  bar's 48px band keeps swallowing clicks meant for the page after it has slid away.
- **A jump must `hold()` first.** Clicking a tab scrolls *down*, which would otherwise hide
  the very bar you clicked. `hold()` pins it visible and releases once scrolling goes idle —
  re-armed by each scroll event, so it tracks the real smooth scroll rather than a guessed
  duration. That is also what keeps `section-anchor`'s 108px landing offset honest.

`useHideOnScroll`'s anti-flicker is `DELTA_PX`: the flip happens only once the current
direction has been sustained 8px from where that direction started, so a pixel of jitter or
a trackpad rubber-band cannot blink the bar. Motion constants live in the hook, not in
`index.css` — the same split `useCarousel.ts` and `flight/path.ts` use. Reduced motion needs
no handling: `index.css` already forces `transition-duration: 0.01ms !important` globally,
which turns the slide into a snap.

On phones the word labels are dropped and the numbers stand alone (`hidden sm:inline`); five
`01`–`05` chips fit a 375px screen with room to spare.


## Scroll reveals

`<Reveal>` (`components/ui/Reveal.tsx`) wraps an element, holds it at `opacity-0`, and swaps in
`animate__animated animate__fadeInUp` when `useReveal` (`hooks/useReveal.ts`) sees it cross into
the viewport. One `IntersectionObserver` per element, **never disconnected**.

**The reveal is repeatable, not a one-shot.** Leaving the viewport puts the element back to
`opacity-0`, which strips the animation entirely, so the next approach restarts `fadeInUp` from
the top instead of finding it already played out. Scroll up, scroll down, it animates again.

Six details are load-bearing:

- **There is no exit animation, and that is deliberate.** An earlier version played
  `animate__fadeOutDown` on the way out; it was rejected. The reset is an instant snap that
  happens off screen, so nothing is ever *seen* disappearing. Do not add an exit animation back.
- **The trigger line sits *below* the fold, and that is what stops the copy reading as late.**
  `ROOT_MARGIN` grows the root's bottom edge by 15% of the viewport, so the fade is already
  running by the time the element arrives on screen. The animation is not instant — 0.7s, plus up
  to three stagger steps for the CONCEPT panels — so triggering at the fold let a scroll carry the
  copy to mid-screen before it had finished appearing. Only the bottom edge is grown; the top is
  left alone so the reset still lands at the real edge.
- **The thresholds are asymmetric, and that is the anti-flicker.** Reveal at `ratio >= 0.1`,
  reset only at `ratio === 0`. The band between them is a dead zone, so jitter while parked on the
  trigger line cannot blink the copy in and out — and it is what guarantees the reset lands off
  screen. Note the ratio is relative to the element's *own* box: something taller than the
  ten root heights could never reach 10%. A small `RATIO_EPSILON` absorbs the float slop a
  threshold-crossing callback is permitted to report, which would otherwise strand copy invisible
  if the scroll stopped exactly on the line — and the reveal ratio must stay well clear of it, or
  the `ratio ~= 0` callback fired for every target on first observe would animate the whole page
  in at once.
- **`opacity-0` is dropped at the same moment the animation is added**, rather than letting the
  animation raise it. Animate.css cuts its animations to 1 ms under `prefers-reduced-motion`
  (and `index.css` does the same globally) — leaning on the keyframes would leave the copy
  permanently invisible for those users. The hidden state being a plain `opacity-0` with no
  animation is also why the hook needs only a boolean: hidden and initial are the same thing, so
  the callback `IntersectionObserver` fires for every target on first observe writes `false` over
  `false` and renders nothing. No mount flash.
- **Stagger is a slot, not a duration.** `delay={1|2|3}` maps to `animate__delay-{n}s`, which
  resolves to a multiple of `--animate-delay`. The step is `0.12s`, set in `index.css`. No motion
  numbers in `.tsx`.
- **A stack of staggered panels shares one trigger — `<RevealGroup>`.** Observed individually,
  each CONCEPT panel waited for its *own* box to cross the line, so the second and third arrived a
  scroll-length after the first and read as catching up late: the stagger you saw was the scroll's,
  not the design's. `RevealGroup` observes the column and hands its one boolean to every `<Reveal>`
  inside it through context, so all three start together and `animate__delay-*` does the
  separating. A `Reveal` in a group creates no observer of its own — that is what
  `useReveal`'s `enabled` option is for, since a hook cannot be called conditionally. The group's
  ratio is measured against the *column*, so the lower panels are revealed before they reach the
  screen. That is the point, not a bug.

Applied to `ConceptSection`'s header plus its three panels (one `RevealGroup`, staggered `0|1|2`),
to the headers of `MembersSection` and `YouTubeSection`, and to `MembersSection`'s card grid —
one `RevealGroup` over the whole grid, staggered `0`–`5` from a module-scope `CARD_DELAYS`
table. (A table rather than `index as RevealDelay`: the slots stop at 5, and a seventh member
would index past `DELAY_CLASS` and write a literal `undefined` into the className.)
`AnimationSection` is the hero and is deliberately left alone — it is above the fold and
already owns the boot reveal.

Two things the card grid needs that the panel columns did not. The `<Reveal>` wrapper becomes
the grid item, so it is what stretches to the row height — `h-full` on the card's `WireBox` is
what actually fills the row, and without it the cards in a row stop matching. And the member
modal must stay **outside** the group: it is `fixed inset-0`, `animation-fill-mode: both`
leaves a `transform` on a revealed element, and a transformed ancestor would make `fixed`
resolve against the wrapper instead of the viewport. It is already a sibling of the grid — just
don't let it drift inside.

---

## Album carousel

The ALBUMS section's ring is **one number**: `--ring-angle`, written to `album-ring` from the rAF
loop in `hooks/useCarousel.ts`. The ring's own rotation and every card's billboard
counter-rotation both derive from it in CSS (`album-slot`), so they cannot fall out of sync.

**It is a loop rather than a `@keyframes` animation, and that is forced.** For a cover to face the
viewer it must counter-rotate by `-(ring angle + its own angle)`. CSS `calc()` cannot reference an
animating transform, so a keyframed ring leaves no way to express that. Two mirrored animations
would hold until anything paused, then drift apart. Don't "simplify" this back into a keyframe.

For the same reason `album-ring` carries **no `transition`** — the loop writes the property every
frame and a transition would lag one behind and fight it. Easing lives in the loop.

**The ring is tilted, and the tilt has an inverse.** `album-ring` applies
`rotateX(var(--album-tilt))` before its spin, and `album-slot` ends with `rotateX` of the
negation. The rotations collapse to identity only because every term in one has its inverse in
the other — change one and the covers start to lean. `--album-tilt` is **negative** so you look
*down* on the ring; positive tips it away and looks wrong. That tilt is not decoration: the
vertical spread it creates (`2 · radius · sin(tilt)`) is what stops the front card sitting
directly on top of the back one, which is the only reason every card is clickable. Viewed
head-on, roughly four of nine cards are completely occluded and unreachable.

A consequence worth knowing: the ring is **bottom-heavy**, because the front card is both lower on
screen and scaled up by perspective. It reaches ~286px below the ring axis while the far side only
reaches ~170px above it. `--album-lift` shifts the ring up by half that difference to centre what
you actually see; without it the stage has to be ~100px taller and the ring sits low in its box —
and at the wrong height the front card is clipped. `--album-lift` and `--album-stage-h` are both
*derived* from `--album-radius`, `--album-tilt` and `--album-perspective`, so changing any of those
means recomputing them from the formula in `index.css`.

Four things a future change could easily break:

- **Paused iff a popover is open.** That invariant is what makes the ×, an outside click, and
  Escape behave identically — all three run through the carousel's one `onClose`. `snapTo`'s
  `hold` flag is where it is enforced; an arrow-key nudge snaps *without* holding, so it eases
  into place and drifts on. The one window where it does not hold is between a card click and
  the popover: `select()` pauses immediately while the popover waits on the centring scroll
  (below). That is why `onPointerDown` and `onKeyDown` both `cancel()` — a gesture landing in
  that window must not be followed by a popover for a card that has since turned away.
- **The frame that finishes a snap must hand over to the drift.** `busy` is computed after the
  snap resolves for exactly this reason; reading it earlier parks the loop and freezes the ring.
- **Motion constants live in the hook, not in `index.css`** — same split as `flight/path.ts`,
  which owns the flight's tuning knobs. Only the ring's *geometry* (`--album-card-w`,
  `--album-card-h`, `--album-radius`, `--album-perspective`) is a CSS token. Reduced motion is
  therefore the hook's job (`matchMedia`), not a `motion-safe:` class.

The loop also sleeps when the section is off screen. That is safe here in a way it was not for the
submarine: this observer watches an element whose document position the loop never writes, only
its children's transforms, so it cannot wedge itself off screen the way gating the flight on its
own layer once did.

- **Pointer capture must wait for the drag threshold.** Capturing on `pointerdown` retargets the
  `click` that follows to the capturing element, so cards would stop receiving their own clicks —
  and clicking a card to the front is the primary interaction. Capture is taken only once movement
  passes `DRAG_THRESHOLD_PX`, by which point that click is being swallowed anyway. Relatedly,
  `pointerup` always resumes, drag or not: `dragStart` paused on `pointerdown`, so a plain click on
  empty space would otherwise strand the ring stopped with no popover open.

There are no prev/next controls — navigation is clicking a card, which rolls it to the front, or
dragging the ring. Arrow keys stay bound because they are otherwise the only non-pointer way to
turn it. The stage carries `touch-action: pan-y` so a horizontal drag spins while a vertical swipe
still scrolls the page.

---

---

## Clicking a card centres it first

Clicking a MEMBERS card or an ALBUMS cover smooth-scrolls it to the middle of the visible
area and *then* opens its panel. `useScrollToCentre.ts` owns the sequencing; both call sites
pass an element and a callback.

- **The order is forced on the members side.** `MembersSection` writes `data-member-modal` on
  `<html>` the moment `selected` is set, and `index.css` turns that into `overflow-y: hidden`.
  Set the state first and the scroll is cancelled in the next frame. `open()` must centre,
  then `setSelected` — never both at once.
- **"Centre" means the middle of the area below `--chrome-h`,** not of `innerHeight`. The top
  108px is covered by the nav and section bar, so centring on the raw viewport parks the card
  ~54px high. `chromeHeight()` moved to `hooks/viewport.ts` so this and `useActiveSection`
  share one reader.
- **The target is clamped to the scroll range *before* the "already there?" test.** A card at
  the very bottom of the document cannot reach the centre; testing an unclamped target would
  leave the panel waiting out `MAX_WAIT_MS` for a scroll that is never going to happen.
- **Settling is an idle timer re-armed by each scroll event**, the same mechanism
  `useHideOnScroll`'s `hold()` uses, so it tracks the real smooth scroll rather than a guessed
  duration. `MAX_WAIT_MS` is only the backstop for a user who keeps scrolling by hand.
- **Reduced motion is read in JS, not left to CSS.** An explicit `behavior: 'smooth'` passed to
  `scrollTo` beats the `scroll-behavior: auto` the media query sets, so `prefersReducedMotion()`
  has to pick `'auto'` — otherwise the one global rule that is supposed to kill motion is the
  one thing that does not.
- **ALBUMS centres the stage, not the clicked card.** The card is mid-rotation on click —
  `select()` is turning it to the front — so its rect is a moving target. The stage is a stable
  box, the front of the ring is what lands in the middle, and the popover anchored to the
  stage's bottom-right stays on screen.

## Deliberately absent

Router · backend/API/auth · state library · UI kit · icon package · tests · i18n ·
commerce of any kind · real member photography.

There are exactly **two** runtime *JavaScript* dependencies beyond React, and both follow the
same rule: **dynamically imported**, so each lands in its own Vite chunk rather than the initial
bundle.

- `three` — the VISUAL section's 3D hero (`await import('three')`). `@types/three` is a dev
  dependency because `three@0.185` ships no type declarations of its own. Nothing around it —
  no `@react-three/fiber`, no `drei`.
- `gsap` — ScrambleTextPlugin, for the boot terminal's text decode. Loaded through the promise
  singleton in `components/ui/ScrambleText.tsx`, so all eight call sites share one fetch and one
  `registerPlugin`. Needs **≥ 3.13**, where the former Club plugins became free on public npm.
  GSAP ships its own types; there is no `@types/gsap`.

Keep it at two without a concrete reason.

The third dependency is **CSS only**: `animate.css` (4.x), imported at the top of `index.css`
and used for the scroll reveals. It ships no JavaScript, so the rule above does not apply to it —
it costs ~24 kB raw / ~3 kB gzipped in the single stylesheet after Lightning CSS minifies it.
Its `--animate-duration` / `--animate-delay` knobs are re-declared as tokens in `index.css`, so
the timings still live in one place.
