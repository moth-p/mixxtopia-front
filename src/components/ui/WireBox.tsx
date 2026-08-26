import type { CSSProperties, ElementType, ReactNode } from 'react'
import { accentVar } from '@/theme/accent'
import type { Accent } from '@/types'

interface WireBoxProps {
  children?: ReactNode
  className?: string
  /** Brand slot for the corner brackets. Defaults to the themed label colour. */
  accent?: Accent
  /** Bracket arm length in px. */
  cornerSize?: number
  style?: CSSProperties
  as?: ElementType
}

/**
 * Panel with technical corner brackets.
 *
 * The brackets are drawn by the `wire-corners` utility (eight background
 * gradients on a single pseudo element) rather than four positioned divs —
 * this page renders ~25 of these, so that is ~100 DOM nodes saved.
 */
export function WireBox({
  children,
  className = '',
  accent,
  cornerSize,
  style,
  as: Tag = 'div',
}: WireBoxProps) {
  const wireVars = {
    ...(accent ? { '--wire-color': accentVar(accent) } : null),
    ...(cornerSize ? { '--wire-size': `${cornerSize}px` } : null),
  } as CSSProperties

  return (
    <Tag className={`wire-corners ${className}`} style={{ ...wireVars, ...style }}>
      {children}
    </Tag>
  )
}
