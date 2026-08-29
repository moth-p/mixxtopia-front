import { useState, type CSSProperties } from 'react'
import { GridLabel } from '@/components/ui/GridLabel'
import { galleryPhotoUrl } from '@/data/gallery'
import { accentVar } from '@/theme/accent'
import type { GalleryPhoto } from '@/types'

interface PhotoPlateProps {
  photo: GalleryPhoto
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
  /** Sizing and shape. The plate supplies only its own interior. */
  className?: string
  style?: CSSProperties
  /** Suppress the grid underlay where a plate is small and it would read as noise. */
  plain?: boolean
}

/**
 * One photograph, with the fallback that lets the reel exist before the photos do.
 *
 * `public/img/gallery/` ships empty, and a missing file would otherwise render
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
  className = '',
  style,
  plain = false,
}: PhotoPlateProps) {
  const [broken, setBroken] = useState(false)

  return (
    <div
      style={{ '--plate-accent': accentVar(photo.accent), ...style } as CSSProperties}
      className={`${fill ? 'absolute inset-0 size-full' : 'relative'}
        overflow-hidden bg-media ${className}`}
    >
      {!plain && <div className="absolute inset-0 grid-bg-dense" />}

      {broken ? (
        <div className="absolute inset-0 grid place-items-center p-2 text-center">
          <GridLabel text="NO SIGNAL" />
        </div>
      ) : (
        <img
          src={galleryPhotoUrl(photo)}
          alt={photo.alt}
          loading="lazy"
          decoding="async"
          draggable={false}
          onError={() => setBroken(true)}
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </div>
  )
}
