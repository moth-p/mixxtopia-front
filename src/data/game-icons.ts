import type { IconifyIcon } from "@iconify/react/offline"
import type { ItemKind } from '@/types'

/**
 * The catch-game's thirteen items, as Iconify icon data.
 *
 * GENERATED, not hand-drawn: lifted out of the `@iconify-json/mdi` DEV
 * dependency so the paths have a provenance and can be regenerated, while the
 * runtime bundle carries only these thirteen. `data/social-icons.ts` is the
 * eldest sibling of this file and explains the shape at length; the same
 * reasoning applies here unchanged, so only what differs is recorded below.
 *
 * THE ALTERNATIVE IS THE SAME TRAP the other three name. `addCollection(mdi)`
 * would register **7,638** icons to draw thirteen, so the bodies are passed
 * straight to `<Icon icon={...} />` instead — equally supported, and it costs
 * thirteen paths. mdi is the third dev icon set and no new dependency of any
 * kind: `@iconify/react` is already a runtime dep and mdi already a dev one,
 * for the marquee band's dinosaur.
 *
 * **These have TWO renderers, which is what is new here.** Every body paints in
 * `currentColor`, and each side resolves it its own way:
 *
 * - the pre-game CATCH / AVOID legend renders them through `<Icon>` in the DOM,
 *   where `currentColor` picks up a CSS `color` set to `var(--game-*)` — so the
 *   chips follow the token live and read nothing out of JS at all;
 * - the falling items are rasterised onto the p5 canvas by `game/icons.ts`,
 *   which substitutes the token's RESOLVED value, because a canvas cannot
 *   consume a custom property.
 *
 * Neither route spells a colour here, so the grep invariant holds. Which glyph
 * belongs to which member is `data/members.ts`' business, not this file's; the
 * groupings below are a reading aid and nothing reads them.
 */
export const GAME_ICONS: Record<ItemKind, IconifyIcon> = {

  /* ---- Haewon ---- */
  /** mdi `cup` */
  'iced-coffee': {
    width: 24,
    height: 24,
    body:
      '<path fill="currentColor" d="M18.32 8H5.67l-.44-4h13.54M3 2l2 18.23c.13 1 .97 1.77 2 1.77h10c1 0 1.87-.77 2-1.77L21 2z"/>',
  },
  /** mdi `cellphone` */
  phone: {
    width: 24,
    height: 24,
    body:
      '<path fill="currentColor" d="M17 19H7V5h10m0-4H7c-1.11 0-2 .89-2 2v18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V3a2 2 0 0 0-2-2"/>',
  },

  /* ---- Lily ---- */
  /** mdi `book-open-page-variant` */
  book: {
    width: 24,
    height: 24,
    body:
      '<path fill="currentColor" d="m19 2l-5 4.5v11l5-4.5zM6.5 5C4.55 5 2.45 5.4 1 6.5v14.66c0 .25.25.5.5.5c.1 0 .15-.07.25-.07c1.35-.65 3.3-1.09 4.75-1.09c1.95 0 4.05.4 5.5 1.5c1.35-.85 3.8-1.5 5.5-1.5c1.65 0 3.35.31 4.75 1.06c.1.05.15.03.25.03c.25 0 .5-.25.5-.5V6.5c-.6-.45-1.25-.75-2-1V19c-1.1-.35-2.3-.5-3.5-.5c-1.7 0-4.15.65-5.5 1.5V6.5C10.55 5.4 8.45 5 6.5 5"/>',
  },
  /** mdi `music-note` */
  'music-note': {
    width: 24,
    height: 24,
    body:
      '<path fill="currentColor" d="M12 3v10.55c-.59-.34-1.27-.55-2-.55c-2.21 0-4 1.79-4 4s1.79 4 4 4s4-1.79 4-4V7h4V3z"/>',
  },

  /* ---- Sullyoon ---- */
  /**
   * mdi `pizza`, ROTATED. Was `noodles`; the slot was renamed with it.
   *
   * The slice ships pointing straight down — its tip is the path's `(12, 22)` —
   * and it is turned to point bottom-left instead. SVG's positive rotation is
   * clockwise on screen, so `rotate(45 12 12)` takes a tip at 6 o'clock to 7:30.
   *
   * **It needs no scaling, and that is measured rather than lucky.** Rotating
   * the four extreme points about the centre puts the furthest of them 10.61
   * from it, against the 12 a 24x24 viewBox allows. The bounding box's CORNERS
   * would reach 13.45 and overflow — but the shape is a triangle with a domed
   * crust and has no ink out there, so a `scale()` added to "fix" the overflow
   * would only shrink the pizza below its neighbours for nothing.
   *
   * **The `translate` is the other half, and without it the pizza rides high.**
   * A shape whose bounding box is centred before a rotation is NOT centred
   * after one, and this one came out 1.7 units up and to the right — enough to
   * read as sitting oddly in its cell beside the star and the heart. The figure
   * is measured, not derived: the glyph was rasterised and its ink bounds
   * compared against `star`, `heart`, `cup` and `bed` rendered the same way,
   * which cluster tightly and are what "centred" actually means here. The
   * transform list applies right to left, so the rotation happens first and the
   * nudge is applied to its result.
   *
   * **The transform is baked into the BODY, not applied at draw time**, and that
   * is the load-bearing part. These glyphs have two renderers — `<Icon>` in the
   * DOM for the pre-game legend, and a rasterised `data:` URI for the falling
   * item — so a rotation applied in either one alone would leave the legend
   * promising a pizza at an angle the stage never delivers. In the body, both
   * get it for free and cannot disagree.
   */
  pizza: {
    width: 24,
    height: 24,
    body:
      '<g transform="translate(-1.7 1.7) rotate(45 12 12)"><path fill="currentColor" d="M12 15a2 2 0 0 1-2-2a2 2 0 0 1 2-2a2 2 0 0 1 2 2a2 2 0 0 1-2 2M7 7c0-1.11.89-2 2-2a2 2 0 0 1 2 2a2 2 0 0 1-2 2a2 2 0 0 1-2-2m5-5C8.43 2 5.23 3.54 3 6l9 16l9-16c-2.22-2.46-5.43-4-9-4"/></g>',
  },
  /** mdi `bed` */
  bed: {
    width: 24,
    height: 24,
    body:
      '<path fill="currentColor" d="M19 7h-8v7H3V5H1v15h2v-3h18v3h2v-9a4 4 0 0 0-4-4M7 13a3 3 0 0 0 3-3a3 3 0 0 0-3-3a3 3 0 0 0-3 3a3 3 0 0 0 3 3"/>',
  },

  /* ---- BAE ---- */
  /** mdi `cake-variant` */
  cake: {
    width: 24,
    height: 24,
    body:
      '<path fill="currentColor" d="M12 6a2 2 0 0 0 2-2c0-.38-.1-.73-.29-1.03L12 0l-1.71 2.97c-.19.3-.29.65-.29 1.03a2 2 0 0 0 2 2m4.6 10l-1.07-1.08L14.45 16c-1.3 1.29-3.58 1.3-4.89 0L8.5 14.92L7.4 16a3.47 3.47 0 0 1-4.4.39V21a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-4.61a3.47 3.47 0 0 1-4.4-.39M18 9h-5V7h-2v2H6a3 3 0 0 0-3 3v1.54c0 1.08.88 1.96 1.96 1.96c.54 0 1.04-.2 1.38-.57L8.5 12.8l2.11 2.13c.74.74 2.03.74 2.77 0l2.12-2.13l2.15 2.13c.35.37.85.57 1.38.57c1.08 0 1.97-.88 1.97-1.96V12a3 3 0 0 0-3-3"/>',
  },
  /** mdi `candy` */
  candy: {
    width: 24,
    height: 24,
    body:
      '<path fill="currentColor" d="M15.54 8.46c1.96 1.96 1.96 5.12 0 7.08s-5.12 1.96-7.07 0s-1.97-5.12 0-7.08s5.11-1.96 7.07 0m3.93-3.91s-.97.12-2.04.81a5.24 5.24 0 0 0-1.5-2.94a4.03 4.03 0 0 0-1.1 3.92c1.39.36 2.47 1.44 2.83 2.83c1.12.3 2.68.15 3.92-1.1a5.25 5.25 0 0 0-2.9-1.49c.39-.58.7-1.25.79-2.03M4.53 19.45s.97-.12 2.04-.81c.15 1.04.65 2.09 1.5 2.94c1.25-1.24 1.4-2.8 1.1-3.92a3.94 3.94 0 0 1-2.83-2.83c-1.12-.3-2.68-.15-3.92 1.1c.84.84 1.87 1.34 2.9 1.49c-.39.58-.7 1.26-.79 2.03"/>',
  },

  /* ---- Jiwoo ---- */
  /** mdi `star` */
  star: {
    width: 24,
    height: 24,
    body:
      '<path fill="currentColor" d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.62L12 2L9.19 8.62L2 9.24l5.45 4.73L5.82 21z"/>',
  },
  /** mdi `heart`. Was `sticker-emoji`; the slot was renamed with it. */
  heart: {
    width: 24,
    height: 24,
    body:
      '<path fill="currentColor" d="m12 21.35l-1.45-1.32C5.4 15.36 2 12.27 2 8.5C2 5.41 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.08C13.09 3.81 14.76 3 16.5 3C19.58 3 22 5.41 22 8.5c0 3.77-3.4 6.86-8.55 11.53z"/>',
  },

  /* ---- Kyujin ---- */
  /** mdi `water` */
  water: {
    width: 24,
    height: 24,
    body:
      '<path fill="currentColor" d="M12 20a6 6 0 0 1-6-6c0-4 6-10.75 6-10.75S18 10 18 14a6 6 0 0 1-6 6"/>',
  },
  /**
   * mdi `sprout`.
   *
   * Was `carrot`, which is a root vegetable where a green leafy one was
   * wanted. lucide's `leafy-green` is literally a bok choy and was the
   * obvious swap, but it is STROKE-based (`fill="none" stroke-width="2"`)
   * where every glyph in this file is a solid fill — one outline among
   * thirteen solids reads as the faint one at falling size, and
   * colour-plus-solidity is how a player tells a prize from a hazard at
   * speed. A solid seedling in green does the job inside the one set.
   */
  vegetable: {
    width: 24,
    height: 24,
    body:
      '<path fill="currentColor" d="M2 22v-2s5-2 10-2s10 2 10 2v2zm9.3-12.9c-1.2-3.9-7.3-3-7.3-3s.2 7.8 5.9 6.6C9.5 9.8 8 9 8 9c2.8 0 3 3.4 3 3.4V17h2v-4.2s0-3.9 3-4.9c0 0-2 3-2 5c7 .7 7-8.9 7-8.9s-8.9-1-9.7 5.1"/>',
  },

  /* ---- every member — see data/members.ts ---- */
  /** mdi `bomb` */
  bomb: {
    width: 24,
    height: 24,
    body:
      '<path fill="currentColor" d="M11.25 6a3.25 3.25 0 0 1 3.25-3.25A3.25 3.25 0 0 1 17.75 6c0 .42.33.75.75.75s.75-.33.75-.75v-.75h1.5V6a2.25 2.25 0 0 1-2.25 2.25A2.25 2.25 0 0 1 16.25 6a1.75 1.75 0 0 0-1.75-1.75A1.75 1.75 0 0 0 12.75 6H14v1.29c2.89.86 5 3.54 5 6.71a7 7 0 0 1-7 7a7 7 0 0 1-7-7c0-3.17 2.11-5.85 5-6.71V6zM22 6h2v1h-2zm-3-2V2h1v2zm1.91.38l1.42-1.42l.71.71l-1.42 1.42z"/>',
  },
}
