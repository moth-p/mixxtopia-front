import { BASE_URL } from '@/base'

/**
 * Section 06's art: a pixel dolphin, cloned down the page.
 *
 * Built from `BASE_URL` rather than a hard-coded leading slash, like every other
 * asset helper here. That mattered absolutely while the site was also served
 * from the `/mixxtopia-front/` subpath on GitHub Pages; that host is retired and
 * `base` is now a hard-coded '/', so it resolves to the same string a leading
 * slash would. It stays because it costs nothing and it is what keeps a subpath
 * host reachable again without touching every asset URL.
 *
 * NOTE THE SPELLING. The file on disk is `dophin.png`, missing the `l`. It is
 * the filename, not a typo in this line: "correct" it here without renaming the
 * file in `public/img/pixel-img/` and every dolphin on the page turns into a
 * broken image.
 */
export const VOYAGE_IMAGE = `${BASE_URL}img/pixel-img/dophin.png`

/**
 * The source PNG's intrinsic size, stamped on the tag so each row reserves its
 * box before the file lands.
 *
 * It is NOT square, and it used to be written as though it were: a single
 * `VOYAGE_IMAGE_SIZE = 640` fed both attributes, left over from the art before
 * it was resized. `dophin.png` on disk is 540x579, so all ten rows declared a
 * 1:1 ratio for a 0.93:1 image and corrected themselves on load — ten small
 * shifts, in the section that is meant to be the calm sign-off.
 *
 * Re-measure the file if it is ever redrawn. The failure is silent: the page
 * looks right once loaded, and only the first paint is wrong.
 */
export const VOYAGE_IMAGE_W = 540
export const VOYAGE_IMAGE_H = 579

/**
 * How many dolphins. Ten, and the count is what the S is drawn from: `swayAt` in
 * `VoyageSection` spreads one full sine period across `VOYAGE_POD - 1` steps, so
 * the first and the last both land dead centre whatever this is set to.
 */
export const VOYAGE_POD = 10
