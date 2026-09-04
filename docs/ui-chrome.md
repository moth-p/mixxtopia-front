# Chrome and scroll mechanics — the bars, the reveals, the ring, the pin

Split out of `CLAUDE.md`, which keeps the invariants these sections rest on. Read this before
touching `Nav`, `SectionBar`, `Footer`'s go-to-top chip, `useReveal`, `useCarousel`,
`useScrollToCentre`, `useActiveSection`, `useHideOnScroll`, or the ALBUMS/EVENTS wrapper in
`HomePage`.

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

