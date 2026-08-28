import type { CSSProperties } from 'react'
import { WireBox } from '@/components/ui/WireBox'
import { albumCoverUrl } from '@/data/albums'
import { accentVar } from '@/theme/accent'
import type { Album } from '@/types'

interface AlbumCardProps {
  album: Album
  /** Position on the ring; the only number here, and it is geometry. */
  index: number
  /** Degrees between neighbouring cards. */
  step: number
  isFront: boolean
  onSelect: () => void
}

/**
 * One album on the ring: the bare square cover, framed by wire-corner chrome.
 *
 * Nothing is drawn over the artwork. Both a gradient scrim and an opaque bar
 * were tried and neither earned its place — the covers already carry their own
 * wordmarks, so a caption was restating them on top of them.
 *
 * The <img> is `alt=""`. The button's aria-label carries the title and date, so
 * the card is still fully identified to assistive tech; a real alt would just
 * announce the name twice.
 *
 * Placement is the `album-slot` utility — `rotateY(angle) translateZ(radius)`
 * puts the card on the rim already facing outward, which is just how a ring
 * works; no counter-rotation needed.
 */
export function AlbumCard({ album, index, step, isFront, onSelect }: AlbumCardProps) {
  const accent = accentVar(album.accent)

  const vars = {
    '--card-angle': `${index * step}deg`,
    '--album-accent': accent,
    '--wire-color': accent,
  } as CSSProperties

  return (
    <button
      type="button"
      onClick={onSelect}
      // Every card stays focusable and in the accessibility tree. Marking the
      // back ones aria-hidden would both violate the rule against hiding
      // focusable elements and put most of the discography out of reach —
      // focusing a back card and activating it simply turns it to the front.
      aria-label={`${album.title} — released ${album.released}`}
      aria-current={isFront ? 'true' : undefined}
      style={vars}
      className="album-slot cursor-pointer"
    >
      {/*
        `before:z-10` keeps the corner brackets on top. `wire-corners` draws them
        on a ::before, which is the box's FIRST child in paint order — the old
        blueprint grid was transparent so they showed through it, but an opaque
        cover would bury them.
      */}
      <WireBox
        cornerSize={12}
        className={`relative size-full overflow-hidden border bg-media before:z-10
          transition-[border-color,box-shadow,opacity]
          ${isFront ? 'border-(--album-accent) shadow-lift' : 'border-line opacity-55'}`}
      >
        {/* Underlay, not decoration: it is what shows while the cover loads. */}
        <div className="absolute inset-0 grid-bg-dense" />

        <img
          src={albumCoverUrl(album)}
          alt=""
          loading="lazy"
          decoding="async"
          // An <img> is natively draggable, and the ring does not take pointer
          // capture until the gesture passes its 4px threshold — so without this
          // the browser starts its own drag inside those first few pixels and
          // peels a ghost of the cover off the card.
          draggable={false}
          className="absolute inset-0 size-full object-cover"
        />
      </WireBox>
    </button>
  )
}
