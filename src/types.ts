export type Theme = 'light' | 'dark'

/** Top-level routes rendered by the shell in `App.tsx`. */
export type Page = 'home' | 'shop' | 'cart'

/** Scroll-linked sections of the home page. */
export type SectionKey = 'animation' | 'concept' | 'members' | 'youtube'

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
}

export interface SectionTab {
  key: SectionKey
  label: string
  num: string
}
