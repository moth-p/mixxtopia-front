import { Dot } from '@/components/ui/Dot'
import { GridLabel } from '@/components/ui/GridLabel'
import { ScrambleText } from '@/components/ui/ScrambleText'
import { ScrambleWords } from '@/components/ui/ScrambleWords'
import { sectionEyebrow } from '@/components/ui/SectionHeader'
import { SECTION_EYEBROWS } from '@/data/site'
import { useReveal } from '@/hooks/useReveal'
import { TITLE_STEP_MS, useTypewriter } from '@/hooks/useTypewriter'
import { useT } from '@/i18n/resolve'
import { planWords } from '@/i18n/segment'

const LINES = ["I'll Be", 'Moving', 'On'] as const

/** Shorter than the boot log's 1.1s: four words at display size, not eight rows. */
const TITLE_SCRAMBLE_S = 0.8

/**
 * The three lines' words, and where each line starts in the one continuous
 * stagger across all of them.
 *
 * Computed at module scope because this title is a SECTION TITLE and so is
 * excluded from translation — it is `'en'` forever, and `planWords` on `'en'` is
 * exactly the `split(' ')` this used to do. It goes through the helper anyway so
 * there is no second copy of the splitting logic left in the codebase to drift:
 * the whole point of `i18n/segment.ts` is that one function decides what a word
 * is. If this line is ever translated, this moves into the component and takes
 * `lang` from `useLang()`, and nothing else changes.
 */
const { words: LINE_WORDS, offsets: LINE_OFFSETS, total: WORD_COUNT } = planWords(
  LINES.map((line) => [line, 'en'] as const),
)

/**
 * The reel's opening slide.
 *
 * It is slide 0 of the strip rather than an overlay on top of it, which is the
 * whole reason it needs no machinery of its own: the rail already centres
 * whatever slide is current, so the title sits in the middle of the pinned
 * panel until you scroll on, and the same scroll that advances the reel carries
 * it out to the left.
 *
 * It carries no background of its own — its slide declares no `tone`, so the
 * section's ground runs straight through it and the first photo slide is what
 * cuts in hard beneath.
 *
 * The title types itself out word by word and each word decodes as it lands.
 * One `useTypewriter` drives all three lines, and `LINE_OFFSETS` is what keeps
 * the stagger continuous across the breaks — per-line clocks would restart the
 * count and the second line would open on the same beat as the first.
 *
 * **The trigger is the viewport, not the reel.** It is what the effect should
 * key off — the words should run when you can see them — and on a phone the reel
 * does not run at all, so a reel-driven decode would never fire there.
 * `useReveal` is repeatable, so scrolling away and back replays it.
 */
export function EventsTitle() {
  const t = useT()
  const { ref, revealed } = useReveal<HTMLDivElement>()
  const typed = useTypewriter(WORD_COUNT, revealed, TITLE_STEP_MS)

  /*
   * The eyebrow is translated where the title below it is not, and it needs no
   * segmenter: it goes to `ScrambleText`, which decodes the string as ONE run
   * and preserves character count, rather than to `ScrambleWords`, which would
   * have to know where the words are. `LINES` keeps its module-scope `planWords`
   * call for exactly that reason — it is 'en' forever.
   */
  const eyebrow = sectionEyebrow('05', t(SECTION_EYEBROWS.events))

  return (
    <div
      ref={ref}
      className="flex h-full flex-col items-center justify-center gap-6 text-center"
    >
      <div className="flex items-center gap-3">
        <Dot blink />
        <GridLabel text={eyebrow}>
          <ScrambleText text={eyebrow} active={revealed} />
        </GridLabel>
        <Dot blink />
      </div>

      {/*
        `font-bold` is load-bearing: --font-display fetches Neco's 501 and 701
        faces, so the weight class picks between them - without it this line
        renders MEDIUM (measured: 458px -> 437px), not Pixelify Sans as an
        earlier note here claimed. See AlbumRingTitle for the same pair. It is
        also what keeps this title heavier than the frame headings below it,
        which are the same face at 500.
        Leading is 1.05 because three stacked lines of a face whose ascenders
        overshoot its capitals put Moving's `g` directly under I'll Be's `ll`.
      */}
      <h2 className="font-display text-6xl leading-[1.05] font-bold tracking-[0] text-ink italic sm:text-8xl lg:text-9xl">
        {LINES.map((line, index) => (
          <ScrambleWords
            key={line}
            words={LINE_WORDS[index]}
            typed={typed}
            offset={LINE_OFFSETS[index]}
            total={WORD_COUNT}
            duration={TITLE_SCRAMBLE_S}
            caret
            className="block"
            wordClassName={index === 0 ? '' : 'text-brand-mid'}
          />
        ))}
      </h2>

      <div className="h-px w-40 bg-linear-to-r from-transparent via-brand-mid to-transparent" />
    </div>
  )
}
