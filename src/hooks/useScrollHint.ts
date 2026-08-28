import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * How close to the bottom still counts as "at the bottom".
 *
 * `scrollTop` is fractional on hi-dpi and zoomed viewports, so the sum of it
 * and `clientHeight` lands a hair under `scrollHeight` even when the element is
 * scrolled all the way down. Comparing exactly would leave the hint stuck on
 * forever, pointing at content that is already visible.
 */
const EPSILON_PX = 2

/**
 * Scroll state for a capped, overflowing element.
 *
 * `showHint` is true only while there is more content below — the cue itself.
 * `overflows` is true whenever the element scrolls AT ALL, regardless of
 * position, and it is what lets a caller reserve the cue's space up front: the
 * two differ exactly once, at the bottom of the scroll, which is precisely when
 * a caller keying layout off `showHint` alone would collapse the row and jolt
 * everything above it.
 *
 * `key` re-measures when the content changes: the element can be handed a
 * different list while it stays mounted, and no scroll event fires for that.
 */
export function useScrollHint<T extends HTMLElement>(key?: unknown) {
  const ref = useRef<T | null>(null)
  const [state, setState] = useState({ showHint: false, overflows: false })

  const measure = useCallback(() => {
    const el = ref.current
    if (!el) return
    const overflow = el.scrollHeight - el.clientHeight
    // One setState, not two: they are read together on the same render, and
    // splitting them lets a paint land between the pair.
    setState({
      overflows: overflow > EPSILON_PX,
      showHint: overflow - el.scrollTop > EPSILON_PX,
    })
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return

    // Measure up front. A list that does not overflow never fires a scroll
    // event, so waiting for one would leave the hint in its initial state.
    measure()

    el.addEventListener('scroll', measure, { passive: true })
    // Catches reflow the element does not scroll for — the breakpoint that
    // swaps its max-height, or a font finishing loading.
    const observer = new ResizeObserver(measure)
    observer.observe(el)

    return () => {
      el.removeEventListener('scroll', measure)
      observer.disconnect()
    }
  }, [measure, key])

  return { ref, ...state }
}
