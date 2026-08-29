import { useCallback, useEffect, useState } from 'react'
import { chromeHeight } from '@/hooks/viewport'
import type { SectionKey } from '@/types'

/**
 * Tracks which section is currently in view and exposes a smooth-scroll jump.
 *
 * One IntersectionObserver watches every section by `id`, but what it asks is
 * "does this section's box cross the probe line?", not "how much of it can you
 * see". The root margin collapses the viewport to a 1px band, so an entry is
 * intersecting exactly when the probe falls inside it.
 *
 * The ratio test this replaced could not survive the ALBUMS/GALLERY pair, in
 * two separate ways:
 *
 *   - A pinned ALBUMS reads as fully visible even while GALLERY is painted over
 *     the top of it. IntersectionObserver knows nothing about occlusion, so the
 *     tab stayed on 04 for the whole of 05.
 *   - GALLERY's scroll track is eight viewports tall, so its ratio never gets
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
    window.addEventListener('resize', connect)
    return () => {
      window.removeEventListener('resize', connect)
      observer?.disconnect()
    }
  }, [keys])

  const jumpTo = useCallback((key: SectionKey) => {
    document.getElementById(key)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setActive(key)
  }, [])

  return { active, jumpTo }
}
