/*
 * Reading the game's colours out of CSS.
 *
 * This is the site's SECOND documented exception to "never put a colour value in
 * a `.tsx` file", and it is the same exception `components/three/SubmarineCanvas.tsx`
 * already carries for the `--model-*` lights: a canvas cannot consume a CSS
 * custom property, so the values have to cross into JS somewhere. What keeps the
 * rule intact is WHERE they live — every hex below is declared in
 * `styles/tokens/game.css` and nothing here spells one, so
 * `npm run lint:tokens` still passes and the palette is still editable in one
 * place.
 *
 * Read ONCE per game rather than per frame. `getComputedStyle` forces style
 * resolution, and doing that sixty times a second for fifteen values that cannot
 * change is a needless cost — none of these tokens has a dark twin (see that
 * file's header), so a theme switch cannot invalidate the read. That is exactly
 * why `SubmarineCanvas` must re-read on a theme change and this must not.
 */

/**
 * The names read out of `styles/tokens/game.css`, minus the `--game-` prefix.
 *
 * **This list and that file must agree, and `npm run lint:palette` is what makes
 * sure they do.** Nothing type-checks a string here against a CSS custom
 * property, so a name with no declaration behind it resolves to `MISSING` — and
 * `MISSING` is `transparent`, which means the failure is invisible ink rather
 * than an error.
 *
 * That is not hypothetical. Four stops were removed from the CSS while this list
 * still named them, and because three of the four are read only by the win
 * screen's fireworks and by the catcher's sprite-failure fallback, nothing about
 * the game looked wrong until somebody won and half the bursts painted nothing.
 * Add a name here and declare it there in the same edit.
 */
const TOKENS = [
  'stage',
  'stage-grid',
  'floor',
  'ink',
  'ink-dim',
  'veil',
  'red',
  'orange',
  'yellow',
  'green',
  'blue',
  'blue-pale',
  'pink',
  'brown',
  'cream',
  'white',
] as const

export type PaletteKey = (typeof TOKENS)[number]

/** Every colour the game draws with, as CSS colour strings p5 can take directly. */
export type Palette = Record<PaletteKey, string>

/**
 * Only reached if a token is somehow unreadable — a stylesheet that has not
 * landed, or a test environment with no CSS at all. Transparent rather than a
 * guessed colour: a sprite that fails to paint is a visible bug someone will
 * report, where a sprite painted in a plausible fallback grey is one nobody
 * notices until the palette is edited and half of it does not move.
 */
const MISSING = 'transparent'

export function readPalette(): Palette {
  const style = getComputedStyle(document.documentElement)
  const palette = {} as Palette
  for (const name of TOKENS) {
    palette[name] = style.getPropertyValue(`--game-${name}`).trim() || MISSING
  }
  return palette
}
