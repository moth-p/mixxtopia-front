import { useEffect, useRef, type CSSProperties } from 'react'
import { GridLabel } from '@/components/ui/GridLabel'
import { WireBox } from '@/components/ui/WireBox'
import { useScrollHint } from '@/hooks/useScrollHint'
import { UI } from '@/data/ui'
import { useT } from '@/i18n/resolve'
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
  const t = useT()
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
      className="animate-rise-in absolute inset-x-4 bottom-4 z-20 mx-auto
        max-w-md sm:inset-x-auto sm:right-6 sm:bottom-6"
    >
      <WireBox
        cornerSize={14}
        className="border border-(--album-accent) bg-overlay-strong backdrop-blur-[10px]"
      >
        <div className="flex items-start justify-between border-b border-line-muted px-4 py-3">
          <div>
            {/*
              The title is inked from the theme, NOT from the album's accent —
              the same call MemberModal's <h3> makes, and for the reason the
              chevron below already gives: three albums resolve to `brand-light`,
              which on this panel's near-white fill in light theme is all but
              invisible. `--ink-brand` swaps the deep brand for `brand-light` by
              theme, so no `dark:` variant is needed. The accent still owns the
              border and the wire corners.
            */}
            <h3 id={titleId} className="font-title text-2xl text-ink-brand">
              {album.title}
            </h3>
            <GridLabel text={album.released} className="mt-1 block" />
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t(UI.closeAlbumDetails)}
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
            <GridLabel text={t(UI.trackList)} className="mb-2 block" />
            <ol className="space-y-1">
              {album.tracks.map((track) => (
                <li
                  key={track.no}
                  className="flex items-center gap-3 border-b border-line-faint py-1.5 last:border-b-0"
                >
                  {/*
                    `w-5` is the fix, and it is a fix for the FONT. `--font-body`
                    is Orbitron, whose digits are proportional — `1` is visibly
                    narrower than `0` — so with no width here `01` and `11`
                    measured differently and every song name started at a
                    slightly different x. The titles read as a ragged left edge.
                    A fixed column puts them all at the same 32px in, whatever
                    digits a row happens to contain.

                    `tabular-nums` is the obvious one-word answer and is NOT used
                    on purpose: it does something only if the face ships a `tnum`
                    feature, and if it does not the declaration is a silent no-op
                    that leaves the row exactly as broken while looking fixed.

                    `shrink-0` is not optional either. Without it flex is free to
                    compress the column on a narrow panel, which brings the ragged
                    edge back at phone widths only — a bug that looks fixed on the
                    machine it was tested on.
                  */}
                  <span className="w-5 shrink-0 font-body text-[10px] tracking-copy text-ink-ghost">
                    {String(track.no).padStart(2, '0')}
                  </span>
                  {/*
                    `brand-mid` rather than the album's accent, and rather than
                    `--ink-brand`: it is declared once and never re-declared for
                    dark, so the TITLE row reads identically in both themes while
                    still clearing `text-ink-muted` on either ground. Same tone
                    MemberModal's `Field` uses for POSITION.
                  */}
                  <span
                    className={`font-body text-sm tracking-copy ${
                      track.isTitle ? 'font-semibold text-brand-mid' : 'text-ink-muted'
                    }`}
                  >
                    {track.title}
                  </span>
                  {track.isTitle && <GridLabel text={t(UI.titleTrack)} className="ml-auto shrink-0" />}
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
