import {
  DOCK_SIZE_RATIO,
  DOCK_VIEWPORT_FRACTION,
  MIN_FLIGHT_SPAN,
  clamp,
  solveDepartLead,
} from '@/flight/path'
import type { FlightAnchors } from '@/flight/path'

/**
 * The DOM contract behind the flight: two marker elements, measured into the
 * document-space geometry `path.ts` runs on.
 *
 * Same shape as `loading/dock.ts` — the ids live next to the function that
 * looks them up, and a missing element degrades rather than throwing.
 */

/** Carried by the empty sizing box in the hero, where the sub starts. */
export const FLIGHT_ORIGIN_ID = 'sub-flight-origin'

/** Carried by the MixxDiagram's ring box, where it lands. */
export const FLIGHT_DOCK_ID = 'mixx-diagram-dock'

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
    }
  }

  const by = dockRect.top + scrollY + dockRect.height / 2

  // Arrival is when the diagram's centre reaches DOCK_VIEWPORT_FRACTION of the
  // way down the viewport, discounting the fixed nav + section bar. Clamped so
  // a short document can never produce a zero or negative span to divide by.
  const chrome = chromeHeight()
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - innerH)
  const raw = by - (chrome + (innerH - chrome) * DOCK_VIEWPORT_FRACTION)
  const endY = clamp(raw, MIN_FLIGHT_SPAN, Math.max(MIN_FLIGHT_SPAN, maxScroll))

  const anchors: FlightAnchors = {
    ax,
    ay,
    bx: dockRect.left + scrollX + dockRect.width / 2,
    by,
    restSize,
    dockSize: dockRect.width * DOCK_SIZE_RATIO,
    hostSize,
    endY,
    // Placeholder: the solver reads every other field, so it has to run second.
    departLead: 0,
    innerW: window.innerWidth,
    innerH,
  }
  anchors.departLead = solveDepartLead(anchors)
  return anchors
}
