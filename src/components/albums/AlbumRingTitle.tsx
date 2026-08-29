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
          aria-label so the two display lines are announced as the one word they
          are, rather than as "DISCO GRAPHY".
        */}
        <h2
          aria-label={`${first}${second}`}
          className="font-title text-disco text-center leading-[0.85] tracking-[0.02em]"
        >
          <span className="block">{first}</span>
          <span className="block">{second}</span>
        </h2>
      </Reveal>
    </div>
  )
}
