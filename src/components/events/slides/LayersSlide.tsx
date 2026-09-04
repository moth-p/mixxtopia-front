import type { CSSProperties } from 'react'
import { PhotoPlate } from '@/components/events/PhotoPlate'
import { SlideCopyBlock } from '@/components/events/slides/SlideCopyBlock'
import { useLayerFloat } from '@/hooks/useLayerFloat'
import type { EventsPhoto, LayerPhoto, SlideCopy } from '@/types'

interface LayersSlideProps {
  backdrop: EventsPhoto
  layers: LayerPhoto[]
  copy: SlideCopy
}

/**
 * A photograph filling the slide with smaller photographs floating over it,
 * each drifting at its own speed as the reel moves.
 *
 * **No JavaScript touches these.** The loop writes one number — `--reel-offset`,
 * in slide units — and `EventsSlide` gives each slide its own `--slide-i`, so
 * CSS can work out `--slide-d`, this slide's distance from centre. Each layer
 * multiplies that by its `--depth`. Exactly the arrangement the album ring uses
 * with `--ring-angle`: one write per frame however many layers there are, and a
 * layer cannot fall out of step with its slide because both derive from the same
 * number.
 *
 * `depth` is set per layer in `data/events.ts`. Positive lags behind the slide,
 * negative runs ahead of it, and layers that share a depth move as one — which
 * reads as a single flat sheet and defeats the effect, so spread them.
 *
 * **And they float onto their positions rather than snapping to them.** The
 * number driving them is damped, so a plate trails the scroll a little and
 * settles — ScrollSmoother's `data-lag` feel without ScrollSmoother, which
 * transforms the whole page and would break the reel's and ALBUMS' `sticky`.
 * `useReel` damps it on a wide screen; below that breakpoint there is no strip
 * to damp, so `useLayerFloat` drives the stacked plates from the slide's own
 * distance to the middle of the screen instead. Exactly one of the two is ever
 * live, and both feed ONE number that every plate scales by its `--depth` —
 * which is what makes the three travel the same way rather than towards each
 * other.
 */
export function LayersSlide({ backdrop, layers, copy }: LayersSlideProps) {
  const rootRef = useLayerFloat<HTMLDivElement>()

  return (
    <div ref={rootRef} className="relative size-full overflow-hidden">
      {/*
        `reel-backdrop` is a hook, not a look: `fill` already gives the plate its
        position here. The narrow fallback needs a selector that can outrank the
        blanket rule flattening every plate into the column — without it this one
        flattens too and the slide reads as four stacked photographs instead of
        three over a ground. Same bare-class pattern as `reel-copy`.
      */}
      <PhotoPlate photo={backdrop} fill className="reel-backdrop" />

      {/*
        Knocks the backdrop back so the layers and the copy read against it.

        A gradient veil rather than `bg-scrim`: that token is the member modal's,
        and at 55/70% it does not knock this photograph back so much as delete
        it. `reel-veil` is heavy only at the foot, under the copy.
      */}
      <div aria-hidden="true" className="absolute inset-0 reel-veil" />

      {layers.map((layer, index) => (
        <div
          key={layer.id}
          className="reel-layer absolute"
          /*
            The index, exposed to CSS the way `EventsStrip` exposes `data-kind`.
            Stacked, the plates alternate sides, and picking the side by index
            rather than by `:nth-child` keeps that from depending on how many
            elements happen to sit before them in the slide.
          */
          data-layer={index}
          /*
            Coordinates and depth, stamped. The placement itself is in
            `features/events.css` and is WIDE-ONLY — as inline declarations
            these outranked the phone rules that are supposed to replace them,
            so the stacked composition never actually ran. That file has the
            measurements.
          */
          style={
            {
              '--depth': layer.depth,
              '--layer-x': layer.x,
              '--layer-y': layer.y,
              '--layer-w': layer.w,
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

      <div className="relative flex size-full items-end p-(--events-slide-pad)">
        <SlideCopyBlock copy={copy} over className="w-(--events-text-w)" />
      </div>
    </div>
  )
}
