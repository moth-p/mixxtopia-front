import type { Member } from '@/types'

/**
 * The roster. `bio` is placeholder copy for the detail modal — written to be
 * replaced, not to be accurate. Everything here is content: no presentation
 * values, and `accent` stays a slot that `accentVar()` resolves.
 *
 * The bios are double-quoted because they contain apostrophes; a single-quoted
 * string with one in it breaks the build.
 */
export const MEMBERS: Member[] = [
  {
    name: 'Lily',
    korean: '릴리',
    role: 'Main Vocal',
    born: '2002.10.17',
    initials: 'L',
    accent: 'brand-light',
    avatar: 'lily-avatar.jpg',
    bio: "Main vocal line. Carries the highest register in the unit and the long sustained notes the choruses are built around. Trained across two continents before debut, which is where the unusually clean upper range comes from.",
  },
  {
    name: 'Haewon',
    korean: '해원',
    role: 'Leader · Vocal',
    born: '2003.02.25',
    initials: 'H',
    accent: 'brand-mid',
    avatar: 'haewon-avatar.jpg',
    bio: "Leader of the unit, and the voice that opens most title tracks. Holds the centre of the formation through the tempo shifts the group is known for. Handles the talking segments in live sets.",
  },
  {
    name: 'Sullyoon',
    korean: '설윤',
    role: 'Vocal',
    born: '2004.01.26',
    initials: 'S',
    accent: 'brand-light',
    avatar: 'sullyoon-avatar.jpg',
    bio: "Vocal line, with the warmest tone in the group and the one that anchors the pre-chorus. Frequently placed at the visual centre of the choreography. Steady under the abrupt key changes.",
  },
  {
    name: 'BAE',
    korean: '배이',
    role: 'Vocal · Rap',
    born: '2004.12.28',
    initials: 'B',
    accent: 'brand-mid',
    avatar: 'bae-avatar.jpg',
    bio: "Splits the difference between the vocal and rap lines, which is why she covers the bridge on most releases. Writes and re-writes her own verses. The switch between the two modes is deliberate, not incidental.",
  },
  {
    name: 'Jiwoo',
    korean: '지우',
    role: 'Vocal · Rap',
    born: '2005.04.13',
    initials: 'J',
    accent: 'brand-light',
    avatar: 'jiwoo-avatar.jpg',
    bio: "Rap and vocal, usually on the second verse where the track changes direction. Fastest delivery in the unit without losing the consonants. Choreography lead on the sharper sections.",
  },
  {
    name: 'Kyujin',
    korean: '규진',
    role: 'Dancer · Rap',
    born: '2006.05.26',
    initials: 'K',
    accent: 'brand',
    avatar: 'kyujin-avatar.jpg',
    bio: "Main dancer, and the youngest of the six. Takes the isolated solo break in the second half of the choreography. Rap parts are short and placed for impact rather than length.",
  },
]

/**
 * Public URL for a member's avatar.
 *
 * Built from `BASE_URL` rather than a hard-coded leading slash, so the portraits
 * still resolve when the app is served from a sub-path — the same reason
 * `albumCoverUrl` is written this way. It lives here so the path prefix sits
 * next to the filenames it prefixes, and `data/` stays the only place that knows
 * where the images are.
 *
 * The files are 320x320 square crops: they are drawn at ~56px in the detail
 * modal, and the originals were full-resolution portraits of up to 2.2 MB each.
 * Keep new ones square, small, and plain ASCII.
 */
export const memberAvatarUrl = (member: Member) =>
  `${import.meta.env.BASE_URL}img/avatars/${member.avatar}`
