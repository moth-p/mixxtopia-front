import type { Album } from '@/types'

/**
 * NMIXX discography, oldest first.
 *
 * ⚠️ READ BEFORE THIS GOES PUBLIC. The structure is real; the content is only
 * partly verified, and the confidence is not uniform:
 *
 *   - Entries 1–3 — title, format and date are solid.
 *   - Entries 4–6 — titles and formats are right; check the dates.
 *   - Entries 7–9 — TITLES AND DATES BOTH NEED CHECKING. These are the most
 *     recent releases and the ones I am least sure of. Treat them as
 *     placeholders holding the ninth slot, not as facts.
 *
 * Every track row is marked TODO(verify) regardless. Track listings are exactly
 * the kind of detail that is easy to get subtly wrong, so none are invented —
 * what is here is a starting point to check, not a finished list.
 *
 * `accent` is a slot, not a colour — `accentVar()` resolves it. Keep hex out of
 * here, and out of every `.tsx`.
 */
export const ALBUMS: Album[] = [
  {
    id: 'ad-mare',
    title: 'AD MARE',
    kind: '1ST SINGLE ALBUM',
    released: '2022.02.22',
    accent: 'brand',
    tracks: [
      { no: 1, title: 'O.O', isTitle: true }, // TODO(verify)
      { no: 2, title: 'TANK' }, // TODO(verify)
      { no: 3, title: 'COOL (Your rainbow)' }, // TODO(verify)
    ],
  },
  {
    id: 'entwurf',
    title: 'ENTWURF',
    kind: '2ND SINGLE ALBUM',
    released: '2022.09.19',
    accent: 'brand-mid',
    tracks: [
      { no: 1, title: 'DICE', isTitle: true }, // TODO(verify)
      { no: 2, title: 'Young, Dumb, Stupid' }, // TODO(verify)
    ],
  },
  {
    id: 'expergo',
    title: 'expérgo',
    kind: '1ST EP',
    released: '2023.03.20',
    accent: 'brand-light',
    tracks: [
      { no: 1, title: 'Love Me Like This', isTitle: true }, // TODO(verify)
      { no: 2, title: 'Roller Coaster' }, // TODO(verify)
      { no: 3, title: 'PARADISE' }, // TODO(verify)
    ],
  },
  {
    // TODO(verify): date.
    id: 'midsummer-dream',
    title: "A Midsummer NMIXX's Dream",
    kind: '2ND EP',
    released: '2023.08.??',
    accent: 'brand',
    tracks: [
      { no: 1, title: "Party O'Clock", isTitle: true }, // TODO(verify)
      { no: 2, title: 'SUP?' }, // TODO(verify)
    ],
  },
  {
    // TODO(verify): date.
    id: 'fe3o4-break',
    title: 'Fe3O4: BREAK',
    kind: '3RD EP',
    released: '2024.01.??',
    accent: 'brand-mid',
    tracks: [
      { no: 1, title: 'DASH', isTitle: true }, // TODO(verify)
      { no: 2, title: 'Soñar (Breaker)' }, // TODO(verify)
    ],
  },
  {
    // TODO(verify): date.
    id: 'fe3o4-stick-out',
    title: 'Fe3O4: STICK OUT',
    kind: '4TH EP',
    released: '2024.08.??',
    accent: 'brand-light',
    tracks: [
      { no: 1, title: 'See That?', isTitle: true }, // TODO(verify)
    ],
  },
  {
    // TODO(verify): TITLE, FORMAT AND DATE. Placeholder holding the slot.
    id: 'fe3o4-forward',
    title: 'Fe3O4: FORWARD',
    kind: '1ST FULL ALBUM',
    released: '2025.??.??',
    accent: 'brand',
    tracks: [
      { no: 1, title: 'KNOW ABOUT ME', isTitle: true }, // TODO(verify)
    ],
  },
  {
    // TODO(verify): TITLE, FORMAT AND DATE. Placeholder holding the slot.
    id: 'blue-valentine',
    title: 'Blue Valentine',
    kind: '5TH EP',
    released: '2025.??.??',
    accent: 'brand-mid',
    tracks: [
      { no: 1, title: 'TODO — add tracks', isTitle: true }, // TODO(verify)
    ],
  },
  {
    // TODO(verify): TITLE, FORMAT AND DATE. Placeholder holding the slot.
    id: 'release-09',
    title: 'RELEASE 09',
    kind: 'TBC',
    released: '????.??.??',
    accent: 'brand-light',
    tracks: [
      { no: 1, title: 'TODO — add tracks', isTitle: true }, // TODO(verify)
    ],
  },
]

/*
 * Template — copy, fill, drop into the array above.
 *
 * {
 *   id: 'some-album',                 // kebab-case, unique, stable
 *   title: 'SOME ALBUM',
 *   korean: '한국어',                  // optional
 *   kind: '6TH EP',
 *   released: '2026.01.01',
 *   accent: 'brand-light',            // 'brand' | 'brand-mid' | 'brand-light'
 *   tracks: [
 *     { no: 1, title: 'Track name', isTitle: true },
 *     { no: 2, title: 'Track name' },
 *   ],
 * },
 *
 * The ring spaces itself evenly however many albums are in the array. The
 * geometry in `index.css` is tuned for 9 — past ~12 widen `--album-radius` and
 * shrink `--album-card-w/h`, or cards start to crowd.
 */
