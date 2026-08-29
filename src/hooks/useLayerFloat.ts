import { useCallback, useEffect, useRef } from 'react'
import { STATIC_REEL_QUERY, prefersReducedMotion } from '@/hooks/viewport'

/**
 * A slide's float, for the narrow arrangement where the reel is off.
 *
 * Not one slide's: any plate that carries `reel-layer` and a `--depth` floats,
 * and a slide that wants that at this width mounts this hook on its root. Frames
 * 03 and 05 both do.
 *
 * On a wide screen the plates float against the strip: `useReel` writes a damped
 * copy of `--reel-offset` and CSS does the rest. Below `STATIC_REEL_QUERY` there
 * is no strip — the frames are a plain vertical stack and that loop does not run
 * — so the float needs an input of its own. It is the SLIDE's distance from the
 * middle of the screen, damped and written once as `--float-y`.
 *
 * **One number for the whole slide, not one per plate**, and that is the whole
 * design. Measured per plate, the sign came from where each one happened to sit:
 * a plate above the middle drifted one way and one below it the other, so they
 * gathered and parted instead of travelling together. Shared, they all move the
 * same way along the scroll and `--depth` decides only how far — which is also
 * the rule the reel and the album ring already keep, one write per frame however
 * many things derive from it. `--float-y` is a custom property, so the plates
 * inherit it from the root and CSS does the rest — which is also why a slide
 * with two plates needs no more of this hook than a slide with three.
 *
 * It holds no React state and never triggers a render.
 */

/**
 * Seconds for a plate to catch up to its scroll position.
 *
 * A little lazier than the reel's, because the input here is slower: a plate
 * crosses the whole screen over a screen's worth of scrolling, where the strip
 * covers a slide in a fraction of that.
 *
 * This is an accumulator, which the rest of this codebase deliberately avoids —
 * see `useReel`'s FLOAT_TAU for the argument, and for the convergence property
 * that keeps it honest: it always settles onto the pure, position-derived value.
 */
const FLOAT_TAU = 0.22

/** Above this, snap rather than ease. Same reasoning as `useReel`'s. */
const MAX_DT = 0.25

export function useLayerFloat<T extends HTMLElement = HTMLDivElement>() {
  const rootRef = useRef<T | null>(null)
  const frameRef = useRef<number | null>(null)
  const visibleRef = useRef(false)

  /** Width matches and motion is allowed — i.e. this mechanism is the live one. */
  const activeRef = useRef(false)

  /** The damped value, shared by every plate. `null` = snap on the next frame. */
  const floatRef = useRef<number | null>(null)
  const lastRef = useRef(0)

  const stop = useCallback(() => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    frameRef.current = null
    // Forget the damped value, so waking snaps into position rather than easing
    // out of a reading from before the section went off screen.
    floatRef.current = null
  }, [])

  const draw = useCallback(() => {
    const root = rootRef.current
    if (!root || !activeRef.current) return

    const now = performance.now()
    const dt = (now - lastRef.current) / 1000
    lastRef.current = now

    /*
     * The slide's own position, and never a plate's.
     *
     * This loop writes a transform to the plates, and a rect includes it, so
     * measuring one of them would make the target depend on the output and the
     * float would settle on a fixed point of its own rather than on the layout.
     * The root is the element nothing here moves — the same care `useReel` takes
     * in measuring frames with `offsetLeft` rather than rects.
     */
    const centre = root.getBoundingClientRect().top + root.offsetHeight / 2
    const middle = window.innerHeight / 2

    /*
     * Exactly -1 to +1 as the slide crosses the screen, whatever its height.
     *
     * The denominator is the slide PLUS the viewport — the distance its centre
     * travels between "just below the fold" and "just above the top" — which is
     * what keeps the drift the same size on a slide whose copy happens to run
     * long as on one whose copy is short. Dividing by the viewport alone made
     * the amplitude a function of the content.
     */
    const target = (2 * (centre - middle)) / (root.offsetHeight + window.innerHeight)

    const previous = floatRef.current
    floatRef.current = previous === null || dt > MAX_DT
      ? target
      : previous + (target - previous) * (1 - Math.exp(-dt / FLOAT_TAU))

    root.style.setProperty('--float-y', String(floatRef.current))
  }, [])

  const play = useCallback(() => {
    if (!activeRef.current || !visibleRef.current) return
    if (frameRef.current !== null) return
    frameRef.current = requestAnimationFrame(function tick() {
      draw()
      frameRef.current = visibleRef.current ? requestAnimationFrame(tick) : null
    })
  }, [draw])

  // Sleep while the slide is off screen. Safe for the reason the album carousel
  // documents: this watches an element whose document position the loop never
  // writes — only its children's transforms — so it cannot wedge itself out of
  // view the way gating the submarine's flight on its own layer once did.
  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        visibleRef.current = entry.isIntersecting
        if (entry.isIntersecting) play()
        else stop()
      }
    })
    observer.observe(root)
    return () => {
      observer.disconnect()
      stop()
    }
  }, [play, stop])

  /*
   * Live on both switches, because both can change mid-session: a window can be
   * dragged across the breakpoint, and the OS motion setting can be toggled.
   *
   * Reduced motion is handled HERE rather than left to CSS. The narrow rule that
   * applies the float is more specific than the global
   * `.reel-layer { transform: none }`, so it would win on specificity whatever
   * the source order; not writing the value at all is what actually stops the
   * drift, and `--float-y` then falls back to 0 and the transform is identity.
   */
  useEffect(() => {
    const narrow = window.matchMedia(STATIC_REEL_QUERY)
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')

    const apply = () => {
      activeRef.current = narrow.matches && !prefersReducedMotion()
      if (activeRef.current) {
        play()
      } else {
        stop()
        // Leave nothing behind: on a wide screen these plates are positioned by
        // the reel's own parallax, and a stale inherited value is a trap.
        rootRef.current?.style.removeProperty('--float-y')
      }
    }

    apply()
    narrow.addEventListener('change', apply)
    motion.addEventListener('change', apply)
    return () => {
      narrow.removeEventListener('change', apply)
      motion.removeEventListener('change', apply)
    }
  }, [play, stop])

  // The loop sleeps off screen, so a scroll has to be able to wake it — the same
  // arrangement the reel and the flight both use.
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

  return rootRef
}
