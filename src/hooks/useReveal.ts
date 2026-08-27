import { useEffect, useRef, useState } from 'react'

/**
 * Tracks whether the element is currently revealed, and keeps tracking it.
 *
 * The reveal is repeatable, not a one-shot: leaving the viewport puts the
 * element back to hidden, so scrolling up and back down animates it in again.
 * The observer therefore lives as long as the element does.
 *
 * There is deliberately no exit animation — the reset is an instant, off-screen
 * snap back to `opacity-0`. That is what keeps this a plain boolean: the hidden
 * state is identical to the initial state, so the callback an
 * IntersectionObserver fires for every target on first observe (reporting
 * `isIntersecting: false` for anything below the fold) writes `false` over
 * `false` and React renders nothing. No mount flash to guard against.
 *
 * `rootMargin` pulls the trigger line up off the bottom edge, so text starts
 * moving once it is properly on screen rather than the instant a pixel of it
 * clears the fold.
 */
const ROOT_MARGIN = '0px 0px -12% 0px'

/**
 * Asymmetric on purpose: reveal at 15% visible, reset only at 0%. The band
 * between them is a dead zone, so jitter while parked on the trigger line
 * cannot blink the copy in and out — and it puts the reset off screen, which is
 * why the element is never *seen* disappearing.
 *
 * The ratio is relative to the element's own box, so something taller than the
 * viewport could never reach 15%. Every call site is a section header or a
 * concept panel, all a few hundred pixels tall.
 */
const REVEAL_RATIO = 0.15

/**
 * A threshold-crossing callback is allowed to report a ratio a hair *below* the
 * threshold it just crossed, so a strict `>=` can miss the crossing — and if
 * the scroll then stops dead on that line, no further callback comes and the
 * copy stays invisible. Far smaller than the 0.15 gap from the other threshold,
 * so the `ratio ~= 0` entry callback still cannot be mistaken for a reveal.
 */
const RATIO_EPSILON = 0.01

export function useReveal<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T | null>(null)
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setRevealed((prev) => {
            if (entry.intersectionRatio >= REVEAL_RATIO - RATIO_EPSILON) return true
            if (!entry.isIntersecting) return false
            return prev
          })
        }
      },
      { rootMargin: ROOT_MARGIN, threshold: [0, REVEAL_RATIO] },
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return { ref, revealed }
}
