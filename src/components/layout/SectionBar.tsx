import { SECTION_TABS } from '@/data/site'
import { UI } from '@/data/ui'
import { useT } from '@/i18n/resolve'
import type { SectionKey } from '@/types'

interface SectionBarProps {
  active: SectionKey
  onJump: (key: SectionKey) => void
  /** Slides the bar off the top while the page is scrolling down. */
  hidden: boolean
}

/**
 * Sticky sub-nav that tracks and jumps between home-page sections.
 *
 * It hides by *translating*, never by collapsing: `--chrome-h` feeds `main`'s
 * padding, `min-h-section`, `section-anchor` and the submarine's arrival maths,
 * so a chrome height that changed on every scroll would make all of that jitter.
 *
 * The travel is the full `--chrome-h`, not the bar's own height: `bg-nav` is
 * translucent, so parking the bar exactly behind the nav would let it ghost
 * through. It has to clear the top of the viewport outright.
 *
 * The outer box is `pointer-events-none` and the inner one re-enables them, so
 * once the bar has slid away its 48px band stops swallowing clicks meant for the
 * page underneath.
 *
 * The boot fade and the scroll slide sit on **two** elements on purpose. They
 * want different durations, and a `duration-*` utility is one declaration — put
 * both on one element and CSS source order, not prop order, picks the winner.
 * That is the same collision `Dot` hit. The outer box owns the `loaded:` fade,
 * the inner box owns the transform, and neither can shadow the other.
 */
export function SectionBar({ active, onJump, hidden }: SectionBarProps) {
  const t = useT()
  return (
    <div
      inert={hidden || undefined}
      className="pointer-events-none fixed inset-x-0 top-(--nav-h) z-40 h-(--sectionbar-h)
        opacity-0 transition-opacity duration-600 loaded:opacity-100"
    >
      <div
        className={`pointer-events-auto h-full border-b border-line-muted bg-nav
          backdrop-blur-[8px] transition-transform duration-300 ease-out
          ${hidden ? 'translate-y-[calc(var(--chrome-h)*-1)]' : 'translate-y-0'}`}
      >
        <nav
          aria-label={t(UI.sectionsNav)}
          className="mx-auto flex h-full max-w-7xl items-center gap-1 px-6"
        >
          {SECTION_TABS.map((tab) => {
            const isActive = active === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onJump(tab.key)}
                aria-current={isActive ? 'true' : undefined}
                className={`flex h-8 cursor-pointer items-center gap-2 border px-3 font-body
                  text-[10px] tracking-[0.15em] transition-colors sm:px-4
                  ${
                    isActive
                      ? 'border-brand-mid bg-tab-active text-ink-brand'
                      : 'border-line-faint text-ink-faint hover:border-line hover:text-ink-label'
                  }`}
              >
                <span className={isActive ? 'text-brand-mid' : 'text-ink-ghost'}>{tab.num}</span>
                {/* Phones get the numbers alone — the labels do not fit five across. */}
                <span className="hidden sm:inline">{t(tab.label)}</span>
              </button>
            )
          })}
        </nav>
      </div>
    </div>
  )
}
