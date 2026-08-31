import type { SectionTab } from '@/types'

export const SITE = {
  wordmark: 'NMIXX',
  tagline: 'NOW · NEW · NEXT · THE UNKNOWN VARIABLE N',
  status: 'LIVE',
  debutLine: 'DEBUT 2022.02.22',
  badge: 'MIXXTOPIA',
  copyright: '© 2026 · All rights reserved.',
  footerNote: 'By TAIWAN NSWER @heli_ozoa',
} as const

export const SECTION_TABS: SectionTab[] = [
  { key: 'animation', label: 'VISUAL', num: '01' },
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

export const STATS = [
  { label: 'DEBUT', value: '2022.02.22' },
  { label: 'AGENCY', value: 'JYP ENT.' },
  { label: 'MEMBERS', value: '6' },
  { label: 'FANDOM', value: 'NSWER' },
  { label: 'GENRE', value: 'MIXX POP' },
  { label: 'COLOR', value: '-' },
] as const

export const HUD_LABELS = {
  topLeft: 'X: 0000 · Y: 0000',
  topRight: 'NMIXX :: UNIT 06',
  bottomLeft: 'SECTOR: VISUAL',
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
