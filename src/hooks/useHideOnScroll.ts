import { useCallback, useEffect, useRef, useState } from 'react'

/*
 * Motion constants live here rather than in `src/styles/` — the same split
 * `useCarousel.ts` and `flight/path.ts` use. Only geometry is a CSS token.
 */

/** A direction must be sustained this far before the state flips. */
const DELTA_PX = 8

/** At or above this scroll position the bar is always shown. */
const REVEAL_ABOVE_PX = 80

/** A scroll counts as finished after this long with no scroll event. */
const IDLE_MS = 140

type Direction = 'up' | 'down'

/**
 * Hides its consumer while the page scrolls down and reveals it on the way up.
 *
 * `DELTA_PX` is the anti-flicker: the flip happens only once the *current*
 * direction has been sustained that far from where it started, so a pixel of
 * jitter or a trackpad rubber-band cannot blink the bar in and out.
 *
 * `hold()` pins it visible until scrolling goes idle. A tab click scrolls
 * *down*, which would otherwise hide the very bar you just clicked; the idle
 * timer is re-armed by each scroll event, so the hold releases when the smooth
 * scroll actually settles rather than after a guessed duration.
 */
export function useHideOnScroll() {
  const [hidden, setHidden] = useState(false)

  const lastY = useRef(0)
  const anchorY = useRef(0)
  const dir = useRef<Direction>('up')
  const holding = useRef(false)
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const releaseAfterIdle = useCallback(() => {
    if (idleTimer.current) clearTimeout(idleTimer.current)
    idleTimer.current = setTimeout(() => {
      holding.current = false
      idleTimer.current = null
    }, IDLE_MS)
  }, [])

  const hold = useCallback(() => {
    holding.current = true
    setHidden(false)
    releaseAfterIdle()
  }, [releaseAfterIdle])

  useEffect(() => {
    lastY.current = window.scrollY
    anchorY.current = window.scrollY

    let frame = 0

    const sample = () => {
      frame = 0
      const y = window.scrollY

      // A held scroll still tracks position, so releasing does not read a stale
      // anchor and flip on the first frame afterwards.
      if (holding.current) {
        lastY.current = y
        anchorY.current = y
        return
      }

      if (y <= REVEAL_ABOVE_PX) {
        setHidden(false)
        dir.current = 'up'
        lastY.current = y
        anchorY.current = y
        return
      }

      const dy = y - lastY.current
      if (dy !== 0) {
        const next: Direction = dy > 0 ? 'down' : 'up'
        if (next !== dir.current) {
          dir.current = next
          anchorY.current = lastY.current
        }
        if (Math.abs(y - anchorY.current) > DELTA_PX) {
          setHidden(next === 'down')
        }
        lastY.current = y
      }
    }

    const onScroll = () => {
      if (holding.current) releaseAfterIdle()
      if (!frame) frame = requestAnimationFrame(sample)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame) cancelAnimationFrame(frame)
      if (idleTimer.current) clearTimeout(idleTimer.current)
    }
  }, [releaseAfterIdle])

  return { hidden, hold }
}
