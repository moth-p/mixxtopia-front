import type { Localized, SectionTab } from '@/types'

/*
 * MOST of this file is deliberately NOT localized, and the exclusions are a
 * design decision rather than unfinished work — do not "complete" them.
 *
 * Translated: `STATS[].label` (they render in CONCEPT, section 02) and
 * `SITE.copyright`.
 *
 * Left in English, on purpose:
 *   - `tagline`, `debutLine`, `badge`, `HUD_LABELS` — section 01 is excluded.
 *   - `LOADING`, `BOOT_LINES` — the boot terminal reads as machine output, and
 *     a log that says `OK` in three languages stops reading as one.
 *   - `SECTION_TABS[].label`, `ALBUMS_WORDMARK` — section titles are excluded.
 *   - `MARQUEE_PHRASE` — the marquee band is excluded, which is also why
 *     `--font-marquee` is the one font stack with no CJK fallback.
 *   - `wordmark`, `status`, `footerNote` — proper nouns and a handle.
 *   - `ALBUMS_HINT` — it sits in the HUD register with the rest of the
 *     carousel's chrome, and reads as an instrument label rather than as prose.
 */

export const SITE = {
  wordmark: 'NMIXX',
  tagline: 'NOW · NEW · NEXT · THE UNKNOWN VARIABLE N',
  status: 'LIVE',
  debutLine: 'DEBUT 2022.02.22',
  badge: 'MIXXTOPIA',
  copyright: {
    en: '© 2026 · All rights reserved.',
    'zh-TW': '© 2026 · 版權所有',
    ko: '© 2026 · All rights reserved.',
  } as Localized,
  footerNote: 'By TAIWAN NSWER @heli_ozoa',
} as const

export const SECTION_TABS: SectionTab[] = [
  { key: 'animation', label: 'GET READY', num: '01' },
  { key: 'concept', label: 'CONCEPT', num: '02' },
  { key: 'members', label: 'MEMBERS', num: '03' },
  { key: 'albums', label: 'ALBUMS', num: '04' },
  { key: 'events', label: 'EVENTS', num: '05' },
  { key: 'voyage', label: 'BON VOYAGE', num: '06' },
]

export const LOADING = {
  label: 'LOADING',
  terminalLabel: 'SYS.LOG :: TERMINAL',
  barLabel: 'BOOT PROGRESS',
  /** Shown only when the log has finished but the model has not landed yet. */
  awaiting: '> AWAITING RENDER BUFFER',
} as const

export const BOOT_LINES = [
  '> SYSTEM BOOT — NMIXX OS v2.0.22',
  '> LOADING MIXX ENGINE .................. OK',
  '> CONNECTING JYP NETWORK .............. OK',
  '> INITIALIZING MEMBER UNITS [6/6] ..... OK',
  '> GENRE MATRIX LOADED ................. OK',
  '> ** MIXX POP PROTOCOL ACTIVE **',
] as const

/**
 * The HUD strip under CONCEPT's panels.
 *
 * Only `label` is localized: every `value` is a date, a count, or a proper noun
 * (JYP ENT., NSWER, MIXX POP), so translating one would be translating a name.
 *
 * The labels stay short and caption-like in all three languages — they are set
 * in `GridLabel` at 10px with `tracking-label`, and a label that grows into a
 * phrase breaks the six-column grid before it breaks anything else.
 */
export const STATS: { label: Localized; value: string }[] = [
  { label: { en: 'DEBUT', 'zh-TW': '出道日期', ko: '데뷔' }, value: '2022.02.22' },
  { label: { en: 'AGENCY', 'zh-TW': '經紀公司', ko: '소속사' }, value: 'JYP ENT.' },
  { label: { en: 'MEMBERS', 'zh-TW': '成員', ko: '멤버' }, value: '6' },
  { label: { en: 'FANDOM', 'zh-TW': '粉絲名', ko: '팬덤' }, value: 'NSWER' },
  { label: { en: 'GENRE', 'zh-TW': '曲風', ko: '장르' }, value: 'MIXX POP' },
  { label: { en: 'COLOR', 'zh-TW': '應援色', ko: '컬러' }, value: '-' },
]

export const HUD_LABELS = {
  topLeft: 'X: 0000 · Y: 0000',
  topRight: 'NMIXX :: UNIT 06',
  bottomLeft: 'SECTOR: GET READY',
  bottomRight: 'STATUS: ACTIVE',
} as const

/** The divider band between MEMBERS and ALBUMS. Repeated, not read once. */
export const MARQUEE_PHRASE = 'N ! MIXX ! Change Up'

/**
 * The ALBUMS wordmark, split across the two lines that sit on the ring's axis.
 * Two lines rather than one so it clears the covers swinging past either side -
 * set on one line it runs about 700px against ~620px of clear axis.
 *
 * Mixed case, not caps: it is set in Neco Bold Italic, and the descenders and
 * the overshooting ascenders are the point of choosing that face. They are also
 * why AlbumRingTitle's leading is 1 rather than the 0.85 the old pixel caps took.
 */
export const ALBUMS_WORDMARK = ['Disco', 'Graphy'] as const

/**
 * Sits under the ring. The only other affordance the carousel has is the
 * stage's `cursor-grab`, which a touch reader never sees at all, so without
 * this line the ring is the one thing on the page you have to guess at.
 */
export const ALBUMS_HINT = 'DRAG TO SPIN · CLICK FOR DETAILS'
