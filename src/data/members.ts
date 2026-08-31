import type { Member, Nationality } from '@/types'

/**
 * What a `Nationality` slot resolves to: the flag artwork and the word for it.
 *
 * The label is the image's `alt`, so it sits beside the filename and is written
 * once. Keeping both here is the same call `memberAvatarUrl` makes — `data/` is
 * the only place that knows where the images are.
 *
 * The files are 512x512 PNGs holding a 3:2 flag centred in transparent bands,
 * so they are drawn in a SQUARE box. Keep new ones the same shape.
 */
export const NATIONALITIES: Record<Nationality, { file: string; label: string }> = {
  kr: { file: 'south-korea.png', label: 'South Korea' },
  au: { file: 'australia.png', label: 'Australia' },
}

/**
 * The roster. Everything here is content: no presentation values, and `accent`
 * stays a slot that `accentVar()` resolves.
 *
 * `bio` is the member's introduction, shown in the detail modal.
 *
 * The bios are double-quoted because they contain apostrophes; a single-quoted
 * string with one in it breaks the build.
 */
export const MEMBERS: Member[] = [
  {
    name: 'Lily',
    korean: '릴리',
    realName: 'Lily Jin Park Morrow／박진／朴珍',
    role: 'Main Vocal',
    born: '2002.10.17',
    initials: 'L',
    accent: 'brand-light',
    avatar: 'lily-avatar.jpg',
    popsDir: 'lily',
    nationalities: ['kr', 'au'],
    bio: "The little sunshine of the group. Her exceptional singing ability and outstanding talent have earned her the nickname “Queen Lily.” She embodies intelligence, cheerfulness, warmth, and an inherently hilarious personality all at once.",
  },
  {
    name: 'Haewon',
    korean: '해원',
    realName: '오해원／吳海嫄',
    role: 'Leader · Vocal',
    born: '2003.02.25',
    initials: 'H',
    accent: 'brand-mid',
    avatar: 'haewon-avatar.jpg',
    popsDir: 'haewon',
    nationalities: ['kr'],
    bio: "The leader of an all-ACE group. She can be effortlessly cool one moment and mischievous the next. Quick-witted and exceptionally talented at variety shows, she is widely known for her entertaining personality. Her current pursuit of beauty is to become a mature adult.",
  },
  {
    name: 'Sullyoon',
    korean: '설윤',
    realName: '설윤아／薛侖娥',
    role: 'Vocal',
    born: '2004.01.26',
    initials: 'S',
    accent: 'brand-light',
    avatar: 'sullyoon-avatar.jpg',
    popsDir: 'sullyoon',
    nationalities: ['kr'],
    bio: "General Sullyoon, who always expresses her love for NSWERs and food through an astonishing volume of Bubble messages. She can effortlessly switch between a captivating low register and breathtaking high notes. She started out as a very introverted person, but gradually became increasingly uninhibited.",
  },
  {
    name: 'BAE',
    korean: '배이',
    realName: '배진솔／裴真率',
    role: 'Vocal · Rap',
    born: '2004.12.28',
    initials: 'B',
    accent: 'brand-mid',
    avatar: 'bae-avatar.jpg',
    popsDir: 'bae',
    nationalities: ['kr'],
    bio: "An idol who always shows genuine affection towards NSWERs. She possesses a rich, layered voice with a magnetic quality. She also has the soul of a mischievous little monster — sometimes she simply can't resist the urge to take a bite out of someone she likes.",
  },
  {
    name: 'Jiwoo',
    korean: '지우',
    realName: '김지우／金智佑',
    role: 'Vocal · Rap',
    born: '2005.04.13',
    initials: 'J',
    accent: 'brand-light',
    avatar: 'jiwoo-avatar.jpg',
    popsDir: 'jiwoo',
    /*
      The only two cut-outs in the roster whose framing fights the shared height.
      `6.png` is a wide close-up crop, and a wide photo at a pinned height covers
      about twice the ground a square one does — it arrived like a banner. `3.png`
      is the opposite: a square frame holding two full figures, so the subjects
      come out small even though the box does not.
    */
    popScale: { 3: 1.35, 6: 0.75 },
    nationalities: ['kr'],
    bio: "The little puppy from Namyangju. She is highly skilled at both rap and dancing, and is usually cute and mischievous in her words and actions, but absolutely slays with her charisma on stage. She used to dislike vegetables, though it seems she doesn't hate them quite as much anymore.",
  },
  {
    name: 'Kyujin',
    korean: '규진',
    realName: '장규진／張圭珍',
    role: 'Dancer · Rap',
    born: '2006.05.26',
    initials: 'K',
    accent: 'brand',
    avatar: 'kyujin-avatar.jpg',
    popsDir: 'kyujin',
    nationalities: ['kr'],
    bio: "The golden maknae, with a cat-like image. She is exceptionally good at dancing and serves as the steady pillar of the group's vocal line. She loves healthy food and is an ambitious person who never stops working out. Keywords: Bamboo Salt Water, Yin-Yang Water, Sweet Potatoes.",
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

/**
 * Public URL for a flag in `public/img/flags/`.
 *
 * Takes the filename rather than a `Member`, because the caller is iterating one
 * member's list. `BASE_URL` for the same reason as the avatars: a leading slash
 * resolves against the domain root and 404s under the production sub-path.
 */
export const memberFlagUrl = (file: string) => `${import.meta.env.BASE_URL}img/flags/${file}`

/**
 * How many pop-out photographs every member has, and so also how many can be on
 * screen at once: a photo already showing cannot pop a second time, so the
 * modal runs out of them exactly when all seven are up.
 */
export const POP_PHOTO_COUNT = 7

/**
 * Public URL for one of a member's pop-out photographs, `index` counting from 0.
 *
 * The files are named `1.png` upward, so the +1 lives here rather than at the
 * call site. `BASE_URL` for the same reason as every other asset helper: a
 * leading slash resolves against the domain root and 404s under the production
 * sub-path.
 *
 * They are ~360px on the long edge, drawn at --pop-size (7rem). Keep new ones
 * small: they are transparent PNGs, which is a heavy format for photographs,
 * and there are 42 of them. A megabyte cut-out does not just cost the download —
 * `MemberPops` waits for the decode before it will animate, so a heavy file is a
 * photo that answers the tap late.
 *
 * The real rule behind that 360 is ~3x the height it is DRAWN at, for the sake of
 * dense screens. A photograph carrying a `popScale` above 1 is drawn larger and
 * so needs a larger source to match: jiwoo's `3.png` is 452px because it draws at
 * 1.35x, and shrinking it to the nominal 360 would soften the one cut-out that
 * was enlarged on purpose.
 */
export const memberPopUrl = (member: Member, index: number) =>
  `${import.meta.env.BASE_URL}img/members-detail-btn/${member.popsDir}/${index + 1}.png`
