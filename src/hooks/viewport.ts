/*
 * Small viewport reads shared by the hooks below this directory.
 *
 * Not hooks themselves, and deliberately not a new top-level `lib/`: two
 * functions do not earn a directory, and nothing outside `hooks/` needs them.
 */

/** Only used if the token is somehow unreadable; keep in step with --chrome-h. */
const CHROME_FALLBACK = 108

/**
 * The height of the fixed chrome — nav plus section bar.
 *
 * Read from `--chrome-h` rather than hard-coded: this number has already
 * drifted once. It never changes at runtime (the section bar hides by
 * translating, not by collapsing), so a call per use is enough.
 */
export function chromeHeight(): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--chrome-h')
  return Number.parseFloat(raw) || CHROME_FALLBACK
}

/** Live read, not a cached one — the OS setting can change mid-session. */
export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Below this width the GALLERY reel is off and `index.css` stacks the frames
 * instead: a pinned horizontal filmstrip several viewports tall does not work on
 * a phone. Every mechanism that has to know which arrangement is live reads this
 * one string — `useReel`, which stops driving, and `useLayerFloat`, which only
 * runs there. `index.css` holds the one copy that cannot be shared; change it
 * and change this.
 *
 * Note what is NOT in here: `prefers-reduced-motion`. The reel is scroll-linked,
 * so the reader controls every pixel of it and nothing plays on its own.
 * Switching the whole section off for that preference silently gave those users
 * a different page and made a real bug much harder to see. What the preference
 * does switch off is the float, and that is the float's own business.
 */
export const STATIC_REEL_QUERY = '(width < 48rem)'
