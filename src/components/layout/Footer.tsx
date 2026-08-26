import { GridLabel } from '@/components/ui/GridLabel'
import { SITE } from '@/data/site'

export function Footer() {
  return (
    <footer
      className="grid-bg-dense border-t border-line-muted bg-page p-6 opacity-0
        transition-opacity duration-600 loaded:opacity-100"
    >
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 md:flex-row">
        <div className="font-title text-lg tracking-[0.15em] text-brand">{SITE.wordmark}</div>
        <GridLabel text={SITE.copyright} />
        <GridLabel text={SITE.footerNote} />
      </div>
    </footer>
  )
}
