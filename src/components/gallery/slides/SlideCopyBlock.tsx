import { GridLabel } from '@/components/ui/GridLabel'
import { ScrambleWords } from '@/components/ui/ScrambleWords'
import { useReveal } from '@/hooks/useReveal'
import { COPY_STEP_MS, useTypewriter } from '@/hooks/useTypewriter'
import type { SlideCopy } from '@/types'

/**
 * Half the boot log's 1.1s. A block runs to ~35 words at a 45ms step, so at the
 * default a couple of dozen would be churning glyphs at once and the paragraph
 * would be unreadable for over a second. Shorter, and each word settles close
 * behind the one before it.
 */
const COPY_SCRAMBLE_S = 0.5

interface SlideCopyBlockProps {
  copy: SlideCopy
  /**
   * This copy sits directly on a photograph, with nothing between them.
   *
   * It then stops following the theme — a picture does not get lighter because
   * the reader chose light mode — and takes a fixed light pair plus a soft
   * shadow instead. `reel-copy-over` in `index.css` owns the actual values.
   */
  over?: boolean
  className?: string
  /** Right-aligned copy, for text set against the right edge of a photograph. */
  align?: 'left' | 'right'
}

/**
 * The parts of a copy block, in render order, with each one's first word's
 * position in the single stagger that runs through all of them.
 *
 * One sequence rather than one per part: separate clocks would restart the
 * count at every part and the heading would open on the same beat as the
 * eyebrow, which is the thing the stagger exists to avoid.
 */
function plan(copy: SlideCopy) {
  const parts = [copy.eyebrow, copy.heading, copy.body, copy.label]
  let running = 0
  const offsets = parts.map((text) => {
    const at = running
    running += text ? text.split(' ').length : 0
    return at
  })
  return { offsets, total: running }
}

/**
 * The words on a slide, in the one arrangement every layout shares.
 *
 * **Everything types in word by word, and every word decodes as it lands** —
 * eyebrow, heading, body and label, on one continuous stagger. There is no fade
 * and no transform: the entry used to be a staggered fall driven by
 * `[data-active]`, and this replaces it outright.
 *
 * `COPY_STEP_MS` is a quarter of the title's step and that is not a detail. A
 * block runs to ~35 words against the title's four; at the title's pace it would
 * still be typing seven seconds later, long after the slide had gone.
 *
 * **The trigger is the viewport.** `useReveal` rather than the reel's active
 * index, for the reason the title gives: the words should run when you can see
 * them, and the reel does not run at all on a phone. It is repeatable, so
 * scrolling away and back replays the block.
 *
 * Colours come from `--copy-ink` / `--copy-ink-muted`, which default to the
 * ordinary theme inks — so a block that is not `over` a photograph renders
 * exactly as it always did, and no colour value lands in this file.
 */
export function SlideCopyBlock({
  copy,
  over = false,
  className = '',
  align = 'left',
}: SlideCopyBlockProps) {
  const right = align === 'right'
  const { offsets, total } = plan(copy)
  const { ref, revealed } = useReveal<HTMLDivElement>()
  const typed = useTypewriter(total, revealed, COPY_STEP_MS)

  return (
    <div
      ref={ref}
      className={`reel-copy ${over ? 'reel-copy-over' : ''} ${right ? 'text-right' : ''}
        ${className}`}
    >
      {copy.eyebrow && (
        <GridLabel text={copy.eyebrow} tone="strong" className="mb-3 block">
          <ScrambleWords text={copy.eyebrow} typed={typed} offset={offsets[0]} total={total} duration={COPY_SCRAMBLE_S} />
        </GridLabel>
      )}

      <div
        className={`mb-4 h-px w-full bg-linear-to-r ${
          right ? 'from-transparent to-(--slide-accent)' : 'from-(--slide-accent) to-transparent'
        }`}
      />

      <h3 className="mb-4 font-title text-3xl leading-tight tracking-[0.04em] text-(--copy-ink) lg:text-5xl">
        <ScrambleWords text={copy.heading} typed={typed} offset={offsets[1]} total={total} duration={COPY_SCRAMBLE_S} />
      </h3>

      {copy.body && (
        <p className="mb-5 max-w-prose font-body text-sm leading-relaxed text-(--copy-ink-muted)">
          <ScrambleWords text={copy.body} typed={typed} offset={offsets[2]} total={total} duration={COPY_SCRAMBLE_S} />
        </p>
      )}

      {copy.label && (
        <GridLabel text={copy.label}>
          <ScrambleWords text={copy.label} typed={typed} offset={offsets[3]} total={total} duration={COPY_SCRAMBLE_S} />
        </GridLabel>
      )}
    </div>
  )
}
