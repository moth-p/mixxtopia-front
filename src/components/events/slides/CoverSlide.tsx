import { PhotoPlate } from '@/components/events/PhotoPlate'
import { SlideCopyBlock } from '@/components/events/slides/SlideCopyBlock'
import type { EventsPhoto, SlideCopy } from '@/types'

/**
 * One photograph filling the whole slide, with the copy laid over its right side.
 *
 * There is no scrim between them. The copy carries its own legibility instead —
 * `over` swaps it to a fixed light pair with a soft shadow, so it reads against
 * the picture without a gradient panel sitting on top of it. That also means it
 * looks identical in both themes, which is right: a photograph does not get
 * lighter because the reader chose light mode.
 *
 * `fill` rather than `className="absolute inset-0 size-full"`. The plate sets a
 * position of its own, so passing one in gives the element two — and CSS source
 * order picks the winner, not the order in the string. That is what pushed this
 * slide's copy a full screen below the fold, where it looked like it had simply
 * never rendered, and it is the same collision `Dot` hit before it.
 *
 * `backdrop` is for the phone, where this stops being a full screen. The band's
 * 16:9 is a FLOOR — the copy is taller than it at that width — so a covered
 * photograph is scaled until it fills the height and loses its left and right
 * edges. Narrow rules in `styles/features/events.css` contain it instead and let
 * the blurred duplicate absorb the slack above and below. The prop only offers
 * the ground; the width decides whether it is used, which is why there is no
 * matchMedia here.
 *
 * `VideoSlide` shares every one of this slide's narrow rules but renders
 * `VideoPlate`, so keying the mechanism off this prop rather than off
 * `[data-kind]` leaves frame 04 alone on its own.
 */
export function CoverSlide({ photo, copy }: { photo: EventsPhoto; copy: SlideCopy }) {
  return (
    <div className="relative size-full">
      <PhotoPlate photo={photo} fill backdrop />

      <div className="relative flex size-full items-center justify-end p-(--events-slide-pad)">
        <SlideCopyBlock copy={copy} over align="right" className="w-(--events-text-w)" />
      </div>
    </div>
  )
}
