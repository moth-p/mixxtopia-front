import { expect, test } from '@playwright/test'
import { gotoBooted, scrollTo, settled, subLayer } from './helpers'

// Reduced motion shortens the boot to ~1.5s — see `bootReady` in ./helpers for
// why. These specs are not testing the boot. As of Playwright 1.62
// reducedMotion lives under contextOptions.
test.use({ contextOptions: { reducedMotion: 'reduce' } })

test.describe('the submarine flight', () => {
  test('is positioned in document coordinates, never fixed', async ({ page }) => {
    /*
     * `position: fixed` would make the docked sub swim against the diagram on
     * every scroll. The layer is absolute inside Shell's `relative` box, and it
     * must stay that way at every point along the flight.
     */
    await gotoBooted(page)

    for (const fraction of [0, 0.15, 0.4, 0.75, 1]) {
      await scrollTo(
        page,
        await page.evaluate((f) => document.documentElement.scrollHeight * f, fraction),
      )
      const layer = await subLayer(page)
      expect(layer, 'the flight layer should exist').not.toBeNull()
      expect(layer!.position).toBe('absolute')
    }
  })

  test('moves with the scroll and is written by the loop', async ({ page }) => {
    await gotoBooted(page)

    const atTop = await settled(() => subLayer(page))
    expect(atTop!.transform).not.toBe('')

    await scrollTo(page, 600)
    const moved = await settled(() => subLayer(page))
    expect(moved!.transform).not.toBe(atTop!.transform)
  })

  test('retraces exactly when scrubbed back up', async ({ page }) => {
    /*
     * Legs 1 and 2 are pure functions of scroll - no accumulator anywhere - and
     * that is what makes scrubbing reversible. The first version of this flight
     * accumulated its heading and drifted.
     */
    await gotoBooted(page)

    const samples = [0, 300, 900, 1600]
    const down: string[] = []
    for (const y of samples) {
      await scrollTo(page, y)
      down.push((await settled(() => subLayer(page)))!.transform)
    }

    const up: string[] = []
    for (const y of [...samples].reverse()) {
      await scrollTo(page, y)
      up.unshift((await settled(() => subLayer(page)))!.transform)
    }

    expect(up).toEqual(down)
  })

  test('changes z-index between the hero and the concept dock', async ({ page }) => {
    /*
     * Over everything in the hero, behind the concept copy by the time it
     * lands - switched at a progress where it is over open background between
     * the two sections. That is why ConceptSection's text-bearing children
     * carry `relative z-10` and its diagram deliberately does not.
     */
    await gotoBooted(page)

    await scrollTo(page, 0)
    const hero = await settled(() => subLayer(page))

    const dockY = await page.evaluate(() => {
      const dock = document.getElementById('mixx-diagram-dock')
      return dock ? dock.getBoundingClientRect().top + window.scrollY : -1
    })
    expect(dockY, 'the concept dock marker should exist').toBeGreaterThan(0)

    await scrollTo(page, dockY)
    const docked = await settled(() => subLayer(page))

    expect(Number(hero!.zIndex)).toBeGreaterThan(Number(docked!.zIndex))
  })

  test('keeps a finite, non-degenerate box the whole way down', async ({ page }) => {
    await gotoBooted(page)
    const height = await page.evaluate(() => document.documentElement.scrollHeight)

    for (let i = 0; i <= 10; i += 1) {
      await scrollTo(page, (height * i) / 10)
      const layer = await subLayer(page)
      expect(Number.isFinite(layer!.rect.width)).toBe(true)
      expect(layer!.rect.width).toBeGreaterThan(0)
      expect(layer!.transform).not.toContain('NaN')
    }
  })
})
