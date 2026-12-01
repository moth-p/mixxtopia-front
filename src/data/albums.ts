import type { Album } from '@/types'
import { BASE_URL } from '@/base'

/**
 * NMIXX discography, oldest first.
 *
 * Titles, release dates and track listings are transcribed from `texts-info.md`,
 * including the instrumental rows and that file's fullwidth parentheses — the
 * listings are reproduced as given rather than tidied.
 *
 * One field is not in that source and is inferred: `isTitle` marks the lead
 * single. The source does not flag one, so these are judgement calls. Getting
 * one wrong is cosmetic: it only moves the accent colour and the popover's
 * TITLE badge.
 * `accent` is a slot, not a colour — `accentVar()` resolves it. Keep hex out of
 * here, and out of every `.tsx`.
 */
export const ALBUMS: Album[] = [
  {
    id: 'ad-mare',
    title: 'AD MARE',
    released: '2022.02.22',
    accent: 'brand',
    cover: 'ad-mare.webp',
    tracks: [
      { no: 1, title: '占（TANK）' },
      { no: 2, title: 'O.O', isTitle: true },
      { no: 3, title: '占（TANK）（Inst.）' },
      { no: 4, title: 'O.O（Inst.）' },
    ],
  },
  {
    id: 'entwurf',
    title: 'ENTWURF',
    released: '2022.09.19',
    accent: 'brand-mid',
    cover: 'entwurf.webp',
    tracks: [
      { no: 1, title: 'DICE', isTitle: true },
      { no: 2, title: 'COOL (YOUR RAINBOW)' },
      { no: 3, title: 'DICE(inst.)' },
      { no: 4, title: 'COOL (YOUR RAINBOW)(inst.)' },
    ],
  },
  {
    id: 'expergo',
    title: 'expérgo',
    released: '2023.03.20',
    accent: 'brand-light',
    cover: 'expergo.webp',
    tracks: [
      { no: 1, title: 'Young, Dumb, Stupid' },
      { no: 2, title: 'Love Me Like This', isTitle: true },
      { no: 3, title: 'PAXXWORD' },
      { no: 4, title: 'Just Did It' },
      { no: 5, title: 'My Gosh' },
      { no: 6, title: 'HOME' },
    ],
  },
  {
    id: 'midsummer-dream',
    title: "A Midsummer NMIXX's Dream",
    released: '2023.07.11',
    accent: 'brand',
    cover: 'midsummer-dream.webp',
    tracks: [
      { no: 1, title: "Party O'Clock", isTitle: true },
      { no: 2, title: 'Roller Coaster' },
      { no: 3, title: "Party O'Clock（Inst.）" },
      { no: 4, title: 'Roller Coaster（Inst.）' },
    ],
  },
  {
    id: 'fe3o4-break',
    title: 'Fe3O4: BREAK',
    released: '2024.01.15',
    accent: 'brand-mid',
    cover: 'fe3o4-break.webp',
    tracks: [
      { no: 1, title: 'DASH', isTitle: true },
      { no: 2, title: 'Soñar' },
      { no: 3, title: 'Run For Roses' },
      { no: 4, title: 'Boom' },
      { no: 5, title: 'Passionfruit' },
      { no: 6, title: 'XOXO' },
      { no: 7, title: 'Break The Wall (Special Track)' },
    ],
  },
  {
    id: 'fe3o4-stick-out',
    title: 'Fe3O4: STICK OUT',
    released: '2024.08.19',
    accent: 'brand-light',
    cover: 'fe3o4-stick-out.webp',
    tracks: [
      { no: 1, title: '별별별 (See that?)', isTitle: true },
      { no: 2, title: 'SICKUHH (Feat. Kid Milli)' },
      { no: 3, title: 'Red light sign, but we go' },
      { no: 4, title: 'BEAT BEAT' },
      { no: 5, title: 'Moving On' },
      { no: 6, title: 'Love Is Lonely' },
    ],
  },
  {
    id: 'fe3o4-forward',
    title: 'Fe3O4: FORWARD',
    released: '2025.03.17',
    accent: 'brand',
    cover: 'fe3o4-forward.webp',
    tracks: [
      { no: 1, title: 'High Horse' },
      { no: 2, title: 'KNOW ABOUT ME', isTitle: true },
      { no: 3, title: 'Slingshot(<★)' },
      { no: 4, title: 'Golden Recipe' },
      { no: 5, title: 'Papillon' },
      { no: 6, title: 'Ocean' },
    ],
  },
  {
    id: 'blue-valentine',
    title: 'Blue Valentine',
    released: '2025.10.13',
    accent: 'brand-mid',
    cover: 'blue-valentine.webp',
    tracks: [
      { no: 1, title: 'Blue Valentine', isTitle: true },
      { no: 2, title: "SPINNIN' ON IT" },
      { no: 3, title: 'Phoenix' },
      { no: 4, title: 'Reality Hurts' },
      { no: 5, title: 'RICO' },
      { no: 6, title: 'Game Face' },
      { no: 7, title: 'PODIUM' },
      { no: 8, title: 'Crush On You' },
      { no: 9, title: 'ADORE U' },
      { no: 10, title: 'Shape of Love' },
      { no: 11, title: 'O.O Part1 (Baila)' },
      { no: 12, title: 'O.O Part2 (Superhero)' },
    ],
  },
  {
    id: 'heavy-serenade',
    title: 'Heavy Serenade',
    released: '2026.05.11',
    accent: 'brand-light',
    cover: 'heavy-serenade.webp',
    tracks: [
      { no: 1, title: 'Crescendo' },
      { no: 2, title: 'Heavy Serenade', isTitle: true },
      { no: 3, title: 'IDESERVEIT' },
      { no: 4, title: 'Different Girl' },
      { no: 5, title: 'Superior' },
      { no: 6, title: 'LOUD' },
    ],
  },
  {
    id: 'strange-muse',
    title: 'Strange Muse',
    released: '2026.10.19',
    accent: 'brand',
    cover: 'strange-muse.webp',
    tracks: [
      { no: 1, title: 'Birthday Wish（긴 소원）', isTitle: true },
      { no: 2, title: 'Kerosene' },
      { no: 3, title: 'RudE TaLK' },
      { no: 4, title: 'Sing to the Moon（너는 달；Lily, Haewon）' },
      { no: 5, title: "Hot 'n Unbothered（Sullyoon, Bae）" },
      { no: 6, title: 'WHIP（휙；Jiwoo, Kyujin）' },
    ],
  },
]

/**
 * Public URL for an album cover.
 *
 * Built from `BASE_URL` rather than a hard-coded leading slash, so the covers
 * still resolve when the app is served from a sub-path — the same reason
 * `SubmarineCanvas` builds its `MODEL_URL` this way. It lives here so the path
 * prefix sits next to the filenames it prefixes, and `data/` stays the only
 * place that knows where the images are.
 *
 * The filenames are deliberately plain ASCII. `expergo.webp` arrived as
 * `NMIXX-expérgo.jpeg`, whose accent macOS stores decomposed (NFD); a TS string
 * literal is NFC, which resolves fine on a Mac and 404s on the Linux host that
 * serves the built site. Keep new covers ASCII. (The extension changed when the
 * covers went to WebP; the NFD trap did not, and it applies to the STEM.)
 */
export const albumCoverUrl = (album: Album) =>
  `${BASE_URL}img/albums/${album.cover}`

/*
 * Template — copy, fill, drop into the array above.
 *
 * {
 *   id: 'some-album',                 // kebab-case, unique, stable
 *   title: 'SOME ALBUM',
 *   korean: '한국어',                  // optional
 *   released: '2026.01.01',
 *   accent: 'brand-light',            // 'brand' | 'brand-mid' | 'brand-light'
 *   cover: 'some-album.webp',          // ASCII filename in public/img/albums/
 *   tracks: [
 *     { no: 1, title: 'Track name', isTitle: true },
 *     { no: 2, title: 'Track name' },
 *   ],
 * },
 *
 * The ring spaces itself evenly however many albums are in the array. The
 * geometry in `styles/features/albums.css` is tuned for 10 — past ~12
 * widen `--album-radius` and shrink `--album-card-w/h`, or cards start to
 * crowd.
 */
