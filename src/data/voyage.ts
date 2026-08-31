/**
 * Section 06's art: a pixel dolphin, cloned down the page.
 *
 * Built from `BASE_URL` rather than a hard-coded leading slash, like every other
 * asset helper here — production is served from `/mixxtopia-front/`, where a
 * leading slash resolves against the domain root and 404s. A local build looks
 * fine either way, so this only bites once it is live.
 *
 * NOTE THE SPELLING. The file on disk is `dophin.png`, missing the `l`. It is
 * the filename, not a typo in this line: "correct" it here without renaming the
 * file in `public/img/pixel-img/` and every dolphin on the page turns into a
 * broken image.
 */
export const VOYAGE_IMAGE = `${import.meta.env.BASE_URL}img/pixel-img/dophin.png`

/** The source PNG's intrinsic size. Stamped on the tag so it reserves its box before it loads. */
export const VOYAGE_IMAGE_SIZE = 640

/**
 * How many dolphins. Ten, and the count is what the S is drawn from: `swayAt` in
 * `VoyageSection` spreads one full sine period across `VOYAGE_POD - 1` steps, so
 * the first and the last both land dead centre whatever this is set to.
 */
export const VOYAGE_POD = 10
