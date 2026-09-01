import { describe, it, expect } from 'vitest'
import { planWords, segmentWords, wordSeparator } from '@/i18n/segment'
import type { Lang } from '@/types'

describe('segmentWords', () => {
  it('keeps English and Korean on split(" ") byte for byte', () => {
    /*
     * Pinning these two to the OLD code path is what makes it provable that
     * none of the reel's measured timings moved when segmentation became
     * language-dependent. Korean is space-delimited (어절) and needs nothing
     * special.
     */
    for (const lang of ['en', 'ko'] as const) {
      for (const text of ['World Tour Launch', 'MEMORABLE :: TRIPS', '월드 투어 개막', 'one']) {
        expect(segmentWords(text, lang)).toEqual(text.split(' '))
      }
    }
  })

  it('splits Chinese into several units rather than one paragraph', () => {
    /*
     * The bug this module exists to prevent. Traditional Chinese has no spaces,
     * so split(" ") returns the WHOLE paragraph as a single "word":
     * useTypewriter counts 1, the block appears at once instead of typing, and
     * ScrambleText churns an entire paragraph of glyphs at the same moment.
     */
    const paragraph = '世界巡迴演唱會正式啟航，全新篇章由此展開。'
    const words = segmentWords(paragraph, 'zh-TW')

    expect(words.length).toBeGreaterThan(1)
    expect(paragraph.split(' ')).toHaveLength(1)
    // Nothing is lost: the units rejoin into the original.
    expect(words.join('')).toBe(paragraph)
  })

  it('keeps punctuation glued to the word before it', () => {
    // Dropping the non-word segments would delete the commas; giving a lone
    // `，` its own beat reads as a stutter.
    const words = segmentWords('啟航，展開。', 'zh-TW')
    expect(words.join('')).toBe('啟航，展開。')
    expect(words.some((w) => w === '，')).toBe(false)
  })

  it('leaves the trailing space ON the word before embedded Latin', () => {
    /*
     * The trap. A Chinese line contains real spaces around the Latin it embeds,
     * and segmentation leaves them on the end of the segment before them. Left
     * inside the word's inline-block they are STRIPPED - CSS removes white space
     * at the end of a line box - so `巡演 EPISODE` renders as `巡演EPISODE`.
     * ScrambleWords lifts that whitespace out and renders it in the separator's
     * place, which it can only do if it is still there to find.
     */
    const words = segmentWords('巡演 EPISODE 開跑', 'zh-TW')
    expect(words.join('')).toBe('巡演 EPISODE 開跑')
    expect(words.filter((w) => /\s$/.test(w)).length).toBeGreaterThan(0)
    expect(words).toContain('EPISODE ')
  })

  it('never spends the first beat revealing a space', () => {
    // Nothing is glued onto the FRONT, so a string opening with whitespace does
    // not open on an invisible word.
    const words = segmentWords(' 前導空白測試', 'zh-TW')
    expect(words[0].startsWith(' ')).toBe(false)
    expect(words[0].trim()).not.toBe('')
  })

  it('never returns an empty list for non-empty text', () => {
    // useTypewriter divides by the count; an empty list would stall the block.
    for (const lang of ['en', 'zh-TW', 'ko'] as const) {
      expect(segmentWords('文字', lang).length).toBeGreaterThan(0)
      expect(segmentWords('text', lang).length).toBeGreaterThan(0)
    }
  })

  it('degrades to one character per unit where Intl.Segmenter is missing', () => {
    /*
     * A good degradation for Chinese: it types a little finer than a
     * word-segmented line rather than not typing at all. Restored afterwards so
     * the rest of the suite sees the real platform API.
     */
    // `Intl.Segmenter` is declared readonly, so the global is reached through a
    // mutable view rather than by widening the app's types for a test.
    const intl = Intl as unknown as { Segmenter?: typeof Intl.Segmenter }
    const real = intl.Segmenter
    try {
      delete intl.Segmenter
      expect(segmentWords('啟航展開', 'zh-TW')).toEqual(['啟', '航', '展', '開'])
    } finally {
      intl.Segmenter = real
    }
  })
})

describe('wordSeparator', () => {
  it('gives space-delimited languages their space back and Chinese none', () => {
    // segmentWords consumed the spaces it split on. Chinese never had any, and
    // inserting them would space out every word on the page.
    expect(wordSeparator('en')).toBe(' ')
    expect(wordSeparator('ko')).toBe(' ')
    expect(wordSeparator('zh-TW')).toBe('')
  })
})

describe('planWords', () => {
  it('returns words, offsets, separators and total from one pass', () => {
    /*
     * The count and the render used to be derived separately - the caller ran
     * split(" ").length for useTypewriter and ScrambleWords ran split(" ") again
     * to lay the words out. Two independent splits agree only as long as they
     * are the same function. Now there is one split and the caller hands the
     * SAME array to both, so they cannot disagree by construction.
     */
    const plan = planWords([
      ['FRAME 01', 'en'],
      ['World Tour Launch', 'en'],
    ])

    expect(plan.words).toHaveLength(2)
    expect(plan.separators).toHaveLength(2)
    expect(plan.offsets).toHaveLength(2)
    expect(plan.total).toBe(plan.words.reduce((n, part) => n + part.length, 0))
    expect(plan.offsets).toEqual([0, plan.words[0].length])
  })

  it('takes a language PER PART, so English keeps its spaces in a Chinese block', () => {
    /*
     * EVENTS is mixed-language: only a slide's body is localized, while the
     * eyebrow, heading and label stay English instrument captions. Segment the
     * whole block as zh-TW and the English parts go through Intl.Segmenter as
     * though they were Chinese and are joined with the empty separator, so
     * `World Tour Launch` renders as `WorldTourLaunch`.
     */
    const plan = planWords([
      ['World Tour Launch', 'en'],
      ['世界巡迴演唱會正式啟航。', 'zh-TW'],
    ])

    expect(plan.words[0]).toEqual(['World', 'Tour', 'Launch'])
    expect(plan.separators[0]).toBe(' ')
    expect(plan.words[0].join(plan.separators[0])).toBe('World Tour Launch')

    expect(plan.words[1].length).toBeGreaterThan(1)
    expect(plan.separators[1]).toBe('')
    expect(plan.words[1].join(plan.separators[1])).toBe('世界巡迴演唱會正式啟航。')
  })

  it('pairs every word list with its own separator', () => {
    // A caller must not be able to pair a word list with the wrong gap any more
    // than with the wrong count.
    const parts: ReadonlyArray<readonly [string | undefined, Lang]> = [
      ['a b', 'en'],
      ['啟航展開', 'zh-TW'],
      ['다 라', 'ko'],
    ]
    const plan = planWords(parts)
    parts.forEach(([text], i) => {
      expect(plan.words[i].join(plan.separators[i])).toBe(text)
    })
  })

  it('lets an absent part contribute nothing while holding its offset', () => {
    // An optional eyebrow that is absent must not shift the heading's beat
    // relative to the parts after it.
    const plan = planWords([
      [undefined, 'en'],
      ['one two', 'en'],
      ['three', 'en'],
    ])

    expect(plan.words[0]).toEqual([])
    expect(plan.offsets).toEqual([0, 0, 2])
    expect(plan.total).toBe(3)
  })

  it('keeps offsets strictly ordered and inside the total', () => {
    const plan = planWords([
      ['FRAME 05', 'en'],
      ['世界巡迴演唱會正式啟航，全新篇章由此展開。', 'zh-TW'],
      [undefined, 'en'],
      ['MEMORABLE :: TRIPS', 'en'],
    ])

    let prev = -1
    plan.offsets.forEach((offset, i) => {
      expect(offset).toBeGreaterThanOrEqual(prev)
      expect(offset + plan.words[i].length).toBeLessThanOrEqual(plan.total)
      prev = offset
    })
  })

  it('totals zero for an empty block without dividing by it', () => {
    const plan = planWords([[undefined, 'en']])
    expect(plan.total).toBe(0)
    expect(plan.offsets).toEqual([0])
  })
})
