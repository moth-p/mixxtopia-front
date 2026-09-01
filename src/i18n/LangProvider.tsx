import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { Lang } from '@/types'

const STORAGE_KEY = 'nmixx-lang'

interface LangContextValue {
  lang: Lang
  setLang: (lang: Lang) => void
}

const LangContext = createContext<LangContextValue | null>(null)

function isLang(value: unknown): value is Lang {
  return value === 'en' || value === 'zh-TW' || value === 'ko'
}

/**
 * Read the language the inline bootstrap script in `index.html` already resolved
 * and applied, so the provider starts in sync with the painted DOM — exactly
 * what `ThemeProvider.readInitialTheme` does, and for the same reason.
 *
 * `'en'` is the fallback, and there is deliberately NO `navigator.languages`
 * sniffing behind it: the site opens in English for everybody until a visitor
 * picks otherwise. That is the one place this parts company with `ThemeProvider`,
 * which does follow the OS. The difference is that a wrong theme is a preference
 * and a wrong language is a page you cannot read the moment it loads — and the
 * copy is authored in English, so English is the version that is always complete
 * and always current. The choice is one click away in the nav and it sticks.
 */
function readInitialLang(): Lang {
  if (typeof document === 'undefined') return 'en'
  const applied = document.documentElement.dataset.lang
  return isLang(applied) ? applied : 'en'
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readInitialLang)

  /*
   * `lang` is the standard attribute and the one that does the work: it is what
   * tells the engine to break Chinese between characters rather than only at
   * spaces, and what steers per-character font matching to the right Han forms.
   * `data-lang` rides beside it so CSS can key off the language the way it keys
   * off `data-theme`, and so the bootstrap script has one place to write.
   *
   * Unlike the theme, this write is NOT what re-skins the page — React is, via
   * every component that calls `useT()`. It cannot be otherwise: CSS can swap a
   * colour, it cannot swap prose.
   */
  useEffect(() => {
    const root = document.documentElement
    root.lang = lang
    root.dataset.lang = lang
  }, [lang])

  const setLang = useCallback((next: Lang) => {
    /*
     * Nothing at all if the reader picked the language they are already on —
     * and that is a real case rather than a defensive one: the drop menu lists
     * all three options, the current one included.
     *
     * The guard reads the live attribute rather than `lang`, so this callback
     * keeps its empty dependency array and stays stable for the memoised
     * context value.
     */
    if (document.documentElement.dataset.lang === next) return

    setLangState(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Private mode / storage disabled — the in-memory language still applies.
    }
  }, [])

  const value = useMemo(() => ({ lang, setLang }), [lang, setLang])

  return <LangContext value={value}>{children}</LangContext>
}

export function useLang(): LangContextValue {
  const context = useContext(LangContext)
  if (!context) throw new Error('useLang must be used within a LangProvider')
  return context
}
