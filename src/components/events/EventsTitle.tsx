import { Dot } from '@/components/ui/Dot'
import { GridLabel } from '@/components/ui/GridLabel'
import { ScrambleText } from '@/components/ui/ScrambleText'
import { ScrambleWords } from '@/components/ui/ScrambleWords'
import { useReveal } from '@/hooks/useReveal'
import { TITLE_STEP_MS, useTypewriter } from '@/hooks/useTypewriter'

const EYEBROW = 'SECTION 05 :: EVENTS'
const LINES = ["I'll Be", 'Moving', 'On'] as const

/** Shorter than the boot log's 1.1s: four words at display size, not eight rows. */
const TITLE_SCRAMBLE_S = 0.8

/** Where each line's words start in the one continuous stagger across all three. */
const LINE_OFFSETS = LINES.reduce<number[]>((acc, line, index) => {
  acc.push(index === 0 ? 0 : acc[index - 1] + LINES[index - 1].split(' ').length)
  return acc
}, [])

const WORD_COUNT = LINES.reduce((n, line) => n + line.split(' ').length, 0)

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
  const { ref, revealed } = useReveal<HTMLDivElement>()
  const typed = useTypewriter(WORD_COUNT, revealed, TITLE_STEP_MS)

  return (
    <div
      ref={ref}
      className="flex h-full flex-col items-center justify-center gap-6 text-center"
    >
      <div className="flex items-center gap-3">
        <Dot blink />
        <GridLabel text={EYEBROW}>
          <ScrambleText text={EYEBROW} active={revealed} />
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
            text={line}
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
