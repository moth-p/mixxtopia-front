import { useEffect, useRef, type CSSProperties } from 'react'
import { GridLabel } from '@/components/ui/GridLabel'
import { WireBox } from '@/components/ui/WireBox'
import { useScrollHint } from '@/hooks/useScrollHint'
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
  // Keyed on the album: the panel can be handed a different track list while it
  // stays mounted, and that reflow fires no scroll event to re-measure from.
  const { ref: trackListRef, showHint, overflows } = useScrollHint<HTMLDivElement>(album.id)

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

        {/*
          The hint sits BELOW the scroller rather than over it. Floating it on
          top always left a track underneath the arrow mid-scroll, however much
          bottom padding the list carried — the arrow tracks the viewport edge,
          and there is always content at that edge until the very last row. It
          also has to stay out of `track-fade`, which is a mask-image and would
          fade the arrow along with everything else inside it.
        */}
        <div>
          <div
            ref={trackListRef}
            className="max-h-56 overflow-y-auto track-fade px-4 py-4 sm:max-h-80"
          >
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

          {/*
            Keyed off `overflows`, not `showHint`, so the row keeps its height
            once you reach the bottom and the panel does not jump a rank shorter
            under the cursor. A list that never scrolls renders no row at all.
          */}
          {overflows && (
            <div
              aria-hidden="true"
              className="pointer-events-none flex h-7 items-center justify-center pb-1"
            >
              <svg
                width="14"
                height="9"
                viewBox="0 0 14 9"
                fill="none"
                stroke="currentColor"
                // text-ink-label, not the album accent: three albums resolve
                // their accent to `brand-light`, which on the panel's near-white
                // fill would leave a 14px chevron all but invisible in light
                // theme.
                className={`text-ink-label transition-opacity
                  ${showHint ? 'animate-hint-down opacity-100' : 'opacity-0'}`}
              >
                <path d="M1 1.5 L7 7 L13 1.5" strokeWidth="2" />
              </svg>
            </div>
          )}
        </div>
      </WireBox>
    </div>
  )
}
