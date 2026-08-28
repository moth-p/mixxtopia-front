import { useCallback, useEffect, useState } from 'react'
import type { SectionKey } from '@/types'

/** Only used if the token is somehow unreadable; keep in step with --chrome-h. */
const CHROME_FALLBACK = 108

function chromeHeight(): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--chrome-h')
  return Number.parseFloat(raw) || CHROME_FALLBACK
}

/**
 * Tracks which section is currently in view and exposes a smooth-scroll jump.
 *
 * One IntersectionObserver watches every section by `id` and keeps a ratio map,
 * so the *most visible* section wins. (The previous implementation used one
 * observer per section and picked whichever happened to be first in key order,
 * which mislabelled the tab whenever two sections overlapped the viewport.)
 */
export function useActiveSection(keys: readonly SectionKey[]) {
  const [active, setActive] = useState<SectionKey>(keys[0])

  useEffect(() => {
    const ratios = new Map<SectionKey, number>()

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const key = entry.target.id as SectionKey
          ratios.set(key, entry.isIntersecting ? entry.intersectionRatio : 0)
        }

        let best: SectionKey | null = null
        let bestRatio = 0
        for (const key of keys) {
          const ratio = ratios.get(key) ?? 0
          if (ratio > bestRatio) {
            bestRatio = ratio
            best = key
          }
        }
        if (best) setActive(best)
      },
      {
        // Discount the fixed nav + section bar so a section counts as "in view"
        // only once it clears the chrome. Read from the token rather than
        // hard-coded: this number has already drifted once.
        rootMargin: `-${chromeHeight()}px 0px 0px 0px`,
        threshold: [0, 0.1, 0.25, 0.5, 0.75, 1],
      },
    )

    for (const key of keys) {
      const element = document.getElementById(key)
      if (element) observer.observe(element)
    }

    return () => observer.disconnect()
  }, [keys])

  const jumpTo = useCallback((key: SectionKey) => {
    document.getElementById(key)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setActive(key)
  }, [])

  return { active, jumpTo }
}
