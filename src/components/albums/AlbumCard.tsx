import type { CSSProperties } from 'react'
import { GridLabel } from '@/components/ui/GridLabel'
import { WireBox } from '@/components/ui/WireBox'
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
 * One album on the ring: a blueprint placeholder cover rather than real
 * artwork, drawn from the same tokens the member cards use.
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
      aria-label={`${album.title} — ${album.kind}, released ${album.released}`}
      aria-current={isFront ? 'true' : undefined}
      style={vars}
      className="album-slot cursor-pointer"
    >
      <WireBox
        cornerSize={12}
        className={`relative size-full border bg-media transition-[border-color,box-shadow,opacity]
          ${isFront ? 'border-(--album-accent) shadow-lift' : 'border-line opacity-55'}`}
      >
        <div className="absolute inset-0 grid-bg-dense" />

        <div className="absolute inset-0 flex flex-col items-center justify-center px-2 text-center sm:px-4">
          <div
            className="font-title text-xl leading-tight text-(--album-accent) sm:text-3xl
              [text-shadow:0_0_28px_var(--album-accent)]"
          >
            {album.title}
          </div>
          {album.korean && (
            <div className="mt-2 font-body text-[10px] tracking-label text-ink-dim">
              {album.korean}
            </div>
          )}
        </div>

        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between px-2 py-1 sm:px-3 sm:py-2">
          <GridLabel text={album.released} />
          <GridLabel text={String(index + 1).padStart(2, '0')} />
        </div>
      </WireBox>
    </button>
  )
}
