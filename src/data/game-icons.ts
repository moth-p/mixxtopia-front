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
  /** mdi `noodles` */
  noodles: {
    width: 24,
    height: 24,
    body:
      '<path fill="currentColor" d="M22 3L10 4.41V6h12v1H10v5h12c0 1.81-.57 3.46-1.68 4.95s-2.55 2.58-4.32 3.3V22H8v-1.75c-1.76-.72-3.21-1.82-4.32-3.3S2 13.81 2 12h3V4l17-2zM6 4.88V6h1V4.78zM6 7v5h1V7zm3 5V7H8v5zm0-6V4.55l-1 .09V6z"/>',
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
  /** mdi `cooking` */
  candy: {
    width: 24,
    height: 24,
    body:
      '<path fill="currentColor" d="M6.15 13.5c-.46 0-.8-.42-.71-.87q.06-.27.06-.63c0-1-1-2.85-1-3.62c0-.29.03-.59.17-.93A.72.72 0 0 1 5.34 7c.45 0 .8.42.71.86c-.04.18-.05.35-.05.52C6 9.15 7 11 7 12c0 .42-.08.76-.17 1.01c-.1.3-.37.49-.68.49m6.5 0c.31 0 .58-.19.68-.49c.09-.25.17-.59.17-1.01c0-1-1-2.85-1-3.62c0-.17.01-.34.04-.51a.723.723 0 0 0-.7-.87a.73.73 0 0 0-.67.45c-.14.34-.17.63-.17.93c0 .77 1 2.62 1 3.62q0 .36-.06.63c-.09.45.25.87.71.87m-3.25 0c.31 0 .58-.19.68-.49c.09-.25.17-.59.17-1.01c0-1-1-2.85-1-3.62c0-.17.01-.34.04-.51a.723.723 0 0 0-.7-.87c-.3 0-.56.18-.67.45c-.14.34-.17.63-.17.93c0 .77 1 2.63 1 3.62q0 .36-.06.63c-.09.45.25.87.71.87m11.06-7.13a.99.99 0 0 0 1.12-.91c.01-.18.02-.34.02-.46c0-1.65-1.35-3-3-3c-1.54 0-2.81 1.16-2.98 2.65L14.53 15H3.99c-.6 0-1.07.54-.98 1.14C3.54 19.46 6.39 22 9.75 22c3.48 0 6.34-2.73 6.71-6.23L17.61 4.9c.05-.51.47-.9.99-.9c.55 0 1 .45 1 1c0 .07-.01.18-.01.31c-.04.53.34.99.87 1.06" />',
  },

  /* ---- Jiwoo ---- */
  /** mdi `star` */
  star: {
    width: 24,
    height: 24,
    body:
      '<path fill="currentColor" d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.62L12 2L9.19 8.62L2 9.24l5.45 4.73L5.82 21z"/>',
  },
  /** mdi `candy`. */
  heart: {
    width: 24,
    height: 24,
    body:
      '<path fill="currentColor" d="M15.54 8.46c1.96 1.96 1.96 5.12 0 7.08s-5.12 1.96-7.07 0s-1.97-5.12 0-7.08s5.11-1.96 7.07 0m3.93-3.91s-.97.12-2.04.81a5.24 5.24 0 0 0-1.5-2.94a4.03 4.03 0 0 0-1.1 3.92c1.39.36 2.47 1.44 2.83 2.83c1.12.3 2.68.15 3.92-1.1a5.25 5.25 0 0 0-2.9-1.49c.39-.58.7-1.25.79-2.03M4.53 19.45s.97-.12 2.04-.81c.15 1.04.65 2.09 1.5 2.94c1.25-1.24 1.4-2.8 1.1-3.92a3.94 3.94 0 0 1-2.83-2.83c-1.12-.3-2.68-.15-3.92 1.1c.84.84 1.87 1.34 2.9 1.49c-.39.58-.7 1.26-.79 2.03"/>',
  },

  /* ---- Kyujin ---- */
  /** mdi `water` */
  water: {
    width: 24,
    height: 24,
    body:
      '<path fill="currentColor" d="M18.32 8H5.67l-.44-4h13.54M3 2l2 18.23c.13 1 .97 1.77 2 1.77h10c1 0 1.87-.77 2-1.77L21 2z"/>',
  },
  /**
   * mdi `broccoil`.
   */
  vegetable: {
    width: 24,
    height: 24,
    body:
      '<path fill="currentColor" d="M19.865 6.996a5.222 5.222 0 0 1-3.714 9.76a5.2 5.2 0 0 0 2.832.834c.647 0 1.266-.118 1.838-.333a4.532 4.532 0 0 1-8.88.896c-.172-.008-.435.028-.807.165c-.498.182-1.06.494-1.626.874a18.5 18.5 0 0 0-2.458 2l-.707.708L2.1 17.657l.707-.707c.468-.468 1.156-1.66 1.725-2.998c.275-.646.502-1.28.648-1.814c.073-.263.118-.475.144-.636a5.22 5.22 0 0 1 5.822-8.648l.006-.006l.25.17a5.22 5.22 0 0 1 2.257 3.71l.004.028q.032-.33.032-.666a6.7 6.7 0 0 0-1.395-4.1a5.125 5.125 0 0 1 7.566 5.007m-7.792 8.284q.049-.137.107-.271l-.887-.888l-1.415 1.415l-1.414-1.415l1.414-1.414l-.268-.268a4.74 4.74 0 0 1-2.44-.004q-.03.119-.061.233a17 17 0 0 1-.736 2.067c-.42.989-.962 2.05-1.517 2.85l1.514 1.513a20 20 0 0 1 2.026-1.569c.633-.423 1.343-.83 2.05-1.09c.42-.154.899-.277 1.387-.286a4.5 4.5 0 0 1 .24-.873" />',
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
