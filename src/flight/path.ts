/**
 * The submarine's flight, as pure maths.
 *
 * No DOM, no three, no React — `anchors.ts` measures the page and this module
 * turns a scroll offset into a pose. Every tunable value lives here, so the
 * shape of the move can be changed without reading a line of WebGL.
 *
 * One continuous cubic Bezier, from the hero's SYS.LOG panel to the concept
 * section's diagram: the sub swings hard left until its hull hangs off the edge
 * of the viewport, then sweeps back and descends onto the dock, shrinking as it
 * goes. It is visible the whole way and never fades.
 *
 * Everything here is a pure function of progress — no accumulators, no state.
 * That is what makes scrubbing back up the page retrace the flight exactly.
 *
 * Screen angles use the DOM convention — `atan2(dy, dx)` with **y down**.
 */

/**
 * Direction the sub leaves the panel in: hard left, barely down. Nearly
 * horizontal, because the leftward reach is the point — see DEPART_REACH.
 */
export const DEPART_ANGLE = 0.93 * Math.PI

/**
 * Direction it is travelling when it reaches the dock: down and to the right,
 * having come back from the left.
 *
 * Shallow on purpose. A steeper arrival makes the curve *steepen* into the dock,
 * which fights the flare below — an aircraft flattens out as it lands, it does
 * not dive in.
 */
export const APPROACH_ANGLE = 0.1 * Math.PI

/**
 * How hard it commits to the approach tangent, as a fraction of the chord.
 *
 * Also capped against the viewport width. Arriving at a shallow down-right
 * angle means the approach control point sits to the LEFT of the dock, and on a
 * narrow layout — where the diagram ends up directly below the hero — that
 * control point is what drags the curve off the left edge, not the departure.
 * Without the cap the swing overshoots on phones no matter how gentle the
 * departure is made.
 */
export const APPROACH_LEAD_RATIO = 0.42
export const APPROACH_LEAD_MIN = 160
export const APPROACH_LEAD_MAX = 620
export const APPROACH_LEAD_WIDTH_CAP = 0.45

/**
 * How far left the model's centre should get at the extreme of its swing.
 *
 * 0 is the left edge of the viewport, so the centre lands ON the edge and about
 * half the hull hangs off it. This is a screen-space goal, which is why the
 * departure lead that achieves it is *solved for* (see `solveDepartLead`)
 * rather than scaled off the chord or off `ax`: no fixed multiplier gets this
 * right at both 1440 and 375, because every term of the Bezier contributes to
 * the leftmost point, not just the one weighted 4/9.
 */
export const DEPART_TARGET_X = 0
export const DEPART_LEAD_MIN = 60
export const DEPART_LEAD_MAX = 4000

/** Docked size as a multiple of the diagram's width — "a little bigger". */
export const DOCK_SIZE_RATIO = 1.15

/** Fraction of the flight over which the parked heading eases onto the path. */
export const LAUNCH_BLEND_END = 0.1

/** Where the nose leaves the travel tangent and eases onto the docked pose. */
export const DOCK_BLEND_START = 0.82

/**
 * Where the nose starts coming up for the landing flare.
 *
 * Scroll-linked, unlike the touchdown spring it precedes: the approach should
 * track the user's scrubbing like the rest of the flight, and a flare is a thing
 * you fly, not a thing that fires.
 */
export const FLARE_START = 0.86

/** Below 1 the sub shrinks fast early and settles gently. 1 is linear. */
export const SCALE_EASE_POWER = 0.8

/**
 * Where in the chrome-adjusted viewport the diagram sits at the moment of
 * arrival. 0.5 = dead centre; lower it to have the sub land earlier.
 */
export const DOCK_VIEWPORT_FRACTION = 0.5

/** Floor on the flight's scroll span, so `endY` can never be zero. */
export const MIN_FLIGHT_SPAN = 240

/* ---------------------------------------------------------------------------
   Leg 2 — the arrival at BON VOYAGE's pad.

   The sub does NOT fly here from the concept dock. A continuous path would
   cross MEMBERS, the pinned ALBUMS and the six-viewport EVENTS reel, where
   EVENTS' opaque z-10 would swallow it for most of the trip. It stays docked at
   CONCEPT, and this leg starts fresh at a point off the left edge of the screen.

   That means there IS a discontinuity, at the scroll where `voyageProgress`
   leaves 0, and the whole design rests on it being invisible: at that moment the
   concept dock is several viewports above the top of the screen and the entry
   point below is off the left edge, so neither is on screen to be seen jumping.
   Re-check that first if either anchor ever moves.
   --------------------------------------------------------------------------- */

/**
 * How far clear of the left edge the sub enters, in multiples of its own box.
 *
 * The entry x is `cx - (innerW + hostSize * this)`, which is chosen to be
 * PROVABLY off-screen rather than approximately so: the pad's centre can be no
 * further right than `innerW`, so the model's right edge lands at worst on
 * `-hostSize / 2`. A fraction-of-viewport offset would only hold while the pad
 * stays centred, and it is what the invisibility above depends on.
 */
export const VOYAGE_ENTRY_CLEAR = 1

/** How far above the pad it enters, in viewport heights. */
export const VOYAGE_ENTRY_RISE = 0.55

/** Direction it is travelling as it comes in: right, and gently down. */
export const VOYAGE_ENTRY_ANGLE = 0.12 * Math.PI

/** How hard it commits to that heading, as a fraction of the chord. */
export const VOYAGE_ENTRY_LEAD_RATIO = 0.45

/** Size on entry, as a fraction of its docked size — small, in the distance. */
export const VOYAGE_ENTRY_SCALE = 0.55

/**
 * Scroll the fly-in takes, in viewport heights.
 *
 * One screen: enough that the approach is a move you watch rather than a jump,
 * short enough that the sub is on the pad well before the pad leaves the top of
 * the screen. The pod of dolphins above is what fills the scroll before it.
 *
 * The pad is the last thing on the page, so how much document sits beneath it
 * decides how high in the viewport it is framed when the sub berths — see
 * `--voyage-tail` in `styles/features/voyage.css`, which carries the measurements.
 */
export const VOYAGE_SPAN_FRACTION = 1

/* ---------------------------------------------------------------------------
   Leg 3 — the departure, on the GO button.

   The one part of the flight that is NOT a function of scroll. It is the same
   exception the touchdown spring makes, for the same reason: a departure that
   only departs as fast as you scroll is not a departure. Everything else here
   stays pure, so scrubbing still retraces legs 1 and 2 exactly.
   --------------------------------------------------------------------------- */

/**
 * How long the departure takes, in ms.
 *
 * Slow enough to read as a craft leaving rather than as one being deleted. The
 * exit curve and its distance are unchanged from the first version; only this
 * clock was raised, so the sub covers the same ground more gently.
 */
export const DEPART_MS = 3200

/**
 * Where it ends up, relative to the pad, in viewport widths and heights.
 *
 * The rise is modest because the CLIMB now happens early - the craft goes up off
 * the berth first and turns over to the right, so the exit point only has to be
 * clear of the right edge rather than high above it.
 */
export const DEPART_EXIT_X = 1.25
export const DEPART_EXIT_RISE = 0.5

/**
 * Heading as it unsticks from the pad: straight up, near enough.
 *
 * Screen angles are DOM convention with **y down**, so -0.5*PI is vertical.
 * Held a few degrees off true vertical so the curve still has a horizontal
 * component to resolve and the lift reads as a craft rising rather than as a
 * rocket launch.
 */
export const DEPART_OFF_ANGLE = -0.46 * Math.PI

/** Heading as it leaves the screen: away to the right, barely climbing. */
export const DEPART_AWAY_ANGLE = -0.04 * Math.PI

/**
 * Lead on both ends of the exit curve, as a fraction of the chord.
 *
 * This is the knob for how far the rise carries before the curve turns over.
 * Raise it and the craft climbs off the top of the screen before heading right,
 * which reads as two separate moves rather than one; 0.26 keeps the whole arc
 * on screen at 1440x900 - measured, by sampling the layer across the departure.
 */
export const DEPART_LEAD_RATIO = 0.26

/** Size as it goes, as a fraction of its docked size. */
export const DEPART_EXIT_SCALE = 0.3

/**
 * Gap with no scroll event that counts as "stopped", in ms. Below ~140 the
 * gaps in trackpad momentum register as stops and the loiter flickers.
 */
export const IDLE_MS = 150

/** Measured page geometry. All positions are document-space. */
export interface FlightAnchors {
  /** Origin (SYS.LOG marker) centre. */
  ax: number
  ay: number
  /** Dock (MixxDiagram) centre. Equal to the origin when there is no dock. */
  bx: number
  by: number
  /** Px the model renders at when parked — the marker box's width. */
  restSize: number
  /** Px it renders at once docked. */
  dockSize: number
  /** The canvas box's fixed px size. Every `scale` below is a fraction of it. */
  hostSize: number
  /** Scroll offset at which progress reaches 1. */
  endY: number
  /** BON VOYAGE pad centre. Equal to the concept dock when there is no pad. */
  cx: number
  cy: number
  /** Px the model renders at once berthed on the pad. */
  voyageSize: number
  /** Scroll offsets bounding leg 2. `voyageEndY` is infinite with no pad. */
  voyageStartY: number
  voyageEndY: number
  /** Departure lead, solved by `solveDepartLead` so the swing hits its target. */
  departLead: number
  innerW: number
  innerH: number
}

export interface FlightPose {
  /** Document-space centre. */
  x: number
  y: number
  /** Multiplier on `hostSize`. */
  scale: number
  /** 0 to 1 as the parked heading eases onto the path tangent. */
  launchBlend: number
  /** 0 to 1 across the docking blend; 0 before it starts. */
  dockBlend: number
  /** 0 to 1 as the nose comes up for the flare; 0 before it starts. */
  flare: number
  /** Path velocity, DOM convention. */
  vx: number
  vy: number
  /** d(heading)/dp — the curvature term the bank rides on. */
  turn: number
}

export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value
}

export function clamp01(value: number): number {
  return clamp(value, 0, 1)
}

export function smoothstep(value: number): number {
  return value * value * (3 - 2 * value)
}

/** 0 below `from`, 1 above `to`, smooth in between. */
export function ramp(value: number, from: number, to: number): number {
  if (to <= from) return value >= to ? 1 : 0
  return smoothstep(clamp01((value - from) / (to - from)))
}

export function flightProgress(scrollY: number, anchors: FlightAnchors): number {
  return clamp01(scrollY / anchors.endY)
}

const DEPART_DX = Math.cos(DEPART_ANGLE)
const DEPART_DY = Math.sin(DEPART_ANGLE)
const APPROACH_DX = Math.cos(APPROACH_ANGLE)
const APPROACH_DY = Math.sin(APPROACH_ANGLE)

/**
 * The pose at progress `p`, on a cubic Bezier whose endpoint tangents are the
 * two angles above.
 *
 * Prescribing the tangents and deriving the control points — rather than
 * picking control points and reading the tangent back off — makes the departure
 * and approach directions design constants, and guarantees the derivative can
 * never vanish: `|C'(0)| = 3*Ld` and `|C'(1)| = 3*La`, both held away from zero
 * by the LEAD_MIN clamps even if the two anchors measure to the same point.
 */
function approachLead(anchors: FlightAnchors): number {
  const chord = Math.hypot(anchors.bx - anchors.ax, anchors.by - anchors.ay)
  const cap = Math.min(APPROACH_LEAD_MAX, anchors.innerW * APPROACH_LEAD_WIDTH_CAP)
  return clamp(APPROACH_LEAD_RATIO * chord, Math.min(APPROACH_LEAD_MIN, cap), cap)
}

/**
 * One cubic leg: the two endpoints, the two control points that prescribe its
 * end tangents, and the scale at either end.
 *
 * Extracted so all three legs share one set of maths. Leg 1 builds this from
 * exactly the constants it always used, so the refactor cannot change a pixel
 * of the flight to CONCEPT — the numbers moved, the values did not. Verified by
 * measurement: the sub still lands 0,0 against the concept marker.
 */
interface Segment {
  ax: number
  ay: number
  bx: number
  by: number
  p1x: number
  p1y: number
  p2x: number
  p2y: number
  fromScale: number
  toScale: number
}

/** The pose at `p` along one segment. Pure, and the only place the cubic lives. */
function cubicPose(seg: Segment, p: number): FlightPose {
  const { ax, ay, bx, by, p1x, p1y, p2x, p2y } = seg

  const u = 1 - p
  const uu = u * u
  const pp = p * p

  const x = uu * u * ax + 3 * uu * p * p1x + 3 * u * pp * p2x + pp * p * bx
  const y = uu * u * ay + 3 * uu * p * p1y + 3 * u * pp * p2y + pp * p * by

  const vx = 3 * uu * (p1x - ax) + 6 * u * p * (p2x - p1x) + 3 * pp * (bx - p2x)
  const vy = 3 * uu * (p1y - ay) + 6 * u * p * (p2y - p1y) + 3 * pp * (by - p2y)

  const accX = 6 * u * (p2x - 2 * p1x + ax) + 6 * p * (bx - 2 * p2x + p1x)
  const accY = 6 * u * (p2y - 2 * p1y + ay) + 6 * p * (by - 2 * p2y + p1y)

  // Curvature, analytic in p: no finite differencing, so scroll quantisation
  // cannot make the bank jitter, and scrubbing is exactly reversible.
  const speedSq = vx * vx + vy * vy
  const turn = speedSq > 1e-6 ? (vx * accY - vy * accX) / speedSq : 0

  return {
    x,
    y,
    scale: seg.fromScale + (seg.toScale - seg.fromScale) * p ** SCALE_EASE_POWER,
    launchBlend: smoothstep(clamp01(p / LAUNCH_BLEND_END)),
    dockBlend: ramp(p, DOCK_BLEND_START, 1),
    flare: ramp(p, FLARE_START, 1),
    vx,
    vy,
    turn,
  }
}

export function flightPose(p: number, anchors: FlightAnchors): FlightPose {
  const { ax, ay, bx, by } = anchors

  const ld = anchors.departLead
  const la = approachLead(anchors)

  return cubicPose(
    {
      ax,
      ay,
      bx,
      by,
      p1x: ax + ld * DEPART_DX,
      p1y: ay + ld * DEPART_DY,
      p2x: bx - la * APPROACH_DX,
      p2y: by - la * APPROACH_DY,
      fromScale: anchors.restSize / anchors.hostSize,
      toScale: anchors.dockSize / anchors.hostSize,
    },
    p,
  )
}

/**
 * Leg 2's progress: 0 until the fly-in begins, 1 once berthed on the pad.
 *
 * Kept separate from `flightProgress` rather than folded into one 0..2 scalar,
 * because the two legs are not continuous — see the note on VOYAGE_ENTRY_CLEAR.
 * A caller reads leg 2 when this is above 0 and leg 1 otherwise, and 0 is
 * exactly what a missing pad returns, so the section degrades to no submarine
 * rather than to a broken one.
 */
export function voyageProgress(scrollY: number, anchors: FlightAnchors): number {
  const span = anchors.voyageEndY - anchors.voyageStartY
  if (!Number.isFinite(span) || span <= 0) return 0
  return clamp01((scrollY - anchors.voyageStartY) / span)
}

const VOYAGE_ENTRY_DX = Math.cos(VOYAGE_ENTRY_ANGLE)
const VOYAGE_ENTRY_DY = Math.sin(VOYAGE_ENTRY_ANGLE)
const DEPART_OFF_DX = Math.cos(DEPART_OFF_ANGLE)
const DEPART_OFF_DY = Math.sin(DEPART_OFF_ANGLE)
const DEPART_AWAY_DX = Math.cos(DEPART_AWAY_ANGLE)
const DEPART_AWAY_DY = Math.sin(DEPART_AWAY_ANGLE)

/** Where leg 2 starts, in document space. Off the left edge, by construction. */
function voyageEntry(anchors: FlightAnchors) {
  return {
    ex: anchors.cx - (anchors.innerW + anchors.hostSize * VOYAGE_ENTRY_CLEAR),
    ey: anchors.cy - anchors.innerH * VOYAGE_ENTRY_RISE,
  }
}

/**
 * The fly-in: off-screen left, down and right onto the pad.
 *
 * No leftward swing to solve for, unlike leg 1 — it is already off the left
 * edge, so the shape is just a runway approach. `APPROACH_ANGLE` is reused
 * deliberately: the arrival should flatten into this pad exactly the way it
 * flattens onto the concept diagram, and the flare and dock blends come free
 * from `cubicPose` for the same reason.
 */
export function voyagePose(p: number, anchors: FlightAnchors): FlightPose {
  const { cx, cy } = anchors
  const { ex, ey } = voyageEntry(anchors)

  const chord = Math.hypot(cx - ex, cy - ey)
  const lead = Math.max(VOYAGE_ENTRY_LEAD_RATIO * chord, APPROACH_LEAD_MIN)
  const cap = Math.min(APPROACH_LEAD_MAX, anchors.innerW * APPROACH_LEAD_WIDTH_CAP)
  const la = clamp(APPROACH_LEAD_RATIO * chord, Math.min(APPROACH_LEAD_MIN, cap), cap)

  const dockScale = anchors.voyageSize / anchors.hostSize

  return cubicPose(
    {
      ax: ex,
      ay: ey,
      bx: cx,
      by: cy,
      p1x: ex + lead * VOYAGE_ENTRY_DX,
      p1y: ey + lead * VOYAGE_ENTRY_DY,
      p2x: cx - la * APPROACH_DX,
      p2y: cy - la * APPROACH_DY,
      fromScale: dockScale * VOYAGE_ENTRY_SCALE,
      toScale: dockScale,
    },
    p,
  )
}

/**
 * Where the departure flies FROM, snapshotted at the moment GO is pressed.
 *
 * A snapshot rather than the live anchors, and that is what lets the pad be
 * replaced by something a different size the instant the button is pressed: the
 * exit curve is anchored to where the berth WAS, so a relayout underneath it
 * cannot move the curve out from under a departure already in flight.
 *
 * `FlightAnchors` satisfies this structurally, so the snapshot is just a copy of
 * these six fields taken on the latch.
 */
export interface DepartFrom {
  cx: number
  cy: number
  voyageSize: number
  hostSize: number
  innerW: number
  innerH: number
}

/**
 * The departure, at `d` from 0 to 1 — the only pose driven by a clock.
 *
 * Off the pad and away to the upper right, shrinking. It is a separate curve
 * rather than leg 2 played backwards: reversing the approach would fly it back
 * out the way it came in, which reads as an undo rather than as leaving.
 */
export function departurePose(d: number, from: DepartFrom): FlightPose {
  const { cx, cy } = from
  const xx = cx + from.innerW * DEPART_EXIT_X
  const xy = cy - from.innerH * DEPART_EXIT_RISE

  const chord = Math.hypot(xx - cx, xy - cy)
  const lead = Math.max(DEPART_LEAD_RATIO * chord, APPROACH_LEAD_MIN)

  const dockScale = from.voyageSize / from.hostSize

  // Ease IN, so the craft lifts gently off the berth and accelerates away rather
  // than covering the rise and the exit at one rate. The pacing belongs here with
  // the rest of the choreography; the loop only ever hands over a linear clock.
  const eased = d * d

  const pose = cubicPose(
    {
      ax: cx,
      ay: cy,
      bx: xx,
      by: xy,
      p1x: cx + lead * DEPART_OFF_DX,
      p1y: cy + lead * DEPART_OFF_DY,
      p2x: xx - lead * DEPART_AWAY_DX,
      p2y: xy - lead * DEPART_AWAY_DY,
      fromScale: dockScale,
      toScale: dockScale * DEPART_EXIT_SCALE,
    },
    eased,
  )

  // A departure has nothing to arrive at, and `cubicPose` scores every leg as
  // though it does. Left alone, `dockBlend` would slerp the nose back onto the
  // berth attitude over the last fifth of the exit - a settle onto the dock it
  // is leaving - and `flare` would bring the nose up for a landing. Both are
  // meaningless here, and both would show the moment the exit were shortened.
  //
  // `launchBlend` is kept, and it is the one that matters: `SubmarineCanvas`
  // uses it to ease OFF the berth attitude, which is what makes this an undock
  // rather than a re-aim. See the note at that call site.
  return { ...pose, dockBlend: 0, flare: 0 }
}

/** Leftmost x the curve reaches for a given departure lead. Sampling beats
 *  solving the cubic's derivative: the minimum can sit at an endpoint. */
function curveMinX(anchors: FlightAnchors, ld: number): number {
  const { ax, bx } = anchors
  const la = approachLead(anchors)
  const p1x = ax + ld * DEPART_DX
  const p2x = bx - la * APPROACH_DX

  let min = Infinity
  for (let i = 0; i <= 48; i += 1) {
    const t = i / 48
    const u = 1 - t
    const x = u * u * u * ax + 3 * u * u * t * p1x + 3 * u * t * t * p2x + t * t * t * bx
    if (x < min) min = x
  }
  return min
}

/**
 * The departure lead that puts the swing's leftmost point on DEPART_TARGET_X.
 *
 * Bisection rather than algebra: the leftmost x falls monotonically as the lead
 * grows, which is all bisection needs, and this runs once per re-measure — not
 * per frame. Clamped, so a viewport where even the minimum lead overshoots
 * simply gets the minimum.
 */
export function solveDepartLead(anchors: FlightAnchors): number {
  if (curveMinX(anchors, DEPART_LEAD_MIN) <= DEPART_TARGET_X) return DEPART_LEAD_MIN
  if (curveMinX(anchors, DEPART_LEAD_MAX) >= DEPART_TARGET_X) return DEPART_LEAD_MAX

  let lo = DEPART_LEAD_MIN
  let hi = DEPART_LEAD_MAX
  for (let i = 0; i < 24; i += 1) {
    const mid = (lo + hi) / 2
    if (curveMinX(anchors, mid) > DEPART_TARGET_X) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}
