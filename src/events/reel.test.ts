import { describe, it, expect } from 'vitest'
import { DWELL_RATIO, frameAt, lerp, reelOffset } from '@/events/reel'

// `reel.ts` is a pure function of `count` - it has no dependency on
// `data/events.ts` and should not gain one just to size a fixture, so this is
// a representative frame count rather than an import of `SLIDES.length`.
// (It is deliberately NOT a claim about what the reel currently ships with -
// that number is real data and belongs in `locales.test.ts`, tied to `SLIDES`
// directly, which is where it is pinned and kept honest.)
const COUNT = 7

/** Progress at the start of frame `i`'s slice. */
function sliceStart(i: number, count = COUNT): number {
  return i / count
}

describe('reelOffset', () => {
  it('holds the strip completely still through the plateau', () => {
    /*
     * The dwell is the whole reason this is not a CSS scroll-snap container. A
     * snap stops on a frame and releases it in the same instant; it can stop, it
     * can never HOLD. Here the first DWELL_RATIO of every slice must leave the
     * offset EXACTLY unchanged - you keep scrolling and the strip stays parked.
     */
    for (let i = 0; i < COUNT - 1; i += 1) {
      const start = sliceStart(i)
      const parked = reelOffset(start, COUNT)
      expect(parked).toBe(i)

      // Sample right up to the edge of the plateau. Exact equality: an offset
      // that creeps by a fraction of a frame is the failure this catches.
      for (const f of [0, 0.1, 0.25, 0.5, 0.9, 0.999]) {
        const p = start + (DWELL_RATIO * f) / COUNT
        expect(reelOffset(p, COUNT)).toBe(i)
      }
    }
  })

  it('travels for the rest of the slice and arrives on the next frame', () => {
    for (let i = 0; i < COUNT - 1; i += 1) {
      const start = sliceStart(i)
      const midTravel = start + (DWELL_RATIO + (1 - DWELL_RATIO) / 2) / COUNT
      const arrived = sliceStart(i + 1)

      expect(reelOffset(midTravel, COUNT)).toBeGreaterThan(i)
      expect(reelOffset(midTravel, COUNT)).toBeLessThan(i + 1)
      expect(reelOffset(arrived, COUNT)).toBe(i + 1)
    }
  })

  it('gives the last frame a slice of its own', () => {
    /*
     * There are `count` slices, not `count - 1` gaps. Give the last frame no
     * slice and it is reached only at p = 1, arriving exactly as the panel
     * unpins - the one photograph in the reel that never gets held.
     */
    const last = COUNT - 1
    const lastSliceStart = sliceStart(last)

    expect(reelOffset(lastSliceStart, COUNT)).toBe(last)
    // ...and it is still held at the very end, rather than moving past.
    expect(reelOffset(1, COUNT)).toBe(last)
    expect(reelOffset(0.999, COUNT)).toBe(last)
  })

  it('never runs past the last frame', () => {
    for (let i = 0; i <= 400; i += 1) {
      const v = reelOffset(i / 400, COUNT)
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThanOrEqual(COUNT - 1)
    }
  })

  it('increases monotonically', () => {
    let prev = -Infinity
    for (let i = 0; i <= 500; i += 1) {
      const v = reelOffset(i / 500, COUNT)
      expect(v).toBeGreaterThanOrEqual(prev)
      prev = v
    }
  })

  it('retraces exactly when scrubbed back', () => {
    // The reel's version of the flight's purity rule. If it ever drifts,
    // something started accumulating.
    const ps = Array.from({ length: 201 }, (_, i) => i / 200)
    const down = ps.map((p) => reelOffset(p, COUNT))
    const up = [...ps].reverse().map((p) => reelOffset(p, COUNT))
    for (let i = 0; i < ps.length; i += 1) {
      expect(up[ps.length - 1 - i]).toBe(down[i])
    }
  })

  it('clamps progress rather than extrapolating', () => {
    expect(reelOffset(-5, COUNT)).toBe(0)
    expect(reelOffset(5, COUNT)).toBe(COUNT - 1)
  })

  it('degenerates safely for a one-frame or empty reel', () => {
    expect(reelOffset(0.5, 1)).toBe(0)
    expect(reelOffset(0.5, 0)).toBe(0)
  })
})

describe('frameAt', () => {
  it('flips at the midpoint of the travel, not at a slice edge', () => {
    /*
     * "Current" flips as a frame takes the CENTRE of the screen, not the moment
     * the previous one starts to leave. That is what keeps a caption's entry in
     * step with the photograph arriving.
     */
    const handover = DWELL_RATIO + (1 - DWELL_RATIO) / 2

    const justBefore = sliceStart(2) + (handover - 0.02) / COUNT
    const justAfter = sliceStart(2) + (handover + 0.02) / COUNT

    expect(frameAt(justBefore, COUNT).index).toBe(2)
    expect(frameAt(justAfter, COUNT).index).toBe(3)
  })

  it('is parked on frame 0 for the whole of its plateau', () => {
    expect(frameAt(0, COUNT).index).toBe(0)
    expect(frameAt((DWELL_RATIO * 0.9) / COUNT, COUNT).index).toBe(0)
  })

  it('clamps negative progress to frame 0 — which is why useReel needs its own p < 0 test', () => {
    /*
     * `frameAt` clamps, so it answers 0 for any negative progress. Publishing
     * that from first render would fire the title's tween while the section was
     * still screens below the fold, and it would never run again. `useReel`
     * therefore keeps an explicit `p < 0` test so "not reached yet" stays
     * distinct from "on slide 0". This asserts the clamping that makes that
     * separate test necessary - if this ever stops clamping, go and look at the
     * hook before deleting its guard.
     */
    expect(frameAt(-0.5, COUNT).index).toBe(0)
    expect(frameAt(-0.5, COUNT).local).toBe(0)
  })

  it('never reports past the last frame', () => {
    expect(frameAt(1, COUNT).index).toBe(COUNT - 1)
    expect(frameAt(5, COUNT).index).toBe(COUNT - 1)
    for (let i = 0; i <= 300; i += 1) {
      const { index } = frameAt(i / 300, COUNT)
      expect(index).toBeGreaterThanOrEqual(0)
      expect(index).toBeLessThanOrEqual(COUNT - 1)
    }
  })

  it('degenerates safely for a one-frame reel', () => {
    expect(frameAt(0.4, 1)).toEqual({ index: 0, local: 0.4 })
  })
})

describe('lerp', () => {
  it('blends its endpoints', () => {
    expect(lerp(0, 10, 0)).toBe(0)
    expect(lerp(0, 10, 1)).toBe(10)
    expect(lerp(0, 10, 0.25)).toBe(2.5)
    // Unclamped by design - the caller owns the range.
    expect(lerp(0, 10, 2)).toBe(20)
  })
})
