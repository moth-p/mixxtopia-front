import { Dot } from '@/components/ui/Dot'
import { GridLabel } from '@/components/ui/GridLabel'
import { SITE } from '@/data/site'
import { prefersReducedMotion } from '@/hooks/viewport'
import { LangToggle } from './LangToggle'
import { ThemeToggle } from './ThemeToggle'

/**
 * The site's one piece of top chrome: wordmark, live status, language and
 * theme toggles.
 *
 * There are no page links — the site is a single page — so the wordmark just
 * returns you to the top.
 *
 * Hidden until the boot gate lifts, through the `loaded:` variant rather than
 * React state, so the reveal costs no re-render (the same trick the footer
 * plays). `invisible` and not merely `opacity-0`: a header faded to nothing
 * must also be out of the tab order.
 */
export function Nav() {
  return (
    <header
      className="fixed inset-x-0 top-0 z-50 h-(--nav-h) grid-bg border-b border-line-nav bg-nav
        backdrop-blur-[10px] invisible opacity-0 transition-opacity duration-600 loaded:visible
        loaded:opacity-100"
    >
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-6">
        <button
          type="button"
          /*
            Reduced motion is read in JS, not left to CSS: an explicit
            `behavior: 'smooth'` beats the `scroll-behavior: auto` the media
            query sets. Same call as `jumpTo`, `useScrollToCentre` and the
            footer's go-to-top chip, which does this identical job.
          */
          onClick={() =>
            window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
          }
          className="cursor-pointer font-title text-2xl tracking-tag text-ink"
        >
          {SITE.wordmark}
        </button>

        <div className="hidden items-center gap-2 md:flex">
          <Dot blink size={6} />
          <GridLabel text={SITE.status} />
        </div>

        {/*
          Two controls now, so they need a wrapper of their own — the header is
          `justify-between` and a second bare child would be spaced out across
          the bar rather than grouped at the right edge.
        */}
        <div className="flex items-center gap-2">
          <LangToggle />
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
