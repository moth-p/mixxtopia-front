import { expect, type Page } from '@playwright/test'

/** True when the current project is the 390x844 phone viewport. */
export function isPhone(projectName: string): boolean {
  return projectName === 'mobile'
}

/**
 * Wait for the boot gate to open.
 *
 * `LoadingProvider` deletes `data-loading` from <html> at the `reveal` phase,
 * which is also what `styles/variants.css`'s `loaded:` variant keys off - so this is the
 * page's own signal that the gate is open, not a guess at its duration.
 *
 * Under `prefers-reduced-motion` the sequence runs on REDUCED_STEP_MS (120)
 * rather than BOOT_STEP_MS (900), so the whole boot is ~1.5s instead of ~7.7s.
 * That is why most specs here emulate it: they are not testing the boot.
 */
export async function bootReady(page: Page, timeout = 40_000): Promise<void> {
  /*
   * `data-loading` is written by LoadingProvider's effect, NOT by an inline
   * script - so between navigation and React's first commit it is simply
   * absent, and waiting only for its absence can resolve before the app has
   * mounted at all. That is a vacuous pass, and it hid a broken measurement
   * here once already.
   *
   * `<main>` losing `inert` is the same phase change from the other side:
   * MainGate seals the page while phase !== 'reveal'. It cannot be true before
   * React has rendered, so it cannot pass early.
   */
  await page.waitForFunction(
    () => {
      const main = document.querySelector('main')
      return !!main && !main.hasAttribute('inert')
    },
    undefined,
    { timeout },
  )
  await expect(page.locator('html')).not.toHaveAttribute('data-loading', /.*/, { timeout: 5_000 })
}

export async function gotoBooted(page: Page): Promise<void> {
  await page.goto('/')
  await bootReady(page)
}

export interface LayerState {
  transform: string
  zIndex: string
  position: string
  rect: { x: number; y: number; width: number; height: number }
}

/**
 * The submarine's flight layer.
 *
 * It carries no id - it is found through the WebGL canvas it wraps. `position`
 * is read back deliberately: the layer must be `absolute` in document
 * coordinates and NEVER `fixed`, which would make the docked sub swim against
 * the diagram on every scroll.
 */
export async function subLayer(page: Page): Promise<LayerState | null> {
  return page.evaluate(() => {
    const canvas = document.querySelector('canvas')
    const layer = canvas?.closest('div[aria-hidden="true"]') as HTMLElement | null
    if (!layer) return null
    const r = layer.getBoundingClientRect()
    return {
      transform: layer.style.transform,
      zIndex: layer.style.zIndex,
      position: getComputedStyle(layer).position,
      rect: { x: r.x, y: r.y, width: r.width, height: r.height },
    }
  })
}

/** The reel's strip position, in slide units. Null above the phone breakpoint's fallback. */
export async function reelOffset(page: Page): Promise<number | null> {
  return page.evaluate(() => {
    const rail = document.querySelector('.events-rail') as HTMLElement | null
    if (!rail) return null
    const raw = rail.style.getPropertyValue('--reel-offset')
    return raw === '' ? null : Number.parseFloat(raw)
  })
}

/** Scroll to an absolute offset and let the rAF loop settle on it. */
export async function scrollTo(page: Page, y: number): Promise<void> {
  await page.evaluate((to) => window.scrollTo(0, to), y)
  // Two frames: one for the scroll listener's play(), one for the loop's write.
  await page.evaluate(
    () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
  )
}

/**
 * Scroll, then wait until a value stops changing.
 *
 * Several mechanisms here are damped followers that CONVERGE - the layer
 * plates' `--slide-d-float`, `useCopyRise` - so the settled value is the
 * meaningful one. Polling for stability beats guessing a duration.
 */
export async function settled<T>(read: () => Promise<T>, tries = 40): Promise<T> {
  let last = await read()
  for (let i = 0; i < tries; i += 1) {
    await new Promise((r) => setTimeout(r, 50))
    const next = await read()
    if (JSON.stringify(next) === JSON.stringify(last)) return next
    last = next
  }
  return last
}

/** Document-space top of a section, unaffected by a sticky ancestor's rect. */
export async function sectionTop(page: Page, id: string): Promise<number> {
  return page.evaluate((sectionId) => {
    const el = document.getElementById(sectionId)
    if (!el) return -1
    return el.getBoundingClientRect().top + window.scrollY
  }, id)
}

export async function pageMetrics(page: Page): Promise<{ height: number; scrollY: number }> {
  return page.evaluate(() => ({
    height: document.documentElement.scrollHeight,
    scrollY: window.scrollY,
  }))
}
