import { useEffect, type RefObject } from 'react'
import { STATIC_REEL_QUERY } from '@/hooks/viewport'

/**
 * Publishes each frame's own height as `--slide-h`, for the narrow arrangement.
 *
 * Below `STATIC_REEL_QUERY` the frames stop being a strip and become a stack
 * that eats itself: every `[data-eaten]` slide is `position: sticky`, so it
 * holds while the next one scrolls up over it. What that needs — and the only
 * reason this hook exists — is
 *
 *     top: min(0px, calc(100svh - var(--slide-h)))
 *
 * which pins a frame SHORTER than the screen to the top, and lets one TALLER
 * than the screen scroll until its bottom reaches the bottom of the screen
 * before it holds. Without the second half a tall frame pins its top and the
 * rest of it is never seen; frames 02 and 03 are both taller than a short phone.
 *
 * CSS has no unit for "my own height", so the number has to come from here. It
 * is the whole contribution: no state, no render, one custom property per slide.
 *
 * A ResizeObserver rather than a resize listener, because a frame changes height
 * on its own — a webfont landing, the copy finishing its decode, an image
 * arriving — none of which fires a window resize. That is exactly the reflow
 * that would otherwise leave `--slide-h` stale and the pin a few pixels wrong.
 *
 * Gated on the same query string `useReel` and `useLayerFloat` read, so exactly
 * one arrangement is ever live and nothing is observed on a wide screen, where
 * the property is not read at all.
 */
export function useSlideHeights(railRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const rail = railRef.current
    if (!rail) return

    const query = window.matchMedia(STATIC_REEL_QUERY)
    let observer: ResizeObserver | null = null

    /** Drop the property too, so a stale value cannot outlive the arrangement. */
    const clear = () => {
      observer?.disconnect()
      observer = null
      for (const slide of rail.children) {
        ;(slide as HTMLElement).style.removeProperty('--slide-h')
      }
    }

    const connect = () => {
      if (!query.matches) {
        clear()
        return
      }
      if (observer) return

      observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const slide = entry.target as HTMLElement
          // offsetHeight, not the entry's box: it is the integer CSS pixel
          // height sticky actually resolves `top` against, and it includes the
          // border the content box would drop.
          slide.style.setProperty('--slide-h', `${slide.offsetHeight}px`)
        }
      })

      for (const slide of rail.children) observer.observe(slide)
    }

    connect()
    query.addEventListener('change', connect)

    return () => {
      query.removeEventListener('change', connect)
      clear()
    }
  }, [railRef])
}
