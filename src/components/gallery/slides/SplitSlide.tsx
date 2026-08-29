import { PhotoPlate } from '@/components/gallery/PhotoPlate'
import { SlideCopyBlock } from '@/components/gallery/slides/SlideCopyBlock'
import type { GalleryPhoto, SlideCopy } from '@/types'

interface SplitSlideProps {
  photo: GalleryPhoto
  copy: SlideCopy
  side?: 'left' | 'right'
}

/**
 * Half photograph, half flat panel carrying the copy.
 *
 * The photograph is edge-to-edge on its half — full bleed top, bottom and
 * outer edge — so the slide reads as one composition rather than as a picture
 * placed on a page. `order` flips the halves without a mirrored variant.
 */
export function SplitSlide({ photo, copy, side = 'left' }: SplitSlideProps) {
  return (
    <div className="flex size-full">
      <PhotoPlate
        photo={photo}
        className={`h-full w-1/2 shrink-0 ${side === 'right' ? 'order-2' : ''}`}
      />

      <div className="flex w-1/2 items-center p-(--gallery-slide-pad)">
        <SlideCopyBlock copy={copy} />
      </div>
    </div>
  )
}
