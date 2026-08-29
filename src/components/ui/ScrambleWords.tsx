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
 * **And it keeps that space through the decode**, which is a second thing and
 * was the harder bug. A word being scrambled is not the word: the plugin
 * preserves the character count but not the widths, so a word left in flow
 * rewrote its line's breaks on every frame it churned. Each word is therefore
 * sized by an invisible copy of itself and the decode is laid over the top,
 * out of flow — see the comments at the call site.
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
              {/*
                The sizer. This invisible copy of the real word is what is in
                flow, so the box never changes width — the decode below runs
                out of flow on top of it. Without it the box is whatever
                glyphs GSAP happens to be showing: the plugin keeps the
                character COUNT but not their widths, so every word rewrote
                its own line breaks for half a second and the paragraph's
                height oscillated the whole way through a block. On the phone
                cover slide that height is the slide's — the photograph is
                `inset: 0` behind it — so the picture re-cropped on every
                reflow and read as a zoom.

                `invisible` rather than `opacity-0`: `visibility: hidden` is
                out of the accessibility tree and out of a text selection, so
                the word is still announced and copied exactly once, from the
                span below.
              */}
              <span className="invisible">{word}</span>

              {/*
                `whitespace-nowrap` because a scramble is measured against a
                box it can no longer widen. A run wider than its own word
                overhangs for the half-second it plays instead of pushing the
                line — deliberately not clipped, which at the title's display
                size would cut ascenders and descenders.
              */}
              <ScrambleText
                text={word}
                active={landed}
                duration={duration}
                className="absolute top-0 left-0 whitespace-nowrap"
              />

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
