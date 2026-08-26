import type { Accent } from '@/types'

/** Resolve an accent slot to its CSS custom property reference. */
export function accentVar(accent: Accent): string {
  return `var(--${accent})`
}
