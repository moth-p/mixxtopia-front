import {
  DOCK_SIZE_RATIO,
  DOCK_VIEWPORT_FRACTION,
  MIN_FLIGHT_SPAN,
  VOYAGE_SPAN_FRACTION,
  clamp,
  solveDepartLead,
} from '@/flight/path'
import type { FlightAnchors } from '@/flight/path'

/**
 * The DOM contract behind the flight: three marker elements, measured into the
 * document-space geometry `path.ts` runs on.
 *
 * Same shape as `loading/dock.ts` — the ids live next to the function that
 * looks them up, and a missing element degrades rather than throwing.
 */

/** Carried by the empty sizing box in the hero, where the sub starts. */
export const FLIGHT_ORIGIN_ID = 'sub-flight-origin'

/** Carried by the MixxDiagram's ring box, where it lands. */
export const FLIGHT_DOCK_ID = 'mixx-diagram-dock'

/**
 * Carried by BON VOYAGE's landing pad, where it berths at the end of the page.
 *
 * The third marker, and the one the sub does not fly to from the second — leg 2
 * starts off the left edge of the screen instead. See `VOYAGE_ENTRY_CLEAR`.
 */
export const FLIGHT_VOYAGE_DOCK_ID = 'voyage-dock'

/** Only used if the token is somehow unreadable; keep in step with --chrome-h. */
const CHROME_FALLBACK = 108

function chromeHeight(): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--chrome-h')
  const parsed = Number.parseFloat(raw)
  return Number.isFinite(parsed) ? parsed : CHROME_FALLBACK
}

/**
 * Measures both anchors.
 *
 * `null` only when the origin is missing — there is then no box to size the
 * canvas from and nothing sane to do. A missing *dock* is survivable: `endY`
 * goes to infinity, so progress pins at 0 and the sub simply parks in the hero.
 *
 * `hostSize` is the canvas's fixed pixel size, and it is the largest the sub
 * ever draws — its parked size, since the flight only shrinks from there. The
 * canvas is therefore only ever scaled DOWN, which stays sharp, and the box
 * never changes size mid-flight, so the WebGL drawing buffer is never
 * reallocated per frame.
 */
/**
 * The scroll offset at which a document-space centre `y` sits
 * `DOCK_VIEWPORT_FRACTION` of the way down the chrome-adjusted viewport.
 *
 * Shared by both docks, so the sub arrives framed the same way at each. Clamped
 * so a short document can never produce a zero or negative span to divide by.
 *
 * The clamp is not free, but its cost is subtler than it looks: a marker near
 * the end of the page still gets a complete arrival, because progress reaches 1
 * at `maxScroll` either way. What it loses is the FRAMING — the marker ends up
 * lower in the viewport than DOCK_VIEWPORT_FRACTION asks for, by exactly the
 * amount that was clamped away. `--voyage-tail` in `styles/features/voyage.css`
 * is what buys the BON VOYAGE pad enough page to be framed as intended, and it
 * carries the measurements.
 */
function arrivalScroll(y: number, innerH: number): number {
  const chrome = chromeHeight()
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - innerH)
  const raw = y - (chrome + (innerH - chrome) * DOCK_VIEWPORT_FRACTION)
  return clamp(raw, MIN_FLIGHT_SPAN, Math.max(MIN_FLIGHT_SPAN, maxScroll))
}

export function measureFlight(): FlightAnchors | null {
  const origin = document.getElementById(FLIGHT_ORIGIN_ID)
  if (!origin) return null

  const originRect = origin.getBoundingClientRect()
  if (originRect.width <= 0) return null

  const scrollX = window.scrollX
  const scrollY = window.scrollY
  const innerH = window.innerHeight

  const restSize = originRect.width
  const hostSize = restSize
  const ax = originRect.left + scrollX + originRect.width / 2
  const ay = originRect.top + scrollY + originRect.height / 2

  // The BON VOYAGE pad. Missing is survivable in the same way the concept dock
  // is: the span goes infinite, `voyageProgress` pins at 0, and the sub simply
  // never leaves CONCEPT. Measured before the early return below, so a page with
  // a pad but no concept dock still degrades rather than throwing.
  const pad = document.getElementById(FLIGHT_VOYAGE_DOCK_ID)
  const padRect = pad?.getBoundingClientRect()
  const hasPad = !!padRect && padRect.width > 0

  const cx = hasPad ? padRect.left + scrollX + padRect.width / 2 : ax
  const cy = hasPad ? padRect.top + scrollY + padRect.height / 2 : ay
  const voyageSize = hasPad ? padRect.width * DOCK_SIZE_RATIO : restSize
  const voyageEndY = hasPad ? arrivalScroll(cy, innerH) : Number.POSITIVE_INFINITY
  const voyageStartY = voyageEndY - innerH * VOYAGE_SPAN_FRACTION

  const voyage = { cx, cy, voyageSize, voyageStartY, voyageEndY }

  const dock = document.getElementById(FLIGHT_DOCK_ID)
  const dockRect = dock?.getBoundingClientRect()

  if (!dockRect || dockRect.width <= 0) {
    return {
      ax,
      ay,
      bx: ax,
      by: ay,
      restSize,
      dockSize: restSize,
      hostSize,
      endY: Number.POSITIVE_INFINITY,
      departLead: 0,
      innerW: window.innerWidth,
      innerH,
      ...voyage,
    }
  }

  const by = dockRect.top + scrollY + dockRect.height / 2

  const anchors: FlightAnchors = {
    ax,
    ay,
    bx: dockRect.left + scrollX + dockRect.width / 2,
    by,
    restSize,
    dockSize: dockRect.width * DOCK_SIZE_RATIO,
    hostSize,
    // Arrival is when the diagram's centre reaches DOCK_VIEWPORT_FRACTION of the
    // way down the viewport, discounting the fixed nav + section bar.
    endY: arrivalScroll(by, innerH),
    // Placeholder: the solver reads every other field, so it has to run second.
    departLead: 0,
    innerW: window.innerWidth,
    innerH,
    ...voyage,
  }
  anchors.departLead = solveDepartLead(anchors)
  return anchors
}
