import { useEffect, useRef, type CSSProperties } from 'react'
import { Dot } from '@/components/ui/Dot'
import { GridLabel } from '@/components/ui/GridLabel'
import { WireBox } from '@/components/ui/WireBox'
import { accentVar } from '@/theme/accent'
import type { Album } from '@/types'

interface AlbumPopoverProps {
  album: Album
  onClose: () => void
}

/**
 * Album detail, floating over the front of the carousel.
 *
 * Non-modal on purpose: the ring stays visible and usable behind it, so this
 * is `role="dialog"` without `aria-modal` and without a focus trap. It still
 * takes focus on open and hands it back to the card on close, which is what
 * makes it usable from the keyboard.
 *
 * Escape and outside clicks are bound on `document` rather than on the panel,
 * so they work no matter where focus has wandered.
 */
export function AlbumPopover({ album, onClose }: AlbumPopoverProps) {
  const panelRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    panelRef.current?.focus()

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }

    function onPointerDown(event: PointerEvent) {
      const panel = panelRef.current
      if (panel && !panel.contains(event.target as Node)) onClose()
    }

    document.addEventListener('keydown', onKeyDown)
    // Deferred a tick: the click that opened this would otherwise close it.
    const id = window.setTimeout(() => {
      document.addEventListener('pointerdown', onPointerDown)
    }, 0)

    return () => {
      window.clearTimeout(id)
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [onClose])

  const accent = accentVar(album.accent)
  const vars = { '--album-accent': accent, '--wire-color': accent } as CSSProperties
  const titleId = `album-${album.id}-title`

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      style={vars}
      className="animate__animated animate__fadeIn absolute inset-x-4 bottom-4 z-20 mx-auto
        max-w-md sm:inset-x-auto sm:right-6 sm:bottom-6"
    >
      <WireBox
        cornerSize={14}
        className="border border-(--album-accent) bg-overlay-strong backdrop-blur-[10px]"
      >
        <div className="flex items-start justify-between border-b border-line-muted px-4 py-3">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <Dot blink />
              <GridLabel text={album.kind} />
            </div>
            <h3 id={titleId} className="font-title text-2xl text-(--album-accent)">
              {album.title}
            </h3>
            <GridLabel text={album.released} className="mt-1 block" />
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close album details"
            className="cursor-pointer border border-line-faint px-2 py-1 font-body text-xs
              text-ink-faint transition-colors hover:border-line hover:text-ink"
          >
            ✕
          </button>
        </div>

        <div className="max-h-40 overflow-y-auto track-fade px-4 py-3 sm:max-h-64">
          <GridLabel text="TRACK LIST" className="mb-2 block" />
          <ol className="space-y-1">
            {album.tracks.map((track) => (
              <li
                key={track.no}
                className="flex items-baseline gap-3 border-b border-line-faint py-1.5 last:border-b-0"
              >
                <span className="font-body text-[10px] text-ink-ghost">
                  {String(track.no).padStart(2, '0')}
                </span>
                <span
                  className={`font-body text-sm ${
                    track.isTitle ? 'font-semibold text-(--album-accent)' : 'text-ink-muted'
                  }`}
                >
                  {track.title}
                </span>
                {track.isTitle && <GridLabel text="TITLE" className="ml-auto" />}
              </li>
            ))}
          </ol>
        </div>
      </WireBox>
    </div>
  )
}
