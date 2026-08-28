import type { SectionTab } from '@/types'

export const SITE = {
  wordmark: 'NMIXX',
  tagline: 'NOW · NEW · NEXT · THE UNKNOWN VARIABLE N',
  status: 'LIVE',
  debutLine: 'DEBUT 2022.02.22',
  badge: 'MIXXTOPIA',
  copyright: '© 2022 JYP Entertainment. All rights reserved.',
  credit: 'NMIXX :: JYP ENTERTAINMENT :: ALL RIGHTS RESERVED',
  footerNote: 'NSWER FOREVER',
} as const

export const SECTION_TABS: SectionTab[] = [
  { key: 'animation', label: 'VISUAL', num: '01' },
  { key: 'concept', label: 'CONCEPT', num: '02' },
  { key: 'members', label: 'MEMBERS', num: '03' },
  { key: 'albums', label: 'ALBUMS', num: '04' },
  { key: 'youtube', label: 'MEDIA', num: '05' },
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

export const FEATURED_VIDEO = {
  id: 'x3QYXVN3Jnk',
  title: 'DICE',
  artist: 'NMIXX',
  channel: 'JYP Entertainment',
  barLabel: 'NMIXX OFFICIAL MV :: DICE',
} as const

export const VIDEO_META = [
  { label: 'TITLE', value: FEATURED_VIDEO.title },
  { label: 'ARTIST', value: FEATURED_VIDEO.artist },
  { label: 'CHANNEL', value: FEATURED_VIDEO.channel },
] as const

export const HUD_LABELS = {
  topLeft: 'X: 0000 · Y: 0000',
  topRight: 'NMIXX :: UNIT 06',
  bottomLeft: 'SECTOR: VISUAL',
  bottomRight: 'STATUS: ACTIVE',
} as const

/** The divider band between ALBUMS and MEDIA. Repeated, not read once. */
export const MARQUEE_PHRASE = 'N ! MIXX ! Change Up'
