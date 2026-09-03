import { GridLabel } from '@/components/ui/GridLabel'
import { eventsPhotoNarrowUrl, eventsPhotoUrl } from '@/data/events'
import { UI } from '@/data/ui'
import { NARROW_MEDIA_QUERY } from '@/hooks/viewport'
import { useT } from '@/i18n/resolve'
import { accentVar } from '@/theme/accent'
import type { EventsPhoto } from '@/types'
import { useState, type CSSProperties } from 'react'

interface PhotoPlateProps {
  photo: EventsPhoto
  /**
   * Stretch to the whole positioned ancestor instead of sitting in flow.
   *
   * A PROP, not something a caller passes through `className`, and that is not
   * fussiness. The plate has to set a position of its own for its absolutely
   * placed interior to resolve against, so a caller adding `absolute` produces
   * two position utilities on one element — and CSS source order decides those,
   * not the order they appear in the string. Tailwind emits `.relative` after
   * `.absolute`, so the caller silently loses: the plate stays in flow at full
   * height and shoves everything after it a screen down the page. That is
   * exactly what happened to the cover slide's copy, and it is the same
   * collision `Dot` hit. Keep it a prop.
   */
  fill?: boolean
  /**
   * Render a blurred copy of the photograph behind it, to fill the plate when the
   * picture is letterboxed rather than cropped.
   *
   * A PROP for the same reason `fill` is one, and rendered UNCONDITIONALLY: whether
   * the backdrop is actually wanted is a WIDTH question, and
   * `styles/features/events.css` answers it. Hiding it on a wide screen costs
   * nothing — it is the same URL the foreground is already fetching, so it is a
   * cache hit and never a second request.
   */
  backdrop?: boolean
  /** Sizing and shape. The plate supplies only its own interior. */
  className?: string
  style?: CSSProperties
  /** Suppress the grid underlay where a plate is small and it would read as noise. */
  plain?: boolean
}

/*
 * Below `NARROW_MEDIA_QUERY` a phone gets `img/events/narrow/` instead of the
 * full file. The string lives in `hooks/viewport.ts` beside the reel's, which is
 * where these belong so a second copy cannot drift — and that file spells out
 * why this one is 30rem while the other two are 48.
 *
 * At 390 the cover slide gets 800px across 390 CSS px, an effective DPR of 2.05
 * against the 3 the panel could show; at 430 it is 1.86. That softening is the
 * whole trade and it was made deliberately: a `srcset`/`sizes` pair would have
 * multiplied by the real DPR, picked the 1600px file on exactly the device this
 * exists for, and saved nothing at all. Only `<picture>` with a single candidate
 * behind a `media` can overrule the device pixel ratio.
 */

/**
 * One photograph, with the fallback that lets the reel exist before the photos do.
 *
 * `public/img/events/` ships empty, and a missing file would otherwise render
 * the browser's broken-image glyph. Dropping the `<img>` on `onError` leaves the
 * `bg-media` plate with its blueprint underlay and a NO SIGNAL label — which
 * matters more now than it did, not less: a missing cover is a whole screen.
 *
 * The underlay is not decoration either way. It is what shows while a photo
 * that *does* exist is still loading.
 *
 * Nothing here is focusable, deliberately. The page's scroll owns the strip's
 * position, so a focusable child would make the browser scroll the rail to
 * reveal it and fight the loop on every Tab — which is also why `alt` sits on
 * the `<img>` rather than on a wrapper.
 */
export function PhotoPlate({
  photo,
  fill = false,
  backdrop = false,
  className = '',
  style,
  plain = false,
}: PhotoPlateProps) {
  const t = useT()
  const [broken, setBroken] = useState(false)

  return (
    <div
      style={{ '--plate-accent': accentVar(photo.accent), ...style } as CSSProperties}
      /*
       * `plate-grounded` replaces a sibling selector that `<picture>` broke.
       *
       * `styles/features/events.css` used to scope the narrow `object-fit:
       * contain` with `.plate-backdrop ~ .plate-photo` — keyed on the ground
       * actually being there rather than on `[data-kind='cover']`, which is the
       * right instinct and is preserved here. But the two images are no longer
       * siblings: each now sits inside its own `<picture>`, so `~` matches
       * nothing and the containment silently stopped applying. Moving the hook
       * onto the container keeps it keyed on the same `backdrop` prop that
       * renders the ground, so a future slide still opts in by passing the prop.
       */
      className={`${fill ? 'absolute inset-0 size-full' : 'relative'}
        ${backdrop ? 'plate-grounded' : ''}
        overflow-hidden bg-media ${className}`}
    >
      {!plain && <div className="absolute inset-0 grid-bg-dense" />}

      {broken ? (
        <div className="absolute inset-0 grid place-items-center p-2 text-center">
          <GridLabel text={t(UI.noSignal)} />
        </div>
      ) : (
        <>
          {/*
           * The same picture twice, so `alt` is empty and it is hidden from the
           * accessibility tree — a screen reader must be told about one of them.
           * It carries no `onError` either: the foreground keeps sole ownership of
           * `broken`, so a missing file flips it once and BOTH images unmount
           * together, leaving the NO SIGNAL plate above rather than a blurred
           * ground with a label floating on it.
           *
           * It comes first because it is a ground — DOM order is what puts the
           * foreground over it, since both are `absolute inset-0` with no
           * z-index between them. It used to be load-bearing for a second
           * reason, that `styles/features/events.css` selected the foreground as
           * its later SIBLING; that selector is gone (see `plate-grounded`
           * above), so order now carries only the painting argument.
           */}
          {backdrop && (
            <picture className="plate-picture">
              <source media={NARROW_MEDIA_QUERY} srcSet={eventsPhotoNarrowUrl(photo)} />
              <img
                src={eventsPhotoUrl(photo)}
                alt=""
                aria-hidden
                loading="lazy"
                decoding="async"
                draggable={false}
                className="plate-backdrop absolute inset-0 size-full object-cover"
              />
            </picture>
          )}

          {/*
            One `<source>` and no descriptor, which is what makes the cap a cap.
            A `srcSet` of `800w, 1600w` would be multiplied by the device pixel
            ratio and a DPR-3 phone would take the 1600 — see the note above the
            component, and `NARROW_MEDIA_QUERY` in `hooks/viewport.ts`. The
            `<img>` keeps the full file as its `src`, so a browser without
            `<picture>` support, and every screen above the breakpoint, is
            exactly where it was.

            `onError` stays on the `<img>`: it fires for whichever candidate the
            browser actually chose, so a missing narrow variant still flips to
            NO SIGNAL rather than showing a broken glyph.
          */}
          <picture className="plate-picture">
            <source media={NARROW_MEDIA_QUERY} srcSet={eventsPhotoNarrowUrl(photo)} />
            <img
              src={eventsPhotoUrl(photo)}
              alt={t(photo.alt)}
              loading="lazy"
              decoding="async"
              draggable={false}
              onError={() => setBroken(true)}
              className="plate-photo absolute inset-0 size-full object-cover"
            />
          </picture>
        </>
      )}
    </div>
  )
}
