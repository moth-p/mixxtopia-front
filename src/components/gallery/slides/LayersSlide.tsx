import type { CSSProperties } from 'react'
import { PhotoPlate } from '@/components/gallery/PhotoPlate'
import { SlideCopyBlock } from '@/components/gallery/slides/SlideCopyBlock'
import type { GalleryPhoto, LayerPhoto, SlideCopy } from '@/types'

interface LayersSlideProps {
  backdrop: GalleryPhoto
  layers: LayerPhoto[]
  copy: SlideCopy
}

/**
 * A photograph filling the slide with smaller photographs floating over it,
 * each drifting at its own speed as the reel moves.
 *
 * **No JavaScript touches these.** The loop writes one number — `--reel-offset`,
 * in slide units — and `GallerySlide` gives each slide its own `--slide-i`, so
 * CSS can work out `--slide-d`, this slide's distance from centre. Each layer
 * multiplies that by its `--depth`. Exactly the arrangement the album ring uses
 * with `--ring-angle`: one write per frame however many layers there are, and a
 * layer cannot fall out of step with its slide because both derive from the same
 * number.
 *
 * `depth` is set per layer in `data/gallery.ts`. Positive lags behind the slide,
 * negative runs ahead of it, and layers that share a depth move as one — which
 * reads as a single flat sheet and defeats the effect, so spread them.
 */
export function LayersSlide({ backdrop, layers, copy }: LayersSlideProps) {
  return (
    <div className="relative size-full overflow-hidden">
      <PhotoPlate photo={backdrop} fill />

      {/* Knocks the backdrop back so the layers and the copy read against it. */}
      <div aria-hidden="true" className="absolute inset-0 bg-scrim" />

      {layers.map((layer) => (
        <div
          key={layer.id}
          className="reel-layer absolute"
          style={
            {
              '--depth': layer.depth,
              left: layer.x,
              top: layer.y,
              width: layer.w,
            } as CSSProperties
          }
        >
          <PhotoPlate
            photo={layer}
            plain
            className="aspect-4/5 w-full border border-line shadow-lift"
          />
        </div>
      ))}

      <div className="relative flex size-full items-end p-(--gallery-slide-pad)">
        <SlideCopyBlock copy={copy} over className="w-(--gallery-text-w)" />
      </div>
    </div>
  )
}
