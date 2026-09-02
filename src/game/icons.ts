/*
 * Getting an Iconify glyph onto the p5 canvas.
 *
 * An Iconify body is SVG MARKUP and a canvas draws pixels, so something has to
 * rasterise. The route is: substitute the colour, wrap the body in a real
 * `<svg>`, encode it as a `data:` URI, hand that to an `HTMLImageElement`, and
 * `decode()` it. After that it is an ordinary bitmap and `drawImage` takes it.
 *
 * The DOM half of the game needs none of this. The pre-game legend renders the
 * same thirteen icons through `<Icon>`, where `currentColor` resolves from a CSS
 * `color` and the token is followed live. Only the canvas has to be handed a
 * resolved value, and only because a canvas cannot consume a custom property —
 * the same wall `SubmarineCanvas` hits with the `--model-*` lights.
 */

import { GAME_ICONS } from '@/data/game-icons'
import type { Palette, PaletteKey } from '@/game/palette'
import type { ItemKind } from '@/types'

/**
 * What colour each item is drawn in — a palette SLOT, never a value.
 *
 * Per item rather than one ink for the prizes and one for the hazard, because at
 * this size and this speed colour is what separates them: the silhouettes of a
 * cake and a bomb at 30px, falling, are much alike, and their colours are not.
 * The hazard takes `red` and nothing else does, so the one item you must not
 * touch is the one thing on the stage in that colour.
 *
 * Stops REPEAT across the table and that is fine — what has to hold is that one
 * member's two prizes differ from each other and from `red`. Only the two items
 * in a member's own list are ever on screen together, so `cream` covering three
 * prizes across three different members costs nothing.
 */
export const ITEM_COLOUR: Record<ItemKind, PaletteKey> = {
  /* Haewon */
  'iced-coffee': 'brown',
  phone: 'cream',
  /* Lily */
  book: 'cream',
  'music-note': 'blue',
  /* Sullyoon */
  noodles: 'orange',
  bed: 'cream',
  /* BAE */
  cake: 'yellow',
  candy: 'green',
  /* Jiwoo */
  star: 'yellow',
  /*
   * NOT red, and that is the rule rather than a preference. A heart wants to be
   * red; `red` is the hazard's alone, which is how a player tells a bomb from a
   * prize at falling speed, and `catch.test.ts` asserts it. Jiwoo's other prize
   * is `star` in yellow, so her two stay distinct from each other, which is the
   * only separation a single member's stage actually needs.
   */
  heart: 'blue',
  /* Kyujin */
  water: 'blue',
  // Shares `green` with BAE's candy, which is no collision: different members,
  // never the same stage. The rule that has to hold across every stage is `red`,
  // which is the hazard's and nothing else's — and Kyujin's other prize is
  // `water` in blue, so her two stay distinct.
  vegetable: 'green',
  /* The hazard, for every member. The only thing on the stage in red. */
  bomb: 'red',
}

/**
 * How large the glyph is rasterised, in device pixels.
 *
 * Rasterised ONCE at a fixed size and scaled down at draw time, rather than
 * re-rasterised whenever the stage resizes: the stage is measured and moves with
 * the panel, so a size-matched raster would mean thirteen image loads on every
 * `ResizeObserver` callback. 128 is comfortably above the largest an item is
 * ever drawn — `ITEM_SIZE` (0.11) of the widest plausible stage is around 50px,
 * and 2x that for a retina screen — so the downscale is always a downscale.
 */
const RASTER_PX = 128

/** `kind:colour` -> the decoded bitmap. Keyed on both, since the colour is baked in. */
const cache = new Map<string, HTMLImageElement>()

/**
 * Build the `data:` URI for one icon in one colour.
 *
 * Two things here are load-bearing and both fail silently:
 *
 * `encodeURIComponent` — palette values are `#rrggbb`, and a raw `#` inside a
 * `data:` URI starts the FRAGMENT. The document would be truncated at the first
 * colour and the image would simply never load, with no error anywhere.
 *
 * The explicit `width`/`height` — an SVG with only a `viewBox` has no intrinsic
 * size, and an `<img>` pointing at one is undefined behaviour: some engines
 * render it at 0x0, some at 300x150. Setting both makes the raster's size ours
 * rather than the engine's.
 */
function iconUri(kind: ItemKind, colour: string): string {
  const icon = GAME_ICONS[kind]
  // A global regex rather than `replaceAll`, which needs ES2021: `tsconfig`'s
  // target is ES2020 on purpose and `lib` carries ES2022.Intl for one type only.
  const body = icon.body.replace(/currentColor/g, colour)
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${icon.width} ${icon.height}" ` +
    `width="${RASTER_PX}" height="${RASTER_PX}">${body}</svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

/**
 * Rasterise one glyph in one colour, cached.
 *
 * Module-private: `loadIcons` below is its only caller. It was exported for a
 * while, when the lose screen drew a sweat drop that needed mdi `water` in a
 * second ink beside Kyujin's prize — that screen was reversed, and the export
 * went back with it rather than being left for nobody.
 *
 * The cache stays keyed on `kind:colour` even though one kind now only ever asks
 * for one colour. It costs nothing and it is what stops a stale raster being
 * served if `ITEM_COLOUR` is retuned with the dev server up.
 *
 * A rejected decode resolves to `null` rather than throwing: `drawIcon` no-ops
 * for a missing bitmap, so a glyph that fails to rasterise costs its own picture
 * and not the run. Same call `PhotoPlate` makes for a photograph that has not
 * been shot yet.
 */
async function loadIcon(kind: ItemKind, colour: string): Promise<HTMLImageElement | null> {
  const key = `${kind}:${colour}`

  const cached = cache.get(key)
  if (cached) return cached

  const image = new Image(RASTER_PX, RASTER_PX)
  image.src = iconUri(kind, colour)
  try {
    await image.decode()
    cache.set(key, image)
    return image
  } catch {
    return null
  }
}

/**
 * Rasterise every item a member's game can drop, each in its own palette stop.
 *
 * Awaited once before the run starts, so the loop never has to draw an item it
 * has no bitmap for — which would otherwise show as items popping into existence
 * a frame or two after they began falling.
 */
export async function loadIcons(kinds: ItemKind[], palette: Palette): Promise<Map<ItemKind, HTMLImageElement>> {
  const loaded = new Map<ItemKind, HTMLImageElement>()

  await Promise.all(
    kinds.map(async (kind) => {
      const image = await loadIcon(kind, palette[ITEM_COLOUR[kind]])
      if (image) loaded.set(kind, image)
    }),
  )

  return loaded
}

/** The surface `drawIcon` needs. A 2D context satisfies it; so does p5's `drawingContext`. */
export interface Blitter {
  drawImage(image: CanvasImageSource, x: number, y: number, w: number, h: number): void
}

/** Draw one item, its top-left corner at `x, y`, filling a `size` square. */
export function drawIcon(
  ctx: Blitter,
  images: Map<ItemKind, HTMLImageElement>,
  kind: ItemKind,
  x: number,
  y: number,
  size: number,
) {
  const image = images.get(kind)
  if (!image) return
  ctx.drawImage(image, x, y, size, size)
}
