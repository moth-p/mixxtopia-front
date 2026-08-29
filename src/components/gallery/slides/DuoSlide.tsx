import { PhotoPlate } from '@/components/gallery/PhotoPlate'
import { SlideCopyBlock } from '@/components/gallery/slides/SlideCopyBlock'
import type { GalleryPhoto, SlideCopy } from '@/types'

interface DuoSlideProps {
  photos: [GalleryPhoto, GalleryPhoto]
  copy: SlideCopy
}

/**
 * Two photographs at different heights, sharing one caption.
 *
 * The vertical offset is the whole point — set level, a pair reads as a grid
 * cell rather than as a composition. The taller plate is the second, so the eye
 * travels across and down into the copy rather than out of the slide.
 */
export function DuoSlide({ photos, copy }: DuoSlideProps) {
  const [first, second] = photos

  return (
    <div className="flex size-full items-center gap-(--gallery-gap) p-(--gallery-slide-pad)">
      <PhotoPlate photo={first} className="h-[52%] w-[26%] shrink-0 self-start" />
      <PhotoPlate photo={second} className="h-[72%] w-[30%] shrink-0 self-end" />
      <SlideCopyBlock copy={copy} className="w-(--gallery-text-w) shrink-0" />
    </div>
  )
}
