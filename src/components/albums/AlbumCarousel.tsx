import { AlbumCard } from '@/components/albums/AlbumCard'
import { AlbumPopover } from '@/components/albums/AlbumPopover'
import { AlbumRingTitle } from '@/components/albums/AlbumRingTitle'
import { GridLabel } from '@/components/ui/GridLabel'
import { ALBUMS_HINT } from '@/data/site'
import { UI } from '@/data/ui'
import { useCarousel } from '@/hooks/useCarousel'
import { useScrollToCentre } from '@/hooks/useScrollToCentre'
import { useT } from '@/i18n/resolve'
import type { Album } from '@/types'
import { useCallback, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'

interface AlbumCarouselProps {
  albums: Album[]
}

/**
 * Past this many pixels a pointer gesture counts as a drag rather than a click,
 * and the click it ends with is swallowed. Without it every drag that happens
 * to finish over a card opens that card's popover.
 */
const DRAG_THRESHOLD_PX = 4

/**
 * The 3D ring.
 *
 * Drifting is the resting state. Clicking any card — including the ones round
 * the back — rolls it to the front, stops the ring and opens its details;
 * dismissing the popover by the ×, by clicking away, or with Escape resumes the
 * drift from exactly where it stopped. All three run through the same `close`,
 * so they cannot diverge. Dragging spins the ring directly and also dismisses
 * any open popover, which would otherwise be left pointing at a card that has
 * turned away.
 *
 * Every card is reachable because the ring is tilted (see `--album-tilt` in
 * `styles/features/albums.css`): viewed head-on the far cards sit directly
 * behind the near ones and are completely covered, and no amount of event
 * handling fixes that.
 *
 * There are no prev/next controls — navigation is clicking a card or dragging.
 * Arrow keys stay bound, because that is otherwise the only non-pointer way to
 * turn the ring.
 */
export function AlbumCarousel({ albums }: AlbumCarouselProps) {
  const t = useT()
  const { ringRef, front, step, select, nudge, resume, dragStart, dragMove, dragEnd } =
    useCarousel(albums.length)
  const [selected, setSelected] = useState<number | null>(null)

  const stageRef = useRef<HTMLDivElement | null>(null)
  const originRef = useRef(0)
  const draggingRef = useRef(false)
  const movedRef = useRef(false)
  const capturedRef = useRef<number | null>(null)

  // Centre the stage, not the clicked card: the card's own box is mid-rotation
  // at this point — `select` is turning it to the front — so measuring it would
  // be chasing a moving target. Centring the stage lands the front of the ring
  // in the middle of the visible area, which is where that card is arriving.
  const { centreThen, cancel } = useScrollToCentre()

  const open = useCallback(
    (index: number) => {
      // Swallow the click that ends a drag. `movedRef` is reset on the next
      // pointerdown either way, so a clean click is never affected.
      if (movedRef.current) {
        movedRef.current = false
        return
      }
      // The ring starts turning straight away and the page scrolls underneath
      // it; only the popover waits for the scroll to settle, so the two
      // movements read as one gesture instead of a queue.
      select(index)
      centreThen(stageRef.current, () => setSelected(index))
    },
    [select, centreThen],
  )

  const close = useCallback(() => {
    setSelected(null)
    resume()
  }, [resume])

  const onPointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) return
      // Drop any popover still waiting on a scroll. `select` already paused the
      // ring, so letting that callback land after a drag has begun would open a
      // popover pointing at a card that has since turned away.
      cancel()
      draggingRef.current = true
      movedRef.current = false
      originRef.current = event.clientX
      // Deliberately NOT capturing here. A captured pointer retargets the click
      // that follows to the capturing element, which would mean cards never
      // receive their own clicks — and clicking a card to the front is the
      // whole point. Capture waits until the gesture is known to be a drag, by
      // which point that click is being swallowed anyway.
      dragStart()
    },
    [cancel, dragStart],
  )

  const onPointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current) return
      const dx = event.clientX - originRef.current

      if (!movedRef.current && Math.abs(dx) > DRAG_THRESHOLD_PX) {
        movedRef.current = true
        // Now it is a drag: take the pointer so it keeps tracking outside the
        // stage, and drop any popover — one pinned to a card would be pointing
        // at nothing once the ring turns.
        event.currentTarget.setPointerCapture(event.pointerId)
        capturedRef.current = event.pointerId
        setSelected(null)
      }

      dragMove(dx)
    },
    [dragMove],
  )

  const onPointerUp = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current) return
      draggingRef.current = false

      if (capturedRef.current !== null) {
        event.currentTarget.releasePointerCapture(capturedRef.current)
        capturedRef.current = null
      }

      // Always resume, drag or not. `dragStart` paused on pointerdown, so a
      // plain click on empty space would otherwise leave the ring stopped with
      // no popover open — breaking the "paused iff a popover is open" rule. If
      // a card click follows, it re-pauses a frame later, which is invisible.
      dragEnd()
    },
    [dragEnd],
  )

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
      event.preventDefault()
      cancel()
      setSelected(null)
      nudge(event.key === 'ArrowRight' ? 1 : -1)
    },
    [cancel, nudge],
  )

  if (albums.length === 0) return null

  const current = selected === null ? null : albums[selected]

  return (
    /*
      Two boxes, not one, and the split is the popover's. `AlbumPopover` is
      `absolute inset-x-4 bottom-4`, so it is anchored to whatever box carries
      the `relative` - and `bottom-4` measures from THAT box's bottom edge. Put
      the hint inside it and the panel is pushed down by the hint's height and
      opens on top of the line it displaced. So `relative` now wraps the stage
      and the popover alone, sized to the ring exactly as it was, and this outer
      box owns the section's bottom margin and the hint beneath it.

      `mb-16` rather than the old `mb-20`, and that is a height budget rather
      than taste: `styles/features/albums.css` drops the sticky pin below 800px
      of viewport height, which leaves `800 - 108 (--chrome-h) = 692px` to fit
      into. The hint costs about 31px (`mt-4` plus its line box) against 5px of
      headroom, so the 16px comes back off a gap EVENTS rises over and no one
      sees.
    */
    <div className="mb-8 sm:mb-16">
      <div className="relative">
        {/*
          `overflow-hidden` keeps the rim of the ring from widening the document
          on narrow viewports — the cards swing well past the content column.
        */}
        <div
          ref={stageRef}
          role="group"
          aria-label={t(UI.albumCarousel)}
          aria-roledescription="carousel"
          tabIndex={0}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="album-stage relative cursor-grab overflow-hidden select-none
            active:cursor-grabbing"
        >
          <div ref={ringRef} className="album-ring size-full">
            {/*
              First child, before the cards. Depth sorting makes DOM order
              irrelevant for any cover off the Z = 0 plane; being first only
              settles the tie for one passing exactly side-on, which happens at
              the far left and right of the ring, where the text is not.
            */}
            <AlbumRingTitle />

            {albums.map((album, index) => (
              <AlbumCard
                key={album.id}
                album={album}
                index={index}
                step={step}
                isFront={index === front}
                onSelect={() => open(index)}
              />
            ))}
          </div>
        </div>

        {current && <AlbumPopover album={current} onClose={close} />}
      </div>

      {/*
        Outside the stage's `overflow-hidden`, so the ring's rim cannot clip it,
        and outside the `relative`, so the popover's anchoring is untouched.

        No `aria-describedby` pointing this at the stage, deliberately: the
        stage is focusable and a keyboard reader turns the ring with the arrow
        keys, so describing it with copy about dragging would tell exactly the
        audience that cannot drag to drag. It stays a visual caption and the
        stage keeps its own `aria-label`.
      */}
      <GridLabel text={t(ALBUMS_HINT)} className="mt-4 block text-center" />
    </div>
  )
}
