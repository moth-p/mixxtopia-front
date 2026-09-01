import { useCallback, useEffect, useState } from "react"
import { chromeHeight, flowTop, prefersReducedMotion } from "@/hooks/viewport"
import type { SectionKey } from "@/types"

/**
 * Tracks which section is currently in view and exposes a smooth-scroll jump.
 *
 * One IntersectionObserver watches every section by `id`, but what it asks is
 * "does this section's box cross the probe line?", not "how much of it can you
 * see". The root margin collapses the viewport to a 1px band, so an entry is
 * intersecting exactly when the probe falls inside it.
 *
 * The ratio test this replaced could not survive the ALBUMS/EVENTS pair, in
 * two separate ways:
 *
 *   - A pinned ALBUMS reads as fully visible even while EVENTS is painted over
 *     the top of it. IntersectionObserver knows nothing about occlusion, so the
 *     tab stayed on 04 for the whole of 05.
 *   - EVENTS's scroll track is eight viewports tall, so its ratio never gets
 *     near 10% and it could not have won a "most visible" contest at all.
 *
 * Ties are broken towards the LAST section in key order, which is the one
 * painted on top — exactly the covering case above.
 */

/** How far down the space below the chrome the probe line sits. */
const PROBE_FRACTION = 0.4

function probeMargin(): string {
  const chrome = chromeHeight()
  const probe = chrome + (window.innerHeight - chrome) * PROBE_FRACTION
  // Top and bottom insets that leave a 1px band at the probe. Rounded, because
  // a fractional margin is rejected in some engines.
  const top = Math.round(probe)
  const bottom = Math.max(0, Math.round(window.innerHeight - probe - 1))
  return `-${top}px 0px -${bottom}px 0px`
}

export function useActiveSection(keys: readonly SectionKey[]) {
  const [active, setActive] = useState<SectionKey>(keys[0])

  useEffect(() => {
    // The margin is computed from innerHeight, so the observer has to be rebuilt
    // when that changes. Kept in a ref-free closure: `connect` owns exactly one
    // observer and `disconnect` is the only way out.
    let observer: IntersectionObserver | null = null
    const crossing = new Set<SectionKey>()

    const pick = () => {
      // Last match wins: with a sticky section covered by a later one, both
      // boxes cross the probe, and the later is the one you can actually see.
      let best: SectionKey | null = null
      for (const key of keys) {
        if (crossing.has(key)) best = key
      }
      if (best) setActive(best)
    }

    const connect = () => {
      observer?.disconnect()
      crossing.clear()
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const key = entry.target.id as SectionKey
            if (entry.isIntersecting) crossing.add(key)
            else crossing.delete(key)
          }
          pick()
        },
        { rootMargin: probeMargin(), threshold: 0 },
      )
      for (const key of keys) {
        const element = document.getElementById(key)
        if (element) observer.observe(element)
      }
    }

    connect()
    window.addEventListener("resize", connect)
    return () => {
      window.removeEventListener("resize", connect)
      observer?.disconnect()
    }
  }, [keys])

  /**
   * Scroll a section to the top of the visible area, below the chrome.
   *
   * This used to be `scrollIntoView({ block: 'start' })` and that could not move
   * the page to ALBUMS. `scrollIntoView` works from the element's RENDERED rect,
   * and ALBUMS is `albums-pin` — sticky under `--chrome-h`, held there by the
   * wrapper `HomePage` puts around it and EVENTS, so its rect top is 108 at every
   * scroll position for the whole of EVENTS. `section-anchor` sets its
   * `scroll-margin-top` to that same 108, so `block: 'start'` asked for a
   * position the element was already in, computed a delta of zero, and the tab
   * did nothing at all. `flowTop` neutralises the stick for one synchronous read
   * and gives the position the section actually occupies in flow.
   *
   * The landing offset is read off the element rather than taken from
   * `chromeHeight()`, because it is not the same for every section:
   * `styles/features/events.css` overrides `#events` to 0 above `48rem`, where
   * the reel is full-bleed. Reading the computed `scroll-margin-top` is what
   * keeps this a drop-in replacement for `block: 'start'` instead of a second
   * place that has to know about that rule.
   */
  const jumpTo = useCallback(
    (key: SectionKey) => {
      const element = document.getElementById(key)
      if (!element) return

      const margin =
        Number.parseFloat(getComputedStyle(element).scrollMarginTop) || 0
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight,
      )
      const top = Math.max(0, Math.min(flowTop(element) - margin, maxScroll))

      // The explicit option beats the `scroll-behavior: auto` that `styles/base.css` sets
      // under `prefers-reduced-motion`, so the preference has to be read here —
      // the same call `useScrollToCentre` makes, and one `scrollIntoView` never
      // gave us the chance to make.
      window.scrollTo({
        top,
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      })
      setActive(key)
    },
    [],
  )

  return { active, jumpTo }
}
