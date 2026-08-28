/**
 * The DOM contract behind the boot's second beat: the loading screen's SYS.LOG
 * panel flies onto the hero's copy of the same panel, then hands over.
 *
 * The hero panel is already laid out — `AnimationSection` renders in full from
 * the first frame, because the submarine can only download from inside a
 * mounted canvas — so its box can simply be measured. Both panels sit in a
 * `max-w-2xl` column inside a full-width `px-6` container, which is what makes
 * the horizontal delta zero and the whole move vertical.
 */

/** Carried by the hero's panel; looked up the way `flight/anchors.ts` looks up its markers. */
export const DOCK_TARGET_ID = 'sys-log-dock'

/** Travel time. Must match the `duration-*` utility on the travelling panel. */
export const DOCK_MS = 800

export interface DockOffset {
  x: number
  y: number
}

/**
 * Delta from `from`'s current box to the hero panel's.
 *
 * `null` when there is nothing to dock onto — the reveal must never depend on
 * this succeeding, so callers fall back to fading in place.
 */
export function measureDock(from: HTMLElement): DockOffset | null {
  const target = document.getElementById(DOCK_TARGET_ID)
  if (!target) return null

  const origin = from.getBoundingClientRect()
  const destination = target.getBoundingClientRect()

  return {
    x: destination.left - origin.left,
    y: destination.top - origin.top,
  }
}
