import { UI } from '@/data/ui'
import { MOON_ICON, SUN_ICON } from '@/data/theme-icons'
import { useT } from '@/i18n/resolve'
import { useTheme } from '@/theme/ThemeProvider'
import { Icon } from '@iconify/react/offline'

export function ThemeToggle() {
  const { theme, toggle } = useTheme()
  const t = useT()
  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? t(UI.themeToLight) : t(UI.themeToDark)}
      aria-pressed={isDark}
      className="flex cursor-pointer items-center gap-1.5 border border-line bg-chip px-2.5 py-1
        font-body text-[10px] tracking-[0.15em] text-ink-label
        transition-colors hover:border-brand-mid hover:text-brand-light"
    >
      {/*
        Iconify's renderer over the bundled bodies in `data/theme-icons.ts` —
        the same arrangement BON VOYAGE's social rail uses, and for the same
        reason: no runtime request, so the mark paints with the label rather
        than after it.

        The size is a token (`--nav-icon`) rather than the `width`/`height` the
        hand-drawn SVGs carried, so it sits in `styles/tokens/chrome.css`
        beside every other chrome measurement. `<Icon>` defaults to 1em, which
        would track the button's 10px type instead.
      */}
      <Icon
        icon={isDark ? SUN_ICON : MOON_ICON}
        aria-hidden="true"
        className="size-(--nav-icon) shrink-0"
      />
      {isDark ? t(UI.themeLight) : t(UI.themeDark)}
    </button>
  )
}
