import { GridLabel } from '@/components/ui/GridLabel'
import { PAGES, SITE } from '@/data/site'
import type { Page } from '@/types'
import { ThemeToggle } from './ThemeToggle'

interface NavProps {
  page: Page
  onNavigate: (page: Page) => void
}

export function Nav({ page, onNavigate }: NavProps) {
  return (
    <header
      className="fixed inset-x-0 top-0 z-50 h-(--nav-h) grid-bg border-b border-line-nav bg-nav
        backdrop-blur-[10px]"
    >
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-6">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="cursor-pointer font-title text-2xl tracking-tag text-brand-light"
        >
          {SITE.wordmark}
        </button>

        <GridLabel text={SITE.meta} className="hidden md:block" />

        <nav aria-label="Primary" className="flex items-center gap-6">
          {PAGES.map((target) => (
            <button
              key={target}
              type="button"
              onClick={() => onNavigate(target)}
              aria-current={page === target ? 'page' : undefined}
              className={`nav-link cursor-pointer font-body text-xs tracking-[0.15em] uppercase
                ${page === target ? 'text-brand-light' : 'text-ink-label hover:text-brand-mid'}`}
            >
              {target}
            </button>
          ))}
          <ThemeToggle />
        </nav>
      </div>
    </header>
  )
}
