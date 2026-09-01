import { AlbumCarousel } from '@/components/albums/AlbumCarousel'
import { ALBUMS } from '@/data/albums'

export function AlbumsSection() {
  return (
    /*
      `sticky` + `z-0`: ALBUMS holds still while EVENTS rises over it. The pin
      is bounded by the wrapper HomePage puts around the two, so it releases at
      the end of EVENTS.

      `py-12` rather than `py-20` because a sticky box taller than its viewport
      slot pins its top and hides its bottom — the 480px stage has to fit inside
      `calc(100vh - var(--chrome-h))`. Where it cannot,
      `styles/features/albums.css` drops the pin outright rather than clipping
      the carousel. Dropping the old header freed ~200px here, so this has more
      headroom than it used to, not less.

      `z-0` creates a stacking context. Nothing inside this section can paint
      above EVENTS any more; the nav (z-50), section bar (z-40) and member
      modal (z-60) all sit outside it and are unaffected. `sticky` is a
      positioned value, so `z-0` bites without needing `relative`.

      NO `relative` in this list, and that is load-bearing rather than an
      omission. `albums-pin` sets `position: sticky`, `.relative` sets
      `position: relative`, and the two are resolved by CSS SOURCE ORDER, not
      the order they are written here — Tailwind emits `.relative` after our
      `@utility`, so it silently won. `top: var(--chrome-h)` then stopped being
      a sticky threshold and became a relative offset, pushing the whole section
      108px down its own flow position: a blank band above it where the
      wrapper showed through, and no pin at all. Same collision `Dot` and
      `PhotoPlate` hit. Sticky already establishes the containing block that
      `relative` was there for.
    */
    <section
      id="albums"
      className="albums-pin section-anchor z-0 sm:min-h-section grid-bg bg-page px-6 py-12"
    >
      <div className="mx-auto max-w-7xl">
        {/*
          `sm:min-h-section`, not `min-h-section`: with the header gone the only
      content is a 288px ring on a phone, so a full-height floor left ~250px of
      empty page between the ring and the next section. Above `sm` the ring is
      480px and the floor still earns its keep.

      No SectionHeader, unlike MEMBERS and CONCEPT: the DISCOGRAPHY wordmark
          that used to sit above the carousel now sits ON the ring's axis, so the
          covers orbit around it (see AlbumRingTitle). The carousel itself is
          still deliberately not wrapped in <Reveal> — that animation leaves a
          permanent transform, and a containing block in the middle of the
          perspective chain is a needless risk. The wordmark's own reveal is
          nested safely inside the ring instead.
        */}
        <AlbumCarousel albums={ALBUMS} />
      </div>
    </section>
  )
}
