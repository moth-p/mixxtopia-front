import { describe, it, expect } from 'vitest'
import {
  DEPART_LEAD_MAX,
  DEPART_LEAD_MIN,
  DOCK_BLEND_START,
  FLARE_START,
  LAUNCH_BLEND_END,
  VOYAGE_ENTRY_CLEAR,
  clamp,
  clamp01,
  departurePose,
  flightPose,
  flightProgress,
  ramp,
  smoothstep,
  solveDepartLead,
  voyagePose,
  voyageProgress,
  type DepartFrom,
  type FlightAnchors,
} from '@/flight/path'

/**
 * A plausible measurement, in the shape `flight/anchors.ts` produces. The
 * numbers are a fixture, not a claim about the real page - every assertion
 * below is about a RELATIONSHIP that must hold for any measurement, so nothing
 * here breaks when the layout moves.
 */
function anchorsFor(innerW: number, innerH: number, over: Partial<FlightAnchors> = {}): FlightAnchors {
  const base: FlightAnchors = {
    ax: innerW * 0.62,
    ay: innerH * 0.45,
    bx: innerW * 0.5,
    by: innerH * 3.1,
    restSize: 260,
    dockSize: 300,
    hostSize: 420,
    endY: innerH * 2.6,
    cx: innerW * 0.5,
    cy: innerH * 11.4,
    voyageSize: 200,
    voyageStartY: innerH * 9.2,
    voyageEndY: innerH * 10.2,
    departLead: 0,
    innerW,
    innerH,
  }
  const merged = { ...base, ...over }
  return { ...merged, departLead: over.departLead ?? solveDepartLead(merged) }
}

const DESKTOP = anchorsFor(1440, 900)
const PHONE = anchorsFor(390, 844)
const VIEWPORTS: ReadonlyArray<readonly [string, FlightAnchors]> = [
  ['1440x900', DESKTOP],
  ['390x844', PHONE],
]

/** Sample points spanning a leg, endpoints included. */
function sweep(steps: number): number[] {
  return Array.from({ length: steps + 1 }, (_, i) => i / steps)
}

describe('scalar helpers', () => {
  it('clamps to the closed interval', () => {
    expect(clamp(5, 0, 10)).toBe(5)
    expect(clamp(-1, 0, 10)).toBe(0)
    expect(clamp(11, 0, 10)).toBe(10)
    expect(clamp01(-0.001)).toBe(0)
    expect(clamp01(1.001)).toBe(1)
  })

  it('smoothsteps with zero derivative at both ends', () => {
    expect(smoothstep(0)).toBe(0)
    expect(smoothstep(1)).toBe(1)
    expect(smoothstep(0.5)).toBeCloseTo(0.5, 12)

    // The flat ends are the point: they are what stop a blend from arriving or
    // leaving with a visible kink.
    const e = 1e-6
    expect(smoothstep(e) / e).toBeLessThan(0.01)
    expect((1 - smoothstep(1 - e)) / e).toBeLessThan(0.01)
  })

  it('ramps 0 below `from` and 1 above `to`', () => {
    expect(ramp(0.2, 0.5, 0.8)).toBe(0)
    expect(ramp(0.5, 0.5, 0.8)).toBe(0)
    expect(ramp(0.9, 0.5, 0.8)).toBe(1)
    expect(ramp(0.65, 0.5, 0.8)).toBeCloseTo(0.5, 12)
  })

  it('degenerates to a step when the ramp has no width', () => {
    // `to <= from` would divide by zero. The guard is what keeps a pose finite
    // when two anchors measure to the same point.
    expect(ramp(0.4, 0.5, 0.5)).toBe(0)
    expect(ramp(0.5, 0.5, 0.5)).toBe(1)
    expect(Number.isFinite(ramp(0.6, 0.8, 0.2))).toBe(true)
  })
})

describe('progress is bounded and monotonic', () => {
  it('clamps flight progress into 0..1', () => {
    expect(flightProgress(-500, DESKTOP)).toBe(0)
    expect(flightProgress(0, DESKTOP)).toBe(0)
    expect(flightProgress(DESKTOP.endY, DESKTOP)).toBe(1)
    expect(flightProgress(DESKTOP.endY * 4, DESKTOP)).toBe(1)
  })

  it('returns 0 for voyage progress when there is no pad', () => {
    // A missing pad leaves `voyageEndY` infinite. Returning 0 is what makes the
    // section degrade to "no submarine here" rather than to a broken pose.
    const noPad = { ...DESKTOP, voyageEndY: Number.POSITIVE_INFINITY }
    expect(voyageProgress(999_999, noPad)).toBe(0)
    expect(voyageProgress(999_999, { ...DESKTOP, voyageEndY: DESKTOP.voyageStartY })).toBe(0)
  })
})

describe('the flight is a pure function of progress', () => {
  /*
   * These functions are pure today, so a forward sweep and a backward sweep
   * trivially agree. That is exactly what makes the test worth having: it is a
   * tripwire for the day someone introduces module-level mutable state. The
   * first version of this flight accumulated its heading and drifted, and the
   * whole design is written to keep that unreachable.
   */
  for (const [name, anchors] of VIEWPORTS) {
    it(`retraces exactly when scrubbed back up at ${name}`, () => {
      const ps = sweep(64)
      const down = ps.map((p) => flightPose(p, anchors))
      const up = [...ps].reverse().map((p) => flightPose(p, anchors))

      for (let i = 0; i < ps.length; i += 1) {
        const a = down[i]
        const b = up[ps.length - 1 - i]
        // Exact equality, not a tolerance. Any drift at all is the bug.
        expect(b.x).toBe(a.x)
        expect(b.y).toBe(a.y)
        expect(b.scale).toBe(a.scale)
        expect(b.turn).toBe(a.turn)
      }
    })

    it(`produces finite, well-formed poses across leg 1 and leg 2 at ${name}`, () => {
      for (const p of sweep(48)) {
        for (const pose of [flightPose(p, anchors), voyagePose(p, anchors)]) {
          for (const v of [pose.x, pose.y, pose.scale, pose.vx, pose.vy, pose.turn]) {
            expect(Number.isFinite(v)).toBe(true)
          }
          expect(pose.scale).toBeGreaterThan(0)
          for (const b of [pose.launchBlend, pose.dockBlend, pose.flare]) {
            expect(b).toBeGreaterThanOrEqual(0)
            expect(b).toBeLessThanOrEqual(1)
          }
        }
      }
    })
  }

  it('lands on its endpoints', () => {
    const start = flightPose(0, DESKTOP)
    const end = flightPose(1, DESKTOP)
    expect(start.x).toBeCloseTo(DESKTOP.ax, 9)
    expect(start.y).toBeCloseTo(DESKTOP.ay, 9)
    expect(end.x).toBeCloseTo(DESKTOP.bx, 9)
    expect(end.y).toBeCloseTo(DESKTOP.by, 9)
    expect(end.scale).toBeCloseTo(DESKTOP.dockSize / DESKTOP.hostSize, 9)
  })

  it('never stalls: the tangent has no zero', () => {
    // |C'(0)| = 3*Ld and |C'(1)| = 3*La, both held off zero by the LEAD_MIN
    // clamps even when the two anchors measure to the same point.
    const degenerate = anchorsFor(1440, 900, { bx: 1440 * 0.62, by: 900 * 0.45 })
    for (const p of sweep(32)) {
      const { vx, vy } = flightPose(p, degenerate)
      expect(Math.hypot(vx, vy)).toBeGreaterThan(0)
    }
  })
})

describe('the blends fire in the documented order', () => {
  it('launches, then docks, then flares', () => {
    expect(flightPose(0, DESKTOP).launchBlend).toBe(0)
    expect(flightPose(LAUNCH_BLEND_END, DESKTOP).launchBlend).toBeCloseTo(1, 9)

    expect(flightPose(DOCK_BLEND_START, DESKTOP).dockBlend).toBe(0)
    expect(flightPose(1, DESKTOP).dockBlend).toBeCloseTo(1, 9)

    // The flare starts AFTER the dock blend: the nose comes up inside the
    // settle, not before it.
    expect(FLARE_START).toBeGreaterThan(DOCK_BLEND_START)
    expect(flightPose(FLARE_START, DESKTOP).flare).toBe(0)
    expect(flightPose(1, DESKTOP).flare).toBeCloseTo(1, 9)
  })
})

describe('the leg-1 to leg-2 handover', () => {
  /*
   * The load-bearing invariant of the whole flight. Leg 2 does not begin where
   * leg 1 ended - a continuous path would cross MEMBERS, the pinned ALBUMS and
   * the six-viewport EVENTS reel, where EVENTS' opaque z-10 would swallow it.
   * So there is exactly one discontinuity, and the whole thing rests on it
   * being invisible: leg 2's entry point must be off the left edge of the
   * screen for ANY pad position, not merely for a centred one.
   *
   * CLAUDE.md says to re-check this first if either marker ever moves. This
   * makes that automatic.
   */
  for (const [name, anchors] of VIEWPORTS) {
    it(`starts leg 2 off the left edge for any pad position at ${name}`, () => {
      // Sweep the pad right across the viewport, including hard against both
      // edges - the case a centred-pad assumption would miss.
      for (let i = 0; i <= 20; i += 1) {
        const cx = (anchors.innerW * i) / 20
        const moved = { ...anchors, cx }
        const pose = voyagePose(0, moved)
        const halfWidth = (pose.scale * moved.hostSize) / 2

        // The craft's RIGHT edge is still left of x = 0.
        expect(pose.x + halfWidth).toBeLessThan(0)
      }
    })

    it(`keeps the entry clear off screen through the opening of leg 2 at ${name}`, () => {
      // Not just at p = 0: the first slice of the approach must stay hidden too,
      // or the jump is merely moved rather than concealed.
      for (const p of [0, 0.01, 0.02, 0.05]) {
        const pose = voyagePose(p, anchors)
        expect(pose.x + (pose.scale * anchors.hostSize) / 2).toBeLessThan(0)
      }
    })
  }

  it('derives the clearance from the host size rather than assuming one', () => {
    // The margin is `innerW + hostSize * VOYAGE_ENTRY_CLEAR` to the LEFT of the
    // pad, so a bigger craft is pushed further out rather than peeking in.
    const big = anchorsFor(1440, 900, { hostSize: 1200 })
    const pose = voyagePose(0, big)
    expect(pose.x + (pose.scale * big.hostSize) / 2).toBeLessThan(0)
    expect(VOYAGE_ENTRY_CLEAR).toBeGreaterThan(0)
  })

  it('ends leg 2 on the pad', () => {
    const end = voyagePose(1, DESKTOP)
    expect(end.x).toBeCloseTo(DESKTOP.cx, 9)
    expect(end.y).toBeCloseTo(DESKTOP.cy, 9)
    expect(end.scale).toBeCloseTo(DESKTOP.voyageSize / DESKTOP.hostSize, 9)
  })
})

describe('the departure', () => {
  const from: DepartFrom = {
    cx: DESKTOP.cx,
    cy: DESKTOP.cy,
    voyageSize: DESKTOP.voyageSize,
    hostSize: DESKTOP.hostSize,
    innerW: DESKTOP.innerW,
    innerH: DESKTOP.innerH,
  }

  it('scores no landing blends', () => {
    /*
     * The departure is the one leg with nothing to arrive at. `cubicPose` scores
     * every leg as though it does, so left alone `dockBlend` would slerp the nose
     * back onto the berth attitude over the last fifth of the exit - a settle
     * onto the dock it is leaving - and `flare` would pitch it up to land.
     */
    for (const d of sweep(24)) {
      const pose = departurePose(d, from)
      expect(pose.dockBlend).toBe(0)
      expect(pose.flare).toBe(0)
    }
  })

  it('keeps launchBlend, which is what makes it an undock', () => {
    // SubmarineCanvas reads this as "ease off the pose it was parked in". It is
    // the one blend that must survive.
    expect(departurePose(0, from).launchBlend).toBe(0)
    expect(departurePose(1, from).launchBlend).toBeCloseTo(1, 9)
  })

  it('starts on the berth it was given, not on the live anchors', () => {
    // The snapshot is what lets the pad be replaced the instant GO is pressed.
    const moved: DepartFrom = { ...from, cx: from.cx + 5000, cy: from.cy - 4000 }
    expect(departurePose(0, moved).x).toBeCloseTo(moved.cx, 9)
    expect(departurePose(0, moved).y).toBeCloseTo(moved.cy, 9)
  })

  it('rises before it runs, and never doubles back left of the berth', () => {
    /*
     * A property of DEPART_OFF_ANGLE (near-vertical) against DEPART_AWAY_ANGLE
     * (near-horizontal), plus the ease-in on `d`. Raising DEPART_LEAD_RATIO too
     * far makes the climb exit the top of the screen before heading right, which
     * reads as two moves rather than one.
     */
    const totalRise = from.cy - departurePose(1, from).y
    const totalRun = departurePose(1, from).x - from.cx
    expect(totalRise).toBeGreaterThan(0)
    expect(totalRun).toBeGreaterThan(0)

    let quarterRiseRunFraction = 1
    for (const d of sweep(200)) {
      const pose = departurePose(d, from)
      // Never left of the berth.
      expect(pose.x).toBeGreaterThanOrEqual(from.cx - 1e-6)
      // Monotonically upward.
      expect(pose.y).toBeLessThanOrEqual(from.cy + 1e-6)

      const rise = (from.cy - pose.y) / totalRise
      if (rise >= 0.25 && quarterRiseRunFraction === 1) {
        quarterRiseRunFraction = (pose.x - from.cx) / totalRun
      }
    }
    // A quarter of the way up, it has barely started travelling.
    expect(quarterRiseRunFraction).toBeLessThan(0.25)
  })

  it('shrinks as it goes', () => {
    expect(departurePose(1, from).scale).toBeLessThan(departurePose(0, from).scale)
  })

  it('eases in rather than moving at one rate', () => {
    // Half the clock has covered well under half the distance.
    const end = departurePose(1, from)
    const mid = departurePose(0.5, from)
    const travelled = Math.hypot(mid.x - from.cx, mid.y - from.cy)
    const total = Math.hypot(end.x - from.cx, end.y - from.cy)
    expect(travelled / total).toBeLessThan(0.5)
  })
})

describe('solveDepartLead', () => {
  it('stays inside its clamps and is deterministic', () => {
    for (const [, anchors] of VIEWPORTS) {
      const lead = solveDepartLead(anchors)
      expect(lead).toBeGreaterThanOrEqual(DEPART_LEAD_MIN)
      expect(lead).toBeLessThanOrEqual(DEPART_LEAD_MAX)
      expect(solveDepartLead(anchors)).toBe(lead)
    }
  })

  it('takes the swing out to the left edge of the screen', () => {
    // The solved lead is what puts the curve's leftmost point on DEPART_TARGET_X,
    // so half the hull hangs off the edge before it turns back.
    let minX = Infinity
    for (const p of sweep(96)) minX = Math.min(minX, flightPose(p, DESKTOP).x)
    expect(minX).toBeLessThan(DESKTOP.ax)
  })

  it('falls back to the minimum lead when the swing already reaches the target without it', () => {
    // A real narrow screen (320x568, checked against PHONE at 390x844 too)
    // does NOT land on the floor - both still need an interpolated lead well
    // above DEPART_LEAD_MIN, because `ax` shrinks with the viewport and the
    // chord to DEPART_TARGET_X shrinks with it. `solveDepartLead`'s early
    // return only fires when DEPART_LEAD_MIN alone already swings the curve's
    // leftmost point past the target - i.e. the origin is already close
    // enough to it - so that is what this constructs, rather than assuming a
    // narrow viewport gets there.
    const alreadyClose = anchorsFor(1440, 900, { ax: 5 })
    expect(solveDepartLead(alreadyClose)).toBe(DEPART_LEAD_MIN)

    // Confirms the premise above rather than asserting it blind: neither
    // stock viewport hits the floor.
    for (const anchors of [DESKTOP, PHONE, anchorsFor(320, 568)]) {
      expect(solveDepartLead(anchors)).toBeGreaterThan(DEPART_LEAD_MIN)
    }
  })
})
