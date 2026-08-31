import type { IconifyIcon } from "@iconify/react/offline"

/**
 * The theme toggle's two marks, as Iconify icon data.
 *
 * GENERATED, not hand-drawn: lifted out of the `@iconify-json/lucide` DEV
 * dependency (^1.2.128) so the paths have a provenance and can be regenerated,
 * while the runtime bundle carries only these two. `data/social-icons.ts` is the
 * sibling of this file and explains the shape at length; the same reasoning
 * applies here unchanged, so only what differs is recorded below.
 *
 * A SECOND set was needed because Simple Icons — where the four social marks
 * come from — is brand logos only. It has no sun and no moon. `@iconify/react`
 * itself ships no icon data at all; it is the renderer.
 *
 * THE ALTERNATIVE IS THE SAME TRAP. `addCollection(lucide)` would register
 * ~1600 icons to show two, so the bodies are passed straight to
 * `<Icon icon={...} />` instead — equally supported, and it costs two paths.
 *
 * Both bodies paint in `currentColor`, which is what keeps the grep invariant
 * intact: the button's `text-ink-label` and `hover:text-brand-light` still own
 * the colour, and no hex reaches a `.tsx`.
 *
 * Lucide is ISC.
 *
 * To regenerate, read the two bodies back out of the dev dependency's
 * `icons.json` — same two keys as the exports below. `width`/`height` live at
 * that file's ROOT rather than on each icon, which is why they are restated
 * here.
 */

export const SUN_ICON: IconifyIcon = {
  width: 24,
  height: 24,
  body: '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></g>',
}

export const MOON_ICON: IconifyIcon = {
  width: 24,
  height: 24,
  body: '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>',
}
