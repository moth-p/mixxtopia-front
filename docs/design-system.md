# The design system — tracking, dialogs, the cascade, and the host history

Split out of `CLAUDE.md`, which keeps the two-layer token model, the `@theme inline` warning,
how theming switches, and the rules a change can violate. Read this before adding a token,
changing a dialog's entrance, or touching `src/base.ts`'s `BASE_URL` (and `next.config.ts`'s `basePath`) or `public/_headers`.

---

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


---

## The `style` prop — why the rule is shaped this way

**The test is the property NAME, and it is mechanical.** `style={{ '--depth': 0.4 }}` is data
crossing into CSS; `style={{ transform: 'rotate(90deg) translateY(-148px)' }}` is a stylesheet
written in the wrong language. That second form is exactly how a magic number gets into a
component and then stays there, because nothing greps a `.tsx` for geometry — `-148px` sat in
`ConceptSection` long enough for `VoyageDock` to grow a six-line comment about why it refused
to copy it.

**It is also a CASCADE bug, and that is the half that actually bit.** An inline declaration
outranks every rule in `src/styles/` short of `!important`, so it silently wins arguments it
was never meant to be in. `LayersSlide` wrote its plates' `left` / `top` / `width` inline from
`data/events.ts`; those coordinates are tuned for a 100vw slide, and they beat both
`.reel-layer { width: auto }` and the phone composition's `width: 23%`. On a 390px phone the
three plates rendered at 78, 62 and 94px instead of ~242 — **the stacked composition had been
dead for as long as it had been commented**, and it looked like a design nobody had finished
rather than a rule nobody could see. The coordinates are `--layer-*` now and the placement is
wide-only in `styles/features/events.css`, which is what lets the narrow rules win on plain
specificity.

**The imperative writes are deliberately NOT covered.** `useReel`'s `rail.style.transform`,
`SubmarineCanvas`'s `layer.style.transform`, `useCarousel`'s `--ring-angle`, `Footer`'s
`--footer-h`, `useSlideHeights`' `--slide-h`, `useCopyRise`'s `--copy-rise`, `viewport.ts`'s
stick-neutralising in `flowTop` — those are per-frame or measured-value writes from a render
loop, each already documented, and routing a hot-path transform through a custom property
buys an indirection and nothing else. The rule is about the JSX prop.

`npm run lint:inline-style` enforces it. It joins each file's lines before matching, because
the first version only looked at `style={{` on one line — which missed `LayersSlide`'s
multi-line object and `LoadingScreen`'s conditional `style={offset ? {…}}` entirely, i.e. both
of the two worst offenders. Like `lint:tokens` it is a tripwire rather than a proof: it reads
each prop up to the first `}`, so a declaration hidden behind a `${…}` would slip past.

---

## The third utility collision was a SELECTOR, and it shipped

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

---

## It used to be three hosts and a derived `base`

**It used to be three hosts and a derived `base`, and that is worth knowing before
reintroducing one.** GitHub Pages served this from the `/mixxtopia-front/` subpath, so
`base` was read out of `GITHUB_REPOSITORY`; Vercel served from the root and got `base: '/'`
for free because its builders never set that variable, with a `process.env.VERCEL` guard
beside it for the day someone drove a Vercel deploy from Actions — where the variable *is*
set and every asset would 404 on a green build. Both hosts are retired and the derivation
is gone. Deleting it also fixed something it was quietly doing wrong: `ci.yml` runs
`npm run build` inside Actions, so CI was building a `/mixxtopia-front/` artifact that
production would never serve.

Asset URLs still go through `BASE_URL` from `src/base.ts` (see `MODEL_URL` in
`SubmarineCanvas.tsx`, the favicon in `app/layout.tsx`); under Vite it was
`import.meta.env.BASE_URL` and `%BASE_URL%` in `index.html`. `BASE_URL` is `'/'`, and must stay
equal to `next.config.ts`'s `basePath`. At `/` that resolves to
exactly what a leading slash would, so it is no longer load-bearing — it stays because it
costs nothing and it is the one thing that would let a subpath host work again without
rewriting every asset URL on the site.

---

## The rule as originally stated

Kept verbatim: the `~120 inline style props / two 33-key colour objects` origin is the reason
the rule exists at all.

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

**And the third half is the `style` prop itself: it stamps a CSS custom property, or it is
not used.** A `.tsx` declares no CSS, not just no colour.

**The exception is the whole point of the rule.** Stamping is how per-instance data crosses
into CSS when CSS cannot know it — `--slide-i` (which frame this is), `--icon-i` (which slot
in the stagger), `--depth`, `--layer-*`, `--plate-accent`, `--score-*`, `--orbit-deg`,
`--events-frames`. Every one of those is a number the data owns and a stylesheet cannot
reach. They are right, and several of them are documented at length further down.
