import { VideoPlate } from '@/components/gallery/VideoPlate'
import { SlideCopyBlock } from '@/components/gallery/slides/SlideCopyBlock'
import type { GalleryVideo, SlideCopy } from '@/types'

/**
 * Footage filling the whole slide, with the copy laid over its right side.
 *
 * The cover slide's composition with moving pictures in it, and deliberately so
 * — the two are the reel's full-bleed frames and they should read as a pair.
 * That also means the same two decisions apply here:
 *
 * `over` on the copy, because there is no scrim between the words and the
 * footage. It swaps them to a fixed light pair with a soft shadow, which is what
 * carries them over a moving image — and a moving image is the harder case,
 * since a frame that was dark a second ago may not be.
 *
 * `fill` rather than `className="absolute inset-0"`, because the plate sets a
 * position of its own and two of those on one element are resolved by CSS source
 * order, not by the order they appear in the string.
 */
export function VideoSlide({ video, copy }: { video: GalleryVideo; copy: SlideCopy }) {
  return (
    <div className="relative size-full">
      <VideoPlate video={video} fill />

      <div className="relative flex size-full items-center justify-end p-(--gallery-slide-pad)">
        <SlideCopyBlock copy={copy} over align="right" className="w-(--gallery-text-w)" />
      </div>
    </div>
  )
}
