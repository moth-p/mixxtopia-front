import { clamp01, smoothstep } from '@/flight/path'

/**
 * The GALLERY reel's choreography maths.
 *
 * A peer of `flight/path.ts`, and deliberately the same shape: pure functions,
 * no DOM, no React, and every tuning knob in this one file. The section's
 * vertical scroll progress goes in, a horizontal position comes out.
 *
 * The whole point is the *staircase*. Each frame owns an equal slice of the
 * progress; the first TRAVEL_RATIO of that slice eases the strip on to the next
 * frame, and the rest is a plateau where the offset does not change at all — so
 * scrolling through it moves the page but not the strip. That plateau is the
 * dwell, and it is the thing CSS scroll-snap cannot express: a snap container
 * stops on a frame and immediately releases, it never holds.
 *
 *   x |        ______        ______
 *     |       /      \      /      \
 *     |______/        \____/        \___
 *     +--------------------------------> p
 *       dwell  travel  dwell  travel
 *
 * Being a pure function of progress is what makes scrubbing back up retrace the
 * reel exactly, the same property the submarine's flight is written to protect.
 */

/**
 * Fraction of a frame's scroll slice spent parked on it. The rest is the travel
 * to the next one.
 *
 * The dwell comes FIRST in the slice, not last, and that ordering is the whole
 * reason the opening title holds: a slice of travel-then-dwell would set the
 * strip moving the instant the panel pinned, and frame 0 would never be still.
 * The last frame's hold comes free from the clamp at p = 1.
 *
 * This is the one knob that decides the reel's character: lower it towards 0
 * and the strip glides continuously, raise it and it reads as a slideshow that
 * clicks from frame to frame. Above ~0.75 the travel is too fast to follow. At
 * 0.3 roughly a third of each frame's scroll is the hold, so the strip reads as
 * a moving reel with a beat on each photograph rather than a dead stretch.
 */
const DWELL_RATIO = 0.3

/**
 * Where the strip sits at progress `p`, in FRAME UNITS — 0 is the first frame
 * centred, 1 the second, and so on. The caller turns units into pixels, because
 * only it knows how wide the frames actually are.
 *
 * There are `count` slices, one per frame, not `count - 1` gaps between them.
 * The difference is the last frame: give it no slice of its own and it is
 * reached only at p = 1, arriving exactly as the panel unpins — the one
 * photograph in the reel that never gets held. Its slice's travel portion is
 * clamped flat, so the tail reads as a longer hold rather than a jolt.
 */
export function reelOffset(p: number, count: number): number {
  if (count <= 1) return 0
  const last = count - 1
  const scaled = clamp01(p) * count
  const index = Math.min(Math.floor(scaled), last)
  const local = scaled - index
  // The plateau first, then the travel. `clamp01` of the shifted, rescaled
  // local is what flattens everything before DWELL_RATIO into the hold and
  // stretches the eased move across what is left.
  return Math.min(last, index + smoothstep(clamp01((local - DWELL_RATIO) / (1 - DWELL_RATIO))))
}

/** Where the travel is half done — the point the active frame flips. */
const HANDOVER = DWELL_RATIO + (1 - DWELL_RATIO) / 2

/**
 * Which frame is current at progress `p`, and how far through its slice we are.
 *
 * "Current" flips at the midpoint of the travel rather than at a slice edge, so
 * a frame becomes active as it takes the centre of the screen instead of the
 * moment the previous one starts to leave. That is what keeps the caption's
 * entry motion in step with the photograph arriving.
 */
export function frameAt(p: number, count: number): { index: number; local: number } {
  if (count <= 1) return { index: 0, local: clamp01(p) }
  const scaled = clamp01(p) * count
  const base = Math.min(Math.floor(scaled), count - 1)
  const local = scaled - base
  const index = local > HANDOVER ? base + 1 : base
  return { index: Math.min(index, count - 1), local }
}

/** Straight-line blend, for turning frame units into a pixel position. */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export { DWELL_RATIO }
