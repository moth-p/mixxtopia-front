export type Theme = 'light' | 'dark'

/** Scroll-linked sections of the home page. */
export type SectionKey = 'animation' | 'concept' | 'members' | 'albums' | 'youtube'

/**
 * Brand accent slot. Components resolve this to `var(--brand-*)` via
 * `accentVar()` so data files never carry raw hex values.
 */
export type Accent = 'brand' | 'brand-mid' | 'brand-light'

export interface Member {
  name: string
  korean: string
  role: string
  born: string
  initials: string
  accent: Accent
  /** Avatar filename in `public/img/avatars/`. Resolved by `memberAvatarUrl()`. */
  avatar: string
  /** Body copy for the detail modal. Two or three sentences. */
  bio: string
}

export interface Track {
  no: number
  title: string
  /** Lead single: rendered in the album's accent. */
  isTitle?: boolean
}

export interface Album {
  /** Stable React key, and the id the popover's `aria-labelledby` points at. */
  id: string
  title: string
  korean?: string
  released: string
  accent: Accent
  /** Cover filename in `public/img/albums/`. Resolved by `albumCoverUrl()`. */
  cover: string
  tracks: Track[]
}

export interface SectionTab {
  key: SectionKey
  label: string
  num: string
}
