import { useEffect, useState } from 'react'
import { prefersReducedMotion } from '@/hooks/viewport'

/**
 * Reveals `count` items one at a time while `active` is true.
 *
 * Returns how many have landed so far. The caller decides what an item is —
 * `EventsTitle` uses one word — and what "landed" looks like; this only owns
 * the clock.
 *
 * Motion constants live here rather than in `src/styles/`, the same split
 * `useCarousel.ts` and `flight/path.ts` use: a CSS custom property cannot drive
 * a JS timer, and the pace belongs with the mechanism.
 */

/**
 * Milliseconds between words for a short display line — the events reel's title.
 *
 * Deliberately shorter than the scramble each word runs on arrival, so the
 * decodes overlap and the line rolls out rather than stuttering word by
 * finished word — the same call `ScrambleText`'s duration makes against the
 * boot log's step.
 */
export const TITLE_STEP_MS = 200

/**
 * And for a paragraph. A slide's copy block runs to ~35 words; at the title's
 * pace that is seven seconds of typing, far longer than the dwell it has to
 * happen inside. The step has to scale with the length of the thing, which is
 * why it is a parameter rather than one constant for both.
 */
export const COPY_STEP_MS = 45

export function useTypewriter(
  count: number,
  active: boolean,
  stepMs: number = TITLE_STEP_MS,
): number {
  const [typed, setTyped] = useState(0)

  useEffect(() => {
    if (!active) {
      // Reset on the way out, so coming back replays the whole line. The reset
      // happens off screen — `useReveal` only drops to false once the element
      // has left — so nothing is ever seen un-typing itself.
      setTyped(0)
      return
    }

    /*
     * Reduced motion gets the finished line, immediately. A JS timer walks
     * straight past the global `animation-duration: 0.01ms` rule, so the check
     * has to be explicit — the same reason `ScrambleText` and `SubmarineCanvas`
     * both read the query themselves.
     */
    if (prefersReducedMotion()) {
      setTyped(count)
      return
    }

    // Elapsed time against a fixed start, not a per-step accumulator: a long
    // frame or a backgrounded tab then costs no words, it only arrives late.
    const start = performance.now()
    let frame = requestAnimationFrame(function tick(now) {
      const landed = Math.min(count, Math.floor((now - start) / stepMs) + 1)
      setTyped(landed)
      if (landed < count) frame = requestAnimationFrame(tick)
    })

    return () => cancelAnimationFrame(frame)
  }, [active, count, stepMs])

  return typed
}
