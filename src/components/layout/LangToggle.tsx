import { useCallback, useEffect, useRef, useState } from 'react'
import { UI } from '@/data/ui'
import { useLang } from '@/i18n/LangProvider'
import { LANGS, LANG_LABELS, useT } from '@/i18n/resolve'

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="9"
      height="9"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      aria-hidden="true"
      className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  )
}

/**
 * The language control: a drop menu beside `ThemeToggle`.
 *
 * The trigger shows the CURRENT language and the panel lists all three, each
 * labelled in its own language (`LANG_LABELS`) — which is why those labels do
 * not change when the language does. Somebody looking for Korean scans for
 * `한국어`; they cannot be expected to know the Chinese word for it.
 *
 * `menuitemradio` rather than a listbox: each option is a real focusable
 * `<button>`, so the panel needs no `aria-activedescendant` and no roving
 * tabindex to be operable — Tab walks it, and `aria-checked` says which one is
 * live. A native `<select>` would have been less code, but its option list is
 * drawn by the OS and would be the one piece of chrome on the site that ignores
 * the blueprint styling entirely.
 *
 * Escape and outside clicks are bound on `document` rather than on the panel, so
 * they work wherever focus has wandered — the same arrangement `AlbumPopover`
 * uses, including deferring the outside-click listener by a tick so the click
 * that opened the menu does not immediately close it again.
 */
export function LangToggle() {
  const { lang, setLang } = useLang()
  const t = useT()
  const [open, setOpen] = useState(false)

  const rootRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)

  /*
   * Closing hands focus back to the trigger, but ONLY when focus is still
   * inside the menu. Without that test an outside click would yank the caret
   * out of whatever the reader had just clicked on and back up into the nav.
   */
  const close = useCallback((restoreFocus: boolean) => {
    setOpen(false)
    if (restoreFocus) triggerRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!open) return

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation()
        close(true)
      }
    }

    function onPointerDown(event: PointerEvent) {
      const root = rootRef.current
      if (root && !root.contains(event.target as Node)) close(false)
    }

    document.addEventListener('keydown', onKeyDown)
    // Deferred a tick: the click that opened this would otherwise close it.
    const id = window.setTimeout(() => {
      document.addEventListener('pointerdown', onPointerDown)
    }, 0)

    return () => {
      window.clearTimeout(id)
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open, close])

  // Open with the CURRENT language focused, so the menu opens where the reader
  // already is rather than at the top of a list they have to re-read.
  useEffect(() => {
    if (!open) return
    const current = panelRef.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')
    current?.focus()
  }, [open])

  /** Arrow keys walk the options and wrap, the one thing Tab alone does not do. */
  function onPanelKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()

    const items = Array.from(
      panelRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') ?? [],
    )
    if (items.length === 0) return

    const at = items.indexOf(document.activeElement as HTMLButtonElement)
    const step = event.key === 'ArrowDown' ? 1 : -1
    const next = (at + step + items.length) % items.length
    items[next].focus()
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((was) => !was)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' && !open) {
            event.preventDefault()
            setOpen(true)
          }
        }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t(UI.languageLabel)}
        className="flex cursor-pointer items-center gap-1.5 border border-line bg-chip px-2.5 py-1
          font-body text-[10px] tracking-[0.15em] text-ink-label
          transition-colors hover:border-brand-mid hover:text-brand-light"
      >
        {/*
          `lang` on the label, so a screen reader switches voice for `繁中` and
          `한국어` rather than spelling them out in the page's current language.
          These labels are the one place an element's language deliberately
          differs from <html>'s.
        */}
        <span lang={lang}>{LANG_LABELS[lang]}</span>
        <ChevronIcon open={open} />
      </button>

      {open && (
        /*
          `right-0`, not `left-0`: this sits at the right edge of the nav, and a
          left-anchored panel wider than its trigger would hang off the screen on
          a phone. `bg-page` rather than the nav's translucent `bg-nav` — the
          panel hangs BELOW the bar over live page content, and a see-through
          menu over a photograph is unreadable.

          The PANEL is set larger than the trigger that opens it, and only the
          panel: its rows are the thing a finger has to hit, where the trigger is
          one chip in a matched pair with `ThemeToggle` beside it — growing one
          of the two is more conspicuous than leaving both.

          The width is ONE declaration, `min-w-[max(8rem,100%)]`, not a
          `min-w-full` and a `min-w-[8rem]` sitting side by side: two competing
          utilities of the same property are resolved by CSS source order rather
          than by the order they are written in the className — the collision
          `Dot` and `PhotoPlate` both hit. `100%` is the trigger's width (this is
          absolutely positioned inside its `relative` wrapper), so the panel is
          never narrower than what opened it, and never under 128px. `right-0`
          keeps the extra width inside the screen at 375px.
        */
        <div
          ref={panelRef}
          role="menu"
          aria-label={t(UI.languageLabel)}
          onKeyDown={onPanelKeyDown}
          /*
            `animate-menu-in` rather than the dialogs' `animate-rise-in`: this
            drops out of its trigger instead of rising into the middle of the
            screen. There is no exit to match it — the panel unmounts on close,
            the same call <Reveal> makes and for the same reason: nothing is
            ever seen disappearing, so an exit would only delay the close.
          */
          className="animate-menu-in absolute top-full right-0 z-50 mt-1 border
            border-line bg-page shadow-lg min-w-[max(8rem,100%)]"
        >
          {LANGS.map((option) => {
            const active = option === lang

            return (
              <button
                key={option}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                lang={option}
                onClick={() => {
                  setLang(option)
                  close(true)
                }}
                className={`flex w-full cursor-pointer items-center gap-2 px-4 py-2.5 text-left
                  font-body text-xs whitespace-nowrap tracking-[0.15em]
                  transition-colors hover:bg-overlay hover:text-brand-light ${
                    active ? 'text-brand-light' : 'text-ink-label'
                  }`}
              >
                {/*
                  A fixed-width marker column rather than a conditional glyph, so
                  the labels line up whether or not they carry the tick.
                */}
                <span aria-hidden="true" className="w-2.5 shrink-0">
                  {active ? '·' : ''}
                </span>
                {LANG_LABELS[option]}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
