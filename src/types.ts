export type Theme = 'light' | 'dark'

/** Scroll-linked sections of the home page. */
export type SectionKey = 'animation' | 'concept' | 'members' | 'albums' | 'gallery'

/**
 * Brand accent slot. Components resolve this to `var(--brand-*)` via
 * `accentVar()` so data files never carry raw hex values.
 */
export type Accent = 'brand' | 'brand-mid' | 'brand-light'

export interface Member {
  name: string
  korean: string
  role: string
  born: string
  initials: string
  accent: Accent
  /** Avatar filename in `public/img/avatars/`. Resolved by `memberAvatarUrl()`. */
  avatar: string
  /** Body copy for the detail modal. Two or three sentences. */
  bio: string
}

export interface Track {
  no: number
  title: string
  /** Lead single: rendered in the album's accent. */
  isTitle?: boolean
}

export interface Album {
  /** Stable React key, and the id the popover's `aria-labelledby` points at. */
  id: string
  title: string
  korean?: string
  released: string
  accent: Accent
  /** Cover filename in `public/img/albums/`. Resolved by `albumCoverUrl()`. */
  cover: string
  tracks: Track[]
}

/** One image in the gallery. The words belong to the slide that arranges it. */
export interface GalleryPhoto {
  /** Stable React key. */
  id: string
  /** Filename in `public/img/gallery/`. Resolved by `galleryPhotoUrl()`. */
  file: string
  /** Real alt text. It sits on the <img>: nothing in a slide is interactive. */
  alt: string
  accent: Accent
}

/** The words on a slide. Every field is optional except the heading. */
export interface SlideCopy {
  /** HUD caption above the heading. */
  eyebrow?: string
  heading: string
  body?: string
  /** Small label under the copy, e.g. a frame number. */
  label?: string
}

/**
 * One video in the gallery. Silent, looping, and played only while on screen —
 * see `VideoPlate` for the contract, and `data/gallery.ts` for where the file
 * lives.
 */
export interface GalleryVideo {
  /** Stable React key. Also what the file is named after — see the data file. */
  id: string
  /** Filename in `public/video/`. Resolved by `galleryVideoUrl()`. */
  file: string
  /**
   * Still frame, a filename in `public/img/gallery/`. Optional, and worth
   * supplying: it is what a reader who asked for reduced motion sees instead of
   * the footage, and what shows before the first frame has decoded.
   */
  poster?: string
  /**
   * Describes the footage. It carries no sound and no controls, but it is not
   * contentless — this becomes the element's `aria-label`.
   */
  alt: string
  accent: Accent
}

/**
 * A photo laid over a backdrop, with its own parallax depth.
 *
 * `depth` is a multiplier on `--reel-parallax-span`, resolved in CSS from the
 * slide's distance from centre — 0 moves with the slide, higher values lag
 * further behind it, negative values run ahead. Placement is given as CSS
 * lengths so a layout can be tuned without touching the component.
 */
export interface LayerPhoto extends GalleryPhoto {
  depth: number
  x: string
  y: string
  w: string
}

/**
 * Surface slot for a slide's background. A slot, not a colour — `slideTone()`
 * resolves it, which is what keeps hex out of `data/`.
 *
 * The sequence alternates these: the change of ground is what announces a new
 * slide, since the slides butt against each other with no gap.
 *
 * `tone` is OPTIONAL on every slide, and omitting it is a deliberate state, not
 * an oversight: the slide paints nothing and the section's own ground shows
 * through, which is what the title slide wants. Two neighbours with no tone
 * would have no edge between them, so a slide that is meant to cut against the
 * next one needs its own.
 */
export type SlideTone = 'page' | 'alt' | 'deep'

/**
 * One full-bleed slide of the GALLERY reel.
 *
 * A discriminated union rather than one template with optional fields: the
 * layouts genuinely differ in how many photographs they take, and `kind` is
 * what lets TypeScript insist a `duo` has exactly two.
 */
export type GallerySlide =
  | { id: string; kind: 'title'; tone?: SlideTone }
  | { id: string; kind: 'cover'; tone?: SlideTone; photo: GalleryPhoto; copy: SlideCopy }
  | {
      id: string
      kind: 'split'
      tone?: SlideTone
      photo: GalleryPhoto
      copy: SlideCopy
      /** Which side the photograph takes. Defaults to the left. */
      side?: 'left' | 'right'
    }
  | {
      id: string
      kind: 'duo'
      tone?: SlideTone
      photos: [GalleryPhoto, GalleryPhoto]
      copy: SlideCopy
    }
  | { id: string; kind: 'statement'; tone?: SlideTone; copy: SlideCopy }
  | {
      id: string
      kind: 'video'
      tone?: SlideTone
      video: GalleryVideo
      copy: SlideCopy
    }
  | {
      id: string
      kind: 'layers'
      tone?: SlideTone
      backdrop: GalleryPhoto
      layers: LayerPhoto[]
      copy: SlideCopy
    }

export interface SectionTab {
  key: SectionKey
  label: string
  num: string
}
