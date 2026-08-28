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
