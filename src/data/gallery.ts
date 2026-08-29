import type { GalleryPhoto, GallerySlide } from '@/types'

/**
 * The GALLERY reel, as authored slides.
 *
 * Each entry is one full-bleed screen. `kind` picks the layout, and different
 * kinds take different numbers of photographs — that is the whole reason this
 * is a union rather than one template with optional fields.
 *
 * `tone` and `accent` are slots, not colours. `slideTone()` and `accentVar()`
 * resolve them, which is what keeps hex out of here and out of every `.tsx`.
 * The tones deliberately alternate: the slides butt against each other with no
 * gap, so the change of ground is what announces a new one.
 *
 * The copy is LOREM IPSUM placeholder. The photographs are no longer: frames
 * 01, 02 and 03 name real files in `public/img/gallery/`. The `duo` slide still
 * points at numbered placeholders that are not there, and a missing file
 * renders as a `NO SIGNAL` plate (see `PhotoPlate`) rather than the browser's
 * broken-image glyph — which is what kept the layouts reviewable before there
 * was anything to put in them.
 *
 * To add a slide: pick a `kind`, give it an `id`, a `tone`, and whatever
 * photographs and copy that layout takes. Nothing else needs touching — the
 * track's height and the reel's pacing both derive from `SLIDES.length`.
 */

const LOREM_SHORT =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore.'

const LOREM_LONG =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco.'

/** Shorthand for the placeholder files, which are numbered rather than named. */
const photo = (n: number, accent: GalleryPhoto['accent'], alt: string): GalleryPhoto => ({
  id: `gallery-${String(n).padStart(2, '0')}`,
  file: `gallery-${String(n).padStart(2, '0')}.jpg`,
  alt,
  accent,
})

export const SLIDES: GallerySlide[] = [
  {
    /*
     * No `tone`, deliberately: the title is type on its own and sits on the
     * section's ground rather than on a panel of its own. Slide 1 still cuts in
     * hard at its edge, because IT has one.
     */
    id: 'opening',
    kind: 'title',
  },
  {
    id: 'cover',
    kind: 'cover',
    tone: 'alt',
    /*
     * A real file, so it is written out rather than built by `photo()` — that
     * helper only knows the numbered placeholder names the other slides are
     * still waiting on.
     */
    photo: {
      id: 'slide-1',
      file: 'slide-1-photo.jpg',
      alt: 'NMIXX, the opening photograph of the gallery',
      accent: 'brand',
    },
    copy: {
      eyebrow: 'FRAME 01',
      heading: 'Lorem Ipsum',
      body: LOREM_LONG,
      label: 'AD MARE :: JACKET',
    },
  },
  {
    id: 'split',
    kind: 'split',
    tone: 'page',
    /*
     * A real file, so it is written out rather than built by `photo()`. The
     * name is transcribed exactly as it sits on disk, extension included:
     * GitHub Pages serves from a case-sensitive filesystem, so `.JPG` written
     * as `.jpg` 404s in production while a local build looks fine.
     */
    photo: {
      id: 'slide-2',
      file: 'slide-2-photo.JPG',
      alt: 'NMIXX, the second photograph of the gallery',
      accent: 'brand-mid',
    },
    copy: {
      eyebrow: 'FRAME 02',
      heading: 'Dolor Sit Amet',
      body: LOREM_LONG,
      label: 'ENTWURF :: TEASER',
    },
  },
  {
    id: 'layers',
    kind: 'layers',
    tone: 'deep',
    /*
     * Real files, so all four are written out rather than built by `photo()` —
     * that helper only knows the numbered placeholder names the `duo` slide is
     * still waiting on. Transcribed exactly as they sit on disk: GitHub Pages
     * serves from a case-sensitive filesystem, the trap `slide-2-photo.JPG`
     * documents above.
     *
     * The backdrop is pale and low-contrast, which is what `LayersSlide`'s
     * scrim is for: it knocks this frame back so the three plates over it and
     * the light copy on top both read.
     */
    backdrop: {
      id: 'slide-3-bg',
      file: 'slide-3-bg-photo.jpg',
      alt: 'A member in a pale dress walking a white set through haze, a bowl of dried flowers in the foreground',
      accent: 'brand-light',
    },
    /*
     * Depth is a multiplier on --reel-parallax-span. Spread them: layers that
     * share a depth move as one and the effect reads as a single flat sheet.
     *
     * They are all one SIGN, and that is the correction to make if this ever
     * regresses. Negative depth still works and `types.ts` still documents it —
     * it runs a layer ahead of the slide rather than behind it — but mixing
     * signs on one slide sends the left and right plates towards each other and
     * then apart, which reads as the photographs gathering rather than drifting.
     * Same direction, different rates.
     *
     * The rate follows the plate's SIZE: the biggest drifts furthest, so the
     * depth cue agrees with the scale cue instead of arguing with it.
     *
     * The plates are a uniform `aspect-4/5` (`LayersSlide`), and these three
     * are 2:3, 3:4 and 2:3 — so `object-cover` trims a few percent off each
     * end of every one of them. Checked frame by frame: what goes is empty
     * ground at the top and hems, hands or glass at the bottom, and no face is
     * cut. Swap a photograph here and check that again.
     */
    layers: [
      {
        id: 'slide-3-1',
        file: 'slide-3-photo-1.jpg',
        alt: 'Two members in white against a deep blue ground, holding a glass flower between them',
        accent: 'brand',
        depth: 0.42,
        x: '8vw',
        y: '14vh',
        w: '20vw',
      },
      {
        id: 'slide-3-2',
        file: 'slide-3-photo-2.jpg',
        alt: 'Two members against blue, one leaning over the other, a broken cake at the edge of the frame',
        accent: 'brand-mid',
        depth: 0.24,
        x: '38vw',
        y: '46vh',
        w: '16vw',
      },
      {
        id: 'slide-3-3',
        file: 'slide-3-photo-3.jpg',
        alt: 'A member kneeling on a blue floor beside a dark floral cake, broken glass scattered around her',
        accent: 'brand-light',
        depth: 0.6,
        x: '64vw',
        y: '18vh',
        w: '24vw',
      },
    ],
    copy: {
      eyebrow: 'FRAME 03',
      heading: 'Consectetur',
      body: LOREM_SHORT,
      label: 'EXPERGO :: STUDIO',
    },
  },
  {
    id: 'duo',
    kind: 'duo',
    tone: 'page',
    photos: [
      photo(7, 'brand', 'Backstage portrait'),
      photo(8, 'brand-mid', 'The encore stage, lit from the floor'),
    ],
    copy: {
      eyebrow: 'FRAME 04',
      heading: 'Adipiscing Elit',
      body: LOREM_SHORT,
      label: 'SERENADE :: BACKSTAGE',
    },
  },
  {
    id: 'statement',
    kind: 'statement',
    tone: 'alt',
    copy: {
      eyebrow: 'FRAME 05',
      heading: 'Sed Do Eiusmod Tempor',
      body: LOREM_SHORT,
      label: 'NSWER :: ENCORE',
    },
  },
]

/**
 * Built from `BASE_URL` rather than a hard-coded leading slash, so the photos
 * still resolve when the site is served from the `/mixxtopia-front/` subpath on
 * GitHub Pages. The same trap `albumCoverUrl` and `MODEL_URL` document — it
 * only shows in production, so a local build looks fine either way.
 */
export const galleryPhotoUrl = (photo: GalleryPhoto) =>
  `${import.meta.env.BASE_URL}img/gallery/${photo.file}`
