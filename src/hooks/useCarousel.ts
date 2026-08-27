import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Ring rotation for the album carousel.
 *
 * One number — the ring angle in degrees — is the whole state, written to a
 * `--ring-angle` custom property from a rAF loop. The ring's own rotation and
 * every card's billboard counter-rotation are both derived from it in CSS, so
 * they cannot fall out of sync. That is why this is a loop rather than a
 * keyframe animation: CSS `calc()` cannot reference an animating transform, so
 * a keyframed ring leaves no way to express the counter-rotation.
 *
 * The angle is continuous and unbounded. It is never normalised, so easing
 * toward a target never has to reason about the 360/0 seam.
 *
 * Tuning knobs live here as constants rather than as CSS tokens, following
 * `flight/path.ts` — the choreography maths owns its own numbers.
 */

/** A full revolution a minute. Slow enough to read, fast enough to notice. */
const DRIFT_DEG_PER_SEC = 6

/** Fraction of the remaining distance closed per frame while snapping. */
const SNAP_EASE = 0.12

/** Below this the snap is finished and the angle is pinned exactly. */
const SNAP_EPSILON_DEG = 0.05

/** Guards against a huge first delta after a background tab or a long frame. */
const MAX_FRAME_MS = 100

/** Drag sensitivity: a full turn is roughly a 1200px sweep. */
const DRAG_DEG_PER_PX = 0.3

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * The angle nearest `from` at which card `index` faces the viewer.
 *
 * Card `index` sits at `index * step` on the ring, so it faces front when the
 * ring is at `-index * step` — plus any whole number of turns. Picking the
 * nearest one is what makes the ring take the short way round instead of
 * unwinding several turns.
 */
function targetAngle(index: number, step: number, from: number): number {
  const base = -index * step
  return base + Math.round((from - base) / 360) * 360
}

export function useCarousel(count: number) {
  const ringRef = useRef<HTMLDivElement | null>(null)
  const angleRef = useRef(0)
  const targetRef = useRef<number | null>(null)
  const pausedRef = useRef(false)
  const frameRef = useRef<number | null>(null)
  const lastRef = useRef<number | null>(null)
  const visibleRef = useRef(true)

  const [front, setFront] = useState(0)

  /** Degrees between neighbouring cards. Geometry, not a design value. */
  const step = count > 0 ? 360 / count : 0

  // `tick` is recreated when `step` changes, and the loop reads it through a
  // ref so a running frame never calls a stale copy.
  const tickRef = useRef<(now: number) => void>(() => {})

  /**
   * Commit an angle: store it, push it to CSS, and surface the front index.
   *
   * Shared by the loop and by dragging. A drag writes through this *directly*
   * rather than scheduling a frame, so the ring tracks the pointer exactly
   * instead of easing a frame behind it.
   */
  const writeRef = useRef<(angle: number) => void>(() => {})

  useEffect(() => {
    writeRef.current = (angle: number) => {
      angleRef.current = angle
      ringRef.current?.style.setProperty('--ring-angle', `${angle}deg`)

      if (step <= 0) return
      const index = ((Math.round(-angle / step) % count) + count) % count
      // Only crosses into React when the integer actually changes — roughly
      // once every few seconds at drift speed, not once a frame.
      setFront((prev) => (prev === index ? prev : index))
    }
  }, [count, step])

  const stop = useCallback(() => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    frameRef.current = null
    lastRef.current = null
  }, [])

  const play = useCallback(() => {
    if (frameRef.current !== null) return
    frameRef.current = requestAnimationFrame(function frame(now) {
      frameRef.current = null
      tickRef.current(now)
    })
  }, [])

  useEffect(() => {
    tickRef.current = (now: number) => {
      const last = lastRef.current
      lastRef.current = now
      const dt = last === null ? 0 : Math.min(now - last, MAX_FRAME_MS)

      const reduced = prefersReducedMotion()
      let angle = angleRef.current
      const target = targetRef.current

      if (target !== null) {
        const remaining = target - angle
        if (Math.abs(remaining) <= SNAP_EPSILON_DEG || reduced) {
          angle = target
          targetRef.current = null
        } else {
          angle += remaining * SNAP_EASE
        }
      } else if (!pausedRef.current && !reduced) {
        angle += (DRIFT_DEG_PER_SEC * dt) / 1000
      }

      writeRef.current(angle)

      // Read AFTER the snap resolves above, so the frame that finishes a snap
      // hands over to the drift instead of parking the loop. Computing this
      // earlier would freeze the ring at the end of every arrow-key nudge.
      const busy = targetRef.current !== null || (!pausedRef.current && !reduced)
      if (busy && visibleRef.current) play()
      else stop()
    }
  }, [count, step, play, stop])

  /**
   * Turn card `index` to the front.
   *
   * `hold` is the invariant that keeps the two dismissal paths honest: the ring
   * is stopped *if and only if* a popover is open. A snap without a hold eases
   * into place and then drifts on by itself, because `targetRef` clears and
   * `pausedRef` was never set.
   */
  const snapTo = useCallback(
    (index: number, hold: boolean) => {
      if (count <= 0) return
      const wrapped = ((index % count) + count) % count
      targetRef.current = targetAngle(wrapped, step, angleRef.current)
      pausedRef.current = hold
      play()
    },
    [count, step, play],
  )

  /** Click: turn card `index` to the front and stop there. */
  const select = useCallback((index: number) => snapTo(index, true), [snapTo])

  /** Arrow keys: step `offset` cards round, then carry on drifting. */
  const nudge = useCallback(
    (offset: number) => {
      if (count <= 0 || step === 0) return
      const current = Math.round(-angleRef.current / step)
      snapTo(current + offset, false)
    },
    [count, step, snapTo],
  )

  /**
   * Drag to spin. `dragMove` takes the total pointer displacement from the grab
   * point, not a per-event delta, so a dropped or coalesced move event cannot
   * accumulate error.
   */
  const dragBaseRef = useRef(0)

  const dragStart = useCallback(() => {
    targetRef.current = null
    pausedRef.current = true
    dragBaseRef.current = angleRef.current
    stop()
  }, [stop])

  const dragMove = useCallback((dx: number) => {
    writeRef.current(dragBaseRef.current + dx * DRAG_DEG_PER_PX)
  }, [])

  const dragEnd = useCallback(() => {
    pausedRef.current = false
    play()
  }, [play])

  /** Let go — the ring drifts on from exactly where it stopped. */
  const resume = useCallback(() => {
    targetRef.current = null
    pausedRef.current = false
    play()
  }, [play])

  // Pause the loop while the carousel is off screen. Unlike the submarine's
  // flight layer, this observer watches an element whose document position the
  // loop never writes — only its children's transforms — so it cannot wedge
  // itself off screen the way gating the flight on its own layer once did.
  useEffect(() => {
    const element = ringRef.current
    if (!element) return

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        visibleRef.current = entry.isIntersecting
        if (entry.isIntersecting) play()
        else stop()
      }
    })

    observer.observe(element)
    return () => {
      observer.disconnect()
      stop()
    }
  }, [play, stop])

  // Honour a live change to the OS reduced-motion setting.
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => play()
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [play])

  return { ringRef, front, step, select, nudge, resume, dragStart, dragMove, dragEnd }
}
