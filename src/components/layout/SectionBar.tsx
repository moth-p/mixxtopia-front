import { Dot } from '@/components/ui/Dot'
import { GridLabel } from '@/components/ui/GridLabel'
import { SECTION_TABS } from '@/data/site'
import type { SectionKey } from '@/types'

interface SectionBarProps {
  active: SectionKey
  onJump: (key: SectionKey) => void
}

/** Sticky sub-nav that tracks and jumps between home-page sections. */
export function SectionBar({ active, onJump }: SectionBarProps) {
  return (
    <div
      className="fixed inset-x-0 top-(--nav-h) z-40 h-(--sectionbar-h) border-b border-line-muted
        bg-nav opacity-0 backdrop-blur-[8px] transition-opacity duration-600 loaded:opacity-100"
    >
      <nav aria-label="Sections" className="mx-auto flex h-full max-w-7xl items-center gap-1 px-6">
        {SECTION_TABS.map((tab) => {
          const isActive = active === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onJump(tab.key)}
              aria-current={isActive ? 'true' : undefined}
              className={`flex h-8 cursor-pointer items-center gap-2 border px-4 font-body
                text-[10px] tracking-[0.15em] transition-colors
                ${
                  isActive
                    ? 'border-brand-mid bg-tab-active text-brand-light'
                    : 'border-line-faint text-ink-faint hover:border-line hover:text-ink-label'
                }`}
            >
              <span className={isActive ? 'text-brand-mid' : 'text-ink-ghost'}>{tab.num}</span>
              {tab.label}
            </button>
          )
        })}

        <div className="ml-auto hidden items-center gap-2 md:flex">
          <Dot blink size={6} />
          <GridLabel text="LIVE" />
        </div>
      </nav>
    </div>
  )
}
