import type { ReactNode } from 'react'
import { GridLabel } from './GridLabel'

interface SectionHeaderProps {
  /** Oversized ghost numeral, e.g. "02". */
  num: string
  /** HUD caption above the heading. */
  eyebrow: string
  /** First heading line. */
  title: string
  /** Second heading line, rendered in the mid accent. */
  accentTitle: string
  /** Renders the short gradient rule beneath the heading. */
  rule?: boolean
  /** Optional right-aligned slot (e.g. a unit counter). */
  aside?: ReactNode
  className?: string
}

/** Shared masthead for the numbered home sections. */
export function SectionHeader({
  num,
  eyebrow,
  title,
  accentTitle,
  rule,
  aside,
  className = '',
}: SectionHeaderProps) {
  return (
    <div className={`flex items-start gap-6 ${className}`}>
      <div
        className="hidden font-title text-[120px] leading-[0.85] text-section-num select-none lg:block"
        aria-hidden="true"
      >
        {num}
      </div>
      <div className="flex-1">
        <GridLabel text={eyebrow} className="mb-3 block" />
        <h2 className="mb-4 font-title text-5xl tracking-[0.05em] text-ink md:text-6xl">
          {title}
          <br />
          <span className="text-brand-mid">{accentTitle}</span>
        </h2>
        {rule && <div className="h-px w-24 bg-linear-to-r from-brand to-transparent" />}
      </div>
      {aside && <div className="ml-auto hidden text-right md:block">{aside}</div>}
    </div>
  )
}
