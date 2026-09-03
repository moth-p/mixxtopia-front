import type { Localized, SectionTab } from '@/types'

/*
 * MOST of this file is deliberately NOT localized, and the exclusions are a
 * design decision rather than unfinished work — do not "complete" them.
 *
 * Translated: `STATS[].label` (they render in CONCEPT, section 02),
 * `SITE.copyright`, `SECTION_TABS[].label`, `SECTION_EYEBROWS` and
 * `ALBUMS_HINT`.
 *
 * Left in English, on purpose:
 *   - `tagline`, `debutLine`, `badge`, `HUD_LABELS` — section 01 is excluded.
 *   - `LOADING`, `BOOT_LINES` — the boot terminal reads as machine output, and
 *     a log that says `OK` in three languages stops reading as one.
 *   - `ALBUMS_WORDMARK`, and every `SectionHeader`'s `title` / `accentTitle` —
 *     the display headings are the section's NAME, set in a Latin-only face.
 *     Note what is no longer with them: the eyebrow's topic and the six tab
 *     labels, which are captions ABOUT the section rather than its name, and
 *     are the words a reader actually navigates by.
 *   - `MARQUEE_PHRASE` — the marquee band is excluded, which is also why
 *     `--font-marquee` is the one font stack with no CJK fallback.
 *   - `wordmark`, `status`, `footerNote` — proper nouns and a handle.
 *   - `version` — a build stamp, in the boot log's register beside
 *     `TOTAL UNITS`. A release number reads the same in every language.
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
  version: 'v1.0.2',
} as const

/**
 * The six tabs under the nav, and the only labels on the site a reader uses to
 * NAVIGATE — which is why they are translated where the display headings they
 * point at are not.
 *
 * `num` carries the ordering and is what a phone shows on its own: the labels
 * are `hidden sm:inline`, so at 375px these strings never render at all.
 * Translating them makes the bar narrower rather than wider, since a two- or
 * three-character label measures well under its English equivalent.
 */
export const SECTION_TABS: SectionTab[] = [
  { key: 'animation', label: { en: 'GET READY', 'zh-TW': '準備出發', ko: '준비' }, num: '01' },
  { key: 'concept', label: { en: 'CONCEPT', 'zh-TW': '概念', ko: '컨셉' }, num: '02' },
  { key: 'members', label: { en: 'MEMBERS', 'zh-TW': '成員', ko: '멤버' }, num: '03' },
  { key: 'albums', label: { en: 'ALBUMS', 'zh-TW': '專輯', ko: '앨범' }, num: '04' },
  { key: 'events', label: { en: 'EVENTS', 'zh-TW': '活動', ko: '이벤트' }, num: '05' },
  { key: 'voyage', label: { en: 'BON VOYAGE', 'zh-TW': '啟航', ko: '출항' }, num: '06' },
]

/**
 * The topic word in a section's eyebrow — the part after `SECTION xx ::`.
 *
 * Only the TOPIC lives here. The `SECTION xx ::` prefix stays English and is
 * composed by `SectionHeader` from the `num` it is already given, so the caption
 * can never disagree with the ghost numeral beside it and the number is written
 * once per section rather than twice.
 *
 * Four entries, not six: sections 01 and 04 carry no `SectionHeader` at all —
 * the hero owns the boot reveal and ALBUMS uses the DISCOGRAPHY wordmark
 * instead. Section 05 has no header either, but `EventsTitle` renders the same
 * caption over its title slide and reads it from here.
 */
export const SECTION_EYEBROWS = {
  concept: { en: 'CONCEPT', 'zh-TW': '概念', ko: '컨셉' },
  members: { en: 'MEMBER UNITS', 'zh-TW': '成員', ko: '멤버 유닛' },
  events: { en: 'EVENTS', 'zh-TW': '活動', ko: '이벤트' },
  voyage: { en: 'DEPARTURE', 'zh-TW': '啟航', ko: '출항' },
} satisfies Record<string, Localized>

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
  { label: { en: 'LIGHT STICK', 'zh-TW': '應援棒', ko: '응원봉' }, value: 'MIXX STICK' },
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
 *
 * Which is exactly why it is translated, though it is set as a HUD caption: it
 * is an INSTRUCTION, and the one piece of chrome that has to be understood
 * rather than merely recognised.
 */
export const ALBUMS_HINT: Localized = {
  en: 'DRAG TO SPIN · CLICK FOR DETAILS',
  'zh-TW': '拖曳旋轉 · 點擊查看詳情',
  ko: '드래그해서 돌리기 · 클릭하면 상세 정보',
}
