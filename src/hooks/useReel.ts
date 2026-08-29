import { useCallback, useEffect, useRef } from 'react'
import { lerp, reelOffset } from '@/gallery/reel'
import { STATIC_REEL_QUERY } from '@/hooks/viewport'

/**
 * Drives the GALLERY reel: the page's vertical scroll moves the strip sideways.
 *
 * A rAF loop that runs while the section is on screen and sleeps when it is
 * not, the shape `SubmarineCanvas` uses for the flight. An earlier version
 * sampled only inside a `scroll` listener and the strip never moved at all —
 * a driver that can silently receive nothing is not worth the frames it saves.
 * `onScroll` always calls `play()`.
 *
 * **It writes a transform, not `scrollLeft`.** `scrollLeft` is a request: the
 * browser clamps it to a scroll range that only exists if the container really
 * became scrollable, so it can fail without erroring and leave the strip
 * looking dead. A transform is unconditional, and it composites — which is what
 * the motion should feel like anyway.
 *
 * It holds no React state at all and never triggers a render. It used to
 * publish an active-slide index for the copy's entry animation; the copy watches
 * its own box with `useReveal` now, so the index had no readers left.
 */

/**
 * Seconds for the layers slide's plates to catch up to the strip.
 *
 * This is the ONE accumulator in the reel, and it is deliberate — the same
 * exception the flight's touchdown spring makes, for the same reason: a float
 * that only floats as fast as you scroll is not a float. The strip itself, the
 * dwell and every other position here stay pure functions of scroll progress.
 *
 * What makes it safe is that the follower CONVERGES. It always eases onto the
 * pure value, so the instant the scroll stops the plates sit exactly where the
 * un-lagged version put them and scrubbing back up retraces the composition. A
 * float that settles somewhere else means something has started accumulating.
 */
const FLOAT_TAU = 0.18

/**
 * Longer than any real frame, shorter than any real pause. Above it the follower
 * snaps instead of easing: the loop sleeps while the section is off screen, and
 * easing out of a stale value would play a visible catch-up slide the moment you
 * scrolled back to it. It also covers a backgrounded tab and the first frame.
 */
const MAX_DT = 0.25

export function useReel() {
  const trackRef = useRef<HTMLDivElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const railRef = useRef<HTMLUListElement | null>(null)

  /** Pixel offset that centres each frame. Index i is frame i. */
  const targetsRef = useRef<number[]>([])
  const frameRef = useRef<number | null>(null)
  const visibleRef = useRef(false)
  const staticRef = useRef(false)

  /** The damped offset, and the clock it is damped against. `null` = snap. */
  const floatRef = useRef<number | null>(null)
  const lastRef = useRef(0)

  /**
   * How far the strip must travel for frame i to sit in the middle of the panel.
   *
   * `offsetLeft`, not `getBoundingClientRect`: the rail is the offset parent
   * (it is `position: relative`), and offsets are unaffected by the transform
   * this hook is about to write — so measuring never has to reason about where
   * the strip currently is. Rects would have to subtract the live translation.
   */
  const measure = useCallback(() => {
    const rail = railRef.current
    const panel = panelRef.current
    if (!rail || !panel) return
    const half = panel.clientWidth / 2
    targetsRef.current = Array.from(
      rail.children,
      (slide) => (slide as HTMLElement).offsetLeft + (slide as HTMLElement).offsetWidth / 2 - half,
    )
  }, [])

  const stop = useCallback(() => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    frameRef.current = null
    // Forget where the float was. Whatever wakes the loop next starts it from
    // the true offset rather than easing out of a value from minutes ago.
    floatRef.current = null
  }, [])

  const draw = useCallback(() => {
    const track = trackRef.current
    const rail = railRef.current
    if (!track || !rail) return

    if (staticRef.current) {
      // The stacked fallback owns the layout; a stale transform would shift it.
      rail.style.transform = ''
      return
    }

    const targets = targetsRef.current
    if (targets.length === 0) return

    /*
     * Progress through the section. The panel pins at the TOP of the viewport
     * and is a viewport tall, so it stays pinned for the track's height less
     * one screen and `p` runs 0 -> 1 across exactly that span. It is clamped
     * inside `reelOffset`, and the transform is written whether or not the panel
     * is actually stuck — a pin that failed would then still show a moving strip
     * rather than a dead one.
     *
     * These two lines are `reel-panel`'s `top` and `height` restated in JS.
     * There is no way to read a sticky element's threshold back out of the DOM,
     * so the agreement is by hand: change the utility and change this, or the
     * strip finishes its travel before the panel releases and the last frame is
     * snatched away early. It used to subtract `--chrome-h` from both, which is
     * what the panel used to do.
     */
    const span = track.offsetHeight - window.innerHeight
    if (span <= 0) return
    const p = -track.getBoundingClientRect().top / span

    const offset = reelOffset(p, targets.length)
    const index = Math.min(Math.floor(offset), targets.length - 1)
    const next = Math.min(index + 1, targets.length - 1)
    const x = lerp(targets[index], targets[next], offset - index)

    rail.style.transform = `translate3d(${-x}px, 0, 0)`

    /*
     * The strip's position in SLIDE UNITS, for anything inside a slide that
     * wants to move at its own rate. One write, however many slides and layers
     * there are: `GallerySlide` gives each slide its own `--slide-i`, CSS
     * subtracts to get `--slide-d`, and each `reel-layer` scales that by its own
     * `--depth`. The same arrangement `--ring-angle` uses for the album ring,
     * and for the same reason — derived values cannot drift out of step with the
     * one they derive from.
     */
    rail.style.setProperty('--reel-offset', String(offset))

    /*
     * And the same number again, damped, so the layers float onto their
     * positions rather than snapping to them.
     *
     * `1 - exp(-dt / TAU)` rather than a fixed per-frame fraction: the settle
     * then takes the same amount of TIME on a 120Hz screen as on a 60Hz one,
     * where a constant factor would make it twice as fast on the faster screen.
     */
    const now = performance.now()
    const dt = (now - lastRef.current) / 1000
    lastRef.current = now

    if (floatRef.current === null || dt > MAX_DT) floatRef.current = offset
    else floatRef.current += (offset - floatRef.current) * (1 - Math.exp(-dt / FLOAT_TAU))

    rail.style.setProperty('--reel-offset-float', String(floatRef.current))
  }, [])

  const play = useCallback(() => {
    if (staticRef.current || !visibleRef.current) return
    if (frameRef.current !== null) return
    frameRef.current = requestAnimationFrame(function tick() {
      draw()
      // Keep ticking while the section is on screen. The position is a pure
      // function of scroll, so an idle frame costs one rect read.
      frameRef.current = visibleRef.current ? requestAnimationFrame(tick) : null
    })
  }, [draw])

  // Sleep while the section is off screen. Safe here for the reason the album
  // carousel documents: this watches the track, whose document position the loop
  // never writes — only its child's transform. Gating on an element the loop
  // *does* move is the trap the submarine's flight layer once fell into.
  useEffect(() => {
    const track = trackRef.current
    if (!track) return

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        visibleRef.current = entry.isIntersecting
        if (entry.isIntersecting) {
          measure()
          play()
        } else {
          stop()
        }
      }
    })
    observer.observe(track)
    return () => {
      observer.disconnect()
      stop()
    }
  }, [measure, play, stop])

  // Honour the fallback live — a window can be dragged across the breakpoint.
  useEffect(() => {
    const query = window.matchMedia(STATIC_REEL_QUERY)
    const apply = () => {
      staticRef.current = query.matches
      if (query.matches) {
        stop()
        if (railRef.current) railRef.current.style.transform = ''
      } else {
        measure()
        play()
      }
    }
    apply()
    query.addEventListener('change', apply)
    return () => query.removeEventListener('change', apply)
  }, [measure, play, stop])

  useEffect(() => {
    measure()
    play()

    const onResize = () => {
      measure()
      play()
    }

    // The loop sleeps off screen, so a scroll has to be able to wake it — the
    // same reason the flight's `onScroll` always calls `play()`.
    window.addEventListener('scroll', play, { passive: true })
    window.addEventListener('resize', onResize)

    // Catches reflow the window never resizes for: a font landing, or an image
    // arriving and changing a frame's intrinsic width.
    const rail = railRef.current
    const observer = rail ? new ResizeObserver(onResize) : null
    if (rail && observer) observer.observe(rail)

    return () => {
      window.removeEventListener('scroll', play)
      window.removeEventListener('resize', onResize)
      observer?.disconnect()
      stop()
    }
  }, [measure, play, stop])

  return { trackRef, panelRef, railRef }
}
