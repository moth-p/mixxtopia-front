import type { CSSProperties } from 'react'
import { GalleryTitle } from '@/components/gallery/GalleryTitle'
import { CoverSlide } from '@/components/gallery/slides/CoverSlide'
import { DuoSlide } from '@/components/gallery/slides/DuoSlide'
import { LayersSlide } from '@/components/gallery/slides/LayersSlide'
import { SplitSlide } from '@/components/gallery/slides/SplitSlide'
import { StatementSlide } from '@/components/gallery/slides/StatementSlide'
import { VideoSlide } from '@/components/gallery/slides/VideoSlide'
import { accentVar, slideTone } from '@/theme/accent'
import type { Accent, GallerySlide as Slide } from '@/types'

/** The accent a slide's rules and dividers take: its first photograph's. */
function slideAccent(slide: Slide): Accent {
  switch (slide.kind) {
    case 'cover':
    case 'split':
      return slide.photo.accent
    case 'duo':
      return slide.photos[0].accent
    case 'layers':
      return slide.backdrop.accent
    case 'video':
      return slide.video.accent
    default:
      return 'brand-mid'
  }
}

function SlideBody({ slide }: { slide: Slide }) {
  switch (slide.kind) {
    case 'title':
      return <GalleryTitle />
    case 'cover':
      return <CoverSlide photo={slide.photo} copy={slide.copy} />
    case 'split':
      return <SplitSlide photo={slide.photo} copy={slide.copy} side={slide.side} />
    case 'duo':
      return <DuoSlide photos={slide.photos} copy={slide.copy} />
    case 'statement':
      return <StatementSlide copy={slide.copy} />
    case 'layers':
      return <LayersSlide backdrop={slide.backdrop} layers={slide.layers} copy={slide.copy} />
    case 'video':
      return <VideoSlide video={slide.video} copy={slide.copy} />
  }
}

/**
 * One full-bleed slide: its ground, its index, and whichever layout it declares.
 *
 * Everything a layout should not have to think about lives here.
 *
 * - **The ground.** Each slide paints its own background edge to edge and butts
 *   straight against the next, so the change of tone is what announces a new
 *   slide. A slide with no `tone` paints nothing and the section shows through —
 *   deliberate for the title, and the reason `slideTone()` returns `undefined`
 *   rather than resolving a default.
 * The slide's index is NOT set here — it has to sit on the `.gallery-slide`
 * element itself, which `GalleryStrip` owns, because that is where `--slide-d`
 * is computed.
 *
 * - **`--slide-accent`,** so a layout's rules and dividers pick up the colour of
 *   the photograph they belong to without resolving an accent themselves.
 * Nothing about the copy's entry is passed down. Every block watches its own
 * box with `useReveal` and runs its decode when it comes into view — which is
 * also the only thing that works on a phone, where the reel does not run.
 */
export function GallerySlide({ slide }: { slide: Slide }) {
  const vars = {
    '--slide-accent': accentVar(slideAccent(slide)),
    background: slideTone(slide.tone),
  } as CSSProperties

  return (
    <div style={vars} className="size-full">
      <SlideBody slide={slide} />
    </div>
  )
}
