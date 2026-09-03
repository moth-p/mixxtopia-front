import type { Localized, Member, Nationality } from "@/types";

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
export const NATIONALITIES: Record<
  Nationality,
  { file: string; label: Localized }
> = {
  kr: {
    file: "south-korea.webp",
    label: { en: "South Korea", "zh-TW": "南韓", ko: "대한민국" },
  },
  au: {
    file: "australia.webp",
    label: { en: "Australia", "zh-TW": "澳洲", ko: "호주" },
  },
};

/**
 * The roster. Everything here is content: no presentation values, and `accent`
 * stays a slot that `accentVar()` resolves.
 *
 * `bio` is the member's introduction, shown in the detail modal.
 *
 * The bios are double-quoted because they contain apostrophes; a single-quoted
 * string with one in it breaks the build. That still holds inside the localized
 * objects, so quote all three the same way.
 *
 * `bio` is the only `Localized` field here. `name`, `korean`, `realName`, `born`
 * and `initials` are proper nouns and a date; `role` is the group's own
 * terminology and stays English on purpose — see `Member.role` in `types.ts`.
 * Proper nouns stay Latin inside the translated bios too (NMIXX, NSWER, Bubble,
 * Queen Lily), which is why those read as untranslated and should stay that way.
 *
 * **繁中 is the SOURCE for the bios, and all three now carry the same detail.**
 * The 繁中 is written by hand and the other two follow it in full — Lily's
 * 안녕하세요 and her reading plan, BAE's desserts, Jiwoo settling down, Kyujin
 * unable to lie. The English used to be deliberately shorter, the original copy
 * left as it was by request; that was reversed, so an `en` or `ko` that runs
 * short of its 繁中 is now a BUG rather than the intent. Re-read the Chinese when
 * you touch one of the three, and move all three together.
 *
 * Length costs no layout: the modal's profile pane scrolls, and it carries the
 * same chevron cue `AlbumPopover`'s track list does (`MemberModal`).
 *
 * `game` is the member's catch-game. The item kinds are slots from `types.ts`,
 * not filenames or colours.
 *
 * **All six `bad` lists read `['bomb']`, and that repetition is deliberate.** The
 * hazard used to differ per member — Sullyoon dodged water, Lily and Jiwoo
 * dodged vegetables, which made `water` and `vegetable` mean opposite things to
 * different members. That was changed on request: one hazard, the same for
 * everyone, which is far easier to read at speed than six. The field stays here
 * rather than being hoisted to a constant because this is a table meant to be
 * edited a row at a time, and giving a member her own hazard back should cost
 * one line. `water` and `vegetable` survive as Kyujin's prizes.
 */
export const MEMBERS: Member[] = [
  {
    name: "Lily",
    korean: "릴리",
    realName: "Lily Jin Park Morrow｜박진｜朴珍",
    role: "Main Vocal",
    born: "2002.10.17",
    initials: "L",
    accent: "brand-light",
    avatar: "lily-avatar.webp",
    popsDir: "lily",
    nationalities: ["kr", "au"],
    bio: {
      en: "The little sunshine of the group, whose “안녕하세요” greeting comes in a lilt all her own. Her exceptional singing ability has earned her the nickname “릴황” (Queen Li). She embodies intelligence, cheerfulness, warmth, and an inherently hilarious personality all at once. Lily loves reading physical books, and even draws up a reading schedule for herself. Games are the one thing she is hopeless at, which is how she keeps accidentally becoming the one the group teases.",
      "zh-TW":
        "會用語調獨特的「안녕하세요～」來打招呼。Vocal 實力超強被人稱作「莉皇」，喜歡讀紙本書，會自訂讀書目標，是個集智性、開朗、溫暖、搞笑於一身的小太陽，但是玩遊戲苦手，常常擔任團欺的角色。",
      ko: "팀의 작은 햇살. 자기만의 독특한 억양으로 “안녕하세요” 인사를 건넨다. 압도적인 보컬 실력으로 “릴황”이라 불린다. 총명함과 밝음, 따뜻함, 그리고 타고난 웃음기까지 한 사람 안에 모두 담겨 있다. 종이책 읽기를 좋아해 독서 계획표까지 세운다. 게임에는 영 소질이 없어서, 어느새 팀에서 놀림받는 담당이 되곤 한다.",
    },
    game: {
      character: "lily.webp",
      good: ["book", "music-note"],
      bad: ["bomb"],
    },
  },
  {
    name: "Haewon",
    korean: "해원",
    realName: "오해원｜吳海嫄",
    role: "Leader · Vocal",
    born: "2003.02.25",
    initials: "H",
    accent: "brand-mid",
    avatar: "haewon-avatar.webp",
    popsDir: "haewon",
    nationalities: ["kr"],
    bio: {
      en: "The leader of an all-ACE group, equally at home singing, dancing and on a variety show. She can be effortlessly cool one moment and mischievous the next, a master of the expressive face. Exceptionally talented at variety, she is widely known for her entertaining personality. The beauty she is chasing at the moment is that of a mature woman.",
      "zh-TW":
        "全員 ACE 團隊中的隊長，唱歌、跳舞和綜藝都很在行。是時而帥氣時而調皮的顏藝大師，因為綜藝能力極為出色而廣為人知，最近的追求美是成熟女性。",
      ko: "멤버 전원이 ACE인 팀의 리더. 노래와 춤, 예능까지 두루 잘한다. 때로는 멋있고 때로는 장난스러운 표정 연기의 달인으로, 빼어난 예능 감각 덕에 널리 알려져 있다. 요즘 그녀가 좇는 아름다움은 성숙한 여성이 되는 것.",
    },
    game: {
      character: "haewon.webp",
      good: ["iced-coffee", "phone"],
      bad: ["bomb"],
    },
  },
  {
    name: "Sullyoon",
    korean: "설윤",
    realName: "설윤아｜薛侖娥",
    role: "Vocal",
    born: "2004.01.26",
    initials: "S",
    accent: "brand-light",
    avatar: "sullyoon-avatar.webp",
    popsDir: "sullyoon",
    nationalities: ["kr"],

    bio: {
      en: "General Sull, who doesn't like drinking plain water and often expresses her love for NSWERs and food through an astonishing volume of Bubble messages. She can effortlessly sing in both a captivating low register and breathtaking high notes. She started out as an extremely introverted person, but her members' wildness has gradually rubbed off on her, and she has become increasingly uninhibited.",

      "zh-TW":
        "薛將軍，不喜歡喝白開水，常常以驚人的 Bubble 訊息量來表達對 Nswer 和食物的愛。可以自由運用迷人的低音和高音來演唱。本來是個極其 I 的人，逐漸被隊友們的狂野同化，變得越來越放得開。",

      ko: "설 장군. 생수를 별로 좋아하지 않으며, 어마어마한 양의 버블 메시지로 NSWER와 음식에 대한 애정을 자주 표현한다. 매혹적인 저음과 시원한 고음을 자유자재로 오가며 노래한다. 원래는 극 I 인간이었지만, 멤버들의 자유분방함에 점점 물들면서 갈수록 거침없이 행동하게 되었다.",
    },

    game: {
      character: "sullyoon.webp",
      good: ["noodles", "bed"],
      bad: ["bomb"],
    },
  },
  {
    name: "BAE",
    korean: "배이",
    realName: "배진솔｜裴真率",
    role: "Vocal · Rap",
    born: "2004.12.28",
    initials: "B",
    accent: "brand-mid",
    avatar: "bae-avatar.webp",
    popsDir: "bae",
    nationalities: ["kr"],
    bio: {
      en: "A person who always throws her whole weight behind the enormous affection she shows NSWERs. She possesses a voice with a magnetic quality. She is genuinely kind, but sometimes a little monster surfaces and she simply cannot resist the urge to take a bite out of a loved one's head. She likes to show her love through actions, like making desserts for the members.",
      "zh-TW":
        "總是用力地對 Nswer 展現巨大愛意的人。具備富有磁性的唱腔。雖然非常善良，但有時候會變成魔童，忍不住想咬一口愛人的頭。喜歡用行動表達愛意，會做甜點給隊友們吃。",
      ko: "언제나 온 힘을 다해 NSWER에게 커다란 애정을 쏟는 사람. 자석 같은 매력을 지닌 창법의 소유자. 무척 착하지만 가끔 악동으로 변해, 사랑하는 사람의 머리를 한 입 깨물고 싶은 충동을 참지 못한다. 애정을 행동으로 표현하는 걸 좋아해서, 멤버들에게 디저트를 만들어 주기도 한다.",
    },
    game: { character: "bae.webp", good: ["cake", "candy"], bad: ["bomb"] },
  },
  {
    name: "Jiwoo",
    korean: "지우",
    realName: "김지우｜金智佑",
    role: "Vocal · Rap",
    born: "2005.04.13",
    initials: "J",
    accent: "brand-light",
    avatar: "jiwoo-avatar.webp",
    popsDir: "jiwoo",
    /*
      `3.webp` is a square frame holding two full figures, so the subjects come
      out small at the shared height even though the box does not — the one
      cut-out in this member's set whose framing fights it.
    */
    popScale: { 3: 1.35 },
    nationalities: ["kr"],
    bio: {
      en: "The little puppy from Namyangju. She is highly skilled at both RAP and dancing, and is usually cute and mischievous in her words and actions, but turns unbelievably cool on stage and absolutely slays. She used to give off the image of a bright, cute little baby, and has gradually grown into a calmer presence. She used to dislike vegetables, though it seems she doesn't hate them quite as much anymore.",
      "zh-TW":
        "南楊州小狗狗，RAP 和舞蹈都很拿手，平常是可愛鬼，表演時會變得超酷，大殺四方。以前常常露出歡樂可愛小寶寶的形象，逐漸變得性格沉穩。曾經不太喜歡吃蔬菜，似乎已經沒那麼討厭了。",
      ko: "남양주 강아지. 랩과 춤 모두 능숙하고, 평소에는 귀여움 그 자체지만 무대에 오르면 더없이 멋져져 완전히 압도한다. 예전에는 해맑고 귀여운 아기 같은 모습을 자주 보였는데, 점점 차분한 성격이 되어 간다. 한때는 채소를 그다지 좋아하지 않았지만, 이제는 그렇게까지 싫어하지는 않는 듯하다.",
    },
    game: { character: "jiwoo.webp", good: ["star", "heart"], bad: ["bomb"] },
  },
  {
    name: "Kyujin",
    korean: "규진",
    realName: "장규진｜張圭珍",
    role: "Dancer · Rap",
    born: "2006.05.26",
    initials: "K",
    accent: "brand",
    avatar: "kyujin-avatar.webp",
    popsDir: "kyujin",
    /*
      `1.webp` is a wide close-up crop, and a wide photo at a pinned height
      covers about twice the ground a square one does — it arrived like a banner.
      Shrinking needs no larger source, unlike jiwoo's enlarged `3.webp`; see
      `memberPopUrl` below for why only scales above 1 do. (It does need a
      SMALLER one: the size rule multiplies by `popScale`, so this file's target
      is 210px rather than 280.)
    */
    popScale: { 1: 0.75 },
    nationalities: ["kr"],
    bio: {
      en: "The golden maknae, with a cat-like face. She is the group's dancer and the steady pillar of its vocal line. She loves healthy food and is an ambitious person who never stops working out. Her occasional inability to lie is a virtue that turns into a glaring weakness the moment a game starts. Keywords: Bamboo Salt Water, Yin-Yang Water, Sweet Potatoes.",
      "zh-TW":
        "有著貓相的黃金忙內，是舞蹈擔當，也是團隊 vocal 中穩健的定海神珍，熱愛健康飲食，是個有野心又鍛鍊不輟的人。不太會說謊的優點在玩遊戲時偶爾會變成一大缺點。關鍵字：竹鹽水、陰陽水、地瓜。",
      ko: "고양이 상의 황금막내. 댄스 담당이자, 팀 보컬 라인의 든든한 중심이기도 하다. 건강한 식단을 사랑하고, 야망이 있으면서 운동도 게을리하지 않는 사람. 가끔 거짓말을 잘 못하는 장점이, 게임만 하면 가장 큰 단점이 된다. 키워드: 죽염수, 음양탕, 고구마.",
    },
    game: {
      character: "kyujin.webp",
      good: ["water", "vegetable"],
      bad: ["bomb"],
    },
  },
];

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
  `${import.meta.env.BASE_URL}img/avatars/${member.avatar}`;

/**
 * Public URL for a flag in `public/img/flags/`.
 *
 * Takes the filename rather than a `Member`, because the caller is iterating one
 * member's list. `BASE_URL` for the same reason as the avatars: a leading slash
 * resolves against the domain root and 404s under the production sub-path.
 */
export const memberFlagUrl = (file: string) =>
  `${import.meta.env.BASE_URL}img/flags/${file}`;

/**
 * How many pop-out photographs every member has, and so also how many can be on
 * screen at once: a photo already showing cannot pop a second time, so the
 * modal runs out of them exactly when all seven are up.
 */
export const POP_PHOTO_COUNT = 7;

/**
 * Public URL for one of a member's pop-out photographs, `index` counting from 0.
 *
 * The files are named `1.webp` upward, so the +1 lives here rather than at the
 * call site. `BASE_URL` for the same reason as every other asset helper: a
 * leading slash resolves against the domain root and 404s under the production
 * sub-path.
 *
 * ## The size rule: 2.5x the HEIGHT each one is drawn at
 *
 * `styles/features/members.css` sets `height: calc(--pop-size * --pop-scale)`
 * with `width: auto`, so **height is the only dimension that binds** and a
 * photograph's width is whatever its aspect ratio makes it. The rule is
 * therefore `round(89.6 * 2.5 * popScale)` — **224px** for a photo with no
 * override, **302** for jiwoo's `3.webp` (1.35) and **168** for kyujin's
 * `1.webp` (0.75). Stated as a multiple rather than as a pixel count so it
 * survives a change to `--pop-size` or to any `popScale`.
 *
 * The files ON DISK are still the ones exported when `--pop-size` was 7rem —
 * 280px, 377 and 207 — so every one of them is currently ABOVE the rule at
 * ~3.1x rather than 2.5x. That is sharp rather than soft, and costs decoded
 * memory: a re-export at the numbers above would take the set down by about a
 * third. `e2e/image-budget.spec.ts`'s POP_MAX_HEIGHT still admits the legacy
 * 378 for that reason; tighten it to 302 in the same breath as the re-export.
 *
 * **This used to say "~360px on the long edge", and that was the wrong axis.**
 * Width is `auto` and never constrains anything, so a rule measured across it
 * cannot be followed — and was not: the set had drifted to between 1.74x and
 * 4.04x by the time anyone checked, with the widest file in it (472x347) inside
 * the rule and three tall ones well outside it. The note also claimed jiwoo's
 * `3` was "452px", which had not been true since an earlier resize pass. Both
 * mistakes are the same mistake: a hand-written measurement nobody re-derives.
 *
 * 2.5x rather than the 3x that note asked for. 3x is DPR-3 sharp, which put
 * these decorative cut-outs on a finer budget than the full-screen event
 * photographs, which serve their phone variant at about 2.05x — decoration
 * should not out-resolve the content it decorates. 2.5x also keeps margin over
 * the `memberPop` keyframes' brief `scale(1.06)` overshoot, where the effective
 * ratio is still 2.36x.
 *
 * ## Why WebP
 *
 * They are keyed photographs with an alpha channel, which PNG stores very badly:
 * the same 42 files were **4.99 MB** as PNG and are **0.31 MB** as WebP, encoded
 * at `-q 82 -alpha_q 100` so the cut-out edges stay lossless while the
 * photographic interior does not.
 *
 * That is a DOWNLOAD saving and nothing else — a decoded bitmap costs
 * `width * height * 4` bytes whatever the container, so the format moved none of
 * the memory and only the resize did. It still matters here for a reason
 * specific to this component: `MemberPops` waits for `decode()` before it will
 * animate, so a heavy file is a photo that answers the tap late.
 *
 * The catch-game sprites in `img/game-charaters/` and `img/pixel-img/dophin.png`
 * stay PNG deliberately — the first are near-white figures where the alpha is
 * the whole asset, the second is pixel art that must stay lossless.
 */
export const memberPopUrl = (member: Member, index: number) =>
  `${import.meta.env.BASE_URL}img/members-detail-btn/${member.popsDir}/${index + 1}.webp`;

/**
 * Public URL for a member's catch-game sprite.
 *
 * **The directory is `game-charaters`, missing the `c`.** That is what is on
 * disk, and it is said here for the reason `VOYAGE_IMAGE`'s `dophin.png` comment
 * exists: it reads exactly like a typo waiting to be tidied, and "fixing" the
 * string without renaming the folder turns all six sprites into broken images.
 *
 * `BASE_URL` like every other asset helper — a leading slash resolves against the
 * domain root and 404s under the Pages sub-path.
 *
 * The files are 1920x1920 transparent PNGs of ~40px blocks, drawn at a fraction
 * of that. Two things about them are load-bearing and both live in
 * `components/members/MemberGame.tsx` rather than here, because they are drawing
 * concerns: they are near-WHITE, so the stage under them cannot follow the theme;
 * and each carries a watermark in the bottom-right corner that is cropped off at
 * blit time.
 */
export const gameCharacterUrl = (member: Member) =>
  `${import.meta.env.BASE_URL}img/game-charaters/${member.game.character}`;
