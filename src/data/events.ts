import type { EventsPhoto, EventsSlide, EventsVideo } from "@/types";

/**
 * The EVENTS reel, as authored slides.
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
 * `copy.body` and every `alt` are `Localized`. The eyebrow, heading and label
 * beside them are PLAIN STRINGS and stay English in every language: they are
 * instrument captions in the boot log's register — `FRAME 01`, a three-word
 * frame title, `MEMORABLE :: TRIPS` — and the body is the only real prose on a
 * slide. The reel's own TITLE is a section title and stays English too, in
 * `EventsTitle`.
 *
 * That makes a copy block mixed-language, which the typewriter has to know
 * about — `planWords` takes a language PER PART. See `i18n/segment.ts`.
 *
 * Proper nouns stay Latin inside the translated bodies (NMIXX, NSWER, Bloco da
 * Pabllo, N=MIXX, and the campaign titles).
 *
 * The photographs name real files in `public/img/events/`, and the numbered
 * placeholders the reel was built against are gone. A missing file still renders as a
 * `NO SIGNAL` plate (see `PhotoPlate`) rather than the browser's broken-image
 * glyph — that fallback is the guard against a bad path now, rather than the
 * thing that made the layouts reviewable before there was anything to put in
 * them.
 *
 * Filenames are transcribed EXACTLY as they sit on disk, extension included.
 * That still matters — GitHub Pages serves from a case-sensitive filesystem, so
 * a mistyped case 404s in production while a local build looks fine — but the
 * one file it used to bite on is gone: `slide-2-photo.JPG` was the only
 * uppercase extension here, and the WebP conversion made it
 * `slide-2-photo.webp`. Every filename in this file is now lowercase. Keep it
 * that way and the hazard stays theoretical.
 *
 * To add a slide: pick a `kind`, give it an `id`, a `tone`, and whatever
 * photographs and copy that layout takes. Nothing else needs touching — the
 * track's height and the reel's pacing both derive from `SLIDES.length`.
 */

export const SLIDES: EventsSlide[] = [
  {
    /*
     * No `tone`, deliberately: the title is type on its own and sits on the
     * section's ground rather than on a panel of its own. Slide 1 still cuts in
     * hard at its edge, because IT has one.
     */
    id: "opening",
    kind: "title",
    /*
     * No `eaten`, and that absence is the design: the title slides away
     * normally and frame 01 travels in beside it. Every OTHER frame here holds
     * while the next one wipes over it, so this is the one handover in the reel
     * that still reads as a filmstrip rather than a stack.
     */
  },
  {
    id: "cover",
    kind: "cover",
    tone: "alt",
    eaten: true,
    photo: {
      id: "slide-1",
      file: "slide-1-photo.webp",
      alt: {
        en: "NMIXX, the opening photograph of the events reel",
        "zh-TW": "NMIXX，活動影像卷的開場照片",
        ko: "NMIXX, 이벤트 릴의 첫 사진",
      },
      accent: "brand",
    },
    copy: {
      eyebrow: "FRAME 01",
      heading: "World Tour Launch",
      body: {
        en: "Kickstarting their first world tour, EPISODE 1: ZERO FRONTIER, at the Inspire Arena in 2025, spanning 16 regions worldwide.",
        "zh-TW": "2025年首次世界巡演 EPISODE 1: ZERO FRONTIER 於仁川 Inspire Arena 開始，巡迴全球 16 個地區。",
        ko: "첫 월드투어 EPISODE 1: ZERO FRONTIER를 인천 인스파이어 아레나에서 시작해, 2025년부터 전 세계 16개 지역을 돈다.",
      },
      label: "MEMORABLE :: TRIPS",
    },
  },
  {
    id: "split",
    kind: "split",
    tone: "page",
    eaten: true,
    /*
     * This photograph used to be `slide-2-photo.JPG` — the only uppercase
     * extension in the file, and the one the header's case warning was written
     * for. The WebP conversion retired it. Nothing to be careful about here any
     * more; the note survives only so the next person to read the header knows
     * which file it meant.
     */
    photo: {
      id: "slide-2",
      file: "slide-2-photo.webp",
      alt: {
        en: "NMIXX, the second photograph of the events reel",
        "zh-TW": "NMIXX，活動影像卷的第二張照片",
        ko: "NMIXX, 이벤트 릴의 두 번째 사진",
      },
      accent: "brand-mid",
    },
    copy: {
      eyebrow: "FRAME 02",
      heading: "First Street Carnival",
      body: {
        en: "Performed at the massive \"Bloco da Pabllo\" street carnival in Ibirapuera Park, São Paulo, Brazil — an event that drew a crowd of nearly two million people.",
        "zh-TW": "在巴西聖保羅伊比拉普埃拉公園的大型街頭嘉年華「Bloco da Pabllo」進行演出，該活動湧進了近兩百萬人的人潮。",
        ko: "브라질 상파울루 이비라푸에라 공원에서 열린 대규모 거리 카니발 “Bloco da Pabllo”에서 공연했다. 이 행사에는 200만 명에 가까운 인파가 몰렸다.",
      },
      label: "REMARKABLE :: SHOWTIME",
    },
  },
  {
    id: "layers",
    kind: "layers",
    tone: "deep",
    eaten: true,
    /*
     * The backdrop is pale and low-contrast, which is what `LayersSlide`'s
     * scrim is for: it knocks this frame back so the three plates over it and
     * the light copy on top both read.
     */
    backdrop: {
      id: "slide-3-bg",
      file: "slide-3-bg-photo.webp",
      alt: {
        en: "A member in a pale dress walking a white set through haze, a bowl of dried flowers in the foreground",
        "zh-TW": "一位成員身穿淺色洋裝，走過薄霧中的白色場景，前景放著一缽乾燥花",
        ko: "옅은 색 드레스를 입은 멤버가 안개 낀 흰 세트를 걸어가고, 앞쪽에는 마른 꽃이 담긴 그릇이 놓여 있다",
      },
      accent: "brand-light",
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
        id: "slide-3-1",
        file: "slide-3-photo-1.webp",
        alt: {
          en: "Two members in white against a deep blue ground, holding a glass flower between them",
          "zh-TW": "兩位成員身穿白衣站在深藍色背景前，一同捧著一朵玻璃花",
          ko: "깊은 파란 배경 앞에서 흰옷을 입은 두 멤버가 유리 꽃을 함께 들고 있다",
        },
        accent: "brand",
        depth: 0.42,
        x: "8vw",
        y: "14vh",
        w: "20vw",
      },
      {
        id: "slide-3-2",
        file: "slide-3-photo-2.webp",
        alt: {
          en: "Two members against blue, one leaning over the other, a broken cake at the edge of the frame",
          "zh-TW": "兩位成員在藍色背景前，其中一位俯身靠向另一位，畫面邊緣有一塊碎掉的蛋糕",
          ko: "파란 배경 앞의 두 멤버, 한 명이 다른 한 명 위로 몸을 기울이고 있고 화면 가장자리에는 부서진 케이크가 있다",
        },
        accent: "brand-mid",
        depth: 0.24,
        x: "38vw",
        y: "46vh",
        w: "16vw",
      },
      {
        id: "slide-3-3",
        file: "slide-3-photo-3.webp",
        alt: {
          en: "A member kneeling on a blue floor beside a dark floral cake, broken glass scattered around her",
          "zh-TW": "一位成員跪在藍色地板上，身旁是一塊深色花卉蛋糕，四周散落著碎玻璃",
          ko: "파란 바닥에 무릎을 꿇은 멤버 옆에 짙은 색 플로럴 케이크가 있고, 주변에는 깨진 유리가 흩어져 있다",
        },
        accent: "brand-light",
        depth: 0.6,
        x: "64vw",
        y: "18vh",
        w: "24vw",
      },
    ],
    copy: {
      eyebrow: "FRAME 03",
      heading: "Official Ambassador",
      body: {
        en: "Appointed as the official ambassador for the British Embassy in Seoul's campaign, \"Girls Can Dream, Girls Can Achieve: Nothing Is Impossible for Dreaming Girls.\"",
        "zh-TW": "擔任駐首爾英國大使館「Girls Can Dream, Girls Can Achieve: Nothing Is Impossible for Dreaming Girls」計畫的官方大使。",
        ko: "주한 영국대사관 캠페인 “Girls Can Dream, Girls Can Achieve: Nothing Is Impossible for Dreaming Girls”의 공식 앰배서더로 위촉되었다.",
      },
      label: "MEANINGFUL :: SYMBOL",
    },
  },
  {
    /*
     * The reel's one moving frame.
     *
     * `tone: 'alt'` because its neighbours are `deep` and `page` — the slides
     * butt together with no gap, so the change of ground is what announces a new
     * one, and it is also what shows while the footage is still loading.
     *
     * **`.mp4`, H.264 — not the `.mov` this was delivered as.** Firefox does not
     * play a QuickTime container at all and Chrome is inconsistent about it, so
     * a `.mov` here is a video that works on the machine it was tested on. The
     * source was also 124 MB for 17 seconds, over GitHub's 100 MB per-file hard
     * limit, which would have failed the Pages push rather than merely being
     * slow. Transcoded to 1920x1204 at 35 MB. Any replacement wants the same
     * treatment.
     *
     * The number in the filename is this slide's FRAME number, which every file
     * in the events reel follows. It is a convention with a cost: inserting this
     * frame made the duo's photographs frame 05, and they had to be renamed on
     * disk to match. Insert another and the same is true again — the rename is
     * part of the change, not an afterthought.
     *
     * If `public/video/` is ever empty, `VideoPlate` shows the same NO SIGNAL
     * plate a missing photograph gets, so the frame stays reviewable — which
     * matters more here, not less, since this slide is a whole screen.
     */
    id: "film",
    kind: "video",
    tone: "alt",
    eaten: true,
    video: {
      id: "film",
      file: "slide-4-video.mp4",
      alt: {
        en: "NMIXX in motion, the events reel's moving frame",
        "zh-TW": "NMIXX 的動態影像，活動影像卷中會動的一格",
        ko: "움직이는 NMIXX, 이벤트 릴의 영상 프레임",
      },
      accent: "brand",
    },
    copy: {
      eyebrow: "FRAME 04",
      heading: "Historic Milestone",
      body: {
        en: "Made history as the first-ever K-pop group to perform at the Viña del Mar International Song Festival in Chile, sweeping both the Golden and Silver Seagull awards voted by the audience.",
        "zh-TW": "成為首個登上智利 Viña del Mar 國際歌曲節舞台的 K-pop 團體，寫下歷史，並榮獲由觀眾票選的金海鷗與銀海鷗獎。",
        ko: "K-pop 그룹 최초로 칠레 비냐델마르 국제가요제 무대에 올라 역사를 썼고, 관객 투표로 주어지는 황금 갈매기와 은 갈매기 상을 모두 휩쓸었다.",
      },
      label: "BREATHTAKING :: AURA",
    },
  },
  {
    id: "duo",
    kind: "duo",
    /*
     * No `eaten` either, for the duller reason: it is last, so there is no
     * frame after it to do the eating. Add a frame 06 and this one wants the
     * flag — see `eaten` in types.ts.
     */
    tone: "page",
    /*
     * The order is the composition, not the filenames'.
     *
     * `DuoSlide` sizes its plates differently and puts the taller one second, so
     * the group shot goes there: its 0.85 is all but the large plate's own
     * ratio, where the small plate is square and would take 15% off the top and
     * bottom of it and render six faces at about 35px each. The detail shot is
     * texture, so squaring THAT off costs nothing. Swap them back and the frame
     * quietly gets worse in a way no check will catch.
     */
    photos: [
      {
        id: "slide-5-2",
        file: "slide-5-photo-2.webp",
        alt: {
          en: "An overhead detail of the members' shoes and socks on a blue floor",
          "zh-TW": "由上往下拍攝的細節，成員們的鞋子與襪子踩在藍色地板上",
          ko: "파란 바닥 위 멤버들의 신발과 양말을 위에서 담은 디테일 컷",
        },
        accent: "brand-mid",
      },
      {
        id: "slide-5-1",
        file: "slide-5-photo-1.webp",
        alt: {
          en: "All six members in black and white uniforms, posing together on a bright cyan backdrop",
          "zh-TW": "六位成員身穿黑白制服，在明亮的青色背景前一起擺出姿勢",
          ko: "흑백 유니폼을 입은 여섯 멤버가 밝은 청록 배경 앞에서 함께 포즈를 취하고 있다",
        },
        accent: "brand",
      },
    ],
    copy: {
      eyebrow: "FRAME 05",
      heading: "Fifth Anniversary Vision",
      body: {
        en: "Stepping into their fifth year with more love than ever, still pushing at the edges of music and performance. Their first album, N=MIXX, arrives on 9 December 2026, marking their official debut in Japan.",
        "zh-TW": "邁向五週年，獲得越來越多人的喜愛，依然持續尋求音樂和表演上的突破。將於 2026 年 12 月 9 日發行首張日專《N=MIXX》，正式宣佈在日本出道。",
        ko: "5주년을 향해 나아가며 점점 더 많은 사랑을 받고, 음악과 퍼포먼스의 돌파구를 계속 찾아간다. 2026년 12월 9일 첫 앨범 《N=MIXX》를 발매하며 일본 데뷔를 공식 발표했다.",
      },
      label: "BRAND-NEW :: STEPS",
    },
  },
];

/**
 * Built from `BASE_URL` rather than a hard-coded leading slash.
 *
 * That was load-bearing while the site was also served from the
 * `/mixxtopia-front/` subpath on GitHub Pages, where a leading slash resolves
 * against the domain root and 404s — a trap that only ever showed in
 * production, so a local build looked fine either way. That host is retired and
 * `vite.config.ts` hard-codes `base: '/'`, so this resolves to exactly what a
 * leading slash would today.
 *
 * It stays because it costs nothing and it is what would let a subpath host
 * work again without rewriting every asset URL. The same call `albumCoverUrl`
 * and `MODEL_URL` make.
 */
export const eventsPhotoUrl = (photo: EventsPhoto) =>
  eventsPosterUrl(photo.file);

/**
 * The same directory by filename rather than by photograph, for a video's
 * poster — a still that belongs beside the events reel's images but is not itself a
 * slide's photograph. `eventsPhotoUrl` goes through here, so there is one place
 * that knows where these files live.
 */
export const eventsPosterUrl = (file: string) =>
  `${import.meta.env.BASE_URL}img/events/${file}`;

/**
 * The phone-sized copy of the same photograph, in `img/events/narrow/`.
 *
 * Routed through `eventsPosterUrl` so there is still exactly one place that
 * knows where these files live — the subdirectory is the only thing this adds.
 *
 * **The files in there are NOT all one width, and that is deliberate.** The
 * directory means "the phone's copy"; how wide each file is was decided per
 * photograph, from how wide that photograph is actually drawn at this width, and
 * the app knows nothing about it. Full-bleed frames (the cover, the split, the
 * layers backdrop, the duo) are 800px against a ~430px screen; the layers
 * slide's three plates are 560px, because `styles/features/events.css` gave
 * them `width: 62%` — 242 CSS px at 390 — and 800 there would have been three
 * times what they can show.
 *
 * **That rule is now 23% and those three files have NOT been re-exported**,
 * which is this comment's own warning coming true one paragraph later. The
 * plates draw at ~90 CSS px, so 560 is over 6x rather than the ~2x the budget
 * asks for: they are oversharp, not soft, but at that ratio it is no longer a
 * rounding error — re-exporting them at ~180px is worth about 5 MB of decoded
 * memory on a phone, which is the pool that was killing the tab.
 *
 * That split is invisible to this function on purpose. Sizing each file to its
 * own use is a build step, recorded here rather than in a data field on every
 * photograph, because it is a fact about the LAYOUT and would go stale in the
 * data the moment a slide's composition changed. Re-derive it if the narrow
 * rules move: the target is roughly twice the widest CSS width the photograph is
 * ever drawn at below the breakpoint.
 *
 * Decoded, the set is 15.8 MB against the full set's 34.2 — see
 * **The decoded-image budget** in CLAUDE.md for why that number is the one that
 * matters and why the file sizes are not.
 */
export const eventsPhotoNarrowUrl = (photo: EventsPhoto) =>
  eventsPosterUrl(`narrow/${photo.file}`);

/**
 * And the video, which lives in `public/video/` rather than under `img/`.
 * Same `BASE_URL` rule and the same trap it avoids.
 */
export const eventsVideoUrl = (video: EventsVideo) =>
  `${import.meta.env.BASE_URL}video/${video.file}`;

/**
 * The phone's copy of the clip, in `public/video/narrow/`.
 *
 * `img/events/narrow/`'s sibling, same filename, same reason: one 1920x1080
 * source at 8.9 Mbps was 18.9 MB of download and a 1080p decoder for a picture
 * drawn about 390 CSS px wide. This one is 1280x720 at 3.1 Mbps — **6.5 MB** —
 * and it carries **no audio track at all**, which costs nothing because
 * `VideoPlate` is muted by construction (every browser blocks autoplay with
 * sound, so an unmuted clip here would simply never start).
 *
 * **Chosen in JS, not by markup, and that is forced.** The `media` attribute on
 * a `<source>` is only honoured when the parent is a `<picture>`; inside a
 * `<video>` browsers ignore it outright. So `PhotoPlate` can express this
 * declaratively and `VideoPlate` cannot — see the `narrow` read there, and note
 * it is taken ONCE, because swapping a playing `<video>`'s `src` restarts the
 * download.
 */
export const eventsVideoNarrowUrl = (video: EventsVideo) =>
  `${import.meta.env.BASE_URL}video/narrow/${video.file}`;
