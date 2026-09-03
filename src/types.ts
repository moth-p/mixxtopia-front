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

/**
 * Everything that can fall in the member modal's catch-game.
 *
 * One shared vocabulary rather than a list per member, because kinds RECUR
 * across the roster: `bomb` is the hazard for all six, and every prize is drawn
 * from this one set. Splitting them into per-member lists of strings would mean
 * `bomb` written six times with the six spellings unrelated, and nothing would
 * stop a seventh drifting in.
 *
 * An earlier note here argued the same conclusion from a *crossover* — `water`
 * being Sullyoon's hazard and Kyujin's prize, `vegetable` Lily's hazard and
 * Kyujin's prize. That was true and is not any more: every member's hazard is
 * now `bomb`, so nothing is bad for one member and good for another. The
 * argument above is the one that survives, and it is recorded rather than
 * quietly swapped because a reader who remembers the old rule should be able to
 * see that it went.
 *
 * A slot, not a filename or a colour — `data/game-icons.ts` resolves it to a
 * glyph and `game/icons.ts` to a colour, the same way `Accent` and `Nationality`
 * keep presentation values out of `data/`.
 *
 * Every name here is the THING, never a category: `noodles` rather than `food`,
 * `heart` rather than `sticker`. A generic slot holding a specific picture is
 * the one that goes stale — it reads as though the glyph could be swapped
 * freely when the member's list is what actually decides it.
 */
export type ItemKind =
  | 'iced-coffee'
  | 'phone'
  | 'bomb'
  | 'book'
  | 'music-note'
  | 'vegetable'
  | 'noodles'
  | 'bed'
  | 'water'
  | 'cake'
  | 'candy'
  | 'star'
  | 'heart'

/**
 * One member's catch-game: who is catching, and what is worth catching.
 *
 * `good` and `bad` are both non-empty by construction — a member with nothing to
 * dodge has no game — but that is not expressible in the type, so
 * `data/members.ts` is where it is kept true and `game/catch.ts` reads both as
 * given.
 */
export interface MemberGame {
  /**
   * Sprite filename in `public/img/game-charaters/`. See `gameCharacterUrl()`
   * in `data/members.ts` for the note on that directory's spelling.
   */
  character: string
  /** Catching one of these is +1. */
  good: ItemKind[]
  /**
   * Catching one of these is -1; letting it land costs nothing.
   *
   * Every member's list is `['bomb']` today, and the field stays PER MEMBER
   * rather than being hoisted to one constant. This is a data table whose rows
   * are meant to be independently editable — giving a member back a hazard of
   * her own should be a one-line change in `data/members.ts`, not a change of
   * shape here and at every call site.
   */
  bad: ItemKind[]
}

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
   * pop-out photographs, `1.webp` to `POP_PHOTO_COUNT`.
   *
   * Explicit rather than derived from `name`: a filesystem path built out of
   * display copy breaks the moment a name gains a space or changes case, and
   * `data/` is meant to be the only place that knows where images live.
   */
  popsDir: string
  /**
   * Per-photograph size multipliers for the pop-outs, keyed by the photograph's
   * NUMBER — the `3` in `3.webp` — and NOT by the 0-based index the hook passes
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
  /**
   * The member's catch-game — her sprite and her two item lists.
   *
   * NOT optional, and that is the same argument `Localized<T>` makes with no
   * optional members: a member added without one should be a compile error here
   * rather than a PLAY A GAME button that opens an empty stage. There is no
   * "this member has no game" state to model, so there is none to write.
   */
  game: MemberGame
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
