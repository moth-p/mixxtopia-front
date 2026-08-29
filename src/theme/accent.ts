import type { Accent, SlideTone } from '@/types'

/** Resolve an accent slot to its CSS custom property reference. */
export function accentVar(accent: Accent): string {
  return `var(--${accent})`
}

/**
 * Resolve a gallery slide's background tone to a CSS custom property.
 *
 * The same slot-not-a-string arrangement as `accentVar`, for the same reason:
 * `data/gallery.ts` says which ground a slide sits on, never what colour that
 * is. `deep` maps to the card-deep surface, which is the darkest of the three
 * in both themes — the tones have to stay distinguishable either way round,
 * since it is the change of ground that separates one slide from the next.
 *
 * `undefined` in, `undefined` out: a slide with no tone paints nothing and the
 * section shows through. Resolving a default here instead would make that state
 * unreachable from the data.
 */
export function slideTone(tone: SlideTone | undefined): string | undefined {
  if (!tone) return undefined
  return tone === 'deep' ? 'var(--surface-card-deep)' : `var(--surface-${tone})`
}
