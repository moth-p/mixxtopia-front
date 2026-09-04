# The submarine flight

Split out of `CLAUDE.md`, which keeps the rule this used to sit under (no CSS in a `.tsx`)
and the two `getComputedStyle` exceptions. Read this before touching `flight/path.ts`,
`flight/anchors.ts`, `components/three/SubmarineCanvas.tsx`, or either end of the flight —
`ConceptSection`'s dock or `VoyageDock`'s pad.

---

## The flight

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
