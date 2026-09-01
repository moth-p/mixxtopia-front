import { createContext, useContext, type ReactNode } from 'react'
import { useReveal } from '@/hooks/useReveal'

/**
 * Stagger step, in multiples of `--animate-delay`. The step itself is a CSS
 * token (`styles/motion.css`), so the components only say *which* slot they are in.
 */
export type RevealDelay = 0 | 1 | 2 | 3 | 4 | 5

const DELAY_CLASS: Record<RevealDelay, string> = {
  0: '',
  1: 'animate__delay-1s',
  2: 'animate__delay-2s',
  3: 'animate__delay-3s',
  4: 'animate__delay-4s',
  5: 'animate__delay-5s',
}

/**
 * `null` when there is no enclosing group, which is how a <Reveal> knows to
 * observe its own box. Inside a group it is the group's single boolean.
 */
const RevealGroupContext = createContext<boolean | null>(null)

interface RevealGroupProps {
  children: ReactNode
  /** Applied to the wrapper, which is the element in normal flow. */
  className?: string
}

/**
 * One trigger for a whole stack of <Reveal>s.
 *
 * A column of staggered panels observed individually comes in wrong: each panel
 * waits for its *own* box to cross the line, so the second and third arrive one
 * scroll-length after the first and read as catching up late — the stagger you
 * see is the scroll's, not the design's. Observing the column instead starts all
 * of them the moment the group crosses the line, and `animate__delay-*` supplies
 * the stagger, which is what it was for.
 *
 * The trade is that the group's ratio is measured against the column, so a
 * member far below the fold is already revealed when it gets there. That is the
 * point.
 */
export function RevealGroup({ children, className = '' }: RevealGroupProps) {
  const { ref, revealed } = useReveal<HTMLDivElement>()

  return (
    <div ref={ref} className={className}>
      <RevealGroupContext value={revealed}>{children}</RevealGroupContext>
    </div>
  )
}

interface RevealProps {
  children: ReactNode
  /** Which stagger slot this element occupies. */
  delay?: RevealDelay
  /** Applied to the wrapper, which is the element in normal flow. */
  className?: string
}

/**
 * Scroll-triggered Animate.css `fadeInUp` wrapper, repeatable.
 *
 * Held at `opacity-0` until the element is observed in the viewport, then
 * swapped for the animation classes — `animation-fill-mode: both` holds the
 * end state, so it stays put. Once the element leaves the viewport `useReveal`
 * flips back and it returns to `opacity-0`, which strips the animation
 * entirely; re-entering therefore restarts `fadeInUp` from the top rather than
 * finding it already played out. That instant snap is the *only* exit
 * behaviour by design — an exit animation was tried and rejected.
 *
 * Inside a <RevealGroup> the group's boolean replaces the element's own, and no
 * observer is created for it.
 *
 * Dropping `opacity-0` at the same moment the animation is added (rather than
 * leaning on the animation to raise it) is what keeps the copy readable under
 * `prefers-reduced-motion`, where Animate.css cuts the animation to 1ms.
 */
export function Reveal({ children, delay = 0, className = '' }: RevealProps) {
  const group = useContext(RevealGroupContext)
  const { ref, revealed } = useReveal<HTMLDivElement>({ enabled: group === null })

  const motion = (group ?? revealed)
    ? `animate__animated animate__fadeInUp ${DELAY_CLASS[delay]}`
    : 'opacity-0'

  return (
    <div ref={ref} className={`${motion} ${className}`}>
      {children}
    </div>
  )
}
