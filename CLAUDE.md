# CLAUDE.md — NMIXX Branding Site

Project memory. Read this before making changes.
Companion docs: **`project-scope.md`** (what exists / what doesn't) and
**`tech-stack.md`** (design system + conventions, the detailed reference).

---

## What this is

A single-page NMIXX brand site: React 19 + TypeScript + Tailwind CSS v4 + Vite 8.
Blueprint / terminal-HUD aesthetic. Light and dark themes.

One page, six scroll-linked sections (VISUAL, CONCEPT, MEMBERS, ALBUMS, EVENTS, BON VOYAGE),
behind a boot loading gate. There are no other routes — see `project-scope.md` §5 for what is out of scope.

---

## The one rule that matters most

> **Never put a colour value in a `.tsx` file.**

All colour, spacing-chrome, typography, and motion values are CSS tokens in
**`src/styles/`**. Components use Tailwind utilities generated from those tokens
(`bg-page`, `text-ink`, `border-line`, `font-title`, `animate-glitch`, …).

This project was refactored *out of* ~120 inline `style={{}}` props driven by two 33-key
JavaScript colour objects. Do not reintroduce that pattern. If you need a new colour, add a
token to `styles/tokens/light.css` **and** `styles/tokens/dark.css`, register it in
`styles/tokens/registry.css`, and use the generated utility.

`grep -rn "#[0-9a-fA-F]\{3,6\}" src/` should match **only `src/styles/tokens/`**.

**And the second half of that rule is newer: a FEATURE file declares no colour either.**
`--shadow-theme-over` is the only token declared in both the light `:root` and
`[data-theme='dark']`, and those two selectors **tie** on specificity (0,1,0) — source
order is the only thing that breaks it. `tokens/dark.css` loads after `tokens/light.css`,
so the dark value wins; move that light declaration into a feature file loading later and
light mode's white halo would win in dark mode. So the reel's inks live in
`tokens/light.css` under a "Copy over a photograph" banner, next to the note that says
why, rather than beside the reel geometry they belong to by subject.

**The submarine flies.** It is rendered from `App.tsx`, not from a section: a
document-positioned layer whose transform and z-index are written from the render loop.
Scroll carries it along a cubic Bezier — out to the left until half the hull hangs off the
edge of the viewport, then back and down onto `ConceptSection`'s MixxDiagram, shrinking as it
goes. It is visible the whole way and never fades. Every endpoint is measured from an empty
marker element (`flight/anchors.ts`) — never hard-coded, and never `position: fixed`, which
would make the docked sub swim against the diagram on every scroll. All the tuning knobs live
in `flight/path.ts`, which is pure and has no DOM in it.

**There are three legs, not one, and only the first two are scroll-linked.** `flightPose`'s
body was extracted into a shared `cubicPose(seg, t)`; three callers build a segment from it.

| Leg | From → To | Driven by |
|---|---|---|
| 1 | hero → CONCEPT dock | `flightProgress` — `scrollY / endY` |
| 2 | off-screen left → BON VOYAGE pad | `voyageProgress` — one viewport of scroll |
| 3 | the pad → off the top-right | **real time**, latched by section 06's GO button |

**Leg 2 does NOT start where leg 1 ends, and that is the load-bearing decision.** A
continuous path from the concept dock would cross MEMBERS, the pinned ALBUMS and the
six-viewport EVENTS reel — where EVENTS' opaque `z-10` would swallow it for most of the trip.
So the sub stays docked at CONCEPT, and leg 2 begins fresh off the left edge of the screen.

**Which means there is one discontinuity in the flight, and the whole thing rests on it being
invisible.** At the scroll where `voyageProgress` leaves 0, the concept dock is several
viewports above the top of the screen and leg 2's entry point is off the left edge, so
neither is on screen to be seen jumping. Two things protect that, and both are deliberate:
the entry x is `cx - (innerW + hostSize)`, which is *provably* off-screen for any pad
position rather than merely off-screen for a centred one; and the pad is thousands of pixels
below the diagram. **Re-check this first if either marker ever moves** — measured by sweeping
±300px either side of the handover at 1440x900 and 390x844 and asserting the layer's rect
never intersects the viewport.

**Everything is a pure function of scroll progress** — no accumulators anywhere. That is
what makes scrubbing back up the page retrace the flight exactly, and it is worth
protecting: the first version accumulated the heading and drifted.

**Two things run on a clock instead, and both are deliberate.** The first is the touchdown
spring: the landing flare is scroll-linked like everything else, but the compression that
follows runs on real time from a latch, because a spring that only springs as fast as you
scroll is not a spring. It re-arms below `RE_ARM_P`, so landing again replays it. The second
is leg 3, for exactly the same reason — a departure that only departs as fast as you scroll
is not a departure. Legs 1 and 2 stay pure, so scrubbing still retraces them exactly:
measured at **0.0px drift** across four sample points after a full round trip, at both widths.

**The departure is latched from a DOM attribute, not from React.** `SubmarineCanvas` owns a
WebGL context and must never re-render — which is why `App.tsx` keeps it outside `MainGate`
and why the boot reveal reaches it through a `MutationObserver` rather than through
`useLoadingStatus()`. Section 06's GO button raises `data-voyage-depart` on `<html>` and a
second observer watches for it. That observer calls `play()` rather than `markDirty()`:
nothing has moved that needs re-measuring, but the loop is very likely parked — the sub is
berthed and the page has been still — and a departure that waits for the next scroll to begin
is not one either.

**The transform guard is `lastTransform`, not `lastProgress`, and it had to change.** With
one leg, progress and position were interchangeable; with three they are not — two legs can
report the same progress for different points, and the departure's first frame reports
exactly the value leg 2 finished on, so a progress-keyed guard would skip that write. It
compares the string it is about to set instead.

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

**There are exactly TWO exceptions, and they are the same exception**: a canvas cannot
consume a CSS custom property, so somewhere the values have to cross into JS.

`components/three/SubmarineCanvas.tsx` reads the `--model-*` tokens with `getComputedStyle`,
because a WebGL light cannot take a `var()`. It is the only component that subscribes to
`useTheme()` and the only one a theme switch re-renders.

`game/palette.ts` reads the `--game-*` tokens the same way, for the catch-game's stage and the
colours its falling icons are rasterised in —
and it reads them **once per game rather than per frame**, because none of those tokens has a
dark twin (see `styles/tokens/game.css`), so a theme switch cannot invalidate the read. That
difference is the whole reason one of these must re-read on a theme change and the other must
not.

In both cases the hex values still live only under `styles/tokens/`, so the grep invariant
holds — keep it that way. A third of these wants a hard look first: the rule is that the
values live in CSS, not that JS may fetch them whenever it is convenient.

---

## Design system essentials

Two layers, split across `src/styles/tokens/`:

```css
:root                { --surface-page: #f4f6ff; }   /* Layer 1: raw, light  */
[data-theme='dark']  { --surface-page: #050a14; }   /* Layer 1: raw, dark   */

@theme inline {                                      /* Layer 2: registration */
  --color-page: var(--surface-page);                 /* -> bg-page, text-page */
}
```

### `--tracking-copy` is the body's, and it is applied by hand

`tracking-copy` is **0.06em** — a whisper, against the HUD captions' `--tracking-label` (0.15em)
and the titles' own tracking, which is what body text set at 0 read tight between. (This file
said 0.02em for a long time; `styles/tokens/registry.css` has always been the authority, and it
says 0.05.)

**It now covers every `--font-body` text on the site bar two, and that is a reversal.** It used
to sit on six prose call sites only, with CONCEPT's stat values, the boot log and `SysLogPanel`
held out as measured boxes and machine output. That exclusion list was dropped on request, so
the thirteen `font-body` sites that carried no tracking or a hand-written `0.05em` now carry the
token: CONCEPT's panels and stat values, the member bio, dossier values, role line, card index
chip and Korean name, EVENTS' body and statement, the album track titles and track numbers, and
the boot log's lines, cursor and awaiting message. The other ~16 `font-body` sites were never in
question — they already run at 0.15em or wider.

**The two still out are the `MemberModal` and `AlbumPopover` close buttons**, and the reason is
arithmetic rather than taste. `letter-spacing` is applied after *every* character including the
last, so a lone glyph in a centred box is pushed half a step off centre — the same bug
`SocialRail`'s wordmark documents and cancels with `-me-(--tracking-wordmark)`. A single ✕ has
nothing to cancel it against.

**It is applied per call site rather than as a base rule, and that is containment, not style.**
`body` sets `--font-body`, so a `letter-spacing` beside it would be inherited by the Pixelify,
Neco and Array display faces too — and several headings carry no tracking of their own
(CONCEPT's `N`, the marquee band), so they would move silently. Opting in per site cannot reach
them, and it stays greppable.

Keep the value small — it is inherited by Han and Hangul as well as Latin, and CJK set loose
reads as broken spacing rather than as generous type. The tightest fit it now touches is the
boot terminal: `SysLogPanel` is `w-full max-w-2xl` and its longest line is 41 characters at
`text-xs`, so 0.05em costs it ~24px. Re-check that at 375px before raising the token.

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

`MemberModal` and `AlbumPopover` open on a local keyframe — `riseIn` in
`styles/keyframes.css`, its two knobs in `styles/motion.css` — that fades in over
`--rise-dist` (1.5rem). It is deliberately **not** animate.css's `fadeInUp`,
which translates `100%` of the element's *own* height — on a panel capped at `max-h-[80vh]`
that is a launch from the bottom of the screen rather than an entrance. Don't "simplify" it
back to the library class.

The `both` fill mode in the registration is load-bearing for the same reason `<Reveal>` drops
`opacity-0` itself: `prefers-reduced-motion` cuts every animation to 0.01ms, so the panel has to
land on the keyframe's `to` state rather than be faded up by it.

Duration is its own token, `--rise-duration` (0.28s), **not** the `--animate-duration` the scroll
reveals share. 0.7s is right for a reveal that starts below the fold and has a scroll-length to
play out in; a dialog opens on a click, in place, under the cursor, and at 0.7s that reads as lag
between the click and the panel. Both knobs — distance and duration — sit in the same `:root`
block as the Animate.css ones, so no motion number lands in a `.tsx`.

**`menuIn` is its sibling and the SIGN is the difference.** The nav's language drop menu opens
on `animate-menu-in` — the same shape, the same load-bearing `both` fill mode, its own
`--menu-dist` / `--menu-duration` pair — but it starts *above* its resting place and falls into
it, because it hangs off the bottom edge of its own trigger. Reusing `riseIn` there would start
a 60px panel 24px *below* where it lands and read as a bounce; `--menu-dist` is 0.4rem for the
same reason. There is no exit to match it: the panel unmounts on close, the call `<Reveal>`
makes and for the same reason.

**The member modal has two widths and two heights, and only the phone numbers are derived.**
342px is exactly what `MembersSection`'s `p-6` wrapper leaves on a 390px phone (390 − 48) —
re-derive it if that padding moves. `sm:max-w-md` puts a tablet and a desktop back at 448px.
Every screen briefly got the phone's proportion instead, on the argument that a desktop dialog a
third wider read as a different component; that was **reversed** once the profile copy grew, because
342px of text in the middle of a 1440px screen is a column, not a dialog. 448 + the wrapper's
48px still clears the 640px `sm:` breakpoint, so the wide value can never be the one that overflows.

**The height is `max-h-[64svh] sm:max-h-[80vh]`, and the UNIT is the point on the narrow half.**
`vh` on a mobile browser measures the viewport with the URL bar retracted, so an 80vh panel is
taller than the screen actually is while the bar is showing — the same call the events stack's
`top: min(0px, calc(100svh - var(--slide-h)))` makes. The wide step keeps `vh`: there is no
retracting chrome to allow for. The phone value was 70svh and came down a step when the dossier
stopped scrolling (below) — the panel no longer has to be as tall as its longest profile.

**The BIO is the scroller, and nothing else in the panel is.** The header, the dossier and the
`PROFILE` caption are all pinned `shrink-0`; only the paragraph under them moves. They used to
scroll with it, which meant a long profile — English, mostly — carried the member's identity off
the top of the panel. It is also what makes `track-fade` honest: the mask now sits over prose
only, so its soft edge always reads as "more of this paragraph" rather than fading out a `<dl>`
row mid-value.

**The identity block was rebalanced, and the dossier is what shrank.** It was three labelled rows
— `REAL NAME` / `POSITION` / `BORN` — under a header carrying the stage name, the Korean name with
the flags, and a `MEMBER UNIT` corner stamp. Now the header holds the stage name, the Korean name
and the flags on ONE line with the real name on a second, the stamp is gone from both this band
and the catch-game's, and the dossier is two unlabelled values: the role and the birthday, one
line, the date `text-right` so they sit against the block's outer edges. All three values went
`text-xs` → `text-sm`.

**Lily's real name is why the layout is shaped this way, and it WRAPS.** Hers is
`Lily Jin Park Morrow｜박진｜朴珍` — **thirty** characters against about seven for everyone else
(`오해원｜吳海嫄`) — and it wants ~263px against the **205px** this column offers at 390x844. So
it sets on two lines for her and one for the other five. That 4x spread is also why it was
`col-span-2` in the dossier and why the flags moved up to join the Korean name.

**The break is FORCED, and that is the correction to an earlier note here that said it needed
no help.** `｜` is U+FF5C, which is *not* a line-break opportunity in UAX #14 — so left to the
browser the line splits between Hangul syllables or between the Hangul and the Hanja, cutting a
name in half, and which of those you get depends on whether the webfont has finished loading.
That is why one measurement looked clean and a real phone did not. `RealName` in
`MemberModal.tsx` keeps everything after the FIRST separator in one `nowrap` unit, so
`박진｜朴珍` stays whole and lands on row 2 together. The romanised head keeps its spaces, so a
head too long for the column still wraps at a space rather than overflowing — and splitting at
every separator instead of the first would let `박진｜` and `朴珍` come apart, which is the same
bug one separator along.

**A full-width row of its own was tried and rolled back**, and that is worth knowing before
trying it again. It did fit her name on one line (340px against 205), but out of the column it
starts at the panel's padding instead of under the stage name, which misaligns the line on all
six cards to solve a problem one member has.

Row 1 is `flex-wrap` for the mirror reason: at 390px that column has ~194px and
`Sullyoon` + `설윤` + one flag measures ~181px, which fits with no margin worth trusting — so the
flags dropping to a second line is the chosen failure. The text column is `min-w-0`, or a long
name's `min-width: auto` floor would push the ✕ off the panel instead of wrapping.

**The dossier's labels are `sr-only`, NOT deleted, and it is still a `<dl>`.** Dropping the
captions was the request; dropping them for a screen reader too would leave a bare role and a bare
date with nothing saying what they are. Keeping the list semantics also keeps
`e2e/member-game.spec.ts` honest — it probes `dialog >> dl` to prove the profile left when the
game takes over, and against markup with no `<dl>` in it that assertion passes **vacuously**, the
trap `bootReady` documents from the other side.

**That pane carries `AlbumPopover`'s chevron cue.** One `useScrollHint` keyed on the member — a
language switch swaps the whole bio with no scroll event to re-measure from — and the row is
gated on `overflows` rather than `showHint`, so reaching the bottom does not collapse it and jump
the panel shorter under the cursor. The chevron is `text-ink-label` rather than the member's
accent, for the reason the `<h3>` above it already gives.

### `wire-corners`

The signature corner brackets. Eight background gradients on **one** `::before` — not four
`<div>`s. Tune with `--wire-color`, `--wire-size`, `--wire-weight`. Use via `<WireBox>`.

---

## Layout

```
src/
  App.tsx          ThemeProvider + Shell (page state, nav, main, footer)
  index.css        the barrel — @import lines and comments only. THE ORDER IS
                   LOAD-BEARING; the header comment says which three pairs and why
  styles/          ★ the entire design system
    variants.css     the two @custom-variants (dark, loaded)
    motion.css       cross-cutting motion knobs (animate.css's, --rise-*, --menu-*)
    tokens/          brand.css · light.css · dark.css (Layer 1 raw values),
                     game.css (the catch-game's palette — the one token file with
                     no dark twin, deliberately; its header says why),
                     chrome.css (nav/sectionbar/gotop geometry),
                     registry.css (Layer 2 — the one @theme inline block)
    keyframes.css    every @keyframes on the site
    base.css         reset, html/body, hidden scrollbars, the global reduced-motion cut
    utilities.css    grid-bg, wire-corners, marquee, rail-ticks, section-anchor, …
    features/        albums.css · members.css · events.css · voyage.css — each owns
                     its own geometry tokens AND the rules that consume them
  types.ts         shared types
  theme/           ThemeProvider.tsx, accent.ts (accentVar + slideTone)
  data/            ★ all copy — site.ts, members.ts, albums.ts, events.ts, voyage.ts,
                   social.ts, ui.ts (chrome + component labels)
  hooks/           useReveal.ts (scroll reveal), useCarousel.ts (album ring rotation),
                   useActiveSection.ts (scroll spy + jump), useHideOnScroll.ts,
                   useScrollToCentre.ts (centre a card before its panel opens),
                   useReel.ts (scroll -> the events reel's transform),
                   useTypewriter.ts (word-by-word reveal clock),
                   viewport.ts (chromeHeight / prefersReducedMotion — not hooks)
  i18n/            LangProvider.tsx (language context, mirrors ThemeProvider),
                   resolve.ts (localize + useT + LANG_LABELS), segment.ts (the one
                   definition of a word - see Multilingual)
  flight/          path.ts (pure choreography maths) + anchors.ts (the two marker ids)
  events/         reel.ts (the dwell staircase — pure, no DOM, path.ts's sibling)
  game/            catch.ts (the catch-game's rules — pure, no DOM, reel.ts's sibling),
                   icons.ts (Iconify glyph -> canvas raster, + the colour table),
                   palette.ts (the one read of the --game-* tokens)
  components/ui/   WireBox, GridLabel, SectionHeader, ScanLine, Dot, Reveal,
                   ScrambleText, ScrambleWords
  components/members/ MemberModal, MemberPops, MemberGame (the p5 catch-game)
  components/albums/  AlbumCarousel, AlbumCard, AlbumPopover (the 3D ring)
  components/events/ EventsStrip, EventsSlide, EventsTitle, PhotoPlate (the pinned reel)
    slides/           Cover, Split, Duo, Statement, Layers + SlideCopyBlock
  components/three/   SubmarineCanvas (WebGL sub — rendered from App, not a section)
  components/layout/  Nav, SectionBar, Footer, ThemeToggle
  sections/        AnimationSection, ConceptSection, MembersSection, AlbumsSection,
                   EventsSection, VoyageSection
  pages/           HomePage
public/
  img/             albums/ · avatars/ · events/ · members-detail-btn/ ·
                   game-charaters/ (sic — the folder really is missing the `c`)
                   — all resolved through BASE_URL, never a leading slash
    events/narrow/   the SAME eight photographs, sized for a phone. Same
                     filenames, so one URL helper reaches both; see
                     eventsPhotoNarrowUrl and NARROW_MEDIA in PhotoPlate
  models/          mechanical-submarine.glb — 3D assets live here, not in src/
                   — packed with `gltfpack -cc`, so loading it REQUIRES
                     three's MeshoptDecoder; see Deliberately absent
  video/           slide-4-video.mp4 — 1920x1080 H.264
    video/narrow/    the 1280x720 twin, same filename. Picked in JS, not by
                     markup: `media` on a <source> is ignored inside <video>
```

Layering: `pages → sections → components → {data, theme, i18n, hooks, types}`. Never upward.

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
  are resolved by CSS source order, *not* prop order. Expose a prop instead — this has now bitten
  us three times. `Dot` was the first. The second was `PhotoPlate`, which hardcoded `relative` while
  the cover slide passed `absolute inset-0 size-full` through `className`: Tailwind emits
  position utilities in the order `static, fixed, absolute, relative, sticky`, so `.relative`
  came last and won, the plate stayed in flow at full height, and the slide's copy was pushed a
  whole screen below the fold. It looked exactly like text that had failed to render. The plate
  takes a `fill` prop now.

  **The third was a SELECTOR rather than a Tailwind utility, and it shipped.**
  `styles/features/members.css` had `.game-stage canvas { width: 100%; height: 100% }` to
  size p5's canvas — a descendant selector, specificity (0,1,1). The catch-game's pre-game
  legend renders *inside* that stage, and its chips were `<canvas>` elements carrying
  `.game-chip` at (0,1,0). The stage's rule matched them too and won, stretching every chip to
  fill the overlay: thirteen enormous icons on top of the countdown, which read as a layout
  bug and was a selector bug. It is `.game-stage > canvas` now — the child combinator says
  what the rule always meant, *p5's canvas*, and it stays even though the chips are `<Icon>`
  SVGs now and would no longer match. The lesson generalises past Tailwind: a descendant
  selector on a container is a claim about everything that will ever be put inside it.
- **The dev server.** `npm run dev` starts Vite on `$PORT` (default 8443). Check whether one
  is already running before starting another — the port is `strictPort`.
- **Production is served from a subpath on one host and the root on the other.** GitHub
  Pages hosts this at `/mixxtopia-front/`, so a hard-coded leading-slash asset path resolves
  against the domain root and 404s. Build `public/` URLs from `import.meta.env.BASE_URL` (see
  `MODEL_URL` in `SubmarineCanvas.tsx`). `vite.config.ts` derives `base` from
  `GITHUB_REPOSITORY`, so this only bites in production — a local build looks fine.

  **Vercel is the second host and serves from `/`.** Its builders never set
  `GITHUB_REPOSITORY`, so Git integration gets `base: '/'` for free — which is exactly why it
  was chosen over a workflow driving the Vercel CLI, where Actions *does* set that variable
  and every asset would 404 on a green build. The `process.env.VERCEL` guard in
  `vite.config.ts` closes that door permanently; do not simplify it away, and do not add a
  Vercel deploy to `.github/workflows/` without reading `deploy-vercel`'s note on it.
  Verified: plain build → `/`, `GITHUB_REPOSITORY` → `/mixxtopia-front/`, both set → `/`.

  Deploy via the `deploy-pages` and `deploy-vercel` skills. Both verify the served HTML
  rather than trusting a green check, and they look for **opposite** things in it: Pages
  wants `/mixxtopia-front/assets/`, Vercel wants a bare `/assets/`.
- **There are no routes, but there is navigation.** One page, no router, no URLs, no deep
  links — adding a second page is a real decision, not a drive-by change. What the top
  chrome *does* have is two fixed bars: `Nav` (wordmark scroll-to-top, a blinking LIVE
  status dot, theme toggle) at `z-50`, and `SectionBar` beneath it at `z-40`, six tabs that
  scroll-spy and jump between the sections. See the section-bar notes below. A third fixed
  control joins them at the bottom of the page — the go-to-top chip, also `z-50`; see
  **Back to top**.
- **Chrome hides behind the boot gate.** Nav, section bar and footer are all `opacity-0`
  until `loaded:` flips (see `styles/variants.css`'s `@custom-variant loaded`). Nav also carries
  `invisible`, to stay out of the tab order while the loading screen is up; the section bar
  does not need it, because it renders inside `<main inert>` while the gate is down.
- **Scrollbars are hidden globally** (`scrollbar-width: none`) — a deliberate design choice
  with an accessibility cost. Keyboard focus rings were added to partly offset it.

---

## The decoded-image budget

**A picture in `public/img/` costs `width x height x 4` bytes of memory the moment it is
decoded, however small the file is and however small it is drawn.** That is the number this
section is about, and it is invisible everywhere you would normally look: not in the bundle
report, not in a Lighthouse score, not in `du`. Re-encoding to WebP or AVIF does not move it
at all — only the pixel dimensions do.

**It got the tab killed.** The site was reloading itself at random on iPhone Safari, on all
three hosts. Nothing in this codebase reloads the page — there is no `location.reload`, no
meta refresh, no service worker, no router, no `beforeunload` — so the reload was iOS Safari
terminating the WebContent process under memory pressure and quietly re-loading the tab when
the reader next touched it, which is exactly that symptom: random, silent, no error, no
pattern. `public/img/` was shipping **218 MB** of decoded bitmaps to earn it, on top of a live
WebGL context, a 5.6 MB / 323k-triangle model and an 18.9 MB 1080p video. The model is
0.72 MB now and the video is 6.5 MB on a phone; both are below.

The images were sized for nothing in particular. A **512x512 flag** drawn at `size-5` (20px).
Six **1920x1920 game sprites** drawn at about 100. **2048px event photographs**, one of them
behind a 55–70% veil. **1000px avatars** in a 250px card. They are now sized off where they
are actually drawn — long edge ≈ 2x the largest CSS size the image ever renders at — which
took the library to **67 MB**. A walked page then went to **44.8 MB**, and to **26.4 MB** on a
phone once `PhotoPlate` started serving the narrow variants below.

**Those two numbers are measured, and this file used to carry a third that was not.** It said
55.6 MB for a long time — about 11 MB above what the page actually loaded, even before the
narrow variants existed — and `e2e/image-budget.spec.ts` repeated it in a comment while its
budget was set from it. A stale baseline is worse than none: it makes the headroom look
tighter than it is, so the guard reads as nearly-failing when it is nowhere near. Both budgets
are now taken from the spec's own `decoded` annotation, which it prints on every run, and they
are **per project** — 52 MB desktop, 32 MB phone — because the two viewports genuinely load
different bytes now. Re-measure rather than nudge them.

Two files are deliberately left alone, and it is worth knowing why before "finishing" the
pass: `img/albums/*` is already 316–320px against a 180px card, and `img/pixel-img/dophin.png`
is `image-rendering: pixelated` art and is 1.2 MB decoded **once**, because ten `<img>` share
the one URL.

**`members-detail-btn` used to be listed here as a third, and the reason it was is the most
useful thing in this section.** The claim was "39 of the 42 were already under 472px" — and
472 is a LONG EDGE, while `styles/features/members.css` draws every cut-out at
`height: calc(--pop-size * --pop-scale)` with `width: auto`. **Width never binds anything.** So
that exemption, and `memberPopUrl`'s own "~360px on the long edge" note, were both measured
across the one axis the layout ignores.

**A rule stated against the wrong axis is not a loose rule, it is an unfollowable one**, and
the set drifted accordingly: source height against drawn height ran from **1.74x to 4.04x**
across the 42, with the widest file in the whole folder (472x347) comfortably inside the
"rule" and three tall ones well outside it. Nobody was being careless — the number they were
given could not be applied. The same note also carried a hand-written "jiwoo's `3.png` is
452px" that had been false since an earlier resize.

They are now **2.5x the drawn HEIGHT** — `round(89.6 * 2.5 * popScale)`, so 224px unless the
photograph has an override (the shipped files are still the 280 / 377 / 207 exported when
`--pop-size` was 7rem, so the set currently runs ~3.1x — oversharp, not soft; a re-export is
worth about a third of its decoded memory) — and **WebP**: 16.94 MB decoded became 11.98, the
worst member's seven-at-once peak went 3.92 -> 2.27 MB, and the folder went 4.99 MB -> 0.31 on disk. 2.5x
rather than the 3x that note asked for, because 3x is DPR-3 sharp and would put decorative
cut-outs on a finer budget than the full-screen event photographs, which serve their phone
variant at about 2.05x. Decoration should not out-resolve the content it decorates.

**The WebP half moved no memory at all and was never expected to** — a decoded bitmap is
`width * height * 4` bytes whatever the container, which is this whole section's first
sentence. It is a download saving, and it matters here only because `MemberPops` waits on
`decode()` before it will animate, so a heavy file is a photo that answers the tap late. The
game sprites and `dophin.png` stay PNG: the first are near-white figures where the alpha *is*
the asset, the second is pixel art that has to stay lossless.

**The dolphin's exemption was argued from a wrong measurement, and the number is worth
knowing before anyone re-opens it.** This paragraph used to say its block grid "divides
cleanly by nothing useful". Measured off the file rather than estimated — every common run
length in the image is a multiple of 20 — it is **540x579 on a 20px grid, 27 blocks across**,
so halving it to 270 would land every block boundary on a pixel boundary at 10px, exactly the
property that made the game sprites safe to quarter. It is left alone anyway: 1.19 MB decoded
once is not worth a re-export, and 540 is only ~2.4x the ~224px the largest `--voyage-size`
draws. But the reason is now "not worth it", not "cannot be done cleanly".

**`e2e/image-budget.spec.ts` is what stops it coming back**, and it is in Playwright rather
than in `lint:*` because it needs a real layout — which images are mounted depends on the
viewport, on `loading="lazy"` and on the reel's arrangement. It walks the page a screen at a
time (a single jump to the bottom would skip past most of the lazy images and pass by measuring
nothing), then asserts a total and a per-image cap. The per-image cap is the more useful half:
a total creeps up honestly as a site grows, but one image over 8 MB decoded is always a file
dropped in at camera resolution — and it names the offender, the way `lint:palette` does.

**Its `document.images` sweep has a blind spot, and there are now two tests patching it.** That
list only holds `<img>` ELEMENTS, so anything decoded through a bare `new Image()` or by a
library is simply not in it — which is exactly how the game sprite stayed at 1920x1920 and
14.1 MB while every other file was being resized. The sprite has its own check; so does
`MemberPops`' warm loop, which fires seven cut-outs through `new Image()` a beat after the
dialog opens and shows up nowhere else. **The pop check takes its file list off the NETWORK
rather than copying `popsDir` out of `data/members.ts`** — a copied table keeps passing after
someone adds an eighth photograph, and what the page actually fetches is the more honest
question anyway. If anything else on this site ever decodes an image without mounting it, it
needs a third.

**The pop check asserts HEIGHT, not the long edge, and it briefly did the opposite.** Width is
`auto` on these, so a long-edge cap is the unfollowable rule described above wearing a test's
clothes — it would have called the folder's widest file an offender and waved three tall ones
through. It caps height at 378, which is the rule at the largest `popScale` in the data rather
than the per-file rule itself, because the spec takes its list off the network and so cannot
know any one file's override. The per-file rule stays in `memberPopUrl`.

Note the per-member total beside it is the weaker of the two assertions: the spec opens
**Lily**, whose set is the lightest at 1.78 MB, so it passes with more margin than its budget
suggests. The height cap is what every file has to satisfy whichever modal is opened.

**It sums over distinct SOURCES, not over elements**, and that is not a detail. `PhotoPlate`
mounts each photograph twice when it carries a backdrop — a blurred ground and the picture over
it, same URL — and the browser decodes that source once and shares it. Counting elements
charges the cover slide 13 MB for the 6.5 MB it holds, and a budget that over-reports is a
budget somebody eventually raises to shut it up.

**Where the bulk was, and the lever that has now been pulled.** The event photographs were the
largest remaining term by a distance — 34.2 MB decoded, about three quarters of the walked
page — because a single source file cannot serve both a 390px phone and a 1440px retina laptop.
`PhotoPlate` now serves `img/events/narrow/` below `NARROW_MEDIA`, which takes that set to
**15.8 MB on a phone** and the transfer from 1.79 MB to 0.82. It is still the only one of the
six `<img>` call sites that needs it.

**It is `<picture>` with a `media` source, NOT `srcset`/`sizes`, and that is the whole reason
it works.** This file used to name `srcset` as the next move, and `srcset` would have saved
nothing on the device the change is for: `w` descriptors are multiplied by the DEVICE PIXEL
RATIO, so a DPR-3 iPhone at 100vw computes 390 x 3 = 1170 and picks the 1600px candidate. The
memory only comes back if the phone is *prevented* from asking for more, and a `<picture>`
whose narrow `<source>` carries a single candidate with no descriptor is the only construction
that overrules the ratio.

**Which means the saving is paid for in sharpness, and the amount was chosen rather than
stumbled into.** At 390 the cover slide renders 800px across 390 CSS px — an effective DPR of
2.05 against the 3 the panel could show; at 430 it is 1.86. That is the trade, it applies to
photographs that are a whole screen, and it should be looked at before it is tuned further.

**The narrow files are not all one width, and the app does not know that.** The directory means
"the phone's copy"; each file was sized from how wide that photograph is actually drawn below
the breakpoint. Full-bleed frames are 800px; the layers slide's three plates are **560**,
because `styles/features/events.css` gives them `width: 62%` — 242 CSS px at 390 — and 800
there is three times what they can show. Sizing them per use rather than blanket-800 is worth
5.4 MB of the 18.4, and it is a build step recorded in `eventsPhotoNarrowUrl`'s comment rather
than a field on every photograph, because it is a fact about the LAYOUT and would go stale in
the data the day a slide's composition changed.

**`NARROW_MEDIA` is `30rem`, and it deliberately DISAGREES with `STATIC_REEL_QUERY`'s 48rem.**
That is `PHONE_QUERY`'s argument with the numbers finally pulling apart instead of coinciding:
48rem means "the reel is stacked", and it reaches to 767px, where a full-bleed frame is 767 CSS
px wide and an 800px file is barely 1x — visibly soft in a narrow desktop window. 30rem means
"a phone", and every phone in portrait (390, 393, 414, 430) is inside it. Three queries, three
meanings, three constants.

**Wrapping the images in `<picture>` broke a selector, and the breakage was silent.**
`styles/features/events.css` scoped the narrow `object-fit: contain` with
`.plate-backdrop ~ .plate-photo`; the two images now sit in separate `<picture>` elements and
are no longer siblings, so the rule matched nothing. It is `.plate-grounded .plate-photo` now —
a class on the plate root, set from the same `backdrop` prop that renders the ground, so the
scoping means exactly what it always meant. `.plate-picture { display: contents }` goes with
it: a `<picture>` is `display: inline`, and an inline box whose only child is absolutely
positioned still contributes a line box to any plate whose height comes from its content.

**The renderer gives back what it can, but it was never the main term.** `SubmarineCanvas`
drops `antialias` and caps DPR at 1.5 below `PHONE_QUERY`, and asks for `low-power`. That query
is deliberately **not** `hooks/viewport.ts`'s `STATIC_REEL_QUERY`, which carries the same string
today: that one means "the EVENTS reel is stacked rather than pinned" and is quoted in
`styles/features/events.css` as well, while this one means "the device is likely
memory-constrained". Two unrelated decisions that agree on a number are not one decision. It is
read ONCE, at renderer creation, because the renderer is built once and never rebuilt.

**And the canvas now survives losing its context**, which is a separate bug the same pressure
causes. three's own `WebGLRenderer` already listens for the pair — it `preventDefault()`s the
loss, which is what makes a restore possible at all, and re-initialises its GL state on restore
— but it knows nothing about *our* render loop. While the context is lost `renderer.render()`
is a no-op, so a loop left running consumes `needsRender` against a canvas that cannot draw, and
then nothing sets it again: the restored context renders nothing until the reader happens to
scroll, and the submarine simply stays blank. So the loop parks on loss and asks for a frame
explicitly on restore. `requestRender` and not `markDirty` — a restore changes no layout, so
there is nothing to re-measure and everything to redraw.

## Format: WebP, and the two things that stayed behind

`public/img` is WebP, apart from one file. It went **4.3 MB → 1.83 MB** on disk.

**This moved ZERO decoded memory, and the distinction is the whole point of the section
above.** A decoded bitmap costs `width x height x 4` whatever the container, so re-encoding
changes the download and nothing else — the budgets in `e2e/image-budget.spec.ts` are
unchanged at 44.8 MB desktop / 26.4 MB phone, and they were re-run afterwards to prove it.
Do not credit this change for any of the headroom there; the resizing earned all of it. What
it buys is first paint, and on the pop cut-outs specifically it buys the decode `MemberPops`
waits on before it will animate.

**`img/pixel-img/dophin.png` stays PNG, and it is the counter-example worth keeping.** It is
**656 bytes** as a 2-bit indexed PNG and **2,770 as WebP — four times larger**. Four-colour
pixel art is exactly what indexed PNG is for, and "convert everything to WebP" would have
made this file worse while looking like progress. Measure before converting; the answer is
not always the modern format.

**The catch-game sprites are LOSSLESS WebP, and that is not caution — it is required twice
over.** They are bead-style pixel art with hard block edges, and lossy compression softens
those edges *in the file*, where `MemberGame`'s `noSmooth()` cannot undo it — the same
hazard `image-rendering: pixelated` exists for on the dolphin. And `MemberGame` blits the
sub-rect `(0, 0, 480, 475)` to leave the "Made with MakeBead" watermark behind: the
watermark's only ink is in rows **476-478**, rows 464-474 are fully transparent, and rows
**464-479 are a single 16x16 macroblock** under lossy WebP. Lossless removes the question
instead of reasoning about whether the bleed would be visible. Verified: all six decode
**bit-exact** against the PNGs they replaced, and rows 464-474 hold zero opaque pixels.

The flags are lossless too, for the cheaper version of the same reason — flat graphics with
hard edges, and at 2 KB each there is nothing to gain from lossy. Everything else (events,
albums, avatars, the pop cut-outs) is `-q 82`, because photographs are what lossy is for.

## The two assets that are not images

Bitmaps were the biggest term but never the only one. The other two are the model and the
video, and both were single files serving every device.

**The GLB is packed with `gltfpack -cc`, and the packing is LOSSLESS in geometry.** It went
**5.60 MB → 0.72 MB** on the wire and **5.55 MB → 2.78 MB** in GPU buffers, with
`323,230` triangles and `161,745` vertices before and after — verified by parsing both files,
not inferred from the tool's summary. The saving comes from format rather than from detail:
`KHR_mesh_quantization` stores positions as `u16` instead of `f32` and indices as `u16`
instead of `u32`, which is where the halved buffer comes from, and `EXT_meshopt_compression`
does the rest on the wire. At `TARGET_SIZE = 2` and ~350 CSS px on screen, 16-bit precision
across the bounding box is far below a pixel.

**Simplification was measured and deliberately NOT taken.** `-si 0.5` gives 0.43 MB and
1.39 MB of buffers, but it halves the triangles — a visible change to the hero asset, on a
model with no `NORMAL` attribute, so `GLTFLoader` flat-shades it and every facet edge is a
shading edge. That is a judgment call that wants a human eye on the result, and the
compression above already collects most of the benefit without one. The numbers are in the
plan file if it is ever revisited.

**It costs one more import, and that import is not optional** — see the `three` entry under
**Deliberately absent**. Drop `setMeshoptDecoder` and the model fails to load outright.

**The video has a phone encode, and it had to be chosen in JS.** `public/video/narrow/` holds
a 1280x720 / 3.1 Mbps / **6.2 MB** twin of the 1920x1080 / 8.9 Mbps / 18.1 MB original, for a
picture drawn about 390 CSS px wide, and it carries **no audio track** — the 1080p file still
has an AAC stream that has never once been audible, since `VideoPlate` is muted by
construction.

**`PhotoPlate` can express its choice in markup and `VideoPlate` cannot**, and that asymmetry
is worth stating because it looks like an inconsistency. `media` on a `<source>` is only
honoured when the parent is a `<picture>`; inside a `<video>` browsers ignore it outright. So
the clip is picked with `matchMedia` — **read once**, because changing a playing `<video>`'s
`src` tears down its buffer and restarts the download, so a window dragged across the
breakpoint mid-playback would restart the clip.

**There WAS a crash tell here, and it has been removed.** `src/diagnostics/crashTell.ts`, its
call in `main.tsx`, the `LAST VIEW ::` readout above `SITE.version` in `VoyageSection` and
`e2e/crash-tell.spec.ts` are all gone, along with the now-empty `src/diagnostics/`. It was
always marked temporary; it existed to turn the diagnosis above from an inference into an
observation, and the work it was watching is done.

**How it worked, in case the reloads ever come back and it has to be rebuilt.**
`sessionStorage` is scoped to the tab and survives a WebContent kill, so a beat written every
two seconds is still there on the next load. A normal reload, navigation or close runs
`pagehide` first and clears it; a process kill runs nothing at all — so **a beat still in
storage on load means the last view was killed**. Three details made it trustworthy rather
than merely suggestive, and all three are easy to leave out: a second marker that is never
cleared separates "first view in this tab" from "previous view exited cleanly" (without it a
first visit reports `clean`, which is not false but is not an observation either); `pageshow`
re-arms the beat, or a bfcache restore reads as a crash on the following load; and every
storage access is wrapped, because Safari throws on `sessionStorage` outright in Lockdown
Mode. It published `data-prev-end` on `<html>` beside the visible line, the way `data-eaten`
and `data-voyage-depart` do, so Playwright could assert it.

It is in the git history if it is wanted again. Do not re-add it speculatively — a diagnostic
nobody is currently reading is just a `setInterval` and a line of chrome on the page.

---

## Verification

```bash
npm run lint:tokens # no hex outside src/styles/tokens/ — must exit 0
npm run lint:palette # game/palette.ts's TOKENS all declared in tokens/game.css
npm run typecheck   # tsc --noEmit, covering src/, e2e/ and the configs — must be clean
npm test            # Vitest over the pure modules — must be green
npm run build       # typechecks, then builds — must succeed
npm run test:e2e    # Playwright, two viewports — must be green
```

**`lint:palette` exists because that pair failed silently once.** The catch-game's palette
crosses from CSS into JS *by name* — `game/palette.ts`'s `TOKENS` lists the custom properties
`readPalette()` will look up — and nothing type-checks a name against
`styles/tokens/game.css`. A name with no declaration behind it resolves to `MISSING`, which is
`transparent`, so the symptom is invisible ink rather than an error. Four stops went out of
the CSS while `TOKENS` still named them, and because three were read only by the win
fireworks and by the catcher's sprite-failure fallback, nothing looked wrong until a win
screen played with half its bursts missing. The check greps one list against the other and
names the offending token.

**`e2e/image-budget.spec.ts` is the one spec that is not about behaviour.** It measures decoded
bitmap memory, which nothing else on this list can see — see **The decoded-image budget** above
for what it is guarding and why a `grep` cannot do it.

**`e2e/webgl.spec.ts` is its companion for the OTHER pool.** The image budget guards system
memory; this one guards the GPU's, from both ends — the drawing buffer's ceiling on the way in,
and the recovery from a lost context on the way out. The second half is not a performance test
at all: a restore that never asks for a frame leaves a permanently blank canvas, which is a
correctness bug wearing a rendering bug's clothes.

`ci.yml` runs exactly these, cheapest first, on every pull request and every push to `main`;
**`deploy-pages.yml` runs on every push to `main`, not only on `workflow_dispatch`** — so a
merge to `main` publishes to the live site by itself. It repeats `lint:tokens`, `lint:palette`
and `npm test` before it builds, so neither a stray hex, a broken game palette nor a failing
unit test can reach the live site by either route. It does NOT repeat the e2e suite: that
needs a browser, and `ci.yml` has already run it on the same commit.

The suites do not replace looking at it. When touching theming, check **both themes** and a
reload with `localStorage` cleared — and remember the reel, the flight and the album ring are
felt rather than asserted.

---

## Testing

Vitest over the pure modules, Playwright over everything that needs a real scroll. Both are
`devDependencies`; the bundle is unchanged.

**Only five modules are unit-tested, and that is the whole list on purpose.** `flight/path.ts`,
`events/reel.ts`, `i18n/segment.ts`, `theme/accent.ts` and `game/catch.ts` are the site's only
DOM-free logic — plus `data/*` for locale completeness. `game/catch.ts` was written that way in
order to qualify: the catch-game's rules are the one part of it a jsdom test can hold honestly,
so they were kept out of the p5 sketch entirely. Everything else reaches for `document`, `matchMedia` or a
`ResizeObserver`, and a jsdom test of a scroll-linked layout asserts jsdom's zero-height boxes
rather than the site. Specs are colocated as `src/**/*.test.ts`.

**What the unit specs actually pin is relationships, not measurements.** Purity above all —
a forward sweep and a backward sweep must agree *exactly*, which is a tripwire for the day
someone reintroduces an accumulator. Then: leg 2's entry is off the left edge for **any** pad
position, swept across the viewport at both widths, so the flight's one discontinuity stays
invisible without anyone remembering to re-check it; the reel's plateau is flat to the bit;
`departurePose` scores no landing blends; `slideTone(undefined)` stays `undefined`; and
`巡演 EPISODE` keeps the space that CSS would otherwise strip. Constants are **imported**
(`DWELL_RATIO`, `LAUNCH_BLEND_END`, …) rather than copied out of this file — a spec that
writes `0.3` inline stops testing the code the day someone tunes it.

**Playwright runs two viewports, 1440x900 and 390x844, and that is not decoration.** The code
genuinely branches at `48rem`: above it the reel is a pinned filmstrip, below it `useReel` does
not run at all and the frames stack. Reel specs `test.skip` on the side that does not apply, and
the phone gets its own spec asserting the static fallback. Nine files: `boot`, `theme-lang`,
`flight`, `reel`, `voyage`, `gotop`, `member-game`, `image-budget`, `webgl`. (There was a
tenth, `crash-tell`; it went with the diagnostic it covered — see **The decoded-image
budget**.)

**`e2e/webgl.spec.ts` is the only spec that overrides the projects' device pixel ratio, and
that is what makes it a test rather than a tautology.** Both projects run at DPR 1, so
`Math.min(devicePixelRatio, MAX_PIXEL_RATIO_PHONE, …)` is satisfied by the *ratio* — an
assertion about the cap would pass against a renderer with no cap in it at all. It sets
`deviceScaleFactor: 3`, which is what an iPhone reports, and then reads the ceiling back off
the DOM as `canvas.width / canvas.clientWidth` rather than reaching for a renderer it cannot
see. It pins `devicePixelRatio === 3` first, because if the emulation ever stops taking, every
assertion after it passes vacuously — the trap `bootReady` documents from the other side.

**Its other half counts DRAW CALLS, and it counts them from outside the page.** The obvious
form is a counter in `SubmarineCanvas` published as an attribute, the way this suite asserts
everything else — but that component must never re-render and should not grow instrumentation
that exists only for a test, so the spec wraps the `WebGL*RenderingContext` prototypes in an
`addInitScript` instead. Same measurement, one layer down, and nothing ships. It also emulates
reduced motion for a reason beyond the short boot: that switches the idle spin and the loiter
off, so a parked submarine settles to drawing *nothing* — and that quiescence is the whole
reason the counter means "this restore rendered" rather than "the scene was animating anyway".
The assertion that matters is the one taken with **no scroll, resize or pointer**: a restore
changes no pose, so nothing would set `needsRender` on the reader's behalf. Drop either call in
`onContextRestored` and the sub stays blank until someone happens to scroll.

**Assert what the page publishes, never pixels.** This site writes its work into attributes and
custom properties on purpose — `data-theme`, `data-lang`, `data-voyage-depart`, `data-eaten`,
`--reel-offset` — and those are stable where a screenshot of a WebGL scene is not.

Four things the suite learned the hard way, all of them worth keeping:

- **`bootReady` waits for `<main>` to lose `inert`, not for `data-loading` to be absent.**
  That attribute is written by `LoadingProvider`'s *effect*, not by an inline script, so
  between navigation and React's first commit it is simply missing — and a wait for its
  absence passes vacuously before the app has mounted. That hid a broken measurement once.
- **Most specs emulate `prefers-reduced-motion`,** which runs the boot on `REDUCED_STEP_MS`
  (120) rather than `BOOT_STEP_MS` (900): ~1.5s instead of ~7.7s. `boot.spec.ts` is the
  exception, because the boot is what it is testing. As of Playwright 1.62 the option lives
  under `contextOptions`, not at the top level.
- **The reduced-motion check is a computed duration, not a stopwatch.** An earlier version
  timed a reduced boot against a full one; the ~4.7s gap is real, but a loaded runner
  compresses the *measurement* and the test failed while the behaviour was correct. It now
  reads `animation-duration` off a probe element and asserts `< 1ms`. Note Chrome serialises
  `0.01ms` as `1e-05s`, so parse it rather than string-comparing.
- **The per-test timeout is 60s and workers are capped at 2.** Every page boots a WebGL scene
  and downloads the model. Every intermittent failure in this suite was
  `Test timeout of 30000ms exceeded` under contention — never an assertion — so the budget
  was the bug. More workers buy contention, not throughput.

`grep`-able invariants live in `npm run lint:tokens` rather than in a spec, because a shell
one-liner that names the offending file beats a test that says `expected [] to equal [...]`.

---

## Project subagents

`.claude/agents/` holds five: `code-reviewer`, `unit-tester`, `e2e-tester`, `security-auditor`
and `simplifier`. They carry the invariants in this file so that work starts from the house
rules instead of rediscovering them. `code-reviewer` and `security-auditor` are read-only **by
capability** — neither has `Write`/`Edit`, and `security-auditor` has no `Bash` at all.

**Never name one after a global role.** A definition here shadows a same-named one in
`~/.claude/agents/`, silently replacing a role the orchestration policy dispatches to, and
nothing reports an error — the wrong prompt simply runs. The eight to avoid are `Explore`,
`scout`, `executor`, `mech-executor`, `verifier`, `plan-verifier`, `security-reviewer` and
`security-executor`. `security-auditor` is deliberately **not** `security-reviewer`: that one
reviews a Plan before approval, this one audits this codebase.

`simplifier` carries the sharpest constraint, and it is stated at the top of its own file:
**34% of this project's TS/TSX lines are comments (3,631 of 10,698), and that is the house
style, not bloat.** Those comments are usually the only surviving record of a bug already paid
for. Density is never a finding.

---

## The section bar

Six tabs under the nav that scroll-spy the page and jump between sections. `HomePage` owns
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
`src/styles/` — the same split `useCarousel.ts` and `flight/path.ts` use. Reduced motion needs
no handling: `styles/base.css` already forces `transition-duration: 0.01ms !important` globally,
which turns the slide into a snap.

On phones the word labels are dropped and the numbers stand alone (`hidden sm:inline`); six
`01`–`06` chips fit a 375px screen with room to spare — `gap-1` and `px-3` at `text-[10px]`
measures ~296px inside the nav's `px-6`, against 375.


## Back to top

A floating **▲ TOP** chip, pinned bottom-right, that appears once the footer comes into
view and returns the reader to the top. The page is six sections, an eight-viewport reel
and `--voyage-tail` of dead scroll below BON VOYAGE, and the only way back up was the nav
wordmark — a piece of type in the top-left corner that nothing labels as a control.

**It is mounted from `Footer`, not from `Shell`, and that is not tidiness.** `App.tsx`
renders `<SubmarineCanvas />` directly inside `Shell`, and that component owns a WebGL
context and must never re-render — the whole reason `MainGate` exists. A visibility flag
held in `Shell` would re-render it on every show and take the canvas with it. Under
`Footer` the flip re-renders two `GridLabel`s and nothing else, and the observer sits in
the same component as its one consumer, so no ref is drilled and nothing has to find the
footer by selector. `position: fixed` from inside `<footer>` is safe: the footer carries no
transform, and `Shell`'s `relative` wrapper does not affect `fixed`.

**The observer is `useReveal`, reused rather than rewritten.** It already is exactly this
shape — a repeatable `IntersectionObserver` returning a boolean, revealing at 10% of the
element's own box with a 15%-of-viewport lead-in below the fold, resetting only at ratio 0.
On a ~90px footer 10% is 9px, the lead-in puts the chip there as the footer arrives, and
the asymmetric reset is what stops jitter on the trigger line blinking it.

**The boot fade and the show/hide live on separate elements**, the split `SectionBar`
documents and for the same two reasons: a scroll-driven `opacity-0` collides with
`loaded:opacity-100`, a zero-specificity `:where()` variant resolved by source order, and
`duration-*` is a single declaration, so the 600ms boot fade and the 300ms entrance cannot
share a box. Outer owns the `loaded:` opacity and `pointer-events-none`; the button owns
the transform, its own opacity and `pointer-events-auto`; and the box between them owns
nothing but the alignment below.

**It is right-aligned to the theme toggle, BY CONSTRUCTION rather than by arithmetic.** The
nav's controls do not sit against the edge of the screen — they sit against the content edge
of a `mx-auto max-w-7xl px-6` container, so at 1440 the theme toggle ends at 1336 while a
`right-6` chip ends at 1416, adrift by 80px here and by a different amount at every width.
The middle box is therefore `Nav`'s own container repeated, with `justify-end` in place of
the header's `justify-between`: the two edges cannot disagree because they are the same
measurement, and on a phone both collapse to the same `px-6`. Measured 0.0px apart at
1440x900 and 390x844, and `e2e/gotop.spec.ts` asserts it against `button[aria-pressed]`.

Note that is **not** the footer's edge, which is a further 24px out — `p-6` on the element
and then a centred `max-w-7xl` inside it, 1360 at that width. The chip is chrome and lines
up with the chrome.

**It is set a step larger than the nav's controls**, with its own `--gotop-icon` (14px)
beside `--nav-icon` (11px): those two sit inside a 60px bar that lends them presence, and
this one floats alone over the page with nothing around it to be read against. 86x34 against
the toggle's 62x25.

**Hidden means `inert`, not merely transparent** — a faded-out control has to be out of the
tab order too, the call Nav's `invisible` already makes.

**Not a `<WireBox>`**, tempting as the brackets are: `WireBox` spreads no rest props, so
`as="button"` could take neither `onClick` nor the `aria-label`. The chrome is
`ThemeToggle`'s instead, with one change — it floats free over the page rather than sitting
on the nav's bar, so it takes `bg-nav`'s near-opaque ground rather than `bg-chip`'s 6–8%
brand tint, which out there reads as a borderless pane of glass.

`z-50` puts it over the submarine's flight layer (`HERO_Z` is 30) and under `MemberModal`'s
`z-60`. It never overlaps `Nav`, also `z-50`, so that tie never has to be resolved.

**The bottom offset is `--gotop-lift`, and it is measured rather than chosen.** The chip is
`fixed`, so at the very bottom of the page — the only place it is ever shown — a plain
`bottom-6` parked it ON the footer: it covered the last glyphs of the Threads handle at
1440x900 (chip 1349–1416 against a link ending at 1360) and overlapped it at 390x844 too,
where the footer stacks and centres. The token clears the footer's own height plus a gap,
and that height comes from a `ResizeObserver` in `Footer` publishing `--footer-h` on
`<html>` — CSS has no unit for an element's own height, the wall `--slide-h` and
`useSlideHeights` hit one section up. An observer and not a resize listener because the
footer re-wraps on a webfont landing and on a language switch, neither of which resizes the
window; on `<html>` because the chip is the footer's SIBLING and inherits nothing from it.
The fallback in the calc is the taller (stacked phone) arrangement, so before the first
callback the chip can only ever start too high, never on top of the copy. Verified clear at
both viewports in `en` and `zh-TW`, and `e2e/gotop.spec.ts` asserts it.

**The word is fixed English, the `aria-label` is translated.** `UI_FIXED.goTop` is `TOP`,
an instrument label in the boot log's register beside `TOTAL UNITS`; `UI.backToTop` follows
the language. The chevron is `data/gotop-icon.ts` — Lucide again, a second extraction from
that dev set, in its own file for the reason `data/marquee-icon.ts` is: `theme-icons.ts`
names itself the theme toggle's two marks. It added no runtime dependency.

**The nav wordmark was fixed in the same breath.** It scrolled with an unconditional
`behavior: 'smooth'`, which BEATS the `scroll-behavior: auto` that `prefers-reduced-motion`
sets — the trap `useScrollToCentre` documents. Both controls do the same job and now read
the preference in JS.

`data-gotop` (`shown` / `hidden`) publishes the state for `e2e/gotop.spec.ts`, the way
`data-eaten` and `data-voyage-depart` do: Playwright counts an `opacity-0` element as
visible, so an attribute is the only honest thing to assert.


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
  (and `styles/base.css` does the same globally) — leaning on the keyframes would leave the copy
  permanently invisible for those users. The hidden state being a plain `opacity-0` with no
  animation is also why the hook needs only a boolean: hidden and initial are the same thing, so
  the callback `IntersectionObserver` fires for every target on first observe writes `false` over
  `false` and renders nothing. No mount flash.
- - **Stagger is a slot, not a duration.** `delay={1|2|3}` maps to `animate__delay-{n}s`,
  which resolves to a multiple of `--animate-delay`. The step is `0.12s`, set in
  `styles/motion.css`. No motion numbers in `.tsx`.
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
to the header of `MembersSection`, and to `MembersSection`'s card grid —
one `RevealGroup` over the whole grid, staggered `0`–`5` from a module-scope `CARD_DELAYS`
table. (A table rather than `index as RevealDelay`: the slots stop at 5, and a seventh member
would index past `DELAY_CLASS` and write a literal `undefined` into the className.)
`AnimationSection` is the hero and is deliberately left alone — it is above the fold and
already owns the boot reveal. So is `EventsSection`: its copy is revealed by the reel's own
`[data-active]`, and a `Reveal` wrapper's `animation-fill-mode: both` transform would land on
an ancestor of a `sticky` panel.

Two things the card grid needs that the panel columns did not. The `<Reveal>` wrapper becomes
the grid item, so it is what stretches to the row height — `h-full` on the card's `WireBox` is
what actually fills the row, and without it the cards in a row stop matching. And the member
modal must stay **outside** the group: it is `fixed inset-0`, `animation-fill-mode: both`
leaves a `transform` on a revealed element, and a transformed ancestor would make `fixed`
resolve against the wrapper instead of the viewport. It is already a sibling of the grid — just
don't let it drift inside.

---

## The member modal's catch-game

Section 03's detail modal has a second beat. **PLAY A GAME**, beside "Click Me!", fades the
profile out, counts 3-2-1, and hands the panel over to a game: icons fall, the member's own
pixel character runs along the bottom, and the reader catches the good ones and dodges the
bad ones. Six items to win; a penalty at zero loses. PAUSE sits between the two arrows; a win
gets fireworks.

Five files, split the way the flight and the reel already are:

| | |
|---|---|
| `game/catch.ts` | the rules. Pure, DOM-free, **unit-tested** — `flight/path.ts`'s sibling |
| `game/icons.ts` | Iconify glyph -> canvas raster, and the item colour table |
| `data/game-icons.ts` | the thirteen mdi bodies, extracted |
| `game/palette.ts` | reads the `--game-*` tokens out of CSS, once |
| `components/members/MemberGame.tsx` | the p5 instance, the stage, the controls, the phases |

**Two measurements are what the whole design rests on, and both were taken off the art
before a line was written.**

**The characters are near-WHITE pixel art on a transparent ground**, and on light mode's
`--surface-page` (`#f4f6ff`) they would be invisible. All six are 1920x1920 RGBA with alpha 0
at every corner and a figure around `#f5f5f5`. So the stage paints **its own dark ground in
both themes** — `styles/tokens/game.css` is declared once in `:root` and deliberately never
re-declared under `[data-theme='dark']`, which is `--ink-over`'s argument restated: a
photograph does not get lighter because the reader chose light mode, and neither does a bomb.
`e2e/member-game.spec.ts` asserts the two themes AGREE on that ground, which is the honest
form of the rule — a future edit that "completes" the token file with a dark twin fails there,
and nothing about the rendered game would otherwise look broken. The character would just
quietly vanish in one theme.

Note the `--shadow-theme-over` hazard does **not** apply to that file, and the reason is worth
keeping: that token is dangerous because it is declared in *both* `:root` and
`[data-theme='dark']`, which tie on specificity (0,1,0) so only source order separates them.
Nothing in `tokens/game.css` has a second declaration to tie with, so its position in the
`index.css` barrel cannot change what any of it resolves to. It is the one token file whose
place in that list is not load-bearing.

**Every sprite carries a "Made with MakeBead" watermark**, in exactly the same place in all
six, so the blit takes a source sub-rect that leaves it behind: `(0, 0, 480, 475)` out of a
480x480 file. `SPRITE_W` and `SPRITE_CROP_H` must always be the dimensions of the files ON
DISK, because the crop is expressed in source pixels — resize a sprite without them and it is
blitted from the wrong rectangle.

**The art was 1920x1920 and came down by exactly 4, and both halves of that matter.** A
1920-square RGBA bitmap costs **14.1 MB decoded** to draw a catcher about 100 CSS px wide
(`CATCHER_W` is 0.2 of the stage) — see **The decoded-image budget** below for why that was
worth fixing. The factor is 4 and not 3.75 because the art is ~40px blocks: at quarter scale
every block is exactly 10px and every block boundary still lands on a pixel boundary, so an
averaging resize reproduces the flat colours exactly. Any other factor smears the edges, which
is the same hazard `image-rendering: pixelated` exists to head off on the voyage pod.

The watermark was measured, not estimated, and was identical across all six files: black text
spanning **x 1796-1915, y 1907-1915**, against a tallest character reaching y=1818. At quarter
scale that is x 449-479, y 477-479 — still inside the five rows the crop drops, and still 20
rows clear of the art. Verified after the resize by unfiltering the PNGs: alpha is 0 at every
corner, the character reaches full opacity inside rows 0-474, and the only ink in rows 475-479
is the watermark's. `e2e/image-budget.spec.ts` pins the 480x480 exactly rather than merely
bounding it, because these two constants depend on it.

Re-measure both if the art is ever redrawn or resized again; the failure mode is a smear of
grey riding on the character's shoulder, which at that size reads as a rendering artefact
rather than as text.

**The directory is `game-charaters`, missing the `c`.** That is what is on disk, and it gets
`dophin.png`'s treatment: `gameCharacterUrl()` says so in a comment, because "fixing" the
string without renaming the folder turns all six sprites into broken images.

**Good and bad are per MEMBER, and every member's hazard is now `bomb`.** `ItemKind` is one
shared vocabulary in `types.ts` and each member names two lists from it — six per-member lists
of loose strings would mean `bomb` written six times with the six spellings unrelated, and
nothing to stop a seventh drifting in. `Member.game` is **not optional**: a member added
without one is a compile error, which is `Localized<T>`'s argument one file over.

**That is a REVISED argument, and the old one is worth knowing.** The hazard used to differ per
member, which made the same kind mean opposite things to different members — `water` was
Sullyoon's hazard and Kyujin's prize, `vegetable` was Lily's and Jiwoo's hazard and Kyujin's
prize — and that *crossover* was what this file, `types.ts`, `data/members.ts` and the spec all
cited as the reason for a shared vocabulary. It was changed on request to one hazard for
everyone. The conclusion survives; the reason for it did not, and it was rewritten in all four
places rather than left standing, because a comment arguing from a property the data no longer
has is worse than no comment. `water` and `vegetable` remain as Kyujin's prizes.

The six identical `bad: ['bomb']` rows stay per member rather than being hoisted to a constant:
it is a table meant to be edited a row at a time, so giving one member her own hazard back
should cost one line and not a change of shape.

**The legend is part of the rules, not decoration.** The CATCH / AVOID rows shown during the
countdown are the only thing that tells a player what she is chasing before it starts falling.
That mattered more under the old crossover and still matters now — at the start score a single
bomb ends the run, so the first hazard must not be a surprise.

**The falling items are Iconify glyphs, and getting one onto a canvas is the one genuinely
new mechanism here.** They were hand-drawn rectangles first and that was reversed. The bodies
are extracted from `@iconify-json/mdi` into `data/game-icons.ts` — the house pattern
`social-icons.ts`, `theme-icons.ts` and `marquee-icon.ts` all follow, and no new dependency of
any kind, since `@iconify/react` is already a runtime dep and mdi already a dev one. Never
`addCollection`: mdi holds 7,638 icons to draw thirteen.

An Iconify body is SVG *markup* and a canvas draws pixels, so `game/icons.ts` substitutes the
colour, wraps the body in a real `<svg>`, encodes it as a `data:` URI, and `decode()`s it into
an `HTMLImageElement` once per run. **Two things in that chain fail silently and both are
load-bearing.** `encodeURIComponent` is not optional: palette values are `#rrggbb`, and a raw
`#` in a `data:` URI starts the *fragment*, truncating the document at the first colour with no
error anywhere. And the `<svg>` needs an explicit `width`/`height` as well as a `viewBox` — an
SVG with no intrinsic size in an `<img>` is undefined behaviour, rendered at 0x0 by some
engines and 300x150 by others.

Rasterised once at a fixed `RASTER_PX` and scaled down at draw time, **not** re-rasterised on
resize: the stage is measured and moves with the panel, so a size-matched raster would mean
thirteen image loads on every `ResizeObserver` callback.

**`game/palette.ts`'s `TOKENS` and `styles/tokens/game.css` are two lists that must agree, and
nothing checks that they do.** A name in `TOKENS` with no declaration behind it resolves to
`MISSING` — `'transparent'` — so the failure is silent ink. It has happened once: four stops
went out of the CSS while `TOKENS` still named them, and because three of them
(`pink`, `blue-pale`, `white`) are read only by the fireworks and by the catcher's
sprite-failure fallback, nothing about the game looked wrong until a win screen played with
half its bursts invisible. If you delete a stop, grep both files.

**The same thirteen icons reach their colour by two different routes, and only one of them was
forced.** The legend's chips are `<Icon>` in the DOM, where the body's `currentColor` resolves
from a CSS `color` of `var(--game-*)` — no `getComputedStyle`, and the token is followed live.
The canvas cannot consume a custom property, so the sketch is handed the resolved value. Neither
route spells a hex, so the grep invariant is untouched.

**Colour is per item and `red` is reserved.** At 30px and falling, a cake and a bomb have much
the same silhouette and very different colours, so `ITEM_COLOUR` gives each kind its own stop
and gives the hazard the only red on the stage. The spec asserts that reservation, because it
is the kind of rule that erodes silently the next time a prize is recoloured.

**The catcher is drawn SQUARE, and its height is derived from the stage's aspect.**
`catcherHeight(aspect)` is `CATCHER_W * aspect`, so the box the sprite fills is always square
and is always exactly the hit box — `catchY` puts the catch line on the sprite's top edge, so
an item is taken when it reaches the character rather than somewhere near her.

It used to be a `CATCHER_H` constant, a fraction of HEIGHT set beside a width in x-units, which
made a square sprite follow whatever shape the stage happened to be. Measured: **14% stretched**
at 1440x900, **25% flattened** at 375x667, and near-square at 390x844 — the one size that would
have hidden it. A 39% swing. The stage is measured rather than chosen, so its aspect was never
ours to assume, and a taller panel alone only moves the crossover point. `catcherHeight` is
clamped at both ends so a degenerate stage cannot put the catch line above the middle of the
field, and `catch.test.ts` asserts the square across four real viewports.

**Smoothing has to toggle mid-frame, and that is why it is written per frame.** The two halves
of the stage want opposite things: the icons are vector, rasterised large and scaled down, and
need antialiasing to keep their curves; the character is pixel art of ~40px blocks and needs
`noSmooth()`, or every block edge smears into a two-tone band. Setting either once makes the
other wrong. It has to be re-set each frame anyway — it is a flag on the drawing context, and
`resizeCanvas` re-establishes that context, so a value set only in `setup` is dropped by the
first resize, which the observer fires immediately on observe.

**The world is in NORMALISED units, and that is what lets the stage be measured.** x runs 0..1
across, y 0..1 down, every size a fraction of the field's width. The stage is sized by a
`ResizeObserver` — CSS has no unit for an element's own height, the wall `--slide-h` and
`--footer-h` both hit — so a resize changes what the game looks like and nothing about how it
plays, and the observer needs no handling beyond `resizeCanvas`.

**The stage caps its pixel density at 1.5, and that is the site's SECOND renderer making the
same decision as its first.** p5 defaults to `displayDensity()` — `window.devicePixelRatio`,
with no ceiling — and a canvas's backing store costs `w x h x density^2 x 4` bytes. DPR 3 is
ordinary on a phone, so the stage was allocating **nine times** its CSS area: ~8.7 MB at
390x844, against ~2.2 MB now. That is charged on top of a live WebGL context, the page's
resident images and whatever the video decoder is still holding, at the exact moment a reader
is deep enough into the page to have opened a member — see **The decoded-image budget** above
for what runs out.

It is `MemberGame`'s own `MAX_PIXEL_RATIO` rather than a shared constant with
`SubmarineCanvas`'s `MAX_PIXEL_RATIO_PHONE`, and that is `PHONE_QUERY`'s argument restated one
file over: this one is about a 2D canvas's backing store on any device, that one is about GPU
memory below a phone breakpoint, and two unrelated decisions that agree on a number are not one
decision. It is applied **after** `createCanvas`, not before — p5's setter re-resizes the
current canvas, so it needs one to exist. `e2e/webgl.spec.ts` pins the renderer's cap; nothing
yet pins this one.

**The panel has TWO height tokens, and they measure different things.** `--modal-h` (`64svh`
phone / `80vh` from `sm:` up) is the profile's, taken as a **max**: a profile is content and
should be as tall as it needs to be up to a cap, and that value was measured for the dossier
once the bio became the only scroller. `--game-h` (`84svh` / `84vh`) is the game's, taken as a
**definite** height: a stage cannot take a `flex-1` share of a parent with no definite height
and would collapse to nothing.

They were one token, and splitting them is the fix for a cramped game rather than a tidy-up —
at 375x667 the stage was 325x270, wider than it was tall. The profile should not grow to pay
for that. Both are media-queried in `styles/features/members.css`, and `84svh` is verified to
fit inside `MembersSection`'s `p-6` wrapper at 1440x900, 390x844, 375x667 and 360x640.

Getting the definite half wrong does not overflow visibly — the `WireBox` is
`overflow-hidden`, so it silently clips the control row off the bottom and the player simply
has no buttons. That is what `e2e/member-game.spec.ts` asserts on, rather than on the panel.

**The controls are `--game-control` (56px), and the score sits ON the stage.** 44px was the
WCAG/Apple *minimum*, a floor rather than a target, and too tight for a thumb; the token also
fixes the control row's `min-height` so the panel does not jump when the arrows are swapped for
PLAY AGAIN / BACK. The score used to have a chrome band of its own above the play area, which
spent ~45px of the panel on a number you want to glance at without leaving the game — it is now
`absolute top-3 right-3` inside the stage, inked `--game-ink` and never `text-ink-brand`,
because the stage's ground is fixed dark in both themes and a theme-following ink resolves to a
mid blue on near-black in light mode.

**A `+1` / `-1` floats up from wherever the score moved.** `stepWorld` reports a `ScoreEvent`
— id, delta and the normalised point — for each resolution, because by the time a frame is
drawn the item is gone from `items` and its position is only knowable inside the step. Green
for a gain, red for a loss; red is `ITEM_COLOUR`'s hazard stop and reusing it here reinforces
rather than muddies it, since these are HUD rather than items and that table's reserved-red
rule is untouched.

**A dodged hazard emits NO event.** A bomb reaching the ground charges nothing — dodging it is
the correct play — so there is no delta to float, and a `0` would suggest a cost that is not
being taken. `catch.test.ts` asserts that no event ever carries a zero delta.

**The floaters are DOM, not p5**, like every other piece of text in this game: they position
themselves with `left` / `top` percentages, which the world's normalised units already are, so
a resize carries them along and nothing converts through pixels. They are `aria-hidden` because
the score above already carries `aria-live` and a reader would otherwise hear the change twice.
`.score-float` carries a reduced-motion twin at matching specificity for `member-pop`'s reason:
the global neutraliser would otherwise flash each one away inside a frame, and the number that
explains a score change is the last thing that should be unreadable.

**`next !== world` is what stops them raining.** `stepWorld` returns the SAME object once the
outcome has latched, and `events` is per-step — so between the latch and React committing the
`over` phase the loop keeps calling, and a caller that drained unconditionally would re-emit
the final frame's events every frame. The identity check is cheaper and more exact than
tracking which events have been seen.

**PLAY AGAIN and BACK are held INERT for `RESULT_ARM_MS` (700ms) after a run ends, and the
guard is a TIMER rather than a transition.** They arrive in exactly the seat PAUSE just
vacated, so a thumb already travelling when the last item lands would otherwise restart the run
the player is still reading the result of. The global reduced-motion rule cuts every
`transition-duration` to 0.01ms, so a protection window built out of a CSS fade would evaporate
for exactly the readers most likely to want it — the fade is decoration and may collapse, the
`setTimeout` cannot. Same reason the countdown is a timer: a stylesheet cannot reach a JS
clock.

**`countdown → playing → paused → over` is the game's own phase machine, and `paused` is a
PHASE rather than a boolean beside one.** The draw loop already gates every step on
`phase === 'playing'`, so a fourth phase freezes the world with no new branch, where a flag
would need a second test at each of those gates — and it publishes itself, so
`data-game-phase="paused"` is assertable like every other state on this site. Pausing must
**clear `inputRef`**: pause mid-hold and the direction is still latched, because the pointer-up
may never arrive once the buttons are swapped under the finger, and the catcher would set off
on resume as though the key had been held through a pause it could not act on. `togglePause`
refuses to move out of `countdown` — the count's effect is keyed on the phase, so pausing there
would strand the numbers and resume would drop straight into the run.

**`profile → leaving → game` is the MODAL's phase, not a boolean**, and it is `VoyageDock`'s machine for
`VoyageDock`'s reason: an exit animation needs its element still in the tree while it plays. A
boolean would swap the profile out on the click and leave nothing to fade. `animationend` on
the column promotes the phase — the right signal because it tracks whatever the duration
actually is, including the 0.01ms reduced motion forces — with `LEAVE_BACKSTOP_MS` riding
along, the belt-and-braces `VoyageDock` and `useScrollToCentre` both carry. The handler checks
`target === currentTarget`, so a pop-out photograph or the scroll-hint chevron cannot promote
it early. `gameOut` is a local keyframe rather than animate.css's `fadeOutUp`, which
translates 100% of the element's *own* height — on a panel this tall that is a fling, not a
lift.

**The `<h3>` survives the swap, and that is not a leftover.** The dialog's `aria-labelledby`
points at its id; unmounting it leaves the modal announced as an unnamed dialog. It is set a
step smaller in the game's chrome band so it reads as a title bar rather than as the header
that just faded away. Focus is returned to the panel on every swap for the same family of
reason: both halves unmount the element that was focused, so without it focus lands on
`<body>` and the very next Tab leaves the dialog.

**That guard is keyed on the FIRST RUN, not on the phase, and the difference is a bug that
shipped once.** The obvious form is `if (phase === 'profile') return` — the profile is the
phase the modal mounts in, and the open effect has already claimed focus by then. It is also
the phase BACK returns to, so the one swap the guard skipped was the one that most needed it:
BACK unmounts the very button holding focus. A mount ref leaves the open effect uncontested
without also skipping the return trip.

**`PLAY A GAME` is `aria-disabled`, never `disabled`** — its neighbour's rule, and this is the
worst possible case for breaking it: a `disabled` button loses focus, inside this modal's trap
that drops focus onto `<body>`, and this button disables itself under the cursor on its own
click. It stays focusable and the handler no-ops.

**The controls are hold-to-move, not tap-to-step.** Two arrow buttons and the two arrow keys,
both integrated by the loop. A tap-per-step control is unplayable at any fall speed worth
having — the catcher has to be able to cross the field while an item is in the air. The
release listener is on `window`, not on the button: a pointer that goes down on the arrow and
comes up somewhere else would otherwise never fire the button's own `pointerup`, and the
catcher would run into the wall and stay there. The key handler binds on `document` like the
modal's existing trap, claims **only** the two arrows, and `preventDefault`s them so a held
arrow cannot scroll a scrollable ancestor.

**Everything textual is DOM; only the stage, the items and the character are drawn.** The
score, the countdown, the legend and the result are React, which is what keeps the site's
fonts, its three languages and the modal's focus trap working on real elements — and it is why
the control buttons are reachable by Tab at all.

**The game's visible words are fixed English; its `aria-label`s are translated.** Exactly the
`UI_FIXED.goTop` / `UI.backToTop` split. `PLAY A GAME`, `CATCH`, `AVOID`, `SCORE`, `WIN!`,
`LOSE` are instrument output in the boot log's register; "Move left" is how a screen-reader
user operates the thing, and a 繁中 page announcing it in English is half translated.

**Reduced motion slows the game; it does not switch it off.** A single time scale
(`REDUCED_TIME_SCALE`) rather than a second set of constants, so the fall, the spawn clock and
the catcher all slow together and the run stays winnable at the same difficulty. Switching the
whole feature off would serve those readers a modal with a dead button — the mistake the reel's
static-fallback note records. It is read in JS, not left to CSS: the global
`animation-duration: 0.01ms` rule cannot reach a `requestAnimationFrame` timer.

**A win gets fireworks and a blinking WIN; a loss gets neither.** The particle system is in the
sketch, plays on the win screen only, and draws over the FROZEN board — the items and the
character stay where they stopped, under the result overlay's veil, so it reads as going off
above the game you just finished. Nothing has to be started for it: p5's loop never stops, so
the same `draw` that was stepping the world already has something else to do. It is the one
piece of the game that is deliberately not pure, and the reason it can be is that nothing
scrubs a firework — there is no backward pass for purity to protect, unlike `catch.ts`.

**A lose tableau was built and REVERSED, and it is worth knowing it was tried.** The member's
own character was drawn large behind the word with a sweat drop dripping beside her, which
meant top-anchoring her (the LOSE text is centred vertically, so bottom-anchoring lost the head
clearance on exactly the tall stages where the text sits lowest) and skipping the small catcher
so she was not on screen twice. All of it came out on request. If it ever comes back, those two
are the parts that were not obvious.

`animate-blink` on WIN is the token `Dot` and the nav's LIVE indicator share. LOSE deliberately
does not blink: the blink is a celebration, and a flashing LOSE reads as an error dialog. It is
safe under reduced motion without a guard, and that is worth stating rather than assuming —
`blink`'s 100% stop is `opacity: 1`, so the global `animation-duration: 0.01ms` /
`iteration-count: 1` rule lands it visible. A keyframe ending at 0 would be stranded invisible
by the same rule, which is the trap `<Reveal>` documents from the other side.

**Reduced motion gets no fireworks**, and that is the one part of this feature the preference
switches off outright rather than slows — decorative particle motion is exactly what it is
asking about, the same call `.reel-layer`'s parallax makes. The game itself is slowed instead,
because the reader is driving it.

**The first item of a run is always good**, and that is a branch rather than a probability. At
the start score a single bad item is fatal, so losing on the opening drop reads as the game
cheating rather than as a mistake. Swept across 200 seeds in the spec.

**Nothing has to be reset when the modal closes.** `MembersSection` remounts the panel per
member, so the phase state goes with it and reopening always lands on the profile. PLAY AGAIN
bumps a `run` counter that is a dependency of the sketch effect, so a replay tears the p5
instance down and stands a fresh one up rather than reaching into a running sketch. `remove()`
in the cleanup is load-bearing under `React.StrictMode`, which mounts the effect twice in
development: without it two loops draw over each other at half the frame budget each.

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
means recomputing them from the formula in `styles/features/albums.css`.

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
- **Motion constants live in the hook, not in `src/styles/`** — same split as `flight/path.ts`,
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
  `<html>` the moment `selected` is set, and `styles/base.css` turns that into `overflow-y: hidden`.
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
- **The target is measured with the stick NEUTRALISED, and that one is a trap.** ALBUMS is
  `sticky` under `--chrome-h`, so once it pins its rect **stops moving with the scroll** — the
  stage's `rect.top` is 156 at every scroll position from the pin to the end of EVENTS. A target
  derived from that rect is therefore a fixed offset from wherever you already are; here it
  reduced to exactly `scrollY - 108`, so clicking a card jolted the page 108px, moved the stage
  not at all, and opened the popover when the idle timer gave up. `flowTop()` (in
  `hooks/viewport.ts`, shared with the section-bar jump) sets the nearest
  sticky ancestor to `static` for one synchronous read and puts it back — nothing paints in
  between — which returns a stable 2956 from every scroll depth, where the stage's centre is
  genuinely the visible centre and clear of EVENTS.

  **`offsetTop` is not the fix here, even though it is the fix everywhere else.** The reel and
  the layer float both measure with `offsetLeft`/`offsetTop` precisely to dodge a transform, but
  Chrome shifts a *sticky* element's `offsetTop` by the sticky offset too, so the whole
  `offsetParent` chain returns the same moving target. Checked before choosing the other way.

  `MAX_WAIT_MS` is 1400 because of this: the corrected scroll can be ~1544px and takes ~725ms,
  which the old 700ms cap cut off mid-glide.

## The events reel

Section 05 is a horizontal filmstrip driven by the page's **vertical** scroll. The section is
a tall track (`--events-frames x --events-frame-scroll`, ~490vh at seven slides) whose inner
panel is `position: sticky` at the **top of the viewport and a full `100vh` tall**; `useReel`
maps scroll progress onto a `transform` on the strip through the staircase in
`events/reel.ts`.

**The panel is full-bleed under the chrome, and `useReel`'s span is that decision restated in
JS.** The reel owns the whole screen: the nav and the section bar ride over it, so when the
bar slides away on a scroll down the strip it vacates is the photograph, and scrolling back up
brings the bar over the top of it. No z-index was needed for that — the bar is `fixed z-40`
against `EventsSection`'s `z-10`, with no stacking context between them and the root, and
that `z-10` also means nothing inside the reel can climb out over the bar. What the change
*did* need is the loop: `p` is derived from where the panel pins and how long it stays
pinned (`track.offsetHeight - innerHeight`, and `-track.top`), and a sticky threshold cannot
be read back out of the DOM. Change `reel-panel`'s `top` or `height` and change that span in
the same breath, or the strip finishes its travel before the panel releases and the last frame
is snatched away early. Both used to subtract `--chrome-h`.

**EVENTS is the one section whose landing offset is zero.** `section-anchor` gives every
section `scroll-margin-top: var(--chrome-h)` so a jump does not park a heading under the
chrome, and `jumpTo` honours it by subtracting the target's own computed
`scroll-margin-top` — which for a full-bleed reel would land the section 108px down, unpinned,
showing a strip of ALBUMS above the first frame as soon as the bar hid. `#events` overrides it to 0 above `48rem` only; on a
phone the reel is a plain stack and the chrome really does cover its content.

**A slide is one full screen, and they butt against each other with no gap.** Each paints its
own background from a `tone` slot and the tones alternate, so the change of ground is what
announces a new slide. `events-rail`'s `gap: 0` is load-bearing: any gap shows the section
through the seam and the wipe stops reading as one continuous surface.

**`tone` is optional, and omitting it is a state, not an oversight.** A slide with no tone
paints nothing and the section's own ground shows through — which is what the title slide
wants. `slideTone()` returns `undefined` rather than resolving a default, so that state is
reachable from the data. Two untoned neighbours would have no edge between them.

**`--events-slide-w` is a length, not `100%`.** The rail is `width: max-content`, so a
percentage flex-basis resolves against an indefinite width, falls back to content sizing, and
every slide silently shrinks to fit its contents — a unit bug that looks like a layout bug.

**Slides are a discriminated union, not one template.** `kind` picks the layout — `title`,
`cover`, `split`, `duo`, `statement`, `layers`, `video` — and different kinds genuinely take
different numbers of photographs, which is what lets TypeScript insist a `duo` has exactly two.
Adding a layout is a new `kind`, a component under `components/events/slides/`, and a case in
`EventsSlide`'s switch. `EventsSlide` owns the ground and the accent so a layout never has to.

**The `video` frame is the cover slide with footage in it**, and `VideoPlate` is `PhotoPlate`'s
sibling — same `bg-media` plate, same blueprint underlay, same `NO SIGNAL` fallback, which is
what lets the frame exist before its file does. The file goes in **`public/video/`** (resolved
through `eventsVideoUrl`, `BASE_URL` like every other asset) and must be **`.mp4`/H.264**:
Firefox will not play a `.mov` at all and Chrome is inconsistent, so a QuickTime file here is
a video that works only on the machine it was tested on. Watch the size too — `public/` is
copied verbatim into `dist`, and **GitHub rejects any file over 100 MB**, so an unconverted
camera master fails the Pages push rather than merely being slow. The current frame came in at
124 MB for 17 seconds and ships as 18.9 MB at 1920x1080, with a 6.5 MB 1280x720 twin in
`public/video/narrow/` for phones - see **The decoded-image budget**.

**Check a new clip for baked-in letterboxing before you ship it**, because nothing in the code
can. The first version of this file was 1920x1204: a true 1920x1080 picture with a 62px black
bar top and bottom, exported that way. `object-cover` faithfully rendered the bars at every
width, which reads as a styling bug and is not one — the plate was showing exactly what it was
given. It survived review because the footage is dark and a black band at the edge of a dark
stage looks like the stage. The way to see it is to sample frames across the clip and record the
brightest pixel each ROW ever reaches: a row that never rises above ~20 over the whole clip is a
bar, and dark content always spikes somewhere. Cropping it (`-vf crop=1920:1080:0:62`) also cut
the file in half, since ~10% of every frame was black and the encoder was still carrying it.

That the picture is now a true 16:9 is also what makes the phone rule's `aspect-ratio: 16 / 9`
band exact rather than approximate — replace this clip with another ratio and that rule starts
cropping.

**Events filenames carry their frame number** — `slide-4-video.mp4` is frame 04,
`slide-5-photo-*.jpg` is frame 05 — and that convention has a cost worth knowing before you
insert a frame: everything after it shifts, so the files have to be renamed on disk and their
`file` values updated with them. The eyebrows are hand-written copy and need renumbering by
hand too. Inserting the video frame meant exactly this: the duo's photographs moved from
`slide-4-*` to `slide-5-*`.

It plays only while on screen, driven by `useReveal` — the same repeatable observer the copy
blocks use — and it is **muted, which is not a style choice**: every browser blocks autoplay
with sound, so an unmuted video would simply never start. `muted` is set on the DOM node as
well as in JSX (React has never reflected that attribute reliably, and the failure mode is
sound coming out of someone's laptop), and `play()`'s promise is caught, because it rejects on
its own for reasons that are not errors. Reduced motion gets the poster and no playback, read
live off `matchMedia` rather than once.

**The dwell is the point, and it is why this is not a scroll-snap container.** Each frame owns
one slice of progress. The first `DWELL_RATIO` (0.3) of that slice is a **plateau where the
offset does not change at all** — you keep scrolling and the strip stays parked — and the rest
eases it on to the next frame. CSS scroll-snap stops on a frame and releases it in the same
instant; it can stop, it can never *hold*. Locking the scroller from JS after each snap was the
other option and it fights trackpad momentum and touch flings.

**`--events-frame-scroll` is 100vh, and with nothing snapping the scroll it is the only thing
between a fast gesture and a skipped frame.** At a 900px screen that is a 750px slice per frame —
a 225px hold and a 525px wipe, six screens for the section. It was 70vh, where the wipe was quick
enough that one hard flick could carry a whole frame past unseen. Lower it and that comes back.

**Snap was built twice here and removed twice. Do not reach for it a third time without reading
this.** Both attempts are gone; what is worth keeping is what they measured.

- **CSS `scroll-snap` cannot be made gentle.** `proximity`'s capture radius is **absolute** —
  about a third of the viewport, ~300px at 900 — and not tunable: measured at gaps of 480, 720,
  960 and 1400px it stayed ~300px, so it does not shrink with the spacing. Against a 480px slice
  it swallowed 96% of the gap: every nudge up to 240px was undone and the only escape was a shove
  that threw you a whole frame. `mandatory` is worse — with targets in one section only it made
  the rest of the page unreachable, throwing a scroll to MEMBERS into EVENTS.
- **A JS catch has two traps of its own.** Choosing the target by *proximity* moves the page
  against the gesture about half the time (scrolling down ended with the page moving up in six of
  eight samples, by up to 95px) — it has to be chosen by direction of travel. And handing the
  motion to `behavior: 'smooth'` reads as a magnet, because Chrome's easing is savagely
  front-loaded over short distances: on a 50px pull the per-frame steps were 4, 22, 13, 6, 3, 2,
  over half the move in one frame.

Even with both fixed it was not wanted. The dwell is what gives each frame its beat, and the
pace above is what keeps a flick from skipping one.

Measured on a 750px slice: nudges of 40–225px (inside the dwell) and 400–620px (mid-wipe) are all
honoured untouched — a 325px band where nothing moves you, against 0px under CSS snap.

**The plateau comes first in the slice, not last.** Travel-then-dwell sets the strip moving
the instant the panel pins, and the opening title is never still. And there are `count` slices,
not `count - 1` gaps: give the last frame no slice of its own and it is reached only at p = 1,
arriving exactly as the panel unpins — the one photograph that never gets held.

**It is a pure function of scroll progress**, `flight/path.ts`'s rule and for the same reason:
no accumulator anywhere, so scrubbing back up the page retraces the reel exactly. If it ever
drifts, something started accumulating.

**The loop writes a `transform`, and it used to write `scrollLeft` — the strip never moved.**
`scrollLeft` is a request, not a command: the browser clamps it to a scroll range that only
exists if the element genuinely became a scroll container, so it fails without erroring and
leaves the reel looking dead. A transform is unconditional and composites. Two things fell out
of the switch: the rail needs no `overflow` (clipping is `reel-panel`'s job, and the old
`overflow-x: hidden` was also silently forcing `overflow-y` to `auto` — the trap `html, body`
already documents), and it needs no `padding-inline: calc(50% - frame-w/2)`, because centring
is now part of the offset. Transforming the rail is safe: the `sticky` panel is its *parent*,
not a descendant, and nothing inside a frame is `fixed` or `sticky`.

**Targets are measured with `offsetLeft`, not rects.** The rail is `position: relative` so it
is the offset parent, and offsets are unaffected by the transform the loop is writing — so
measuring never has to subtract the strip's own current position.

**The loop is a rAF tick that sleeps off screen, not a `scroll` listener.** Sampling only
inside a scroll listener is how the first version could end up delivering nothing at all;
`onScroll` now just calls `play()`, the same arrangement as the submarine's flight. The
`IntersectionObserver` gate watches the *track*, whose document position the loop never writes
— gating on an element the loop moves is what once wedged the flight off screen permanently.

**Parallax inside a slide is one number, not one per layer.** The loop writes `--reel-offset`
(the strip's position in slide units) on the rail; `EventsStrip` stamps each `<li>` with its
own `--slide-i`; `.events-slide` subtracts them into `--slide-d`, its distance from centre;
and each `reel-layer` scales that by its own `--depth`. One write per frame however many
layers exist, and a layer cannot drift out of step with its slide because both come from the
same number — the same argument `album-slot` rests on against `--ring-angle`.

**`--slide-i` has to sit on the `.events-slide` element itself.** `--slide-d` is computed
there, so an index set on a child arrives too late and every slide resolves the same distance —
which looks like the parallax working on one slide and nowhere else.

**Every frame but one is eaten by the next, and that costs no JavaScript.** `eaten: true` on a
slide in `data/events.ts` makes it stop dead while the frame after it wipes across and covers it
— the reel's version of the ALBUMS/EVENTS move below. Frames 01–04 all carry it, so the reel
reads as a stack of wipes rather than a strip that slides.

**The two slides without it are the design, not gaps.** The title has none, so the title → frame
01 handover is the one place the reel still slides like a filmstrip; and the last frame has none
because there is nothing after it to do the eating. Add a frame 06 and frame 05 wants the flag.
Both absences are commented in the data. `EventsStrip` stamps `data-eaten`, and
`styles/features/events.css` does the rest: the rail travels exactly one slide width per unit of
`--reel-offset` (every slide is `--events-slide-w`, and hidden scrollbars make `100vw` and the
panel's client width agree), so translating the slide by
`clamp(0, --slide-d, 1) * --events-slide-w` cancels the rail precisely and it stands still.
Measured, not estimated: 0 at offset 2, half a slide at 2.5, a whole slide at 3.

The clamp bounds it to that one handover, and it **saturates rather than releases** — past the
handover the frame sits exactly coincident with the one that ate it and rides off screen
underneath, which is invisible, where releasing would snap it a slide width in a single frame.
It stays a pure function of `--reel-offset`, so scrubbing back retraces it — verified across all
six frames, down then up. Authored on the SLIDE, never on an index or a `kind`: frames renumber
whenever one is inserted, and a second `split` would otherwise pick the effect up by accident.

Held frames stack up behind the one on top, which is why this composes: once a frame saturates it
rides coincident with its eater, and the eater is always a full-viewport opaque slide, so
everything trailing it is covered. At any point in the reel exactly one frame sits at `left: 0`.

**It carries no `will-change`, unlike `reel-layer`, and that is measured rather than assumed.**
Four of six frames transform here, so the hint would ask for four screen-sized compositor layers
on top of the rail's — and `translate3d` already promotes without being told. Over a full scroll
of the reel, twice, with and without: median 16.7ms and p95 17.6ms either way. The plates keep
their hint because they are small.

**On frames 01 and 04 the copy does not hold with its frame — it rides on and gets overtaken.**
While the frame is held, `.reel-copy` inside it travels left, keeping pace with the frame
arriving over it instead of sliding out from under it, then parks on the slide's left padding and
is covered. `--copy-travel` is that stopping distance and it **defaults to 0**, so a layout whose
copy already sits on the left simply does not move — which is why frame 03 needs no opt-out.
Measured, not derived: 922px at 1440 and 482px at 820 on cover/video
(`100vw - 2·pad - text-w`); both park exactly on the pad.

Keyed on the LAYOUT rather than the slide, unlike `eaten`, because the distance is a property of
where a layout puts its copy, not of which frame it is.

**It rides the DAMPED offset while the frame's hold rides the instant one**, and that difference
is the effect: `--slide-d-float` for the copy, `--slide-d` for the frame, so the words lag the
frame they sit on and settle rather than tracking it rigidly. Borrowing the layer plates' float
costs nothing because that follower **converges** — measured by scrubbing to the same positions
downward and upward, the copy's disagreement falls 158px → 9px → 1px as it is given 420ms, 900ms
and 1600ms to settle. It is a settling transient, not an accumulator; if it ever settles somewhere
else, something has started accumulating.

**Frame 02 deliberately has no travel.** It used to move `50vw`, which carried its copy off its
flat panel and finished it over its own photograph — the one place in the reel where theme-inked
copy crossed a picture, and against that pale photo **dark mode's near-white ink washed out**
while light mode read fine. Dropping the travel retired the problem instead of papering over it
with a scrim.

**On a phone the same move exists, rotated, on frames 02 and 03.** The stack eats from the
BOTTOM — a frame pins and the next scrolls up over it — so the covering edge rises through the
held frame and the copy rides up ahead of it, stopping at the top of its own frame and being
overtaken there. Those two and no others because they are the only frames with anywhere to go:
01 and 04 carry their copy on the media band 32px from the top, and 05 is never pinned. Measured
travel: 544px and 444px at 390×844, 525 and 433 at 375×667, and it lands exactly on the frame's
top edge at both.

`useCopyRise` supplies the distance. **How far a frame has been eaten is read straight off the
DOM** — `(slide.top + slide.offsetHeight) - next.top` — with no arithmetic about where the pin
began: adjacent frames give exactly 0 before the pin, and the gap grows as the successor rises.
That works the same for a frame pinning its top and one pinning its bottom, which matters because
a sticky element's flow position cannot be read back out of the DOM at all. The stopping distance
is walked up the `offsetTop` chain rather than measured from a rect, since the loop writes a
transform to that very element. Damped at `useReel`'s TAU, and it converges — scrubbed down and
back up to the same positions it returns the same values exactly.

**And frame 02 is the one slide that keeps the THEME's ink over a photograph**, so it wears a
halo for the trip: `--shadow-theme-over`, the same contact shadow frame 01 has, mirrored. It is
**white in light mode** behind that mode's dark ink and **dark in dark mode** behind its
near-white ink — and that token is deliberately re-declared under `[data-theme='dark']` while
`--shadow-over` beside it is not. The difference is the point: `--shadow-over` sits under
`reel-copy-over`'s FIXED light pair, so it can be fixed too, whereas frame 02's copy has to be the
theme's ink to read on its own panel before it ever reaches the picture. A halo only works while
it is opposite the ink, so an ink that flips needs a shadow that flips; pin it and exactly one
theme is legible. It is worn for the whole slide rather than faded in over the travel, because a
shadow appearing mid-move reads as a glitch. Frame 03 is fine: its copy already carries `over`. If frame 02's
photograph is ever replaced with a darker one, or this starts to grate, the phone rule is one
selector to drop.

**Which is why every `.events-slide` is `position: relative`, and that one is a trap.** A
transform creates a stacking context, and a stacking context paints *after* its in-flow
siblings — so a transformed slide jumps **above** the later sibling that is supposed to be
covering it, and the eat runs backwards. `relative` on all of them puts every slide in the same
painting phase so plain DOM order decides again. Verified in isolation: two static flex siblings
paint in DOM order, transform the first and it wins, make both `relative` and DOM order returns.
Anything that later gives a slide a transform inherits this, so leave the `relative` alone.

**The layers float onto their positions, and that is the reel's one accumulator.** The plates
ride `--slide-d-float`, taken from a damped copy of `--reel-offset`, so each one trails the
strip a little and settles instead of snapping — ScrollSmoother's `data-lag` feel. It is the
same deliberate exception the flight's touchdown spring makes and for the same reason: a float
that only floats as fast as you scroll is not a float. What keeps it honest is that the
follower **converges** — it always eases onto the pure value, so the instant the scroll stops
the plates sit exactly where the un-lagged version put them and scrubbing back up retraces the
composition. A float that settles anywhere else means something has started accumulating.
`--slide-d` survives unlagged beside it, for anything that must not trail. The damping is
`1 - exp(-dt / TAU)`, not a per-frame fraction, so it takes the same *time* at 120Hz as at
60Hz, and it snaps rather than eases when `dt` is large — the loop sleeps off screen, and
easing out of a stale value played a visible catch-up slide on the way back.

**ScrollSmoother was considered for this and rejected.** It transforms `#smooth-content`,
which makes it a containing block: `position: fixed` has to move outside the wrapper and
`position: sticky` inside stops behaving. The reel's pinned panel, ALBUMS-eaten-by-EVENTS,
Nav, SectionBar and MemberModal are all one or the other, so the plugin costs a rebuild of
every scroll mechanism on the page to buy one attribute.

**The float is an opt-in, not a property of one slide.** Any plate that carries `reel-layer`
and a `--depth` trails the scroll and settles: on a wide screen it rides `--slide-d-float`,
which `.events-slide` computes for *every* slide from the damped offset, and at phone width
it rides `--float-y` — but that half is per-slide, so a slide also has to mount
`useLayerFloat` on its root to get it there. Frames 03 and 05 both do. The layers slide's
depths are authored in `data/events.ts` because that slide authors its plates; the duo's are
constants in `DuoSlide`, because its composition is fixed in the component beside the widths
and heights they scale against.

**Every plate scales ONE number, and mixing signs is what makes them gather.** The float's
input is shared — `--slide-d-float` on a wide screen, `--float-y` on a narrow one — and
`--depth` decides only how far each plate goes, so they all travel the same way along the
scroll. Frame 03's depths are therefore all positive and spread by plate size, biggest
drifting furthest: negative depth still works and `types.ts` still documents it, but a
negative among positives sends the left and right plates towards each other and then apart,
which reads as the photographs gathering rather than drifting. It is also why the phone
driver measures the SLIDE and not each plate — see below.

**On a phone the float has a second driver, because there is no strip to damp.** `useReel`
stops below `48rem`, so `useLayerFloat` (`hooks/useLayerFloat.ts`) takes over for the stacked
plates and damps the slide's distance from the middle of the screen into a single `--float-y`
on the slide root, which the plates inherit and the narrow rules turn into a vertical drift
over `--reel-float-span`. Measured per plate, as it was first written, the sign came from
where each one happened to sit — above the middle one way, below it the other — so they
gathered and parted however the depths were set. Exactly one of the two is
ever live — both read `STATIC_REEL_QUERY` from `hooks/viewport.ts`, which is where that string
now lives so a third copy of it cannot drift. It measures `offsetTop` against the slide root's
rect, never the plate's own rect: the loop writes that element's transform, and a rect would
include it, so the target would depend on the output and the float would settle on a fixed
point of its own rather than on the layout. Same reason `useReel` measures with `offsetLeft`.
Reduced motion is switched off in the hook, not in CSS — the narrow rule that applies the
drift is more specific than the global `.reel-layer { transform: none }` and would win on
specificity whatever the source order, so there is a matching-specificity guard after it too.

**Parallax is the one part reduced motion switches off.** The reel is scroll-linked and the
reader controls every pixel of it; differential layer drift is the kind that actually makes
people ill.

**The HUD text decodes through `<ScrambleText>`** — the boot terminal's component, on the same
shared GSAP promise, so there is still exactly one `registerPlugin` in the codebase. Only the
eyebrows, labels and the title's words: a scramble at heading size is loud and a paragraph of
it is unreadable while it runs. Each word is its own element because the tween rewrites its
target's text content, so one span holding a whole line would lose its structure the moment
GSAP touched it.

**Copy over a photograph does not follow the theme.** The cover and layers slides have no scrim
under their text, so `reel-copy-over` swaps `--copy-ink` / `--copy-ink-muted` — and `--ink-label`,
which is how `GridLabel` resolves its colour — for a fixed light pair plus a soft shadow.
`--ink-over*` is declared in `:root` and **deliberately not re-declared under `[data-theme='dark']`**:
a picture does not get lighter because the reader chose light mode. Every other block leaves
`--copy-ink` at its default of `var(--ink)` and renders exactly as it always did, so no colour
value has to reach a `.tsx`.

**Every copy block types itself out word by word, and each word decodes as it lands.** There is
no fade and no transform — the entry used to be a staggered CSS fall driven by `[data-active]`
and this replaced it outright. `ScrambleWords` renders a run of words, `useTypewriter` owns the
clock, `ScrambleText` owns each decode.

**One clock per block, not one per part.** The eyebrow, heading, body and label share a single
`useTypewriter` and each `ScrambleWords` is given its `offset` into that sequence — separate
clocks would restart the count at every part and the heading would open on the same beat as the
eyebrow, which is the thing the stagger exists to avoid.

**The step scales with the length of the thing.** `TITLE_STEP_MS` is 200ms for four words of
display type; `COPY_STEP_MS` is 45ms because a block runs to ~35 words, and at the title's pace
it would still be typing seven seconds later — long after its slide had gone. The copy's decode
is shortened to match (0.5s against the boot log's 1.1s), or a couple of dozen words churn glyphs
at once and the paragraph is unreadable while it runs.

On a phone the cover slide keeps its composition — a landscape 16:9 photograph with the copy
*on* it — while every other slide flattens into a column. Its overrides have to come after the
blanket fallback rules and undo them one at a time, and the slide takes its height from the
picture's ratio rather than the 70vh floor the others use.

**Frame 01's copy is wider than frame 04's, and its heading breaks OUT of the column
entirely.** The two frames shared one `width: 62%` rule, which on a phone left the block 154px
of text: `World Tour Launch` at `text-3xl` is ~261px on one line, so the heading stacked three
deep, the body ran to seven lines, and the whole thing came down the middle of the photograph.
Frame 01's column is **88%** now — the body sets in four lines — and the heading is widened
past even that. They are separate rules per frame rather than one selector with an override
after it, because the two would tie on specificity and this file has been bitten by a
same-weight tie too often to lean on source order.

The heading's mechanism is a **negative `margin-inline-start`**, not `width: max-content` with
`margin-inline-start: auto`: an auto margin resolves to 0 the moment the box is wider than its
container, so the heading would overflow to the *right*, off the edge it is locked to.
`.reel-copy` is `text-right`, so the right edge never moves and only the left one travels. The
calc spans from the slide's own padding to the copy's right text edge, so the number is derived
rather than tuned; `100%` in it resolves against `.reel-copy`'s CONTENT box, which is why the
copy's inset is subtracted once and not twice. That inset is `--events-copy-pad`, lifted to a
token for exactly this reason — two rules approaching the same edge from opposite sides. Get
the sign of that calc wrong and it silently becomes a positive margin, which pushes the title
off the right edge instead.

Measured at 430, 390, 375 and 360, in all three languages and both themes: heading on one line
with its left edge on the slide's pad every time, 5rem before the body, and the slide down from
439.8px to 328.5px at 390 — which is the real win, since the slide's height is floored by its
copy, so a shorter block lets the 16:9 band bind sooner and the blurred letterbox shrinks back.
Below ~340px the heading wraps to two, a floor rather than a break; above ~562px the column is
already wide enough that none of it changes anything.
**Frame 04 shares every other rule in that block and deliberately none of these.**

Nothing about the entry is passed down the tree any more. Each block watches its own box with
`useReveal` and runs when it comes into view — which is also the only thing that works on a
phone, where the reel does not run at all. That left `useReel`'s active-slide index with no
readers, so it is gone too: **the reel now holds no React state and never triggers a render.**

**The title types itself out word by word, and each word scrambles as it lands.**
`useTypewriter` owns the clock, `ScrambleText` owns each decode, and `WORD_STEP_MS` (200ms) is
deliberately shorter than the 0.8s scramble so the decodes overlap and the line rolls rather
than stuttering word by finished word — the same call the boot log makes against its step.

**Every word keeps its space from the start**, held at `opacity-0` rather than left unrendered.
This is centred display type: adding a word to a centred line re-centres everything already on
it, so the title would shuffle sideways on every beat. That is also why the caret is
absolutely positioned — an inline one would widen the line and bring the shuffle straight back.

**And it keeps that space through the decode**, which is the other half and was the real bug. A
scrambling word is not the word: ScrambleText preserves the character *count*, not the widths,
so a word left in flow rewrote its line's breaks on every frame it churned and the block's
height oscillated for as long as the block was typing. Each word is sized by an invisible copy
of itself now, with the decode laid over the top out of flow. What made that visible was the
EVENTS cover slide on a phone: its `aspect-ratio: 16/9` band is floored by its min-content
height, so the band is as tall as the copy, and the photograph is `inset: 0` behind it — every
reflow re-cropped the picture and the whole slide appeared to zoom as it scrolled in.

**The title keys off the viewport, not the reel's `active` index**, and it is the only thing in
the section that does. Two reasons: the words should run when you can see them, and on a phone
the reel does not run at all, so an `active`-driven decode would never fire there. `useReveal`
is repeatable, so scrolling away and back replays the whole line.

**`active` is -1 until the panel begins its pin, and that is what makes the slide decodes work.**
`frameAt` clamps, so it answers 0 for any negative progress — publishing that from first render
fires the title's tween while the section is still screens below the fold, and it never runs
again. The explicit `p < 0` test keeps "not reached yet" distinct from "on slide 0", and
scrolling back above the section re-arms it.

**The title is slide 0, not an overlay.** It is centred and carried out by exactly the
machinery that moves every photograph, so there is no second mechanism to keep in step.

**Nothing in a frame is focusable, deliberately.** The page's scroll owns the position, so a
click could not centre anything — and a focusable child inside a horizontal scroller makes the
browser scroll the rail to reveal it and fight the loop on every Tab. The frames are plain
`<figure>`s and `alt` sits on the `<img>`. The copy's entry motion is CSS off `[data-active]`,
which the strip sets on whichever frame holds the centre.

On a phone the stack spaces itself with a **margin between siblings, not the rail's `gap`** — a
gap is one value for every seam, and the title's seam is deliberately tighter than the rest.
The title also drops the `min-height: 70vh` every photo slide keeps (`[data-kind='title']`),
because stacked it is a few hundred pixels of type and that minimum left most of a screen empty
between the words and the first photograph.

**The static fallback is width-only, and that is deliberate.** Under `(width < 48rem)` the
horizontal mechanism is unset — no track height, no panel pin, no transform — because a pinned
filmstrip does not work on a phone. The frames stack VERTICALLY instead and eat each other the
same way (below). `prefers-reduced- motion` is **not** in that query: the reel is
scroll-linked, so the reader controls every pixel and nothing plays on its own. An earlier
version did switch the section off for it, which silently served those users a different page.
What the preference should flatten is `.reel-copy`'s transition, and the global
`transition-duration: 0.01ms` rule already does. `useReel` watches the same query string; it
is duplicated between the hook and `styles/features/events.css`, so change one and change the
other.

**On a phone the frames stack and eat each other vertically, and `eaten` picks them.** Each
`[data-eaten]` slide is `position: sticky`, so it holds while the next scrolls up over it — the
same flag the wide screen uses, which gives the phone the same semantics for free: the title is
unmarked and scrolls away normally (the one handover excluded on desktop too), frames 01–04 hold
in turn, and the last frame is unmarked because nothing follows it to do the eating. That last
omission also disposes of a height problem, since frame 05 is the tallest thing in the section
and is the one frame that never pins.

**`top: min(0px, calc(100svh - var(--slide-h)))` is the whole trick**, and the negative half is
the point. A frame shorter than the screen pins to the top; a frame TALLER than the screen
scrolls until its bottom reaches the bottom of the screen and pins there, so all of it has been
seen before it holds. Without that, a tall frame pins its top and its foot is unreachable —
frames 02 and 03 are both taller than a short phone (850 and 781 against 667). Verified: every
frame's foot reaches the screen at 390×844 and 375×667, and the frontmost frame walks
title → cover → split → layers → video → duo.

`--slide-h` comes from `useSlideHeights` because CSS has no unit for an element's own height. It
is a `ResizeObserver`, not a resize listener: a frame changes height on its own when a webfont
lands or the copy finishes decoding, and neither fires a resize. It writes nothing above the
breakpoint, so the wide screen never sees the property. `svh` rather than `vh` so the fit test
uses the small viewport, and a bare `top: 0` sits before the `min()` as the fallback for an
engine without `svh` — which would otherwise drop the declaration and leave `top: auto`, sticky
with no threshold, failing silently.

**Two things the stack needs that are easy to undo by accident.** The margin between two pinned
frames has to be 0 or a band of the section's ground slides between them, which is
`events-rail`'s `gap: 0` argument one axis over; and the rail drops its `padding-inline` so the
frames are full bleed, with the inset moved onto `.reel-copy`, or a gutter of ground shows down
both edges for the whole stack. The title keeps its own smaller seam, because it is not sticky.

A consequence worth knowing: `useLayerFloat` drives the phone plate float from the slide's
distance to the middle of the screen, and a pinned frame's rect stops moving — so the plates
float as the frame arrives and settle while it is held. That matches a held frame, and matches
the desktop, where a held frame's contents are static.

`#events` still lands below the chrome at this width, and that is not an oversight: the section
BEGINS with the title, which is not sticky, so the zero offset the wide screen uses would put the
title's heading under the nav. Frames pinning at `top: 0` and the section's landing offset are
separate things.

A photo whose file is missing drops its `<img>` and leaves a `bg-media` plate with a NO SIGNAL
label — `PhotoPlate` owns that for every layout. `public/img/events/` ships empty, and that is
what makes the reel reviewable before any photograph exists; it matters more with full-bleed
slides, not less, since a missing cover is now a whole screen. The copy is lorem ipsum.

**Every plate is a `<picture>`, and a phone gets a different file.** `PhotoPlate` serves
`img/events/narrow/` below `NARROW_MEDIA` (30rem), which is worth 18.4 MB of decoded memory on
the device that was killing the tab. Two things about it belong here rather than only in
**The decoded-image budget**: it is `<picture>` + `media` and *not* `srcset`/`sizes`, because
`w` descriptors are multiplied by the device pixel ratio and a DPR-3 phone would take the full
file anyway; and adding the wrapper broke `.plate-backdrop ~ .plate-photo`, since the two
images are no longer siblings — hence `.plate-grounded` on the plate root and
`.plate-picture { display: contents }`. `onError` stays on the `<img>`, so it still fires for
whichever candidate was actually chosen and a missing narrow variant still reads NO SIGNAL.
`VideoPlate` shares every one of these selectors and is untouched: it has no second source.

---

## ALBUMS is eaten by EVENTS

`HomePage` wraps the two sections in **one containing block**, and that wrapper is the whole
trick. `sticky` is bounded by its parent's box, so ALBUMS pins until the bottom of the wrapper
— which is the end of EVENTS. EVENTS is the later sibling with `z-10` and an **opaque**
background, so it rises over a section that has stopped moving and covers it. Split them back
into two siblings and ALBUMS unpins the instant its own box ends, which is the moment the
effect would have to start.

- **`py-12`, not `py-20`.** A sticky box taller than its viewport slot pins its top and hides
  its bottom. The header plus the 480px album stage has to fit inside
  `calc(100vh - var(--chrome-h))`.
- **Below 800px of viewport height the pin is dropped**, not clipped. The flourish is worth
  less than being able to see the discography.
- **`z-0` creates a stacking context.** Nothing inside ALBUMS can paint above EVENTS any
  more. Nav (z-50), SectionBar (z-40) and MemberModal (z-60) all sit outside it.

**The scroll spy had to change for this, and that is the easiest thing to miss.**
`useActiveSection` used to pick the section with the highest intersection ratio, which both new
behaviours defeat: a pinned ALBUMS reads as fully visible even while EVENTS is painted over it
(IntersectionObserver knows nothing about occlusion), and EVENTS's eight-viewport track never
gets near 10%. It now collapses the root margin to a 1px band at 40% of the space below the
chrome and asks "does this section's box cross the probe line?", breaking ties towards the
**last** section in key order — the one painted on top. The observer is rebuilt on resize,
since the margin is computed from `innerHeight`.

**So did the jump, for the same reason one layer down.** `jumpTo` cannot use
`scrollIntoView({ block: 'start' })`: that works from the RENDERED rect, and a pinned ALBUMS has
a rect top of exactly its own `scroll-margin-top` for the whole of EVENTS — so the browser
computed a delta of zero and the 04 tab did nothing at all from anywhere inside 05. It measures
with `flowTop()` instead (now in `hooks/viewport.ts`, shared with `useScrollToCentre`, which was
bitten by the same rect) and subtracts the target's own computed `scroll-margin-top`, so the
`#events` override above still lands the reel full-bleed. That is the second scroll target this
pin has caught; anything else that aims at a section by its rect is the third.

---

## BON VOYAGE

Section 06, the sign-off: a `SectionHeader` in the house style over a pod of ten pixel
dolphins, one per row, centred but nudged left and right so the column traces a shallow
**S** down the page. It is the simplest section on the site: apart from the header's reveal
it asks nothing of the scroll — no rAF loop, no observer, no React state. The S is fixed
geometry, painted once.

**The header is the one thing here that moves.** It is wrapped in the same `<Reveal>` MEMBERS
and CONCEPT use, so the sign-off fades up on approach with the same beat as every heading
above it; the pod below stays still. The `mb-*` belongs on the `<Reveal>` rather than on
`SectionHeader` — the wrapper is the element in flow, and the animation transforms its box.
The header carries **no `aside`**: it used to hold a POD SIZE counter in the slot MEMBERS and
ALBUMS use for their unit counts, and that was dropped on request. The prop is optional, so
nothing else changed with it.

**It renders OUTSIDE the ALBUMS/EVENTS wrapper, and that is not cosmetic.** `sticky` is
bounded by its parent's box, so folding `VoyageSection` into that `<div className="relative">`
would keep ALBUMS pinned behind the pod for the whole of section 06 as well. The eat is
supposed to end with EVENTS.

**The S is one full sine period, and the maths lives in TS while the amplitude lives in CSS**
— `flight/path.ts`'s split, one layer down. `swayAt(i, count)` in `VoyageSection` spreads
`sin(2πt)` across `count - 1` steps and stamps the result as a unitless `--voyage-x` in
-1..1; `styles/features/voyage.css` multiplies it by `--voyage-sway`. So the first and last
dolphin always land dead centre whatever `VOYAGE_POD` is set to, and changing the count needs
no other edit.

**Deliberately not CSS `sin()`.** Dividing by a `var()` inside `calc()` is the shakiest
corner of trig support, and the failure mode is the whole declaration being dropped — all ten
dolphins stack in a straight line, which looks like the S was never written rather than like
a browser gap. A number stamped from JS cannot fail that way.

**`image-rendering: pixelated` is what makes the art survive the downscale**, and it is the
only place on the site that needs it. The source is **540x579 on a 20px block grid**, 27
blocks across, drawn at `--voyage-size` — roughly a seventh of that. (This said "a 640px
square of ~40px blocks" for a long time and both halves were stale; the grid above was
measured off the file. The game sprites' own ~40px blocks, one section up, are a different
asset and that number is still right.) The default `auto` resampling averages across the block edges and
turns every hard edge into a two-tone smear, which reads as a blurry image rather than as a
style. It is also why such a heavy downscale is safe *here* and nowhere else — the picture is
a grid of flat blocks, so nearest-neighbour has real colours to pick from. Point-sampling a
photograph this far down would alias badly, and `PhotoPlate` is right to leave this alone.

**The filename is `dophin.png`, missing the `l`, and that is what is on disk.** `VOYAGE_IMAGE`
says so in a comment because it reads exactly like a typo waiting to be tidied — "fix" it in
the string without renaming the file and all ten dolphins become broken images. Built from
`BASE_URL` like every other asset, so the Pages subpath does not 404 it.

**Ten `<img>`s, one URL.** The browser fetches the file once and paints it ten times, so the
pod costs a single request however long it gets. `width`/`height` carry the intrinsic size so
each row reserves its box before the file lands, and the PNG's ground is genuinely transparent
(indexed, with index 0 in `tRNS`) — there is no white plate to hide in dark mode.

**Those two attributes are `VOYAGE_IMAGE_W` / `VOYAGE_IMAGE_H`, and they used to be one
constant.** `VOYAGE_IMAGE_SIZE = 640` fed both, left over from the art before it was resized —
so all ten rows declared a 1:1 ratio for a 0.93:1 image and corrected themselves on load. Ten
small shifts, in the section that is meant to be the calm sign-off, and invisible once the file
is cached. Re-measure if the art is ever redrawn; the failure mode is that the page looks
perfectly right except on the very first paint.

**`overflow-x-clip`, never `overflow-x-hidden`.** Hiding one axis silently forces the other
to `auto` — the trap `html, body` and the events rail both document. `clip` does not, and it
is what stops a wide sway on a narrow screen from adding horizontal scroll to the page. The
sway's `clamp()` floor matters more than its ceiling for the same reason: at 375px a 10vw
sway is 37px, still a visible lean, and the floor is what stops the S collapsing into a line.

**Rows are spaced by a margin between siblings, not the column's `gap`** — `events-rail`'s
argument one axis over. A gap would also open above the first dolphin and below the last,
doubling up with the section's own `py`.

**The list is `aria-hidden` and every `alt` is empty.** The pod is decoration, and ten
identical dolphins announced one after another are noise. The header's `<h2>` is what names
the section for assistive tech — it replaced an `sr-only` heading from when the section was
wordless, and only one of the two should ever exist.

### The dock, the departure, and the rail

Below the pod the dolphins are pointing at something: a landing pad the submarine berths on,
a GO button, and — once GO is pressed — four social links where the sub used to be.
`VoyageDock` owns all three states; `flight/path.ts` owns the arrival and the departure (see
the three-leg model at the top of this file).

**`--voyage-tail` is flight geometry wearing padding's clothes, and what it does is narrower
than it first looks.** An earlier version of this note claimed the sub landed 160px short of
the pad without it. That was wrong — a measurement taken before the page had finished growing,
so the test never reached the real bottom. Measured properly, the sub reaches the pad at
**every** tail length including zero, because `arrivalScroll` clamps to `maxScroll` and
progress therefore hits 1 at the end of the document either way.

What the tail actually buys is the **framing**: how high the pad sits when you get there. The
arrival aims to put the pad's centre at `DOCK_VIEWPORT_FRACTION` of the viewport, and whatever
the clamp takes away comes straight off that. At 1440x900, against a 504px target:

| tail | pad centre | |
|---|---|---|
| 0vh | 650px | 146 low |
| 8vh | 578px | 74 low |
| **16vh** | **506px** | **2 low — here** |
| 24vh | 434px | 70 high |
| 40vh | 290px | 214 high, and you scroll well past a docked sub to reach the footer |

Shorten it and the berth drifts toward the bottom of the screen; lengthen it and there is dead
page after the submarine has already parked. Both docks land **0,0** against their marker at
1440x900, 1440x700, 1920x1080, 390x844 and 375x667.

**The departure flies from a SNAPSHOT, and that is what lets the pad be replaced.**
`departurePose` used to read `anchors.cx/cy` every frame, which pinned the berth's size and
position for the whole of the departure — swap it for something else and the exit curve's
origin moved out from under a flight already under way. It now copies
`{ cx, cy, voyageSize, hostSize, innerW, innerH }` on the latch and flies from that, so the
bay is free to relayout the instant GO is pressed.

**The bay has three beats, and `leaving` is a phase rather than a boolean for one reason: an
exit animation needs its element still in the tree while it plays.** A boolean would swap the
dock out on the click and leave nothing to fade. So GO moves `docked → leaving → gone`: the
dock lifts and fades on `voyage-leave`, `animationend` on that element promotes the phase, and
only then do the wordmark and the four marks mount — which is what makes their delays measure
from an empty bay rather than from the click, with no beat needing to know another's timing.

`animationend` is the right signal because it tracks whatever the duration actually is,
including the 0.01ms reduced motion forces. It carries a `setTimeout` backstop anyway
(`LEAVE_BACKSTOP_MS`), the same belt-and-braces shape `useScrollToCentre`'s `MAX_WAIT_MS` has:
if the event never arrives the bay would otherwise be stranded showing a faded-out dock and no
marks. The rings spin on *infinite* animations, which never fire `animationend`, so nothing
inside can trigger it early — and the handler checks `target === currentTarget` regardless.

**`voyageLeave` is a local keyframe, not animate.css's `fadeOutUp`** — exactly the reason
`riseIn` exists. Animate.css translates 100% of the element's *own* height, and this block is
~350px tall, so it would be flung most of a screen upward instead of lifted off the page. It
fills `forwards` rather than `both`: there is nothing to hold at the `from` end, but the `to`
end must hold or the block flashes back to full opacity in the frame before React unmounts it.

**This is the site's one deliberate exit animation, and it does not contradict the reveals.**
`<Reveal>` refuses to have one on purpose — but that argument is about elements leaving the
viewport unwatched, where the reset is an instant snap nobody sees. This one is a direct answer
to a click the reader just made, in the middle of the screen.

**`--voyage-bay-h` reserves the height across the swap**, and it is not cosmetic. The marks are
far shorter than the dock, and the reader is at the very bottom of the page when they press GO —
so without it the document shortens under them, the browser scrolls to compensate, and the page
lurches away from the click. Verified: page height and scroll position both unchanged across the
whole transition. It is derived from `--voyage-dock-size` so the two cannot drift apart — but its addend is the dock's
own chrome (label, two gaps, button) and that is **measured**, not estimated. At 7rem it
undercut the real 129px by 17px, the docked block overhung its own reservation, and the page
still moved by that much on GO. The symptom of getting it wrong is a small scroll jump rather
than anything obviously broken.

**The dock is drawn in lines; nothing replaces it in kind.** The submarine has to sit *in* the
dock, and a filled plate behind a 3D model reads as a card with a sticker on it, so the berth
borrows `MixxDiagram`'s idiom — but **its orbit markers cannot borrow the numbers**: the diagram
hard-codes `translateY(-148px)`, correct only for its own fixed `size-80`, while the berth is a
`clamp()` ranging 144–256px, so the offset is computed from `--voyage-dock-size`.

**BON VOYAGE's berth faces right; CONCEPT still faces left.** `dirVoyageDock` is derived by
flipping the same `dot(camRight)` screen-sense test `dirDock` uses rather than by negating
`DOCK_YAW`, so it stays correct if the camera ever moves, and it takes the identical
`DOCK_PITCH` — which is not decoration, as that constant's own note explains. Which one is used
is chosen from the leg in charge, not from a flag, so scrubbing back up picks the right
attitude on the way out as well as on the way in.

**A tracked wordmark does not centre, and the fix is a negative margin the width of the
tracking.** `letter-spacing` is applied after *every* character including the last, so the box
is one whole step wider than the glyphs — measured, not assumed: "NMIXX" is 87.88px unspaced
and 162.88px at `tracking-wordmark`, a clean 5 x 15px for five characters rather than 4 x 15
for four gaps. Centring that box parks the ink half a step (7.5px) LEFT of true centre, which
is plainly visible against the icon row beneath it. `-me-(--tracking-wordmark)` cancels the
trailing step; written as the token rather than as `0.5em` so it cannot drift from the tracking
it undoes. Verified 0.0px offset against the rail at 1440, 390 and 375. Anything else on this
site that centres tracked type has the same bug waiting in it.

**The wordmark and marks arrive in turn, and reduced motion needs saying explicitly.** Each
stamps `--icon-i` — `EventsStrip`'s `--slide-i` pattern — and `styles/features/voyage.css`
turns it into an `animation-delay` off `--voyage-icon-step`. The wordmark holds slot 0 and
the marks follow at `index + 1`, and it is `SITE.wordmark` rather than a second spelling of
the name. The global reduced-motion rule forces `animation-duration` to 0.01ms but says
**nothing about `animation-delay`**, so without the explicit override they would still arrive
one at a time, each instantly, over most of a second of waiting — motion's timing with its
motion removed. They arrive together instead.

**The departure blends off the BERTH attitude, not off the hero's.** `cubicPose` scores every
leg with `launchBlend`, and `SubmarineCanvas` reads it as "ease off the pose it was parked in"
— where "parked" meant `dirRest`, the hero's heading, which `REST_YAW` deliberately points
screen-**left**. On the departure that replaced the aim outright on the first frame, so the sub
snapped from its right-facing berth to a left-facing heading and swung back over the next tenth
of the flight: it read as the craft turning left before leaving. It eases off `dirVoyageDock`
instead, which makes it an undock rather than a re-aim.

**`departurePose` returns `dockBlend` and `flare` as zero**, for the same reason: they are a
landing's blends. Left alone the nose would slerp *back* onto the berth attitude over the last
fifth of the exit — a settle onto the dock it is leaving — and pitch up in a landing flare on
the way out. The departure is the one leg with nothing to arrive at.

**The loiter is switched off while leaving, and that is not tidiness.** The bob is a vertical
oscillation, so a craft still loitering as it climbs rises non-monotonically — measured on a
phone, the lift dipped 11px mid-departure and read as a wobble rather than a launch.

**The exit rises before it runs**, which is a property of `DEPART_OFF_ANGLE` (near-vertical,
`-0.46π` in the y-down screen convention) against `DEPART_AWAY_ANGLE` (near-horizontal), plus
an ease-in on `d` inside `departurePose` so it lifts gently and accelerates away. Measured: at
a quarter of its total rise it has used **4%** of its run at 1440x900 and 13% at 390x844, x
never goes left of the berth, and the arc never leaves the top of the viewport before turning.
`DEPART_LEAD_RATIO` is the knob for that last one — raise it and the climb exits the top of the
screen before heading right, which reads as two moves rather than one.

**GO replays, and the whole reset travels one attribute.** `data-voyage-depart` is raised on
`leaving` rather than on `gone`, so the submarine pulls away as the dock starts to lift rather
than after it; the effect's *cleanup* removes it, and that removal is the entire reset channel.
`SubmarineCanvas`'s `MutationObserver` already fires on a removal exactly as on an addition, so
one `play()` wakes a loop that is certainly parked by then, and the render loop's latch re-arms
off `departed()` going false — `departT` back to `-1`, `departFrom` back to `null`. Under
`prefers-reduced-motion` the departure snaps instead of arcing: verified gone within 150ms
rather than over the full `DEPART_MS`.

**What re-arms it is the SECTION leaving the viewport, not the bay.** An `IntersectionObserver`
in `VoyageSection` at threshold 0 puts the phase back to `docked` once the whole of section 06
is off screen. Watching the bay alone would be more responsive and is wrong: the swap has to
happen where it cannot be seen, or the marks flick back to a dock in view and the button
reappears under the cursor a moment after it was used. Resetting mid-`leaving` is safe — the
`LEAVE_BACKSTOP_MS` timer clears itself on the same phase change — and `--voyage-bay-h` reserves
the height in both directions, so neither the departure nor the reset moves the page.

**Nothing has to be rewound, because only leg 3 was ever stateful.** The reset restores legs 1
and 2 rather than resuming anything: both are pure functions of scroll, so the sub is wherever
the scroll says it should be the instant `from` narrows back to `null` — at the CONCEPT dock up
the page, or partway along leg 2 on the way back down. `legP` returns to `pv` with it, which
re-arms the touchdown spring below `RE_ARM_P` on its own. `SocialRail` is stateless and unmounts
with the phase, so the wordmark and the four marks replay their `--icon-i` stagger for free.

**`lastTransform` earns its keep a second time here.** The frame after a reset can report the
same progress the departure's last frame did, so a progress-keyed guard would skip that write
and strand the sub off the top-right corner. It compares the string it is about to set.

**This is a reversal, and the old note is worth knowing.** GO used to be one-way by
construction, and this file claimed leg 1 was untouched by it — which the code did not do:
`departT >= 0` held forever, so `departurePose` overrode *every* leg and the submarine was gone
from the whole page for the rest of the session, CONCEPT's dock included. The re-arm is what
finally makes that claim true.

### The version stamp

`SITE.version` (`v1.0.2`) sits centred at the very bottom of section 06, the last thing on the
page before the footer's top rule. It is a HUD `GridLabel`, in the boot log's register beside
`TOTAL UNITS`, and it is **not localized** — a release number reads the same in three languages.

**It is `absolute`, not in flow, and that is flight geometry rather than tidiness.**
`--voyage-tail` is the dead scroll this section's `pb` carries, and the tail is what frames the
berth: `arrivalScroll` clamps to `maxScroll`, so anything that lengthens the document below the
dock raises the pad in the viewport by exactly that much — see the tail's measured table above.
An in-flow row would add its own height to the tail *and* land a whole 16vh above the footer
instead of on it. Pinned to the section's bottom edge it costs no height at all. Safe to pin:
the section is already `relative`, and the submarine's layer is document-positioned outside it.

It shares the bottom band with the go-to-top chip and cannot collide with it — that chip is
right-aligned to the nav's content edge while this is centred and ~45px wide. Widen it into a
full line and check `--gotop-lift`.

**It is a literal, not read from `package.json`.** They agree at 1.0.1 and are kept in step by
hand; importing the manifest to render one string would pull build metadata into the bundle for
a number that changes by hand anyway. Bump both together — the two have drifted once already,
when the stamp moved and the manifest did not.

---

## Multilingual

Three languages: **English (the source), 繁體中文 (zh-TW) and 한국어 (ko)**. `LangProvider`
mirrors `ThemeProvider` almost exactly — context, `localStorage['nmixx-lang']`, an attribute
on `<html>`, and a pre-paint inline script in `index.html` so there is no flash of the wrong
language.

**Resolution is stored → `zh-TW`, and the missing step is deliberate.** There is no
`navigator.languages` sniffing: the site opens in 繁中 for everybody until a visitor picks
otherwise. That is where this parts company with `ThemeProvider`, which does follow the OS —
a wrong theme is a preference, a wrong language is a page you cannot read on arrival, so the
opening language is a decision the site makes rather than one it infers from a header. Do not
"improve" this by adding detection back.

**The opening language and the source language are two different jobs, and two constants.**
`i18n/resolve.ts` holds both: `INITIAL_LANG` (`zh-TW`) is what an arriving visitor sees, and
`DEFAULT_LANG` (`en`) is what `localize()` falls back to for a locale that somehow does not
resolve — which has to stay English, because English is the authored copy and the version that
is always complete. Fold them into one and a missing Korean string renders as Chinese. The
opening language **used to be English** on exactly the "authored copy" argument above; that was
changed on request, and the argument survives intact on `DEFAULT_LANG` where it belongs.

`index.html`'s bootstrap holds `'zh-TW'` as a literal because no module has run at that point —
the same unavoidable duplication `STATIC_REEL_QUERY` has against `styles/features/events.css`.
Change one and change the other, or the pre-paint script paints one language and React swaps to
another.

The control is a **drop menu** in the nav (`LangToggle`), beside the theme toggle: the trigger
shows the current language and the panel lists all three. Only one label is ever in the bar,
so the control stays one short label wide however many languages there are — a segmented group
showing all three was the first design, and it fit 375px with only 20px to spare.

**A language switch does NOT keep the reader's place, and that is a reversal.** English runs
about twice the height of 繁中 in CONCEPT's panels and in a member bio, so the sections above
the reader grow on a switch and the page jumps under them. `LangProvider` used to correct for
that — it snapshotted the section the reader was in and its offset *before* the state change and
put it back in a `useLayoutEffect` on `lang`, measured with `flowTop()` so ALBUMS' sticky rect
could not lie about it. That was **removed on request**: the jump is acceptable, and the
correction is a scroll nobody asked for. The provider now only writes the attributes and
persists the choice. Do not add the anchor back without being asked.

**A language switch DOES re-render, and that is the one place this differs from the theme.**
CSS can re-skin the page on its own; it cannot swap prose. So components genuinely consume
the context, and the rule that protects `SubmarineCanvas` is simply that it must never call
`useT()` — it owns a WebGL context and carries no copy. A context change re-renders only its
actual consumers, so the canvas is safe where it sits.

**Locale lives on the FIELD, not in a parallel file per language.** A translatable field is
`Localized<T> = Record<Lang, T>` right where it already was, in `data/`. The alternative —
`i18n/zh-TW.ts` mirroring the data's shape — duplicates the *structure*, so an album or a
slide added in English can go silently missing in Korean. Here that is a compile error,
because `Record<Lang, T>` has no optional members: **`npm run typecheck` is what proves every
locale is complete.** It also keeps everything that is not copy — ids, filenames, dates,
`accent` and `tone` slots — single-valued, so a load-bearing filename cannot drift between
languages. (The example this used to give was `slide-2-photo.JPG`'s uppercase extension; the
WebP conversion retired that particular hazard, but the argument is about filenames in
general and still stands.)

Resolution is at the call site through `useT()`, `accentVar()`'s idiom one layer over:
`{t(member.role)}`. `localize()` beside it is the pure, React-free form.

`Localized` is generic because CONCEPT's panels are `ReactNode`. Their copy carries inline
`<Hi>` emphasis and **which phrase is emphasised moves between languages**, so splitting the
string around a marker would force all three to share one word order.

### What is deliberately NOT translated

Section **01 VISUAL**, the **boot terminal** (`BOOT_LINES` / `LOADING` — it reads as machine
output, and a log that says `OK` in three languages stops reading as one), **every
`SectionHeader`'s `title` and `accentTitle`**, the **marquee**, **EVENTS' slide `eyebrow`,
`heading` and `label`**, and all **proper nouns**.
That last one takes `data/albums.ts` out entirely: album titles, track titles and `korean` are
all names. It also keeps NMIXX, NSWER, MIXX POP, JYP and the campaign titles Latin *inside*
the translated prose — they read as untranslated because they are.

**Three things came OFF that list, and the line they draw is name versus caption.** A section's
display heading is its NAME, set in a Latin-only face; the words a reader *navigates* by are
captions about it, and those are translated: the six **section-bar tab labels**
(`SECTION_TABS[].label`, including BON VOYAGE → 啟航 / 출항), the **eyebrow's topic** — the part
after `SECTION xx ::` — and **`ALBUMS_HINT`**, which is the only affordance the ring has for a
touch reader and so has to be understood rather than recognised. Section 06 is therefore no
longer wholly excluded: its eyebrow follows the language while everything else in it does not.

**The `SECTION xx ::` prefix itself stays English, and `SectionHeader` composes it.** The
component already takes `num` for the ghost numeral, so it takes a localized `topic` and builds
the caption from the two — the number is written once per section rather than twice, and the
caption cannot drift out of step with the numeral beside it. `sectionEyebrow(num, topic)` is
exported from the same file for `EventsTitle`, which renders the same caption over the reel's
title slide and has no `SectionHeader` to get it from. That eyebrow goes through
**`ScrambleText`**, which decodes a string as one run and preserves character count — not
`ScrambleWords` — so translating it needed no segmenter work at all, and `EventsTitle`'s
module-scope `planWords` call for the English display lines is untouched.

The exclusions are recorded at the top of `data/site.ts` and `data/ui.ts` so nobody
"completes" them by mistake. `MARQUEE_PHRASE` being out is also why `--font-marquee` is the
one font stack with no CJK fallback.

Chrome and component labels that used to be literals in JSX now live in **`data/ui.ts`** —
`data/` stays the only place words are written, and a translator never has to open a
component. `aria-label`s are translated with the visible text: a 繁中 page announcing "Close
album details" in English is half-translated.

**繁中 is the source for the member bios, and all three now carry the same detail.** The 繁中
is written by hand and both 한국어 and English follow it in full. The English used to be the
shorter original, left that way by request — that was **reversed**, so an `en` or `ko` running
short of its 繁中 is now a bug rather than the intent. Read the Chinese when you touch one of
the three, and move all three together.

Length costs no layout: the modal's profile pane scrolls, and it carries the same chevron cue
`AlbumPopover`'s track list does — one `useScrollHint` keyed on the member (a language switch
swaps the whole bio with no scroll event to re-measure from), and a row gated on `overflows`
rather than `showHint` so reaching the bottom does not collapse it and jump the panel shorter
under the cursor. The chevron is `text-ink-label` rather than the member's accent, for the
reason the `<h3>` beside it already gives.

**Some labels stay English, and they are a separate export rather than three copies of one
string.** `UI_FIXED` in `data/ui.ts` holds `TOTAL UNITS`, `Click Me!` and the catch-game's own
words (`PLAY A GAME`, `PAUSE`, `CATCH` / `AVOID`, `SCORE`, `WIN!` / `LOSE`);
`Member.role` and `ALBUMS_HINT` stay plain strings in their own data files. `MEMBER UNIT` was
there until the modal's corner stamp was dropped, and the key went with it. These are
instrument labels and the group's own terminology, in the same register as the boot log — the
roles in particular are the same words on every fansite in every language, and translating
them makes the card look translated rather than read better.

The split is enforced by the types: a `string` in `UI_FIXED` cannot be passed to `t()`, and a
`Localized` in `UI` cannot be rendered without it, so neither group drifts into the other.
**MEMBERS is deliberately mixed** — the role value is English while the field labels around it
(`REAL NAME`, `POSITION`, `BORN`, `PROFILE`), the bio, the flag `alt`s and the close
`aria-label` all follow the language. Three of those four labels are `sr-only` now, which
changes where they are painted and nothing about which group they belong to. Do not "finish"
that in either direction.

### EVENTS is mixed-language, and the segmenter has to know

Only a slide's **`body`** and the photo/video **`alt`s** are localized. The `eyebrow`,
`heading` and `label` are plain strings and stay English: they are instrument captions in the
boot log's register — `FRAME 01`, a three-word frame title, `MEMORABLE :: TRIPS` — and the
body is the only real prose on a slide.

That makes one copy block mixed-language, and all four parts share a **single**
`useTypewriter` stagger. So **`planWords` takes a language per PART**, not one per block. Get
this wrong and the English parts are pushed through `Intl.Segmenter` as Chinese and joined
with the empty separator, so the heading loses its spaces: `World Tour Launch` renders as
`WorldTourLaunch`. `planWords` returns `separators` alongside `words` for the same reason it
returns `total` — a caller must not be able to pair a word list with the wrong gap.

### Word segmentation is the load-bearing part

`ScrambleWords` used to run `text.split(' ')` while its caller ran the same split *again* to
size `useTypewriter`. Two independent splits agree only until they don't — and
**Traditional Chinese has no spaces**, so `split(' ')` returns a whole paragraph as one word:
the block would appear at once instead of typing, and GSAP would churn the entire paragraph.

`i18n/segment.ts` now owns the one definition of a word. `planWords()` returns the words
**and** the count from a single pass, and the caller hands the same array to both — so they
cannot disagree by construction. `en` and `ko` keep `split(' ')` byte-for-byte (Korean is
space-delimited), which is what makes it provable that none of the reel's measured timings
moved. `zh-TW` uses `Intl.Segmenter` (platform API, no dependency; `ES2022.Intl` is in
`tsconfig`'s `lib` for the type alone, `target` stays ES2020).

**Trailing whitespace is lifted out of the word's box, and that one is a trap.** A Chinese
line contains real spaces around the Latin it embeds, and segmentation leaves them on the end
of the segment before them. Left inside the word's `inline-block` they are *stripped* — CSS
removes white space at the end of a line box, and that box is its own inline formatting
context — so `巡演 EPISODE` renders as `巡演EPISODE`. `ScrambleWords` splits the trailing
space off and renders it in the separator's place. It also keeps the gap out of the scramble,
which preserves character count and would otherwise churn the space into a visible glyph.
English words carry no trailing space, so nothing about English changed.

### Fonts

All four display faces are Latin-only. **Noto Sans TC and Noto Sans KR** are appended to
`--font-title`, `--font-body` and `--font-display`, **TC before KR** — Noto Sans KR also
carries Han glyphs, so KR-first sets Chinese in Korean Han forms.

They are fallbacks, never primary: per-character matching keeps Latin on Pixelify/Orbitron/Neco
and sends only CJK to Noto. **English pays nothing** — Google serves them subsetted by
`unicode-range`, so a page rendering no CJK glyph downloads no CJK file, which is why they are
loaded unconditionally rather than switched on `data-lang`. They ride the **existing** Google
Fonts `<link>`: css2 honours every `family=` param, and the one-family-per-URL limit documented
under Webfonts is a *Fontshare* quirk that does not apply there.

**What moved when the site started opening in 繁中** is who pays, not the arrangement. An
English reader still downloads no CJK file; it is now the *default* page that renders Han on
first paint and pulls the TC subset. That argues for loading them unconditionally rather than
against it — switching the `<link>` on `data-lang` would put the fetch after the pre-paint
script instead of alongside it, on the one language most visitors arrive in.

## Webfonts

Four families, from two hosts, all loaded in `index.html` with `display=swap`. Google Fonts
serves Pixelify Sans (`--font-title`) and Orbitron (`--font-body`); Fontshare serves Array
(`--font-marquee`, the divider band) and **Neco** (`--font-display`, in two faces: Bold Italic
for the ALBUMS wordmark and the EVENTS title, Medium Italic for the five EVENTS frame headings,
and nothing else).

Two things about the Fontshare half are worth knowing before you touch it, because both fail
*silently* — the text simply renders in the fallback face, which looks like a webfont that did
not download rather than like a mistake in the markup.

- **The API honours only the FIRST `f[]` parameter and drops the rest.** Verified against the
  live endpoint: `?f[]=array@400,700&f[]=neco@701` returns Array alone, and the same URL with
  the two swapped returns Neco alone. So every family needs **its own `<link>`** — never fold a
  second one into an existing Fontshare URL. (One `preconnect` covers them all.) A quirk of the
  same endpoint: asking for Array also returns Telma's `@font-face` unasked. Harmless, since
  nothing references it and the file is never fetched.

  That limit is per **family**, not per face. Two weights inside ONE `f[]` are both served —
  `?f[]=neco@501,701` returns the pair — which is how `--font-display` carries two faces on a
  single `<link>`. Verified the same way.
- **`--font-display` loads only Neco's `501` and `701` faces**, i.e. 500 + italic and
  700 + italic, so the **weight class at the call site is what selects between them**:
  `font-medium` gets 500, `font-bold` gets 700. All four call sites carry `italic` plus one of
  the two, and say why — `AlbumRingTitle` and `EventsTitle` at 700, `SlideCopyBlock` and
  `StatementSlide` at 500.

  Omit the weight and CSS matching resolves 400 to the **nearer face, 500** — so a wordmark
  that loses `font-bold` silently renders Medium. Measured: the EVENTS title goes 458px → 437px,
  right family, wrong weight. That hazard is **new**. While `701` was the only face there was
  nothing for the class to choose between, which is why nothing caught it before.

  **It does not fall back to Pixelify Sans, and this file used to say it did.** Font matching
  exhausts the faces *within* a family before moving to the next family in the stack, so even
  with `701` alone a bare `font-display` rendered Neco 701 rather than the fallback. Verified
  in a browser both with one face loaded and with two. `italic` likewise selects nothing today,
  since both loaded faces are already italic — keep it for intent, and so an upright face added
  later is not silently slanted.

  The token itself is only the family name; weight and slant live at the call site. That is why
  adding Medium Italic changed the `<link>` and two classNames, and nothing in
  `styles/tokens/registry.css` but a comment.

Neco's shape is also load-bearing on the ALBUMS side: its ascenders rise *above* its own
capitals, and the wordmark is set mixed-case, so it has descenders that the old all-caps pixel
face did not. That is why `AlbumRingTitle`'s leading is `1` rather than `0.85`, and why
`--album-title-rise` is a **measured** number rather than the closed-form sum in its comment —
the formula gives where the line *box* ends, and the tails of `p` and `y` sit right on that
edge, so the front cover cut straight through them at the derived value.

**`--album-title-size`'s ceiling is a fit, not a taste call**, and it is the one number to
re-check if any of the ring's four geometry knobs move. `album-stage` is `overflow: hidden`, so
the wordmark has to live in the band between that clip edge and the top of the front cover —
**206px** on a wide screen, **114px** on a phone, both measured with the ring held at `0deg`.
Two lines at `leading-[1]` is a box of exactly `2 x --album-title-size`, which is what caps it
at `6rem` / `3rem`; at the old `6.5rem` the box overhung the clip edge by 2px.

Fit the **box**, not the ink. Neco's ink happens to sit ~13px inside its own line box at the
top, which is just enough to hide a box that overhangs — until `font-display: swap` paints the
Pixelify fallback first, whose caps fill the box, and the top of the word is visibly sliced for
as long as the swap takes. A wordmark that looks fine once loaded can still be cut on the way in.

## Deliberately absent

Router · backend/API/auth · state library · UI kit ·
commerce of any kind · real member photography.

**Two things came OFF that list and the entries are gone rather than annotated.** `i18n`
left when the site became trilingual — see **Multilingual** above. `tests` left when Vitest
and Playwright were installed — see **Testing** below. Both are `devDependencies` and
neither reaches the bundle, so the runtime-dependency budget is untouched: `npm test`
and `npm run test:e2e` add nothing a reader downloads.

**"No icon package" used to be on that list.** Section 06's social rail took it off, on
request. It is the one exception and it was made deliberately, so the reasoning is recorded
below rather than left to be rediscovered.

There are **four** runtime *JavaScript* dependencies beyond React. Three of them follow the
same rule — **dynamically imported**, so each lands in its own Vite chunk rather than the
initial bundle.

- `three` — the VISUAL section's 3D hero (`await import('three')`). `@types/three` is a dev
  dependency because `three@0.185` ships no type declarations of its own. Nothing around it —
  no `@react-three/fiber`, no `drei`.

  **Three modules are pulled from it, not one, and the third is mandatory rather than
  optional.** `three` itself, `addons/loaders/GLTFLoader.js`, and
  `addons/libs/meshopt_decoder.module.js`. That last one exists because the GLB is packed
  with `gltfpack -cc`: the file carries `EXT_meshopt_compression`, which GLTFLoader cannot
  decode unaided, so **without `setMeshoptDecoder` the model does not load at all** and the
  hero simply has no submarine in it. Asset and import move together in both directions.
  It adds no npm dependency — it ships inside `three`, from the same `addons` tree the
  loader comes from, and is dynamically imported for the same reason.
- `gsap` — ScrambleTextPlugin, for the boot terminal's text decode. Loaded through the promise
  singleton in `components/ui/ScrambleText.tsx`, so all eight call sites share one fetch and one
  `registerPlugin`. Needs **≥ 3.13**, where the former Club plugins became free on public npm.
  GSAP ships its own types; there is no `@types/gsap`.
- `p5` — the member modal's catch-game, and the **fourth** dependency. Loaded through the same
  promise-singleton shape `ScrambleText` uses, in `components/members/MemberGame.tsx`, so
  opening the game a second time reuses the first fetch and nobody who never presses
  PLAY A GAME downloads it at all. It ships its own types (`p5/types/p5.d.ts`), so there is no
  `@types/p5` — the gsap arrangement, not the three one. **Import the default export**
  (`import('p5').then((m) => m.default)`): the namespace object is not constructible.

  It is the only file on the site that touches p5, and that containment is deliberate. The
  game's rules are in `game/catch.ts`, which is pure and imports nothing; its glyphs are
  Iconify bodies in `data/game-icons.ts`, rasterised for the canvas by `game/icons.ts` — and
  the pre-game legend renders those same bodies through `<Icon>` in the DOM, so the thirteen
  items have one definition and no second p5 instance behind them.
- `@iconify/react` — the four social marks in BON VOYAGE's rail, and the exception to both
  rules above. It is imported **statically**, unlike the other two: the chunking rule exists
  to keep a heavy library out of the initial bundle, and this one costs **+13.5 kB raw /
  +5.7 kB gzipped** measured, against icons that have to paint the instant GO is pressed.

  **Import it from `@iconify/react/offline`.** The default entry carries the machinery for
  fetching icon data from Iconify's API at runtime; the offline entry drops it. That one
  change was worth 4 kB gzipped on its own, and it also means the marks cannot be broken by
  being offline, by the Pages subpath, or by the API being blocked.

  **And never `addCollection`.** Iconify's documented offline route is to import a whole
  `@iconify-json/*` set and register it — but `simple-icons` holds **3,730** icons, well over
  a megabyte, to show four logos. `@iconify-json/simple-icons` is therefore a *dev*
  dependency, and the four icon objects are extracted from it into `data/social-icons.ts` and
  passed straight to `<Icon icon={...} />`, which is equally supported. The bundle carries
  four paths. That file says all of this at the top; keep it there.

  **It renders the nav's theme toggle too, off a SECOND dev-only set.** `@iconify/react` ships
  no icon data at all — it is the renderer — and Simple Icons is brand logos, so it has no sun
  and no moon. `@iconify-json/lucide` is therefore a second *dev* dependency, and its two
  bodies are extracted into `data/theme-icons.ts` by the same rule. Runtime dependencies stay
  at three; the bundle gains two paths. Both bodies paint in `currentColor`, which is what
  keeps the grep invariant intact.

  **And the marquee band's dinosaur, off a THIRD** — `@iconify-json/mdi`, for
  `google-downasaur` in `data/marquee-icon.ts`. Same rule again: dev-only, one body
  extracted, `<Icon icon={...} />`, `currentColor`. Three dev icon sets is not sprawl; it is
  what one renderer over three unrelated icon vocabularies costs, and nothing but the
  extracted paths reaches the bundle.

  **That one went the other way, and the direction is the point.** The band used to carry
  Font Awesome's `person-skating` inlined as `components/ui/SkaterIcon.tsx`, from when the
  project had no icon renderer at all — its header argued, correctly for its time, that
  pulling a package for one glyph would be the first icon dependency. There is a renderer
  now, so the argument inverted: three icon sites sharing one renderer and one data-file
  pattern beats two conventions running side by side. `SkaterIcon` is gone.

  **`google-downasaur` is DEPRECATED upstream**, which is the one thing to know before
  touching `data/marquee-icon.ts`. Pictogrammers added it in MDI 4.9.95 and has marked it for
  removal; it is still shipped and unflagged in 1.2.3. Nothing breaks when it goes — the build
  never reads the dev dependency — but a future *regeneration* of that file will not find it,
  so the path already in the file is the artefact rather than the package. That file says so
  at the top; keep it there.

Keep it at four without a concrete reason. The last one to be added was p5, and the concrete
reason was that the member modal's catch-game was asked for in p5 by name.

The remaining dependency is **CSS only**: `animate.css` (4.x), imported at the top of the `index.css`
barrel and used for the scroll reveals. It ships no JavaScript, so the rule above does not apply
to it — it costs ~24 kB raw / ~3 kB gzipped in the single stylesheet after Lightning CSS minifies
it. Its `--animate-duration` / `--animate-delay` knobs are re-declared as tokens in
`styles/motion.css`, so the timings still live in one place.
