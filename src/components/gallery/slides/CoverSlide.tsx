import { PhotoPlate } from '@/components/gallery/PhotoPlate'
import { SlideCopyBlock } from '@/components/gallery/slides/SlideCopyBlock'
import type { GalleryPhoto, SlideCopy } from '@/types'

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
 */
export function CoverSlide({ photo, copy }: { photo: GalleryPhoto; copy: SlideCopy }) {
  return (
    <div className="relative size-full">
      <PhotoPlate photo={photo} fill />

      <div className="relative flex size-full items-center justify-end p-(--gallery-slide-pad)">
        <SlideCopyBlock copy={copy} over align="right" className="w-(--gallery-text-w)" />
      </div>
    </div>
  )
}
