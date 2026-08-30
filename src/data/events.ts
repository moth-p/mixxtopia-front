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
 * The copy is LOREM IPSUM placeholder. The photographs are not: every one of
 * them names a real file in `public/img/events/`, and the numbered placeholders
 * the reel was built against are gone. A missing file still renders as a
 * `NO SIGNAL` plate (see `PhotoPlate`) rather than the browser's broken-image
 * glyph — that fallback is the guard against a bad path now, rather than the
 * thing that made the layouts reviewable before there was anything to put in
 * them.
 *
 * Filenames are transcribed EXACTLY as they sit on disk, extension included:
 * GitHub Pages serves from a case-sensitive filesystem, so `slide-2-photo.JPG`
 * written as `.jpg` 404s in production while a local build looks fine.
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
      file: "slide-1-photo.jpg",
      alt: "NMIXX, the opening photograph of the events reel",
      accent: "brand",
    },
    copy: {
      eyebrow: "FRAME 01",
      heading: "World Tour Launch",
      body: "Kickstarting their first world tour, EPISODE 1: ZERO FRONTIER, at the Inspire Arena in Incheon from 2025 to 2026, spanning 16 regions worldwide.",
      label: "MEMORABLE :: TRIPS",
    },
  },
  {
    id: "split",
    kind: "split",
    tone: "page",
    eaten: true,
    /*
     * `.JPG`, and the only file here that is. This is the one the header's
     * case warning is about: written as `.jpg` it 404s on Pages, whose
     * filesystem is case-sensitive, while a local build looks fine either way.
     */
    photo: {
      id: "slide-2",
      file: "slide-2-photo.JPG",
      alt: "NMIXX, the second photograph of the events reel",
      accent: "brand-mid",
    },
    copy: {
      eyebrow: "FRAME 02",
      heading: "Street Carnival Impact",
      body: 'Performed at the massive "Bloco da Pabllo" street carnival in Ibirapuera Park, São Paulo, Brazil, drawing a staggering crowd of nearly two million people.',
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
      file: "slide-3-bg-photo.jpg",
      alt: "A member in a pale dress walking a white set through haze, a bowl of dried flowers in the foreground",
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
        file: "slide-3-photo-1.jpg",
        alt: "Two members in white against a deep blue ground, holding a glass flower between them",
        accent: "brand",
        depth: 0.42,
        x: "8vw",
        y: "14vh",
        w: "20vw",
      },
      {
        id: "slide-3-2",
        file: "slide-3-photo-2.jpg",
        alt: "Two members against blue, one leaning over the other, a broken cake at the edge of the frame",
        accent: "brand-mid",
        depth: 0.24,
        x: "38vw",
        y: "46vh",
        w: "16vw",
      },
      {
        id: "slide-3-3",
        file: "slide-3-photo-3.jpg",
        alt: "A member kneeling on a blue floor beside a dark floral cake, broken glass scattered around her",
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
      body: 'Appointed as the official ambassador for the British Embassy in Seoul\'s campaign, "Girls Can Dream, Girls Can Achieve: Nothing Is Impossible for Dreaming Girls."',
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
      alt: "NMIXX in motion, the events reel's moving frame",
      accent: "brand",
    },
    copy: {
      eyebrow: "FRAME 04",
      heading: "Historic Milestone",
      body: "Made history as the first-ever K-pop group to perform at the Viña del Mar International Song Festival, sweeping both the Golden and Silver Seagull awards voted by the audience.",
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
        file: "slide-5-photo-2.jpg",
        alt: "An overhead detail of the members' shoes and socks on a blue floor",
        accent: "brand-mid",
      },
      {
        id: "slide-5-1",
        file: "slide-5-photo-1.jpg",
        alt: "All six members in black and white uniforms, posing together on a bright cyan backdrop",
        accent: "brand",
      },
    ],
    copy: {
      eyebrow: "FRAME 05",
      heading: "Fifth Anniversary Vision",
      body: "Stepping into their fifth year with growing love, unwavering ambition, and dedicated training, continuously pushing boundaries in music and performance—cute, hilarious, charismatic, and endlessly devoted to Nswer.",
      label: "BRAND-NEW :: STEPS",
    },
  },
];

/**
 * Built from `BASE_URL` rather than a hard-coded leading slash, so the photos
 * still resolve when the site is served from the `/mixxtopia-front/` subpath on
 * GitHub Pages. The same trap `albumCoverUrl` and `MODEL_URL` document — it
 * only shows in production, so a local build looks fine either way.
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
 * And the video, which lives in `public/video/` rather than under `img/`.
 * Same `BASE_URL` rule and the same trap it avoids.
 */
export const eventsVideoUrl = (video: EventsVideo) =>
  `${import.meta.env.BASE_URL}video/${video.file}`;
