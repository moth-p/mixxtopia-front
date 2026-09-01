import { CHEVRON_UP_ICON } from '@/data/gotop-icon'
import { UI, UI_FIXED } from '@/data/ui'
import { prefersReducedMotion } from '@/hooks/viewport'
import { useT } from '@/i18n/resolve'
import { Icon } from '@iconify/react/offline'

/**
 * The floating "back to top" chip, pinned to the bottom-right of the viewport
 * while the footer is in view.
 *
 * The page is six sections, an eight-viewport reel and `--voyage-tail` of dead
 * scroll below BON VOYAGE, and the only way back up was the nav wordmark — a
 * piece of type in the top-left corner that nothing labels as a control.
 *
 * Purely presentational: the boolean comes from `Footer`, which owns the
 * observer. **That is not tidiness.** `App.tsx` renders `<SubmarineCanvas />`
 * directly inside `Shell`, and that component owns a WebGL context and must
 * never re-render — the whole reason `MainGate` exists. A visibility flag held
 * in `Shell` would re-render it on every show and take the canvas with it.
 * Under `Footer` the flip re-renders two `GridLabel`s and nothing else.
 *
 * `position: fixed` from inside `<footer>` is safe: the footer carries no
 * transform, and `Shell`'s `relative` wrapper does not affect `fixed`.
 *
 * **The boot fade and the show/hide live on separate elements**, the split
 * `SectionBar` documents. A scroll-driven `opacity-0` collides with
 * `loaded:opacity-100` — a zero-specificity `:where()` variant resolved by
 * source order — and `duration-*` is a single declaration, so the 600ms boot
 * fade and the 300ms entrance cannot share a box. Outer owns the `loaded:`
 * opacity, the button owns the transform, its own opacity and the pointer
 * events, and the box between them owns nothing but the geometry below.
 *
 * **It is right-aligned to the theme toggle, and BY CONSTRUCTION rather than by
 * arithmetic.** The nav's controls do not sit against the edge of the screen:
 * they sit against the content edge of a `mx-auto max-w-7xl px-6` container, so
 * at 1440 the theme toggle ends at 1336 while a `right-6` chip ends at 1416 —
 * 80px adrift, and adrift by a different amount at every width. The middle box
 * is therefore the nav's own container repeated, with `justify-end` in place of
 * the header's `justify-between`. The two edges cannot disagree because they
 * are the same measurement, and on a phone both collapse to the same `px-6`.
 *
 * Note this is NOT the footer's edge, which is a further 24px out (`p-6` on the
 * element, then a centred `max-w-7xl` inside it — 1360 at this width). The
 * chip is chrome and lines up with the chrome.
 *
 * **Hidden means `inert`, not merely transparent.** A faded-out control has to
 * be out of the tab order too — Nav's `invisible` makes the same call, and
 * `MainGate` already uses `inert` this way.
 *
 * **Not a `<WireBox>`**, tempting as the corner brackets are: `WireBox` spreads
 * no rest props, so `as="button"` could take neither `onClick` nor the
 * `aria-label`. The chrome is `ThemeToggle`'s instead, with one change — it
 * floats free over the page rather than sitting on the nav's own bar, so it
 * needs `bg-nav`'s near-opaque ground rather than `bg-chip`'s 6% brand tint,
 * which out here would read as a borderless pane of glass.
 *
 * `z-50` puts it over the submarine's flight layer (`HERO_Z` is 30) and under
 * `MemberModal`'s `z-60`. It never overlaps `Nav`, also `z-50`, so that tie
 * never has to be resolved.
 *
 * **The bottom offset is `--gotop-lift`, not `bottom-6`, and that is measured.**
 * The chip is `fixed`, so at the very bottom of the page — exactly where it is
 * for — a 24px offset parked it ON the footer, covering the last glyphs of the
 * Threads handle at 1440x900 and overlapping it at 390x844 as well. The token
 * clears the footer's own height, which `Footer` publishes as `--footer-h`.
 *
 * `data-gotop` publishes the state the way `data-eaten` and
 * `data-voyage-depart` do: Playwright counts an `opacity-0` element as visible,
 * so an attribute is the only honest thing for a spec to assert.
 */
export function GoTopButton({ visible }: { visible: boolean }) {
  const t = useT()

  return (
    <div
      data-gotop={visible ? 'shown' : 'hidden'}
      className="pointer-events-none fixed inset-x-0 bottom-(--gotop-lift) z-50 opacity-0
        transition-opacity duration-600 loaded:opacity-100"
    >
      {/* `Nav`'s inner container, verbatim but for `justify-end`. See above. */}
      <div className="mx-auto flex max-w-7xl justify-end px-6">
          <button
          type="button"
          inert={!visible || undefined}
          aria-label={t(UI.backToTop)}
          /*
           * An explicit `behavior: 'smooth'` BEATS the `scroll-behavior: auto`
           * that `prefers-reduced-motion` sets, so the one global rule meant to
           * kill motion is the one thing it would not reach. Read in JS instead
           * — `jumpTo` and `useScrollToCentre` both make this call.
           */
          onClick={() =>
            window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
          }
          className={`pointer-events-auto flex cursor-pointer items-center gap-2 border border-line
            bg-nav px-3.5 py-2 font-body text-xs tracking-[0.15em] text-ink-label backdrop-blur-[10px]
            transition duration-300 hover:border-brand-mid hover:text-brand-light
            ${visible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}
        >
          {/*
            Set a step ABOVE the nav's controls rather than matching them: those
            two sit inside a 60px bar that gives them their presence, and this
            one floats alone over the page with nothing around it to be read
            against. Hence its own `--gotop-icon` rather than `--nav-icon` — the
            size is a token either way, so it sits in `styles/tokens/chrome.css`
            beside every other chrome measurement. `<Icon>` defaults to 1em,
            which would track the type instead.
          */}
          <Icon
            icon={CHEVRON_UP_ICON}
            aria-hidden="true"
            className="size-(--gotop-icon) shrink-0"
          />
          {UI_FIXED.goTop}
        </button>
      </div>
    </div>
  )
}
