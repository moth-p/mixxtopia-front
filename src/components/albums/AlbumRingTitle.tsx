import { Reveal } from '@/components/ui/Reveal'
import { ALBUMS_WORDMARK } from '@/data/site'

/**
 * The DISCOGRAPHY wordmark, on the ring's axis rather than in a section header.
 *
 * `album-title` (index.css) is what does the work: it counter-rotates out of
 * the ring's own transform so the plane lands flat at Z = 0, which is what lets
 * `preserve-3d` sort the covers around it — front of the ring over the word,
 * back of the ring behind it.
 *
 * The <Reveal> is deliberately INSIDE the `album-title` box and never on it.
 * `animate__fadeInUp` writes `transform`, which on that box would overwrite the
 * counter-rotation outright and drop the word out of the ring — the same hazard
 * the carousel is kept out of a <Reveal> for. One level down it is flattened
 * into the plane, and the `translate3d(0, 0, 0)` that `animation-fill-mode:
 * both` leaves behind is inert.
 */
export function AlbumRingTitle() {
  const [first, second] = ALBUMS_WORDMARK

  return (
    <div className="album-title">
      <Reveal>
        {/*
          aria-label so the two display lines are announced as the one name they
          are, rather than as two.

          `italic` and `font-bold` are load-bearing, not styling: --font-display
          loads ONLY Neco's 701 face, so dropping either one matches no
          @font-face and drops the wordmark silently back to Pixelify Sans.

          The leading is 1 and the tracking 0 because this is a mixed-case
          cursive serif now. At the old 0.85 the `h` of Graphy - Neco's
          ascenders rise above its own caps - collided with the line above, and
          positive tracking pulls apart letterforms drawn to connect.
        */}
        <h2
          aria-label={`${first} ${second}`}
          className="font-display text-disco text-center leading-[1] font-bold tracking-[0] italic"
        >
          <span className="block">{first}</span>
          <span className="block">{second}</span>
        </h2>
      </Reveal>
    </div>
  )
}
