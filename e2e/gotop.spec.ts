import { expect, test, type Page } from '@playwright/test'
import { gotoBooted, pageMetrics, scrollTo } from './helpers'

// Reduced motion shortens the boot to ~1.5s — see `bootReady` in ./helpers for
// why. These specs are not testing the boot. As of Playwright 1.62
// reducedMotion lives under contextOptions.
test.use({ contextOptions: { reducedMotion: 'reduce' } })

/**
 * The go-to-top chip's wrapper, found by the state it publishes.
 *
 * NOT `toBeVisible`: the chip is hidden by opacity and a translate so it can
 * fade rather than pop, and Playwright counts an `opacity-0` element as
 * visible. `data-gotop` is what the component publishes for exactly this
 * reason - the same rule `--reel-offset` and `data-voyage-depart` follow.
 *
 * The BUTTON's `aria-label` is translated and the site opens in 繁中, so a
 * name-based locator would have to know the language. The attribute does not.
 */
function goTop(page: Page) {
  return page.locator('[data-gotop]')
}

/** Scroll to the very bottom, where the footer - and so the chip - is in view. */
async function toTheFooter(page: Page) {
  await scrollTo(page, await page.evaluate(() => document.documentElement.scrollHeight))
  await expect(goTop(page)).toHaveAttribute('data-gotop', 'shown')
}

test.describe('the go-to-top chip', () => {
  test('is hidden and out of the tab order at the top of the page', async ({ page }) => {
    await gotoBooted(page)

    await expect(goTop(page)).toHaveAttribute('data-gotop', 'hidden')

    /*
     * Hidden means `inert`, not merely transparent: a faded-out control must
     * not be reachable by Tab. Nav's `invisible` makes the same call.
     */
    await expect(page.locator('[data-gotop] button')).toHaveAttribute('inert', /.*/)
  })

  test('appears when the footer comes into view', async ({ page }) => {
    await gotoBooted(page)
    await toTheFooter(page)

    await expect(page.locator('[data-gotop] button')).not.toHaveAttribute('inert', /.*/)
  })

  test('clicking it returns the reader to the top', async ({ page }) => {
    await gotoBooted(page)
    await toTheFooter(page)

    expect((await pageMetrics(page)).scrollY).toBeGreaterThan(0)

    await page.locator('[data-gotop] button').click()

    // Reduced motion is emulated, so `prefersReducedMotion()` picks 'auto' and
    // the jump is instant - no glide to wait out. The chip goes with it, since
    // the footer is now several viewports below.
    await expect.poll(async () => (await pageMetrics(page)).scrollY).toBe(0)
    await expect(goTop(page)).toHaveAttribute('data-gotop', 'hidden')
  })

  test('right-aligns to the nav\u2019s controls, not to the edge of the screen', async ({ page }) => {
    await gotoBooted(page)
    await toTheFooter(page)

    /*
     * The nav's controls sit against the content edge of a `mx-auto max-w-7xl
     * px-6` container, not against the viewport: at 1440 the theme toggle ends
     * at 1336 while a `right-6` chip ended at 1416. The chip repeats that
     * container, so the two edges are the same measurement and cannot drift.
     *
     * `button[aria-pressed]` is the theme toggle - the only such button on the
     * site, and language-independent where its label is not. `theme-lang.spec`
     * finds it the same way.
     */
    const edges = await page.evaluate(() => {
      const rect = (selector: string) => {
        const el = document.querySelector(selector)
        return el ? el.getBoundingClientRect().right : null
      }
      return { chip: rect('[data-gotop] button'), toggle: rect('button[aria-pressed]') }
    })

    expect(edges.chip).not.toBeNull()
    expect(edges.toggle).not.toBeNull()
    expect(edges.chip).toBeCloseTo(edges.toggle!, 1)
  })

  test('clears the footer copy at the bottom of the page', async ({ page }) => {
    await gotoBooted(page)
    await toTheFooter(page)

    /*
     * The regression this spec exists for. The chip is `fixed`, so at the very
     * bottom of the page - the only place it is ever shown - a plain 24px
     * `bottom` parked it ON the footer: it covered the last glyphs of the
     * Threads handle at 1440x900, and overlapped it at 390x844 too, where the
     * footer stacks and centres. `--gotop-lift` clears the footer's own
     * measured height, so this must hold at BOTH viewports and in all three
     * languages, whose labels wrap differently.
     */
    const boxes = await page.evaluate(() => {
      const rect = (selector: string) => {
        const el = document.querySelector(selector)
        return el ? el.getBoundingClientRect() : null
      }
      return { chip: rect('[data-gotop] button'), footer: rect('footer') }
    })

    expect(boxes.chip).not.toBeNull()
    expect(boxes.footer).not.toBeNull()
    // Wholly above the footer's top border - not merely non-overlapping, which
    // a chip tucked into a gap in the copy would also satisfy by luck.
    expect(boxes.chip!.bottom).toBeLessThanOrEqual(boxes.footer!.top)
    // And still on screen, which a lift computed from a stale height would not be.
    expect(boxes.chip!.top).toBeGreaterThan(0)
  })

  test('hides again when the footer leaves, and comes back', async ({ page }) => {
    await gotoBooted(page)
    await toTheFooter(page)

    // `useReveal` is repeatable, not a one-shot - that is what this asserts.
    await scrollTo(page, 0)
    await expect(goTop(page)).toHaveAttribute('data-gotop', 'hidden')

    await toTheFooter(page)
  })
})
