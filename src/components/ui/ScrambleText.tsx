import { useEffect, useRef } from 'react'

/**
 * GSAP is the project's second runtime dependency and, like `three`, it is
 * dynamically imported so it lands in its own Vite chunk instead of the initial
 * bundle. One promise shared by every instance: one fetch, one registerPlugin.
 */
let gsapPromise: Promise<typeof import('gsap').gsap> | null = null

function loadGsap() {
  gsapPromise ??= Promise.all([
    import('gsap'),
    import('gsap/ScrambleTextPlugin'),
  ]).then(([{ gsap }, { ScrambleTextPlugin }]) => {
    gsap.registerPlugin(ScrambleTextPlugin)
    return gsap
  })
  return gsapPromise
}

/**
 * The glyphs the decode churns through. A motion value, but not one `src/styles/`
 * can hold — only JS reads it, and no CSS custom property can feed a GSAP tween.
 * Deliberately letter-free, so a half-finished scramble never reads as a word.
 */
const SCRAMBLE_CHARS = '01<>/\\[]{}=+*#·'

/**
 * Seconds. Longer than AnimationSection's BOOT_STEP_MS, so rows deliberately
 * overlap and the log rolls rather than stutters. Exported so that section can
 * wait out the last row's decode without duplicating the number.
 */
export const SCRAMBLE_DURATION_S = 1.1

interface ScrambleTextProps {
  text: string
  /** Rises once, on this line's step; the decode runs on that edge. */
  active: boolean
  className?: string
  duration?: number
}

/**
 * Decodes `text` out of random characters when `active` rises, GSAP
 * ScrambleText style.
 *
 * React renders the real text, so the DOM is correct before the tween and again
 * after it — GSAP's end state is the same string React put there. That is also
 * the fallback: if the chunk never arrives, or the visitor asked for reduced
 * motion, the text is simply already present and whatever opacity transition
 * wraps this component reveals it on its own.
 */
export function ScrambleText({
  text,
  active,
  className = '',
  duration = SCRAMBLE_DURATION_S,
}: ScrambleTextProps) {
  const ref = useRef<HTMLSpanElement>(null)

  // Warm the chunk during the boot sequence's opening delay — the same reason
  // BootTerminal mounts the submarine long before it is visible.
  useEffect(() => {
    loadGsap().catch(() => {})
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el || !active) return

    // styles/base.css neutralises CSS animation and transition under reduced motion,
    // but a GSAP tween is JS and walks straight past that rule — so check it
    // explicitly, as SubmarineCanvas does for its spin.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let cancelled = false
    let tween: gsap.core.Tween | undefined

    loadGsap()
      .then((gsap) => {
        if (cancelled) return
        tween = gsap.to(el, {
          duration,
          scrambleText: {
            text,
            chars: SCRAMBLE_CHARS,
            revealDelay: 0.25,
            speed: 0.4,
          },
        })
      })
      .catch(() => {})

    return () => {
      cancelled = true
      tween?.kill()
      // Never leave half-decoded glyphs behind for React to inherit.
      el.textContent = text
    }
  }, [active, text, duration])

  return (
    <span ref={ref} className={className}>
      {text}
    </span>
  )
}
