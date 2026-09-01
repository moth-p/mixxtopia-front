export type Theme = 'light' | 'dark'

/**
 * The languages the site is published in. `en` is the source: its strings are
 * the ones the design was built against, and every other locale is a
 * translation of them.
 */
export type Lang = 'en' | 'zh-TW' | 'ko'

/**
 * A value that exists once per language.
 *
 * Deliberately `Record<Lang, T>` with NO optional members, and that is the whole
 * argument for keeping locales on the FIELD rather than in a parallel file tree
 * per language. A mirrored `zh-TW.ts` duplicates the data's *structure*, so a
 * member or a slide added in English can go silently missing in Korean; here the
 * same omission is a compile error. It also keeps everything that is not copy -
 * ids, asset filenames, dates, `accent` and `tone` slots - single-valued, so
 * those cannot drift between locales. Several of them are load-bearing.
 *
 * Resolved by `localize()` / `useT()` in `i18n/resolve.ts`, at the call site -
 * the same shape `accentVar()` uses to keep presentation values out of `data/`.
 *
 * Generic over `T` because CONCEPT's panels are `ReactNode`: their copy carries
 * inline emphasis, and which phrase is emphasised differs per language.
 */
export type Localized<T = string> = Record<Lang, T>

/** Scroll-linked sections of the home page. */
export type SectionKey =
  | 'animation'
  | 'concept'
  | 'members'
  | 'albums'
  | 'events'
  | 'voyage'

/**
 * Brand accent slot. Components resolve this to `var(--brand-*)` via
 * `accentVar()` so data files never carry raw hex values.
 */
export type Accent = 'brand' | 'brand-mid' | 'brand-light'

/**
 * A member's nationality. A slot, not a filename — `NATIONALITIES` in
 * `data/members.ts` resolves it to a flag and a label, the same way `Accent`
 * keeps presentation values out of `data/`.
 */
export type Nationality = 'kr' | 'au'

export interface Member {
  name: string
  /** Stage name in Hangul. Unrelated to `realName`. */
  korean: string
  /**
   * Given name, as written: Hangul and Hanja, and a romanised form where there
   * is one. Kept as a single string rather than split into fields, because the
   * parts a member has vary and the separator is part of the copy.
   */
  realName: string
  /**
   * Position in the group — "Main Vocal", "Dancer · Rap".
   *
   * NOT `Localized`, deliberately, and it sits beside `bio`, which is. These
   * read as the group's own terminology rather than as prose: the roles are the
   * same words on every fansite in every language, and translating them makes
   * the card look translated rather than read better. The modal's POSITION
   * label around it still follows the language.
   */
  role: string
  born: string
  initials: string
  accent: Accent
  /** Avatar filename in `public/img/avatars/`. Resolved by `memberAvatarUrl()`. */
  avatar: string
  /**
   * Flags shown beside the stage name in the detail modal. Every member has at
   * least one, so there is no absent state to model and no default to hide.
   */
  nationalities: Nationality[]
  /**
   * Folder under `public/img/members-detail-btn/` holding this member's
   * pop-out photographs, `1.png` to `POP_PHOTO_COUNT`.
   *
   * Explicit rather than derived from `name`: a filesystem path built out of
   * display copy breaks the moment a name gains a space or changes case, and
   * `data/` is meant to be the only place that knows where images live.
   */
  popsDir: string
  /**
   * Per-photograph size multipliers for the pop-outs, keyed by the photograph's
   * NUMBER — the `3` in `3.png` — and NOT by the 0-based index the hook passes
   * around. Keyed that way because these are authored by looking at the files on
   * disk, and an off-by-one here mis-sizes the wrong photograph silently rather
   * than failing.
   *
   * Every pop is drawn at one shared height (`--pop-size`) with `width: auto`, so
   * a cut-out's size on screen falls out of its own aspect ratio. That is right
   * for almost all of them; this is the opt-out for the few whose framing fights
   * it — a wide crop covers far more ground than a square one at equal height,
   * and a photo of two full figures reads smaller than a close-up. Omitted
   * photographs draw at 1, so a member with no awkward ones carries no table.
   *
   * Applied to the HEIGHT, never to a transform: `memberPop`'s keyframes own the
   * transform outright, centring included, and would overwrite it. See the
   * `member-pop` utility in `styles/features/members.css`.
   */
  popScale?: Partial<Record<number, number>>
  /** The member's introduction, shown under PROFILE in the detail modal. */
  bio: Localized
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

/** One image in the events reel. The words belong to the slide that arranges it. */
export interface EventsPhoto {
  /** Stable React key. */
  id: string
  /** Filename in `public/img/events/`. Resolved by `eventsPhotoUrl()`. */
  file: string
  /** Real alt text. It sits on the <img>: nothing in a slide is interactive. */
  alt: Localized
  accent: Accent
}

/**
 * The words on a slide. Every field is optional except the heading.
 *
 * **`body` is the only localized one, and the other three are English in every
 * language on purpose.** The eyebrow, the heading and the label are instrument
 * captions in the same register as `UI_FIXED` and the boot log — `FRAME 01`,
 * `MEMORABLE :: TRIPS`, a three-word frame title — and the body beside them is
 * the only actual prose on the slide.
 *
 * That makes a copy block MIXED-LANGUAGE, which the typewriter has to know
 * about: all four parts share one stagger, so `planWords` takes a language per
 * part rather than one for the block. See `i18n/segment.ts`.
 */
export interface SlideCopy {
  /** HUD caption above the heading. */
  eyebrow?: string
  heading: string
  body?: Localized
  /** Small label under the copy, e.g. a frame number. */
  label?: string
}

/**
 * One video in the events reel. Silent, looping, and played only while on screen —
 * see `VideoPlate` for the contract, and `data/events.ts` for where the file
 * lives.
 */
export interface EventsVideo {
  /** Stable React key. Also what the file is named after — see the data file. */
  id: string
  /** Filename in `public/video/`. Resolved by `eventsVideoUrl()`. */
  file: string
  /**
   * Still frame, a filename in `public/img/events/`. Optional, and worth
   * supplying: it is what a reader who asked for reduced motion sees instead of
   * the footage, and what shows before the first frame has decoded.
   */
  poster?: string
  /**
   * Describes the footage. It carries no sound and no controls, but it is not
   * contentless — this becomes the element's `aria-label`.
   */
  alt: Localized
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
export interface LayerPhoto extends EventsPhoto {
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
 * One full-bleed slide of the EVENTS reel.
 *
 * A discriminated union rather than one template with optional fields: the
 * layouts genuinely differ in how many photographs they take, and `kind` is
 * what lets TypeScript insist a `duo` has exactly two.
 *
 * `eaten` marks a frame that STOPS while the next one wipes across and covers
 * it — the reel's own version of the move `HomePage` makes with a sticky
 * ALBUMS and an opaque EVENTS over the top of it. It is choreography rather
 * than content, and it sits in the data for the same reason a layer's `depth`
 * does: the author of the frame decides it. Repeated across every variant the
 * way `tone` is, because any layout could want it.
 *
 * It is keyed to the SLIDE, never to an index or a `kind`. Frames get renumbered
 * whenever one is inserted, and a second `split` would otherwise pick the effect
 * up by accident.
 */
export type EventsSlide =
  | { id: string; kind: 'title'; tone?: SlideTone; eaten?: boolean }
  | { id: string; kind: 'cover'; tone?: SlideTone; eaten?: boolean; photo: EventsPhoto; copy: SlideCopy }
  | {
      id: string
      kind: 'split'
      tone?: SlideTone
      eaten?: boolean
      photo: EventsPhoto
      copy: SlideCopy
      /** Which side the photograph takes. Defaults to the left. */
      side?: 'left' | 'right'
    }
  | {
      id: string
      kind: 'duo'
      tone?: SlideTone
      eaten?: boolean
      photos: [EventsPhoto, EventsPhoto]
      copy: SlideCopy
    }
  | { id: string; kind: 'statement'; tone?: SlideTone; eaten?: boolean; copy: SlideCopy }
  | {
      id: string
      kind: 'video'
      tone?: SlideTone
      eaten?: boolean
      video: EventsVideo
      copy: SlideCopy
    }
  | {
      id: string
      kind: 'layers'
      tone?: SlideTone
      eaten?: boolean
      backdrop: EventsPhoto
      layers: LayerPhoto[]
      copy: SlideCopy
    }

export interface SectionTab {
  key: SectionKey
  /** Localized: these are the words a reader navigates by — see `data/site.ts`. */
  label: Localized
  num: string
}
