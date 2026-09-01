import type { CSSProperties } from 'react'
import { EventsSlide } from '@/components/events/EventsSlide'
import { SLIDES } from '@/data/events'
import { useCopyRise } from '@/hooks/useCopyRise'
import { useReel } from '@/hooks/useReel'
import { useSlideHeights } from '@/hooks/useSlideHeights'

/**
 * The EVENTS reel.
 *
 * A tall track whose inner panel is pinned at viewport height; the page's
 * vertical scroll is mapped to a `transform` on the strip by `useReel`, through
 * the staircase in `events/reel.ts`. Each slide gets a stretch of scroll where
 * the strip *does not move* — the dwell — which is the one thing CSS scroll-snap
 * cannot do, since a snap container stops on a frame and releases it in the
 * same instant.
 *
 * Every slide is one full screen and they butt against each other with no gap,
 * so scrolling wipes from one background to the next. What is inside a slide is
 * entirely up to its `kind` — see `data/events.ts`.
 *
 * `--events-frames` is a count, not a design value: the track's height is
 * `slides x --events-frame-scroll`, and only React knows how many there are.
 * Below `48rem` `styles/features/events.css` unpins all of this and stacks the
 * slides vertically instead; `useReel` watches the same query and stops driving.
 * Reduced motion is deliberately not part of that query — see the note in the
 * hook.
 */
export function EventsStrip() {
  const { trackRef, panelRef, railRef } = useReel()

  // Publishes each frame's own height as `--slide-h`, which the narrow
  // arrangement's sticky stack needs to work out where a frame taller than the
  // screen should pin. Shares the rail's ref rather than adding a second one to
  // the same element, and does nothing above `STATIC_REEL_QUERY`.
  useSlideHeights(railRef)

  // And the phone's version of the copy travel frames 01 and 04 have on a wide
  // screen: while a frame is held, its words ride up ahead of the frame eating
  // it until they reach the top of their own. Publishes one number per slide;
  // `styles/features/events.css` decides which frames use it.
  useCopyRise(railRef)

  if (SLIDES.length === 0) return null

  return (
    <div
      ref={trackRef}
      className="reel-track"
      style={{ '--events-frames': SLIDES.length } as CSSProperties}
    >
      <div ref={panelRef} className="reel-panel">
        <ul ref={railRef} className="events-rail">
          {SLIDES.map((slide, index) => (
            <li
              key={slide.id}
              className="events-slide"
              /*
                `--slide-i` has to sit on THIS element, not on anything inside
                it: `--slide-d` is computed on `.events-slide`, so an index set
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
              /*
                Marks a frame that holds while the next one wipes over it. The
                whole effect is `styles/features/events.css`'s, derived from
                `--slide-i` above, so this is the only thing JavaScript
                contributes to it.

                `undefined` rather than `false`, and that is the point of writing
                it out: React omits an `undefined` attribute entirely, whereas
                `false` would render `data-eaten="false"` and `[data-eaten]`
                matches on presence, so every slide would hold.
              */
              data-eaten={slide.eaten ? '' : undefined}
            >
              <EventsSlide slide={slide} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
