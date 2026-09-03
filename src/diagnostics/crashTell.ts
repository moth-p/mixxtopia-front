/*
 * ============================================================================
 * TEMPORARY. Delete this file, its call in `main.tsx`, and the readout in
 * `VoyageSection` once the reloads are confirmed gone.
 * ============================================================================
 *
 * Why it exists.
 *
 * The site was reported to reload itself at random on iPhone Safari, on all
 * three hosts. Nothing in this codebase reloads the page — there is no
 * `location.reload`, no meta refresh, no service worker, no router, no
 * `beforeunload` — so the reload is the browser's, and the likely cause is iOS
 * Safari terminating the WebContent process under memory pressure and quietly
 * re-loading the tab when you next touch it.
 *
 * That is a hypothesis, and this module is what turns it into an observation.
 *
 * How it tells the difference.
 *
 * `sessionStorage` is scoped to the TAB and survives a WebContent kill, so it is
 * still there when the tab comes back. A normal reload, a normal navigation and
 * a normal tab close all run `pagehide` first; a process kill does not run
 * anything at all. So:
 *
 *   a beat still in storage on load  ->  the last view ended without unloading
 *                                        -> it was killed
 *   no beat                          ->  it ended cleanly
 *
 * The one thing that would make a clean exit look like a kill is the back/forward
 * cache: `pagehide` fires with `persisted: true` on the way in, and the page can
 * come back through `pageshow` with no fresh load at all. So the beat is re-armed
 * on `pageshow`, and a `persisted` restore is never read as a crash.
 *
 * It records the scroll position too, because WHERE it died is the useful half —
 * if every kill lands in the EVENTS reel, that says something the fact of the
 * kill does not.
 */

const KEY = 'mixx-alive'

/*
 * A second marker, and it is what makes the three states distinguishable.
 *
 * This one is set on the first load in a tab and NEVER cleared, so "no beat"
 * splits into two very different things: no beat and no marker is the first view
 * this tab has ever had, where there is nothing to report; no beat WITH a marker
 * is a previous view that really did unload cleanly. Without it a first visit
 * reports `clean`, which is not false but is not an observation either — and the
 * whole point of this module is to be able to tell the states apart.
 */
const SEEN_KEY = 'mixx-seen'

/** Cheap enough to run often; a kill can land between any two beats. */
const BEAT_MS = 2000

type Beat = {
  /** `Date.now()` at the last beat. */
  t: number
  /** Where the reader was. */
  y: number
}

/** What the previous view did, as one line for a phone with no inspector. */
export type PrevEnd =
  | { kind: 'clean' }
  | { kind: 'first' }
  | { kind: 'killed'; agoMs: number; scrollY: number }

let prevEnd: PrevEnd = { kind: 'first' }

/** Read once, after `install()`. Never changes for the life of the page. */
export function previousEnd(): PrevEnd {
  return prevEnd
}

/** `reload` / `navigate` / `back_forward`, which separates a kill-restore from
 *  an ordinary refresh. Undefined on a browser without the Level 2 entry. */
export function navigationKind(): string | undefined {
  const [entry] = performance.getEntriesByType(
    'navigation',
  ) as PerformanceNavigationTiming[]
  return entry?.type
}

/*
 * Everything below is wrapped, because Safari throws on `sessionStorage` outright
 * in Lockdown Mode and in some private-browsing configurations. A diagnostic that
 * can itself break the page is worse than no diagnostic.
 */
function read(): Beat | null {
  try {
    const raw = window.sessionStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Beat) : null
  } catch {
    return null
  }
}

function write(): void {
  try {
    const beat: Beat = { t: Date.now(), y: Math.round(window.scrollY) }
    window.sessionStorage.setItem(KEY, JSON.stringify(beat))
  } catch {
    /* ignore */
  }
}

function clear(): void {
  try {
    window.sessionStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
}

export function install(): void {
  const stale = read()
  const seen = (() => {
    try {
      return window.sessionStorage.getItem(SEEN_KEY) !== null
    } catch {
      return false
    }
  })()

  if (stale) {
    prevEnd = {
      kind: 'killed',
      agoMs: Math.max(0, Date.now() - stale.t),
      scrollY: stale.y,
    }
  } else if (seen) {
    prevEnd = { kind: 'clean' }
  }

  try {
    window.sessionStorage.setItem(SEEN_KEY, '1')
  } catch {
    /* ignore */
  }

  // Published for Playwright and for Web Inspector, the way `data-eaten` and
  // `data-voyage-depart` are — an attribute is assertable where a rendered
  // string is not.
  document.documentElement.dataset.prevEnd =
    prevEnd.kind === 'killed'
      ? `killed@${prevEnd.scrollY}`
      : prevEnd.kind

  write()
  window.setInterval(write, BEAT_MS)

  window.addEventListener('pagehide', clear)
  // A bfcache restore comes back here with no new load, so the beat has to be
  // put back or the NEXT load would read a clean exit as a kill.
  window.addEventListener('pageshow', write)
}
