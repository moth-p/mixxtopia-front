# The events reel

Split out of `CLAUDE.md`, which keeps the summary and what binds from outside. Read this
before changing `components/events/`, `styles/features/events.css`, `useReel`,
`useLayerFloat` or `useSlideHeights`.

---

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
through `eventsVideoUrl`, `BASE_URL` (`@/base`) like every other asset) and must be **`.mp4`/H.264**:
Firefox will not play a `.mov` at all and Chrome is inconsistent, so a QuickTime file here is
a video that works only on the machine it was tested on. Watch the size too — `public/` is
copied verbatim into `dist`, and **GitHub rejects any file over 100 MB**, so an unconverted
camera master fails the Pages push rather than merely being slow. The current frame came in at
124 MB for 17 seconds and ships as 8.05 MB at 1920x1080, with a 3.35 MB 1280x720 twin in
`public/video/narrow/` for phones - see **The decoded-image budget** (`docs/asset-budget.md`).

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
**The decoded-image budget** (`docs/asset-budget.md`): it is `<picture>` + `media` and *not* `srcset`/`sizes`, because
`w` descriptors are multiplied by the device pixel ratio and a DPR-3 phone would take the full
file anyway; and adding the wrapper broke `.plate-backdrop ~ .plate-photo`, since the two
images are no longer siblings — hence `.plate-grounded` on the plate root and
`.plate-picture { display: contents }`. `onError` stays on the `<img>`, so it still fires for
whichever candidate was actually chosen and a missing narrow variant still reads NO SIGNAL.
`VideoPlate` shares every one of these selectors and is untouched: it has no second source.

---

