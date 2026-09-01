import { expect, test } from '@playwright/test'
import { gotoBooted, pageMetrics, scrollTo, sectionTop, settled } from './helpers'

// Reduced motion shortens the boot to ~1.5s — see `bootReady` in ./helpers for
// why. These specs are not testing the boot. As of Playwright 1.62
// reducedMotion lives under contextOptions.
test.use({ contextOptions: { reducedMotion: 'reduce' } })

/** The dock's departure button. */
function goButton(page: import('@playwright/test').Page) {
  return page.getByRole('button', { name: 'GO', exact: true })
}

/** Put section 06's dock on screen and wait for the bay to be interactive. */
async function atTheDock(page: import('@playwright/test').Page) {
  await gotoBooted(page)
  await scrollTo(page, await page.evaluate(() => document.documentElement.scrollHeight))
  await expect(goButton(page)).toBeVisible({ timeout: 15_000 })
}

/**
 * Wait for the bay to reach `gone`.
 *
 * `leaving` is a phase rather than a boolean because an exit animation needs its
 * element still in the tree while it plays - so GO is still MOUNTED, and merely
 * fading, until `animationend` (or the LEAVE_BACKSTOP_MS timer) promotes the
 * phase. Playwright counts an opacity-0 element as visible, so this is genuinely
 * waiting on that promotion, and it is the one boundary in this spec that hangs
 * off a timer. It gets the same generous budget as the others rather than the
 * 5s default.
 */
async function bayEmpty(page: import('@playwright/test').Page) {
  await expect(goButton(page)).toBeHidden({ timeout: 15_000 })
}

test.describe('BON VOYAGE — the departure', () => {
  test('GO raises data-voyage-depart on <html>', async ({ page }) => {
    /*
     * The departure is latched from a DOM attribute rather than from React,
     * because SubmarineCanvas owns a WebGL context and must never re-render. A
     * MutationObserver watches for this.
     */
    await atTheDock(page)

    await expect(page.locator('html')).not.toHaveAttribute('data-voyage-depart', /.*/)
    await goButton(page).click()
    await expect(page.locator('html')).toHaveAttribute('data-voyage-depart', /.*/)
  })

  test('does not move the page across the dock-to-marks swap', async ({ page }) => {
    /*
     * The load-bearing one. The marks are far shorter than the dock and the
     * reader is at the very bottom of the page when they press GO - so without
     * `--voyage-bay-h` reserving the height, the document shortens under them,
     * the browser scrolls to compensate, and the page lurches away from the
     * click. The symptom of getting the reservation wrong is a SMALL scroll
     * jump, not anything obviously broken, which is exactly why it needs a test.
     */
    await atTheDock(page)
    const before = await pageMetrics(page)

    await goButton(page).click()

    // Wait out the leave animation and the mount of the rail that replaces it.
    await bayEmpty(page)
    const after = await settled(() => pageMetrics(page))

    expect(after.height).toBe(before.height)
    expect(after.scrollY).toBe(before.scrollY)
  })

  test('replaces the dock with the wordmark and four marks', async ({ page }) => {
    /*
     * `leaving` is a phase rather than a boolean because an exit animation needs
     * its element still in the tree while it plays: docked -> leaving -> gone,
     * with `animationend` promoting the phase, so the marks' stagger measures
     * from an empty bay rather than from the click.
     */
    await atTheDock(page)
    await goButton(page).click()

    const rail = page.locator('#voyage a[href^="http"]')
    await expect(rail).toHaveCount(4)
    for (const link of await rail.all()) {
      await expect(link).toHaveAttribute('href', /^https?:\/\//)
    }
  })

  test('re-arms once the whole section leaves the viewport, and replays', async ({ page }) => {
    /*
     * What re-arms it is the SECTION leaving the viewport, not the bay. Watching
     * the bay alone would be more responsive and is wrong: the swap has to
     * happen where it cannot be seen, or the marks flick back to a dock in view
     * and the button reappears under the cursor a moment after it was used.
     */
    await atTheDock(page)
    await goButton(page).click()
    await bayEmpty(page)

    /*
     * Well above section 06, so the whole of it is off screen. The re-arm then
     * waits on an IntersectionObserver AND, mid-`leaving`, on the
     * LEAVE_BACKSTOP_MS timer - two things that legitimately lag on a loaded
     * runner, so these get a longer timeout than the 5s default rather than a
     * retry to hide the race.
     */
    await scrollTo(page, Math.max(0, (await sectionTop(page, 'voyage')) - 3000))
    await expect(page.locator('html')).not.toHaveAttribute('data-voyage-depart', /.*/, {
      timeout: 15_000,
    })

    // Coming back finds the dock, and GO works a second time.
    await scrollTo(page, await page.evaluate(() => document.documentElement.scrollHeight))
    await expect(goButton(page)).toBeVisible({
      timeout: 15_000,
    })
    await goButton(page).click()
    await expect(page.locator('html')).toHaveAttribute('data-voyage-depart', /.*/, {
      timeout: 15_000,
    })
  })

  test('berths the submarine on the pad before GO is pressed', async ({ page }) => {
    await atTheDock(page)
    const pad = await page.evaluate(() => {
      const el = document.getElementById('voyage-dock')
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { cx: r.x + r.width / 2, cy: r.y + r.height / 2, w: r.width }
    })
    expect(pad, 'the voyage dock marker should exist').not.toBeNull()
    // On screen and a real box - the arrival aims the pad at DOCK_VIEWPORT_FRACTION.
    expect(pad!.w).toBeGreaterThan(0)
    expect(pad!.cy).toBeGreaterThan(0)
    expect(pad!.cy).toBeLessThan(page.viewportSize()!.height)
  })
})

test.describe('BON VOYAGE — the pod', () => {
  test('is decorative and announced by its heading, not by ten dolphins', async ({ page }) => {
    // The list is aria-hidden and every alt is empty; the header's <h2> is what
    // names the section for assistive tech.
    await gotoBooted(page)
    await scrollTo(page, await sectionTop(page, 'voyage'))

    const announced = await page.evaluate(() => {
      const section = document.getElementById('voyage')
      if (!section) return -1
      return Array.from(section.querySelectorAll('img')).filter(
        (img) => (img.getAttribute('alt') ?? '') !== '' && !img.closest('[aria-hidden="true"]'),
      ).length
    })
    expect(announced).toBe(0)
  })

  test('never adds horizontal scroll, however wide the sway', async ({ page }) => {
    // `overflow-x-clip`, never `-hidden`: hiding one axis silently forces the
    // other to `auto`. The sway's clamp() floor matters for the same reason.
    await gotoBooted(page)
    await scrollTo(page, await sectionTop(page, 'voyage'))
    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    )
    expect(overflows).toBe(false)
  })
})
