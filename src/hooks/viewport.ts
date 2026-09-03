/*
 * Small viewport reads shared by the hooks below this directory.
 *
 * Not hooks themselves, and deliberately not a new top-level `lib/`: three small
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
  const raw = getComputedStyle(document.documentElement).getPropertyValue(
    "--chrome-h",
  )
  return Number.parseFloat(raw) || CHROME_FALLBACK
}

/** Live read, not a cached one — the OS setting can change mid-session. */
export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

/**
 * Below this width the EVENTS reel is off and `styles/features/events.css` stacks the
 * frames instead: a pinned horizontal filmstrip several viewports tall does not work on a
 * phone. Every mechanism that has to know which arrangement is live reads this one string
 * — `useReel`, which stops driving, and `useLayerFloat`, which only runs there.
 * `styles/features/events.css` holds the one copy that cannot be shared; change it and
 * change this.
 *
 * Note what is NOT in here: `prefers-reduced-motion`. The reel is scroll-linked,
 * so the reader controls every pixel of it and nothing plays on its own.
 * Switching the whole section off for that preference silently gave those users
 * a different page and made a real bug much harder to see. What the preference
 * does switch off is the float, and that is the float's own business.
 */
export const STATIC_REEL_QUERY = "(width < 48rem)"

/**
 * A phone, for the purpose of serving it smaller media.
 *
 * **It DISAGREES with `STATIC_REEL_QUERY` above, and that is the point.** This
 * file exists so a shared string cannot drift; it is not an argument that every
 * width question has the same answer. Three of them now live in this codebase
 * and all three mean different things:
 *
 *   48rem  STATIC_REEL_QUERY   "the reel is stacked rather than pinned"
 *   48rem  PHONE_QUERY         "the GPU is likely memory-constrained"
 *                              (SubmarineCanvas, deliberately not shared)
 *   30rem  NARROW_MEDIA_QUERY  "send this device the small photograph"
 *
 * 30rem rather than 48: that breakpoint reaches to 767px, where a full-bleed
 * frame is 767 CSS px wide and the 800px variant is barely 1x — visibly soft in
 * a narrow desktop window. Every phone in portrait (390, 393, 414, 430) is
 * inside 30rem, and a phone is what this is for.
 *
 * `PhotoPlate` hands it to a `<picture>`; `VideoPlate` has to read it in JS,
 * because `media` on a `<source>` is only honoured inside a `<picture>` and is
 * ignored outright by `<video>`.
 */
export const NARROW_MEDIA_QUERY = "(width <= 30rem)"

/**
 * Where `element` sits in FLOW, which for a pinned sticky element is not what its
 * rect reports.
 *
 * A pinned element's rect stops moving with the scroll, so a target derived from
 * it is a fixed offset from wherever you already are and can never converge. The
 * album section is exactly this: `albums-pin` is `sticky` under `--chrome-h` and
 * the wrapper `HomePage` puts around ALBUMS and EVENTS keeps it pinned for the
 * whole of EVENTS, so its rect top is 108 at every scroll position in between.
 * Both callers were bitten by it. `useScrollToCentre`'s target reduced to
 * `scrollY - 108`, so clicking a card jolted the page 108px and moved the stage
 * not at all; and `useActiveSection`'s jump reduced to zero outright, because a
 * rect top of 108 already satisfies the section's own `scroll-margin-top` — the
 * ALBUMS tab simply did nothing for the whole of EVENTS.
 *
 * `offsetTop` is NOT the answer here, though it is the answer for the reel and
 * the layer float: Chrome shifts a sticky element's `offsetTop` by the sticky
 * offset too, so the whole `offsetParent` chain returns the same moving target.
 * Checked, because this file's callers make the opposite recommendation.
 *
 * Neutralising the stick for one synchronous read is what actually works. Nothing
 * paints between the two writes, so it is invisible; it costs one forced reflow
 * per click, on a click.
 */
export function flowTop(element: HTMLElement): number {
  let sticky: HTMLElement | null = null
  for (
    let node: HTMLElement | null = element;
    node;
    node = node.parentElement
  ) {
    if (getComputedStyle(node).position === "sticky") {
      sticky = node
      break
    }
  }

  // Nothing pinned above it — MEMBERS and sections 01-03 take this path and are
  // untouched.
  if (!sticky) return window.scrollY + element.getBoundingClientRect().top

  const previous = sticky.style.position
  sticky.style.position = "static"
  const top = window.scrollY + element.getBoundingClientRect().top
  sticky.style.position = previous
  return top
}
