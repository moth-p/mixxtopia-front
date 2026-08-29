import { GalleryStrip } from '@/components/gallery/GalleryStrip'

/**
 * Section 05 — GALLERY. Replaced the MEDIA section's embedded music video.
 *
 * Two things about this element are load-bearing and neither is cosmetic.
 *
 * `relative z-10` plus an **opaque** background is what eats ALBUMS: the two
 * sections share a containing block in `HomePage`, ALBUMS is `sticky` inside
 * it, and this section rises over the top of a section that has stopped moving.
 * A transparent background here and the pinned carousel ghosts through.
 *
 * And it carries no horizontal padding. The rail centres a frame by
 * `padding-inline: calc(50% - frame-w/2)`, measured against the scroll
 * container — so the container has to be the viewport for a centred frame to
 * land in the middle of the screen. The title lives inside the strip as slide
 * 0, which is why there is no `SectionHeader` here at all.
 */
export function GallerySection() {
  return (
    <section id="gallery" className="section-anchor relative z-10 grid-bg-dense bg-alt">
      <GalleryStrip />
    </section>
  )
}
