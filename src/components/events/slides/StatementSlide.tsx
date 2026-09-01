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

/**
 * Type only, no photograph — a beat between the photo slides.
 *
 * Deliberately not `SlideCopyBlock`: this is the one slide where the words are
 * the subject rather than the caption, so the heading is set at display size and
 * centred. It runs the same viewport-triggered word decode, on its own clock.
 */
export function StatementSlide({ copy }: { copy: SlideCopy }) {
  const t = useT()
  const { lang } = useLang()

  // Resolve, segment and count in one pass, with the language per part — the
  // body is the only translated one. See the note in `SlideCopyBlock`.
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
    <div className="grid size-full place-items-center p-(--events-slide-pad)">
      <div ref={ref} className="reel-copy max-w-4xl text-center">
        {copy.eyebrow && (
          <GridLabel text={copy.eyebrow} tone="strong" className="mb-6 block">
            <ScrambleWords words={words[0]} separator={separators[0]} typed={typed} offset={offsets[0]} total={total} duration={COPY_SCRAMBLE_S} />
          </GridLabel>
        )}

        {/*
          `italic font-medium` and tracking 0 for the same reasons they are in
          SlideCopyBlock - see the note there. The leading is already
          the 1.05 EventsTitle settled on for a face whose ascenders overshoot
          its own capitals, so it needs nothing further.
        */}
        <h3 className="font-display text-4xl leading-[1.05] font-medium tracking-[0] text-(--copy-ink) italic sm:text-6xl lg:text-7xl">
          <ScrambleWords words={words[1]} separator={separators[1]} typed={typed} offset={offsets[1]} total={total} duration={COPY_SCRAMBLE_S} />
        </h3>

        <div className="mx-auto my-8 h-px w-40 bg-linear-to-r from-transparent via-(--slide-accent) to-transparent" />

        {/* The body steps up on a wide screen with the frame bodies - see SlideCopyBlock. */}
        {body && (
          <p className="mx-auto max-w-xl font-body text-sm leading-relaxed tracking-copy text-(--copy-ink-muted) lg:text-lg">
            <ScrambleWords words={words[2]} separator={separators[2]} typed={typed} offset={offsets[2]} total={total} duration={COPY_SCRAMBLE_S} />
          </p>
        )}

        {copy.label && (
          <GridLabel text={copy.label} className="mt-6 block">
            <ScrambleWords words={words[3]} separator={separators[3]} typed={typed} offset={offsets[3]} total={total} duration={COPY_SCRAMBLE_S} />
          </GridLabel>
        )}
      </div>
    </div>
  )
}
