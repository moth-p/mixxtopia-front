import type { Lang } from '@/types'

/**
 * Split a line into the units the typewriter reveals one at a time.
 *
 * This exists because `text.split(' ')` is not a general answer. Traditional
 * Chinese is written without spaces, so splitting on one returns the WHOLE
 * paragraph as a single "word": `useTypewriter` would count 1, the block would
 * appear all at once instead of typing, and `ScrambleText` would churn an entire
 * paragraph of glyphs at once.
 *
 * English and Korean keep `split(' ')` EXACTLY, byte for byte. Korean is
 * space-delimited (어절) and needs nothing special, and pinning English to the
 * old code path is what makes it provable that none of the reel's measured
 * timings moved.
 *
 * `Intl.Segmenter` is a platform API - no dependency, and it is the third thing
 * on this site (with `matchMedia` and `ResizeObserver`) that the browser can do
 * better than we can. Where it is missing, one character per unit is a good
 * degradation for Chinese: it types a little finer than a word-segmented line
 * rather than not typing at all.
 */
export function segmentWords(text: string, lang: Lang): string[] {
  if (lang !== 'zh-TW') return text.split(' ')

  const Segmenter = Intl.Segmenter
  if (!Segmenter) return Array.from(text)

  const segmenter = new Segmenter('zh-TW', { granularity: 'word' })
  const words: string[] = []
  for (const { segment, isWordLike } of segmenter.segment(text)) {
    /*
     * Punctuation and whitespace come back as their own segments. Dropping the
     * non-word ones would delete the commas, so they are glued onto the word
     * before them instead — a beat that reveals a lone `，` reads as a stutter.
     *
     * Nothing is glued onto the FRONT, so a string opening with whitespace does
     * not spend its first beat revealing a space.
     */
    if (isWordLike || (words.length === 0 && segment.trim() !== '')) words.push(segment)
    else if (words.length > 0) words[words.length - 1] += segment
  }
  return words.length > 0 ? words : Array.from(text)
}

/**
 * What goes BETWEEN two units when they are laid back out.
 *
 * `segmentWords` consumed the spaces it split on, so a space-delimited language
 * has to put them back or the line runs together. Chinese never had any, and
 * inserting them would space out every word on the page.
 *
 * This is only the DEFAULT gap. A Chinese line with Latin in it — and most of
 * them have some, since the proper nouns stay Latin — does contain real spaces,
 * and those survive on the end of the segment before them. `ScrambleWords`
 * lifts that whitespace out and renders it in place of this separator, because
 * a space trapped inside the word's `inline-block` is stripped by CSS at the
 * end of the box and the two words visibly collide (`巡演EPISODE`).
 */
export function wordSeparator(lang: Lang): string {
  return lang === 'zh-TW' ? '' : ' '
}

/**
 * Segment several parts of one copy block against a single stagger.
 *
 * The eyebrow, heading, body and label of a slide share one `useTypewriter`, so
 * each part needs to know where its first word sits in the combined sequence.
 * This returns that, the words themselves, the gap to set between them, and the
 * total — all from one pass.
 *
 * Returning the words ALONGSIDE the count is the point, and it is what stops a
 * bug this file exists to prevent. The count and the render used to be derived
 * separately: the caller ran `split(' ').length` for `useTypewriter` and
 * `ScrambleWords` ran `split(' ')` again to lay the words out. Two independent
 * splits agree only as long as they are the same function — and the moment
 * segmentation became language-dependent they could disagree, which desyncs
 * `typed` from the words and silently breaks the stagger. Now there is one
 * split, and the caller hands the SAME array to both. `separators` rides along
 * for exactly the same reason: a caller must not be able to pair a word list
 * with the wrong gap any more than with the wrong count.
 *
 * **The language is per PART, not per block, and that is not over-engineering.**
 * A slide's eyebrow, heading and label are English in every language while its
 * body follows the reader's — see `SlideCopy`. Segmenting the whole block as
 * `zh-TW` would push the English parts through `Intl.Segmenter` as if they were
 * Chinese and then join them with the empty separator, so the heading would lose
 * its spaces: `World Tour Launch` renders as `WorldTourLaunch`.
 *
 * `undefined` parts contribute nothing and hold their offset, so an optional
 * eyebrow that is absent does not shift the heading's beat.
 */
export function planWords(
  parts: readonly (readonly [text: string | undefined, lang: Lang])[],
): { words: string[][]; offsets: number[]; separators: string[]; total: number } {
  const words = parts.map(([text, lang]) => (text ? segmentWords(text, lang) : []))
  const separators = parts.map(([, lang]) => wordSeparator(lang))

  let running = 0
  const offsets = words.map((part) => {
    const at = running
    running += part.length
    return at
  })

  return { words, offsets, separators, total: running }
}
