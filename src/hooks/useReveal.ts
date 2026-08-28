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
 * `rootMargin` pushes the trigger line *below* the fold, so the fade is already
 * running by the time the element arrives on screen. That matters because the
 * animation is not instant: `--animate-duration` is 0.7s and a stagger slot adds
 * up to three more steps on top. Triggering at the fold meant a scroll carried
 * the copy to mid-screen before it had finished fading in, which read as the
 * panels showing up late. The lead-in absorbs that. Only the bottom edge is
 * grown — the top is left alone so the reset still happens at the real edge.
 */
const ROOT_MARGIN = '0px 0px 15% 0px'

/**
 * Asymmetric on purpose: reveal at 10% visible, reset only at 0%. The band
 * between them is a dead zone, so jitter while parked on the trigger line
 * cannot blink the copy in and out — and it puts the reset off screen, which is
 * why the element is never *seen* disappearing.
 *
 * The ratio is relative to the element's own box, so something taller than ten
 * root heights could never reach 10%. Every call site is a section header, a
 * concept panel, or the column the three of them share.
 *
 * It must also stay comfortably above RATIO_EPSILON: at or below it, the
 * `ratio ~= 0` callback fired for every target on first observe would read as a
 * reveal and the whole page would animate in at once, on mount.
 */
const REVEAL_RATIO = 0.1

/**
 * A threshold-crossing callback is allowed to report a ratio a hair *below* the
 * threshold it just crossed, so a strict `>=` can miss the crossing — and if
 * the scroll then stops dead on that line, no further callback comes and the
 * copy stays invisible. Far smaller than the 0.1 gap from the other threshold,
 * so the `ratio ~= 0` entry callback still cannot be mistaken for a reveal.
 */
const RATIO_EPSILON = 0.01

interface RevealOptions {
  /**
   * Set false to skip observing entirely. Used by <Reveal> when it sits inside
   * a <RevealGroup>: the group owns the one observer, and its members take the
   * boolean from it rather than each watching their own box. A hook cannot be
   * called conditionally, so the condition lives here instead.
   */
  enabled?: boolean
}

export function useReveal<T extends HTMLElement = HTMLDivElement>({
  enabled = true,
}: RevealOptions = {}) {
  const ref = useRef<T | null>(null)
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    if (!enabled) return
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
  }, [enabled])

  return { ref, revealed }
}
