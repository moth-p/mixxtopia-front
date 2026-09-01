import { useCallback } from 'react'
import { useLang } from '@/i18n/LangProvider'
import type { Lang, Localized } from '@/types'

/**
 * The language the copy was authored in, and the fallback for anything a
 * translation somehow does not cover.
 */
export const DEFAULT_LANG: Lang = 'en'

/**
 * The language the site OPENS in, before any stored choice.
 *
 * Deliberately NOT `DEFAULT_LANG`, and keeping the two apart is the whole point
 * of this constant existing: that one is the language the copy is AUTHORED in
 * and `localize()`'s fallback for a locale that somehow does not resolve, which
 * has to stay `en` — the English is the version that is always complete. This
 * one is only what an arriving visitor sees first. Collapsing them into a
 * single `DEFAULT_LANG` would make a missing Korean string render as Chinese.
 *
 * `index.html`'s pre-paint bootstrap holds the same literal and cannot import
 * it — a module has not run yet at that point, which is the entire reason the
 * script is inline. So the value is duplicated on purpose, the same unavoidable
 * split `STATIC_REEL_QUERY` documents against `styles/features/events.css`:
 * change one and change the other, or the bootstrap paints one language and
 * React swaps to another on mount.
 */
export const INITIAL_LANG: Lang = 'zh-TW'

/** Every language, in the order the toggle offers them. */
export const LANGS: Lang[] = ['en', 'zh-TW', 'ko']

/**
 * What each language calls itself.
 *
 * Endonyms, not translations: a reader looking for Korean scans for `한국어`,
 * not for whatever the current language's word for Korean happens to be. That is
 * also why this table is a plain `Record<Lang, string>` and not a `Localized` -
 * these labels are the one piece of copy on the site that must NOT change with
 * the language.
 *
 * They need no phone abbreviation, and that is a property of the DROP MENU:
 * only the current language is ever in the nav bar, so the control is one short
 * label wide whatever the list holds. The list itself hangs below the bar with
 * `whitespace-nowrap` and sizes to its longest entry. A segmented group showing
 * all three at once was the first design and it did fit 375px - measured, 20px
 * clear at its tightest - but it spent that whole budget to do it, and a fourth
 * language would have broken it.
 */
export const LANG_LABELS: Record<Lang, string> = {
  en: 'EN',
  'zh-TW': '繁中',
  ko: '한국어',
}

/**
 * Pull one language out of a `Localized` value.
 *
 * Pure and React-free, the same way `accentVar()` is, so the reel's and the
 * flight's non-component code can use it too. Falls back to `en` rather than
 * rendering `undefined`: `Localized` makes a missing locale a type error, but a
 * value crossing a boundary TypeScript cannot see should degrade to the source
 * copy instead of to a blank.
 */
export function localize<T>(value: Localized<T>, lang: Lang): T {
  return value[lang] ?? value[DEFAULT_LANG]
}

/**
 * `localize()` bound to the current language.
 *
 * Call it `t` at the call site - `{t(member.role)}` - so the resolution reads
 * like `accentVar(panel.accent)` beside it.
 *
 * A component calling this re-renders on a language change, which is the one
 * place the language differs from the theme: CSS can re-skin the page on its
 * own, but it cannot swap prose. Anything that must NOT re-render simply must
 * not call this - see `SubmarineCanvas`, which owns a WebGL context and carries
 * no copy.
 */
export function useT(): <T>(value: Localized<T>) => T {
  const { lang } = useLang()
  return useCallback(<T,>(value: Localized<T>) => localize(value, lang), [lang])
}
