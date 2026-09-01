import { GridLabel } from '@/components/ui/GridLabel'
import { ScrambleWords } from '@/components/ui/ScrambleWords'
import { useReveal } from '@/hooks/useReveal'
import { COPY_STEP_MS, useTypewriter } from '@/hooks/useTypewriter'
import { useLang } from '@/i18n/LangProvider'
import { useT } from '@/i18n/resolve'
import { planWords } from '@/i18n/segment'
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
   * shadow instead. `reel-copy-over` in `styles/features/events.css` owns the
   * actual values.
   */
  over?: boolean
  className?: string
  /** Right-aligned copy, for text set against the right edge of a photograph. */
  align?: 'left' | 'right'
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
  const t = useT()
  const { lang } = useLang()

  /*
   * Resolve, then segment, then count — in that order, once. `planWords` returns
   * the words, their gaps AND the total, so what `useTypewriter` counts is
   * literally the array that gets rendered. See `i18n/segment.ts` for why that
   * matters: the two used to be derived separately and could disagree.
   *
   * The LANGUAGE IS PER PART. Only the body is translated; the eyebrow, heading
   * and label are English in every language (see `SlideCopy`), and segmenting
   * them as Chinese would join them with the empty separator and strip the
   * spaces out of the heading.
   *
   * The parts keep their order and their offsets even when one is absent, so an
   * optional eyebrow that is missing does not pull the heading's beat forward.
   */
  const body = copy.body && t(copy.body)
  const { words, offsets, separators, total } = planWords([
    [copy.eyebrow, 'en'],
    [copy.heading, 'en'],
    [body, lang],
    [copy.label, 'en'],
  ])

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
          <ScrambleWords words={words[0]} separator={separators[0]} typed={typed} offset={offsets[0]} total={total} duration={COPY_SCRAMBLE_S} />
        </GridLabel>
      )}

      <div
        className={`mb-4 h-px w-full bg-linear-to-r ${
          right ? 'from-transparent to-(--slide-accent)' : 'from-(--slide-accent) to-transparent'
        }`}
      />

      {/*
        `font-medium` is load-bearing, not styling. --font-display fetches Neco's
        501 and 701 faces and nothing else, so the weight class is what CHOOSES
        between them. Drop it and matching resolves 400 to the nearer face, 700's
        sibling 500 - which happens to be what this heading wants, so the failure
        is invisible HERE and loud at the two `font-bold` call sites, where the
        wordmark quietly renders Medium. Keep the pair everywhere so the two read
        the same way.

        It does not fall back to Pixelify Sans; matching exhausts a family before
        moving to the next in the stack. `italic` selects nothing today either,
        since both faces are italic - it is here for intent.

        Tracking is 0 because this is a mixed-case cursive serif now. The 0.04em
        it replaced was opening up a pixel face, which wants exactly the opposite
        treatment - positive tracking pulls apart letterforms drawn to connect.
      */}
      <h3 className="mb-4 font-display text-3xl leading-tight font-medium tracking-[0] text-(--copy-ink) italic lg:text-5xl">
        <ScrambleWords words={words[1]} separator={separators[1]} typed={typed} offset={offsets[1]} total={total} duration={COPY_SCRAMBLE_S} />
      </h3>

      {/*
        The body steps up on a wide screen and the HUD captions above and below it
        deliberately do not. `text-sm` against a `lg:text-5xl` heading is a gap the
        pixel face used to close by being wide; Neco sets narrower, so the
        paragraph now has to carry its own weight. The eyebrow and label stay at
        GridLabel's 10px because they are blueprint chrome rather than reading
        copy - scaling them would just make the block look zoomed.
      */}
      {body && (
        <p className="mb-5 max-w-prose font-body text-sm leading-relaxed tracking-copy text-(--copy-ink-muted) lg:text-lg">
          <ScrambleWords words={words[2]} separator={separators[2]} typed={typed} offset={offsets[2]} total={total} duration={COPY_SCRAMBLE_S} />
        </p>
      )}

      {copy.label && (
        <GridLabel text={copy.label}>
          <ScrambleWords words={words[3]} separator={separators[3]} typed={typed} offset={offsets[3]} total={total} duration={COPY_SCRAMBLE_S} />
        </GridLabel>
      )}
    </div>
  )
}
