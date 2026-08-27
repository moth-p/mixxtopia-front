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

export function flightPose(p: number, anchors: FlightAnchors): FlightPose {
  const { ax, ay, bx, by } = anchors

  const ld = anchors.departLead
  const la = approachLead(anchors)

  const p1x = ax + ld * DEPART_DX
  const p1y = ay + ld * DEPART_DY
  const p2x = bx - la * APPROACH_DX
  const p2y = by - la * APPROACH_DY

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

  const restScale = anchors.restSize / anchors.hostSize
  const dockScale = anchors.dockSize / anchors.hostSize

  return {
    x,
    y,
    scale: restScale + (dockScale - restScale) * p ** SCALE_EASE_POWER,
    launchBlend: smoothstep(clamp01(p / LAUNCH_BLEND_END)),
    dockBlend: ramp(p, DOCK_BLEND_START, 1),
    flare: ramp(p, FLARE_START, 1),
    vx,
    vy,
    turn,
  }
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
