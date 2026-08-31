import { useCallback, useEffect, useRef, type RefObject } from 'react'
import { STATIC_REEL_QUERY } from '@/hooks/viewport'

/**
 * The copy rides up while its frame is eaten, for the narrow arrangement.
 *
 * The phone's version of what frames 01 and 04 do on a wide screen, rotated: the
 * frame holds and the words carry on, keeping pace with the frame arriving over
 * them until they reach the top of their own frame, where they stop and are
 * covered. Here the stack eats from the BOTTOM — a frame pins and the next
 * scrolls up over it — so the copy travels up, and it is frames 02 and 03 that
 * want it, being the two whose copy sits low in the column with room to go.
 *
 * `useLayerFloat`'s sibling and deliberately the same shape: a rAF loop that
 * sleeps off screen, one damped number per slide, no React state, no renders.
 *
 * **How far a frame has been eaten is read straight off the DOM**, with no
 * arithmetic about where the pin began:
 *
 *     eaten = (slide.top + slide.offsetHeight) - next.top
 *
 * Before the frame pins it and its successor are adjacent in flow, so that is
 * exactly 0; while it is pinned its own top is frozen and its successor's keeps
 * rising, so the value grows to the frame's height as it is covered. It works
 * the same for a frame that pins its top and one that pins its bottom, which
 * matters because a sticky element's flow position cannot be read back out of
 * the DOM at all — the trap `useScrollToCentre` documents.
 *
 * **The stopping distance is measured with `offsetTop`, never a rect.** This
 * loop writes a transform to the copy, and a rect would include it, so the
 * target would depend on the output and the copy would settle on a fixed point
 * of its own rather than on the layout. Same care `useLayerFloat` takes in
 * measuring the slide and never a plate, and `useReel` in using `offsetLeft`.
 *
 * It publishes `--copy-rise` on every eaten slide and lets CSS decide who
 * actually moves — the usual split here, and what keeps the list of frames out
 * of JavaScript.
 */

/**
 * Seconds for the copy to catch up to the covering edge.
 *
 * `useReel`'s FLOAT_TAU rather than `useLayerFloat`'s slightly lazier 0.22: this
 * is the phone's version of the desktop copy travel and should feel like it.
 *
 * An accumulator, like both of those, and honest for the same reason — it
 * CONVERGES, so the moment scrolling stops the copy sits exactly where the
 * un-damped value would have put it and scrubbing back retraces. A copy that
 * settles anywhere else means something has started accumulating.
 */
const RISE_TAU = 0.18

/** Above this, snap rather than ease. Same reasoning as `useReel`'s. */
const MAX_DT = 0.25

/** How far `copy` sits below `slide`'s top edge, in flow. */
function riseWithin(copy: HTMLElement, slide: HTMLElement): number {
  let total = 0
  let node: HTMLElement | null = copy
  while (node && node !== slide) {
    total += node.offsetTop
    node = node.offsetParent as HTMLElement | null
  }
  // `node === slide` means the walk terminated on it, which it does because a
  // sticky slide is positioned. If it ever did not, 0 is the safe answer: the
  // copy simply does not move.
  return node === slide ? total : 0
}

export function useCopyRise(railRef: RefObject<HTMLElement | null>) {
  const frameRef = useRef<number | null>(null)
  const visibleRef = useRef(false)
  const activeRef = useRef(false)

  /** The damped value per slide, keyed by index. `null` = snap next frame. */
  const dampedRef = useRef<(number | null)[]>([])
  const lastRef = useRef(0)

  const stop = useCallback(() => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    frameRef.current = null
    // Forget the damped values, so waking snaps into position rather than easing
    // out of a reading from before the section went off screen.
    dampedRef.current = []
  }, [])

  const draw = useCallback(() => {
    const rail = railRef.current
    if (!rail || !activeRef.current) return

    const now = performance.now()
    const dt = (now - lastRef.current) / 1000
    lastRef.current = now

    const slides = Array.from(rail.children) as HTMLElement[]

    slides.forEach((slide, index) => {
      if (!slide.hasAttribute('data-eaten')) return

      const next = slides[index + 1]
      const copy = slide.querySelector<HTMLElement>('.reel-copy')
      if (!next || !copy) return

      const rect = slide.getBoundingClientRect()
      const eaten = rect.top + slide.offsetHeight - next.getBoundingClientRect().top
      const target = Math.max(0, Math.min(eaten, riseWithin(copy, slide)))

      const previous = dampedRef.current[index] ?? null
      const value =
        previous === null || dt > MAX_DT
          ? target
          : previous + (target - previous) * (1 - Math.exp(-dt / RISE_TAU))

      dampedRef.current[index] = value
      slide.style.setProperty('--copy-rise', `${value}px`)
    })
  }, [railRef])

  const play = useCallback(() => {
    if (!activeRef.current || !visibleRef.current) return
    if (frameRef.current !== null) return
    frameRef.current = requestAnimationFrame(function tick() {
      draw()
      frameRef.current = visibleRef.current ? requestAnimationFrame(tick) : null
    })
  }, [draw])

  // Sleep while the reel is off screen. Safe for the reason the album carousel
  // documents: this watches the rail, whose document position the loop never
  // writes — only the transform of a descendant.
  useEffect(() => {
    const rail = railRef.current
    if (!rail) return

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        visibleRef.current = entry.isIntersecting
        if (entry.isIntersecting) play()
        else stop()
      }
    })
    observer.observe(rail)
    return () => {
      observer.disconnect()
      stop()
    }
  }, [railRef, play, stop])

  // Live on the breakpoint: a window can be dragged across it mid-session, and
  // above it the desktop rule owns the copy's travel entirely.
  useEffect(() => {
    const narrow = window.matchMedia(STATIC_REEL_QUERY)

    const apply = () => {
      activeRef.current = narrow.matches
      if (activeRef.current) {
        play()
        return
      }
      stop()
      // Leave nothing behind: on a wide screen the copy is moved by the reel's
      // own rule, and a stale value here would be a trap.
      const rail = railRef.current
      if (!rail) return
      for (const slide of rail.children) {
        ;(slide as HTMLElement).style.removeProperty('--copy-rise')
      }
    }

    apply()
    narrow.addEventListener('change', apply)
    return () => narrow.removeEventListener('change', apply)
  }, [railRef, play, stop])

  // The loop sleeps off screen, so a scroll has to be able to wake it — the same
  // arrangement the reel, the flight and the layer float all use.
  useEffect(() => {
    play()
    window.addEventListener('scroll', play, { passive: true })
    window.addEventListener('resize', play)
    return () => {
      window.removeEventListener('scroll', play)
      window.removeEventListener('resize', play)
      stop()
    }
  }, [play, stop])
}
