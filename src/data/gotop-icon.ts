import type { IconifyIcon } from "@iconify/react/offline"

/**
 * The go-to-top chip's chevron, as Iconify icon data.
 *
 * GENERATED, not hand-drawn: lifted out of the `@iconify-json/lucide` DEV
 * dependency (^1.2.128), the same set the theme toggle's sun and moon come from.
 * `data/social-icons.ts` is the file that explains this shape at length and
 * `data/theme-icons.ts` is its sibling; only what differs is recorded here.
 *
 * A FILE OF ITS OWN rather than a third export in `theme-icons.ts`, whose header
 * names itself "the theme toggle's two marks" and would have to be rewritten to
 * hold a chevron that has nothing to do with theming. `data/marquee-icon.ts` is
 * the precedent for a single icon in its own file.
 *
 * THE ALTERNATIVE IS THE SAME TRAP. `addCollection(lucide)` would register ~1600
 * icons to show one, so the body is passed straight to `<Icon icon={...} />`
 * instead — equally supported, and it costs one path.
 *
 * It paints in `currentColor`, which is what keeps the grep invariant intact:
 * the button's `text-ink-label` and `hover:text-brand-light` still own the
 * colour, and no hex reaches a `.tsx`.
 *
 * Lucide is ISC.
 *
 * To regenerate, read the body back out of the dev dependency's `icons.json` —
 * same key as the export below. `width`/`height` live at that file's ROOT rather
 * than on each icon, which is why they are restated here.
 */
export const CHEVRON_UP_ICON: IconifyIcon = {
  width: 24,
  height: 24,
  body: '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m18 15l-6-6l-6 6"/>',
}
