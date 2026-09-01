import { describe, it, expect } from 'vitest'
import { LANGS } from '@/i18n/resolve'
import { MEMBERS, NATIONALITIES } from '@/data/members'
import { SLIDES } from '@/data/events'
import { HUD_LABELS, SECTION_EYEBROWS, SECTION_TABS, SITE, STATS } from '@/data/site'
import { SOCIALS, VOYAGE_DOCK } from '@/data/social'
import { UI, UI_FIXED } from '@/data/ui'

/**
 * `Record<Lang, T>` has no optional members, so `npm run typecheck` already
 * proves every locale is PRESENT - that is the whole reason locale lives on the
 * field rather than in a parallel file per language.
 *
 * What the compiler cannot prove is that a locale is not a STUB: an empty
 * string, or whitespace, left behind while the English was written. That is the
 * gap this file closes.
 */

/** A Localized<T> is any plain object whose keys are exactly the three langs. */
function isLocalized(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const keys = Object.keys(value)
  return keys.length === LANGS.length && LANGS.every((lang) => keys.includes(lang))
}

interface Found {
  path: string
  value: Record<string, unknown>
}

/** Every Localized value reachable from `root`, with the path that reached it. */
function findLocalized(root: unknown, path: string, out: Found[] = []): Found[] {
  if (typeof root !== 'object' || root === null) return out

  // React elements are opaque - CONCEPT's panels are Localized<ReactNode>, and
  // walking into an element's props tree would report on React's internals.
  if ('$$typeof' in (root as Record<string, unknown>)) return out

  if (isLocalized(root)) {
    out.push({ path, value: root as Record<string, unknown> })
    return out
  }

  for (const [key, child] of Object.entries(root as Record<string, unknown>)) {
    findLocalized(child, `${path}.${key}`, out)
  }
  return out
}

const SOURCES: ReadonlyArray<readonly [string, unknown]> = [
  ['SITE', SITE],
  ['SECTION_TABS', SECTION_TABS],
  ['SECTION_EYEBROWS', SECTION_EYEBROWS],
  ['HUD_LABELS', HUD_LABELS],
  ['STATS', STATS],
  ['UI', UI],
  ['MEMBERS', MEMBERS],
  ['NATIONALITIES', NATIONALITIES],
  ['SLIDES', SLIDES],
  ['SOCIALS', SOCIALS],
  ['VOYAGE_DOCK', VOYAGE_DOCK],
]

const ALL = SOURCES.flatMap(([name, source]) => findLocalized(source, name))

describe('locale tables', () => {
  it('finds Localized fields to check', () => {
    // A guard on the guard: if a refactor moved the copy, this suite would
    // silently pass over an empty set and prove nothing.
    expect(ALL.length).toBeGreaterThan(20)
  })

  it('carries all three locales on every field', () => {
    for (const { path, value } of ALL) {
      for (const lang of LANGS) {
        expect(lang in value, `${path} is missing ${lang}`).toBe(true)
      }
    }
  })

  it('has no empty or whitespace-only string in any locale', () => {
    const stubs: string[] = []
    for (const { path, value } of ALL) {
      for (const lang of LANGS) {
        const text = value[lang]
        if (typeof text === 'string' && text.trim() === '') stubs.push(`${path}[${lang}]`)
      }
    }
    expect(stubs).toEqual([])
  })

  it('keeps every locale of a field the same shape', () => {
    // A string in one language and a node in another would render as one and
    // break as the other, and only for readers who picked that language.
    for (const { path, value } of ALL) {
      const kinds = new Set(LANGS.map((lang) => typeof value[lang]))
      expect(kinds.size, `${path} mixes ${[...kinds].join('/')} across locales`).toBe(1)
    }
  })
})

describe('the events reel frame count', () => {
  /*
   * `events/reel.test.ts` exercises `reelOffset`/`frameAt` against a
   * representative COUNT rather than importing `SLIDES.length` - `reel.ts` is
   * a pure function of `count` and stays free of a data-file dependency. This
   * is the one place the REAL count is pinned, so a slide added to or removed
   * from `data/events.ts` (`--events-frames` in `EventsStrip`) shows up here
   * rather than only being noticed by eye.
   */
  it('is what EventsStrip actually renders', () => {
    expect(SLIDES.length).toBe(6)
  })
})

describe('the deliberate English-only labels', () => {
  /*
   * UI_FIXED holds instrument labels and the group's own terminology, in the
   * same register as the boot log: TOTAL UNITS, MEMBER UNIT, Click Me!. The
   * split is enforced by the types - a `string` in UI_FIXED cannot be passed to
   * t(), and a Localized in UI cannot be rendered without it - so neither group
   * can drift into the other. This asserts the split still exists.
   */
  it('holds plain strings, never Localized objects', () => {
    expect(findLocalized(UI_FIXED, 'UI_FIXED')).toEqual([])
    for (const [key, value] of Object.entries(UI_FIXED)) {
      expect(typeof value, `UI_FIXED.${key} should be a plain string`).toBe('string')
    }
  })

  it('keeps member roles English while their surrounding labels are translated', () => {
    // MEMBERS is deliberately mixed. Do not "finish" it in either direction.
    for (const member of MEMBERS) {
      expect(typeof member.role).toBe('string')
    }
    expect(findLocalized(MEMBERS, 'MEMBERS').length).toBeGreaterThan(0)
  })
})
