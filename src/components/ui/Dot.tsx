import type { CSSProperties } from 'react'
import { accentVar } from '@/theme/accent'
import type { Accent } from '@/types'

interface DotProps {
  accent?: Accent
  /** Diameter in px. Kept as a prop rather than a `size-*` class so callers
   *  cannot collide with the default utility. */
  size?: number
  /** Adds the blinking "live indicator" animation. */
  blink?: boolean
  /** Adds a soft glow in the accent colour. */
  glow?: boolean
  className?: string
  title?: string
}

/** Small status dot — live indicators, member colour chips. */
export function Dot({ accent = 'brand', size = 8, blink, glow, className = '', title }: DotProps) {
  const color = accentVar(accent)
  const style: CSSProperties = { background: color, width: size, height: size }
  if (glow) style.boxShadow = `0 0 6px ${color}`

  return (
    <span
      title={title}
      aria-hidden="true"
      className={`inline-block shrink-0 rounded-full ${blink ? 'animate-blink' : ''} ${className}`}
      style={style}
    />
  )
}
