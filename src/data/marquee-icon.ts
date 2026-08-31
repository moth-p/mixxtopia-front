import type { IconifyIcon } from "@iconify/react/offline"

/**
 * The marquee band's glyph — the Chrome offline dinosaur — as Iconify icon data.
 *
 * GENERATED, not hand-drawn: lifted out of the `@iconify-json/mdi` DEV
 * dependency (^1.2.3) so the path has a provenance and can be regenerated,
 * while the runtime bundle carries only this one. `data/social-icons.ts` is the
 * eldest of these three files and explains the shape at length; only what
 * differs is recorded here.
 *
 * A THIRD set was needed for the same reason there was a second: `@iconify/react`
 * ships no icon data at all — it is the renderer — and neither Simple Icons
 * (brand logos) nor Lucide carries a dinosaur.
 *
 * THE ALTERNATIVE IS THE SAME TRAP. `addCollection(mdi)` would register ~7,500
 * icons to show one, so the body is passed straight to `<Icon icon={...} />`.
 *
 * IT REPLACED AN INLINE SVG, which is the opposite of how this file's siblings
 * came about. The band used to carry Font Awesome's `person-skating` inlined as
 * `components/ui/SkaterIcon.tsx`, from when the project had no icon renderer at
 * all. It has one now, and three icon sites sharing one renderer and one
 * data-file pattern beats two conventions running side by side.
 *
 * **The glyph is DEPRECATED upstream.** Pictogrammers added `google-downasaur`
 * in MDI 4.9.95 (code F1362, aliases `t-rex` / `dinosaur-pixel` /
 * `tyrannosaurus-rex`) and has since marked it for removal. It is still shipped
 * and unflagged in 1.2.3, but a future set may not carry it — which is exactly
 * why the body is copied here rather than imported. The build never reads the
 * dev dependency, so an upstream removal costs nothing until someone tries to
 * REGENERATE this file; if that day comes, the path below is the artefact, not
 * the package.
 *
 * It paints in `currentColor`, so the caller's `text-ink-dim` owns the colour
 * and the grep invariant holds.
 *
 * Material Design Icons is Apache 2.0 (icons under the Pictogrammers Free
 * License).
 *
 * To regenerate, read the body back out of the dev dependency's `icons.json` —
 * same key as the export below. `width`/`height` live at that file's ROOT rather
 * than on each icon, which is why they are restated here.
 */

export const DOWNASAUR_ICON: IconifyIcon = {
  width: 24,
  height: 24,
  body: '<path fill="currentColor" d="M13 2v1h-1v6h-1v1H9v1H8v1H7v1H5v-1H4v-1H3V9H2v6h1v1h1v1h1v1h1v4h2v-1H7v-1h1v-1h1v-1h1v1h1v3h2v-1h-1v-4h1v-1h1v-1h1v-3h1v1h1v-2h-2V9h5V8h-3V7h5V3h-1V2m-7 1h1v1h-1Z"/>',
}
