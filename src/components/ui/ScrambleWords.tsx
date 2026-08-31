import { ScrambleText } from '@/components/ui/ScrambleText'

interface ScrambleWordsProps {
  /**
   * The words, ALREADY SEGMENTED — this component deliberately does not split.
   *
   * It used to take a `text` and run `text.split(' ')` itself, while its caller
   * ran the same split again to size `useTypewriter`. Two splits that have to
   * agree is a bug waiting for the day they stop agreeing, and language-aware
   * segmentation is that day: Traditional Chinese has no spaces, so splitting on
   * one returns the whole paragraph as a single word. `planWords` in
   * `i18n/segment.ts` does the splitting once and the caller passes the same
   * array to both.
   */
  words: string[]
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
  /**
   * What goes between two words when they are laid back out — a space for the
   * space-delimited languages, nothing for Chinese, which never had any.
   * `wordSeparator()` in `i18n/segment.ts` picks it.
   */
  separator?: string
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
 * for ordinary prose. In Chinese the separator is empty and the inline-blocks
 * simply butt together, which is also correct: the engine breaks CJK between
 * characters, so the line still wraps — it just cannot break INSIDE a segment,
 * which keeps a word whole rather than splitting it across two lines.
 */
export function ScrambleWords({
  words,
  typed,
  offset = 0,
  total,
  duration,
  caret = false,
  className = '',
  wordClassName = '',
  separator = ' ',
}: ScrambleWordsProps) {
  const end = total ?? offset + words.length

  return (
    <span className={className}>
      {words.map((word, index) => {
        const position = offset + index
        const landed = typed > position

        /*
         * Split any trailing whitespace off the word and render it OUTSIDE the
         * box, in the separator's place.
         *
         * A Chinese line carries real spaces around the Latin it embeds, and
         * `segmentWords` leaves them on the end of the segment before them. Left
         * inside the `inline-block` below they would be stripped — CSS removes
         * white space at the end of a line box, and this box is its own inline
         * formatting context — so `巡演 EPISODE` would render as `巡演EPISODE`.
         * Lifting the space out puts it back in the flow between the two boxes,
         * where it survives.
         *
         * It also keeps the gap out of the scramble: GSAP preserves character
         * COUNT, so a trailing space would be churned into a visible glyph for
         * the length of the decode and the line would jitter by a space's width.
         *
         * English words carry no trailing space, so `gap` is empty and the
         * uniform `separator` applies exactly as before — this changes nothing
         * for the languages that were here first.
         */
        const core = word.replace(/\s+$/, '')
        const gap = word.slice(core.length)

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
              <span className="invisible">{core}</span>

              {/*
                `whitespace-nowrap` because a scramble is measured against a
                box it can no longer widen. A run wider than its own word
                overhangs for the half-second it plays instead of pushing the
                line — deliberately not clipped, which at the title's display
                size would cut ascenders and descenders.
              */}
              <ScrambleText
                text={core}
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
            {gap || (index < words.length - 1 ? separator : null)}
          </span>
        )
      })}
    </span>
  )
}
