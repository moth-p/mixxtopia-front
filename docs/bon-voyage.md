# BON VOYAGE — the pod, the dock, the departure and the rail

Split out of `CLAUDE.md`, which keeps the summary and what binds from outside. The flight's
three-leg model lives in `docs/submarine-flight.md`.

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
`BASE_URL` (`@/base`) like every other asset, so the Pages subpath does not 404 it.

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
carries a measured `148px`, correct only for its own fixed `size-80`, while the berth is a
`clamp()` ranging 144–256px, so its radius is computed from `--voyage-dock-size`.

**Both rings draw their dots with `@utility orbit-dot`, and only the ANGLE is stamped.** Which
of the four a dot is, is data; how far out the ring sits is a design value, so `--orbit-radius`
is declared per ring in that section's own stylesheet — `.mixx-orbit` in `features/concept.css`
at a flat `148px`, `.voyage-orbit` in `features/voyage.css` at `--voyage-dock-size / 2 - 4px`.
The utility deliberately has **no default**: the two rings genuinely disagree — CONCEPT's dots
float 12px inside its border, the berth's touch it — and a default is how the next ring to
forget its own would silently inherit somebody else's. Neither radius is on `:root` for the
same reason. Both transforms used to be written inline in their `.tsx`, which is where the
`-148px` was able to hide.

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

`SITE.version` sits centred at the very bottom of section 06, rendered as `V x.x.x`, the last
thing on the page before the footer's top rule. Nobody edits it by hand any more:
`scripts/version.mjs` raises it together with `package.json` and `package-lock.json` (they had
drifted, 1.0.2 against 1.0.3), and `npm run push` bumps, commits and pushes in one step. The
pre-push hook only guards, because by the time pre-push runs git has fixed what it is pushing,
so a commit made inside the hook would miss that push. It is a HUD `GridLabel`, in the boot log's register beside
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

