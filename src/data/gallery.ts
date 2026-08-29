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
 * The copy is LOREM IPSUM placeholder. So are the photographs —
 * `public/img/gallery/` ships empty apart from its `.gitkeep`, and a missing
 * file renders as a `NO SIGNAL` plate (see `PhotoPlate`), which is what makes
 * the layouts reviewable before there is anything to put in them.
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
    backdrop: photo(3, 'brand-light', 'Studio backdrop photograph'),
    /*
     * Depth is a multiplier on --reel-parallax-span. Spread them: layers that
     * share a depth move as one and the effect reads as a single flat sheet.
     * Negative runs ahead of the slide, which is what gives the nearest layer
     * its sense of being closest to the reader.
     */
    layers: [
      { ...photo(4, 'brand', 'Stage photograph'), depth: 0.55, x: '8vw', y: '14vh', w: '20vw' },
      { ...photo(5, 'brand-mid', 'Set photograph'), depth: 0.28, x: '38vw', y: '46vh', w: '16vw' },
      { ...photo(6, 'brand-light', 'Field photograph'), depth: -0.22, x: '64vw', y: '18vh', w: '24vw' },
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
