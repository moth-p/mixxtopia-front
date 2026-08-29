import type { CSSProperties } from 'react'
import { GallerySlide } from '@/components/gallery/GallerySlide'
import { SLIDES } from '@/data/gallery'
import { useReel } from '@/hooks/useReel'

/**
 * The GALLERY reel.
 *
 * A tall track whose inner panel is pinned at viewport height; the page's
 * vertical scroll is mapped to a `transform` on the strip by `useReel`, through
 * the staircase in `gallery/reel.ts`. Each slide gets a stretch of scroll where
 * the strip *does not move* — the dwell — which is the one thing CSS scroll-snap
 * cannot do, since a snap container stops on a frame and releases it in the
 * same instant.
 *
 * Every slide is one full screen and they butt against each other with no gap,
 * so scrolling wipes from one background to the next. What is inside a slide is
 * entirely up to its `kind` — see `data/gallery.ts`.
 *
 * `--gallery-frames` is a count, not a design value: the track's height is
 * `slides x --gallery-frame-scroll`, and only React knows how many there are.
 * Below `48rem` `index.css` unpins all of this and stacks the slides vertically
 * instead; `useReel` watches the same query and stops driving. Reduced motion is
 * deliberately not part of that query — see the note in the hook.
 */
export function GalleryStrip() {
  const { trackRef, panelRef, railRef } = useReel()

  if (SLIDES.length === 0) return null

  return (
    <div
      ref={trackRef}
      className="reel-track"
      style={{ '--gallery-frames': SLIDES.length } as CSSProperties}
    >
      <div ref={panelRef} className="reel-panel">
        <ul ref={railRef} className="gallery-rail">
          {SLIDES.map((slide, index) => (
            <li
              key={slide.id}
              className="gallery-slide"
              /*
                `--slide-i` has to sit on THIS element, not on anything inside
                it: `--slide-d` is computed on `.gallery-slide`, so an index set
                on a child arrives too late and every slide resolves the same
                distance. It is a count, not a design value, which is why a
                number is allowed in a `.tsx` here.
              */
              style={{ '--slide-i': index } as CSSProperties}
              /*
                The layout, exposed to CSS. The narrow-viewport fallback uses it
                to give the title slide its own spacing without a second class:
                stacked, the title is a few hundred pixels of type and does not
                want the 70vh minimum every photo slide gets.
              */
              data-kind={slide.kind}
            >
              <GallerySlide slide={slide} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
