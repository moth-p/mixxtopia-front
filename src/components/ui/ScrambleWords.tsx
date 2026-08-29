import { ScrambleText } from '@/components/ui/ScrambleText'

interface ScrambleWordsProps {
  text: string
  /** How many words of the whole sequence have landed. From `useTypewriter`. */
  typed: number
  /** This run's first word's position in that sequence. */
  offset?: number
  /** The sequence's length — the caret goes once everything has landed. */
  total?: number
  /** Seconds per word's decode. */
  duration?: number
  /** Blink a block at the insertion point while the sequence is still running. */
  caret?: boolean
  className?: string
  /** Applied to every word — a colour, usually. */
  wordClassName?: string
}

/**
 * A run of words that type in one at a time, each decoding as it lands.
 *
 * The clock is the caller's: it owns one `useTypewriter` and passes `typed`,
 * so several runs — an eyebrow, a heading, a paragraph — share a single
 * continuous stagger instead of each restarting its own.
 *
 * **Every word keeps its space from the start**, held at `opacity-0` rather
 * than left unrendered. Adding words to a line re-flows it, and on centred or
 * right-aligned copy that means the text shuffles sideways on every beat.
 * Reserving the space costs nothing and the layout never moves. It is also why
 * the caret is absolutely positioned — an inline one would widen the line and
 * bring the shuffle straight back.
 *
 * The words are plain inline-blocks separated by real spaces rather than flex
 * items, so wrapping, `text-align` and line-height all behave the way they do
 * for ordinary prose.
 */
export function ScrambleWords({
  text,
  typed,
  offset = 0,
  total,
  duration,
  caret = false,
  className = '',
  wordClassName = '',
}: ScrambleWordsProps) {
  const words = text.split(' ')
  const end = total ?? offset + words.length

  return (
    <span className={className}>
      {words.map((word, index) => {
        const position = offset + index
        const landed = typed > position

        return (
          <span key={`${position}-${word}`}>
            <span
              className={`relative inline-block transition-opacity ${
                landed ? 'opacity-100' : 'opacity-0'
              } ${wordClassName}`}
            >
              <ScrambleText text={word} active={landed} duration={duration} />

              {caret && typed === position + 1 && typed < end && (
                <span
                  aria-hidden="true"
                  className="absolute top-[0.12em] left-full ml-[0.15em] inline-block
                    h-[0.72em] w-[0.5em] animate-blink bg-brand-mid"
                />
              )}
            </span>
            {index < words.length - 1 ? ' ' : null}
          </span>
        )
      })}
    </span>
  )
}
