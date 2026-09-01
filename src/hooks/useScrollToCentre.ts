import { useCallback, useEffect, useRef } from "react"
import { chromeHeight, flowTop, prefersReducedMotion } from "@/hooks/viewport"

/*
 * Motion constants live here rather than in `src/styles/` — the same split
 * `useCarousel.ts`, `useHideOnScroll.ts` and `flight/path.ts` use. Only
 * geometry is a CSS token.
 */

/** Below this the element is already centred and nothing is scrolled. */
const CENTRE_EPSILON_PX = 2

/** A scroll counts as finished after this long with no scroll event. */
const IDLE_MS = 140

/**
 * Hard cap, so a scroll that never settles still opens the panel.
 *
 * 1400 rather than 700 because the corrected sticky target below can be a long
 * way off: clicking an album from the far end of the ALBUMS pin is a ~1544px
 * scroll and takes ~725ms, measured — the old cap fired before the page had
 * stopped and opened the panel mid-glide. It is only a backstop; the idle timer
 * still ends the wait 140ms after the real scroll stops in every normal case.
 */
const MAX_WAIT_MS = 1400

/**
 * Where the page must sit for `element` to be centred in the *visible* area.
 *
 * The top `--chrome-h` of the viewport is covered by the fixed nav and section
 * bar, so centring against `innerHeight` would leave the card sitting half the
 * chrome's height above the middle of what you can actually see.
 *
 * Clamping to the scrollable range happens HERE, before the caller compares
 * against the current position: a card near the very bottom of the document
 * cannot be centred, and an unclamped target would leave the caller waiting
 * MAX_WAIT_MS for a scroll that is never going to happen.
 *
 * The position itself comes from `flowTop`, in `hooks/viewport.ts` — ALBUMS is
 * sticky, so its rect stops moving with the scroll and a target derived from it
 * can never converge. `useActiveSection`'s tab jump was caught by that same rect,
 * which is why the read is shared rather than local to this file.
 */
function centreTarget(element: HTMLElement): number {
  const chrome = chromeHeight()
  const visible = window.innerHeight - chrome
  const height = element.getBoundingClientRect().height
  const wanted = flowTop(element) - chrome - (visible - height) / 2
  const maxScroll = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight,
  )
  return Math.max(0, Math.min(wanted, maxScroll))
}

/**
 * Scrolls an element to the centre of the visible area, then runs a callback.
 *
 * Used by the two "click a card, open its panel" flows. The scroll has to
 * *finish* first in both cases: `MembersSection` locks the page scroll the
 * instant its modal opens (`data-member-modal`, `styles/base.css`), so a scroll
 * started alongside the modal would be cancelled in the next frame.
 *
 * Settling is detected the way `useHideOnScroll` does it — an idle timer
 * re-armed by each scroll event — so it tracks the real smooth scroll instead
 * of a guessed duration. `MAX_WAIT_MS` is the backstop for a user who keeps
 * scrolling by hand and never lets the idle timer expire.
 */
export function useScrollToCentre() {
  const tokenRef = useRef(0)
  const idleRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const capRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const frameRef = useRef<number | null>(null)
  const listenerRef = useRef<(() => void) | null>(null)

  /** Drop the timers and the listener, leaving the token alone. */
  const teardown = useCallback(() => {
    if (idleRef.current !== null) {
      clearTimeout(idleRef.current)
      idleRef.current = null
    }
    if (capRef.current !== null) {
      clearTimeout(capRef.current)
      capRef.current = null
    }
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current)
      frameRef.current = null
    }
    if (listenerRef.current !== null) {
      window.removeEventListener("scroll", listenerRef.current)
      listenerRef.current = null
    }
  }, [])

  /**
   * Abandon a pending run without calling its callback.
   *
   * Bumping the token is what makes this safe against a timer that has already
   * been scheduled but not yet fired — the callback checks the token it was
   * created with and returns if it has moved on.
   */
  const cancel = useCallback(() => {
    tokenRef.current += 1
    teardown()
  }, [teardown])

  const centreThen = useCallback(
    (element: HTMLElement | null, done: () => void) => {
      cancel()

      // Nothing to measure — open anyway rather than swallowing the click.
      if (!element) {
        done()
        return
      }

      const token = tokenRef.current
      const target = centreTarget(element)

      // Already there. Open at once: waiting out the idle timer would read as
      // lag between the click and the panel, which is exactly what
      // `--rise-duration` was tuned down to avoid.
      if (Math.abs(target - window.scrollY) <= CENTRE_EPSILON_PX) {
        done()
        return
      }

      const finish = () => {
        if (token !== tokenRef.current) return
        teardown()
        done()
      }

      // The JS option wins over the `scroll-behavior: auto` that `styles/base.css`
      // sets under `prefers-reduced-motion`, so the query has to be read here
      // or a reduced-motion user still gets a smooth glide.
      const reduced = prefersReducedMotion()
      window.scrollTo({ top: target, behavior: reduced ? "auto" : "smooth" })

      if (reduced) {
        // The jump has already landed; one frame is enough to let it paint
        // before the panel arrives on top of it.
        frameRef.current = requestAnimationFrame(() => {
          frameRef.current = null
          finish()
        })
        return
      }

      const onScroll = () => {
        if (idleRef.current !== null) clearTimeout(idleRef.current)
        idleRef.current = setTimeout(finish, IDLE_MS)
      }

      listenerRef.current = onScroll
      window.addEventListener("scroll", onScroll, { passive: true })

      // Both timers are armed up front. The idle one is re-armed by every
      // scroll event, so it only fires early if the scroll never starts at
      // all; the cap covers the opposite case, a scroll that never stops.
      idleRef.current = setTimeout(finish, IDLE_MS)
      capRef.current = setTimeout(finish, MAX_WAIT_MS)
    },
    [cancel, teardown],
  )

  useEffect(() => cancel, [cancel])

  return { centreThen, cancel }
}
