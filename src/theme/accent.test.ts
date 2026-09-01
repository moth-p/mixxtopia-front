import { describe, it, expect } from 'vitest'
import { accentVar, slideTone } from '@/theme/accent'
import type { Accent, SlideTone } from '@/types'

const ACCENTS: readonly Accent[] = ['brand', 'brand-mid', 'brand-light']
const TONES: readonly SlideTone[] = ['page', 'alt', 'deep']

describe('accentVar', () => {
  it('resolves every slot to a custom property reference, never a colour', () => {
    // The point of the slot indirection: `data/` stores which accent, never what
    // colour it is. A hex reaching a .tsx is the invariant this protects.
    for (const accent of ACCENTS) {
      const resolved = accentVar(accent)
      expect(resolved).toBe(`var(--${accent})`)
      expect(resolved).not.toMatch(/#[0-9a-fA-F]{3,8}/)
      expect(resolved).not.toMatch(/rgb|hsl|oklch/i)
    }
  })
})

describe('slideTone', () => {
  it('maps each tone to a surface token', () => {
    expect(slideTone('page')).toBe('var(--surface-page)')
    expect(slideTone('alt')).toBe('var(--surface-alt)')
    // `deep` is the one that is not a straight interpolation of its own name.
    expect(slideTone('deep')).toBe('var(--surface-card-deep)')
  })

  it('returns undefined for an untoned slide rather than resolving a default', () => {
    /*
     * An untoned slide is a STATE, not an oversight: it paints nothing and the
     * section's own ground shows through, which is what the title slide wants.
     * Resolving a default here would make that unreachable from the data - and
     * two untoned neighbours would then have no edge between them.
     */
    expect(slideTone(undefined)).toBeUndefined()
  })

  it('never emits a colour value', () => {
    for (const tone of TONES) {
      expect(slideTone(tone)).toMatch(/^var\(--surface-/)
    }
  })
})
