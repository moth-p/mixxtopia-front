import type { CSSProperties } from 'react'
import { PhotoPlate } from '@/components/gallery/PhotoPlate'
import { SlideCopyBlock } from '@/components/gallery/slides/SlideCopyBlock'
import { useLayerFloat } from '@/hooks/useLayerFloat'
import type { GalleryPhoto, SlideCopy } from '@/types'

interface DuoSlideProps {
  photos: [GalleryPhoto, GalleryPhoto]
  copy: SlideCopy
}

/**
 * How far each plate trails the scroll, as a multiple of the float's span.
 *
 * These live HERE rather than in `data/gallery.ts`, which is where the layers
 * slide keeps its depths, and the difference is the point: a `layers` slide
 * authors its plates in the data — how many, where, how big, how deep — while
 * this composition is fixed in the component, which already hard-codes the two
 * plates' heights and widths below. The depth belongs beside the geometry it is
 * scaled against.
 *
 * Same SIGN, so the two travel together rather than towards each other, and
 * spread, so they do not read as one sheet. The larger plate drifts further, so
 * the depth cue agrees with the scale cue.
 *
 * The size is chosen against the GAP, not the slide. What could collide is the
 * difference between them: (0.3 - 0.18) x --reel-parallax-span is about 24px at
 * 1440, against a --gallery-gap of 48px. Roughly twice these values and the
 * plates would start closing the space between them at the extremes.
 */
const SMALL_DEPTH = 0.18
const LARGE_DEPTH = 0.3

/**
 * Two photographs at different heights, sharing one caption.
 *
 * The vertical offset is the whole point — set level, a pair reads as a grid
 * cell rather than as a composition. The taller plate is the second, so the eye
 * travels across and down into the copy rather than out of the slide.
 *
 * **Both plates float**, trailing the scroll a little and settling rather than
 * snapping. `reel-layer` plus a `--depth` is the whole opt-in: on a wide screen
 * the plate rides `--slide-d-float`, the damped offset `useReel` writes for every
 * slide, and below the reel's breakpoint `useLayerFloat` — mounted on the root
 * here — supplies the vertical equivalent. Exactly one of the two is ever live.
 *
 * The copy deliberately does not float. Drifting text costs legibility and buys
 * nothing.
 */
export function DuoSlide({ photos, copy }: DuoSlideProps) {
  const [first, second] = photos
  const rootRef = useLayerFloat<HTMLDivElement>()

  return (
    <div
      ref={rootRef}
      className="flex size-full items-center gap-(--gallery-gap) p-(--gallery-slide-pad)"
    >
      <PhotoPlate
        photo={first}
        className="reel-layer h-[52%] w-[26%] shrink-0 self-start"
        style={{ '--depth': SMALL_DEPTH } as CSSProperties}
      />
      <PhotoPlate
        photo={second}
        className="reel-layer h-[72%] w-[30%] shrink-0 self-end"
        style={{ '--depth': LARGE_DEPTH } as CSSProperties}
      />
      <SlideCopyBlock copy={copy} className="w-(--gallery-text-w) shrink-0" />
    </div>
  )
}
