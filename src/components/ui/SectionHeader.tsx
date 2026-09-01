import type { ReactNode } from 'react'
import { GridLabel } from './GridLabel'

/**
 * The HUD caption above a section's heading: a fixed English prefix carrying the
 * section number, then the localized topic.
 *
 * Exported because `EventsTitle` needs the same caption and has no
 * `SectionHeader` to get it from — section 05's header is the reel's title
 * slide. The prefix reads as an instrument label rather than as prose, in the
 * boot log's register, so it stays English in every language; only `topic` is
 * translated. See `SECTION_EYEBROWS` in `data/site.ts`.
 */
export const sectionEyebrow = (num: string, topic: string) => `SECTION ${num} :: ${topic}`

interface SectionHeaderProps {
  /** Oversized ghost numeral, e.g. "02". */
  num: string
  /**
   * The eyebrow's topic ALONE, already localized — `CONCEPT`, `成員單位`.
   *
   * The component composes the caption from this and `num` rather than taking
   * the finished string, so the number is written once per section instead of
   * twice and the caption cannot drift out of step with the numeral beside it.
   */
  topic: string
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
  topic,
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
        <GridLabel text={sectionEyebrow(num, topic)} className="mb-3 block" />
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
