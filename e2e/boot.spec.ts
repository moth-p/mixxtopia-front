import { expect, test } from '@playwright/test'
import { bootReady } from './helpers'

/**
 * The gate, at its real pace. This is the one spec that does NOT emulate
 * reduced motion: the boot sequence is what it is testing, and REDUCED_STEP_MS
 * would run a different code path.
 *
 * A fresh Playwright context starts with empty storage, so every test here is
 * already the "localStorage cleared" case the project docs ask to be checked.
 */
/*
 * en-US explicitly, not by default. The language spec below asserts the site
 * opens in 繁中 regardless of what the browser asks for, so the browser has to
 * be asking for something else on purpose.
 */
test.use({ contextOptions: { locale: 'en-US' } })

test.describe('the boot gate', () => {
  test('opens, and unseals the page when it does', async ({ page }) => {
    await page.goto('/')

    // Sealed on arrival: <main> is inert, so nothing inside it is reachable.
    const main = page.locator('main')
    await expect(main).toHaveAttribute('inert', /.*/)
    await expect(page.locator('html')).toHaveAttribute('data-loading', /.*/)

    await bootReady(page)

    await expect(main).not.toHaveAttribute('inert', /.*/)
  })

  test('keeps the nav out of the tab order while the gate is up', async ({ page }) => {
    await page.goto('/')

    /*
     * Nav carries `invisible` as well as `opacity-0` precisely so it stays out
     * of the tab order during boot. The section bar does not need it - it
     * renders inside <main inert>.
     */
    // Nav is a <header>, not a <nav> — SectionBar owns the only <nav>, and it
    // renders inside <main inert>, which is why IT needs no `invisible`.
    // The App is a client-only chunk that can mount after `load`, so wait for
    // the header to exist before reading it once. `attached`, not `visible`: the
    // point of this test is that it is still hidden.
    await page.locator('header').first().waitFor({ state: 'attached' })
    const visibility = await page.evaluate(
      () => getComputedStyle(document.querySelector('header')!).visibility,
    )
    expect(visibility).toBe('hidden')

    await bootReady(page)
    await expect
      .poll(() =>
        page.evaluate(() => getComputedStyle(document.querySelector('header')!).visibility),
      )
      .toBe('visible')
  })

  test('does not flash the wrong theme before first paint', async ({ page }) => {
    /*
     * An inline script in index.html applies the stored (or OS) theme BEFORE
     * first paint, so there is no flash. Reading the attribute at
     * `domcontentloaded` is as early as a test can look; it must already be
     * decided, never applied later by React.
     */
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  })

  test('opens in 繁中 for everybody, with no navigator sniffing', async ({
    page,
  }) => {
    /*
     * Resolution is stored -> 'zh-TW'. There is deliberately no
     * navigator.languages step: a wrong theme is a preference, a wrong language
     * is a page you cannot read on arrival, so the opening language is decided
     * rather than inferred. English remains the authored copy and localize()'s
     * fallback - a different job, and a different constant (DEFAULT_LANG).
     *
     * The context locale is pinned to en-US above, which is what makes this pin
     * the no-sniffing rule HARDER than it used to: an implementation that read
     * navigator.languages would now answer 'en' and fail here, where against
     * the old English default it would have passed by coincidence.
     */
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-TW')
  })

  test('honours reduced motion, deterministically', async ({ page }) => {
    /*
     * This replaced a wall-clock assertion (reduced boot vs full boot) that was
     * inherently load-sensitive: the cadence gap is ~4.7s of pure timers, but a
     * loaded runner compresses the measured difference, so the test failed
     * while the behaviour it claimed to check was perfectly correct. Timing a
     * constant is not worth a flaky suite.
     *
     * styles/base.css cuts EVERY animation and transition to 0.01ms under the
     * preference. That is exact, observable, and independent of the clock - so
     * it is what gets asserted. It is also the rule several load-bearing
     * decisions lean on: `<Reveal>` drops `opacity-0` itself rather than
     * letting the keyframes raise it, and the dialogs' `both` fill mode exists
     * so a panel lands on the keyframe's `to` state instead of being faded up
     * by it. If this rule ever stops applying, those become invisible copy.
     */
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await bootReady(page)

    const durations = await page.evaluate(() => {
      const probe = document.createElement('div')
      probe.style.transition = 'opacity 700ms'
      probe.style.animation = 'fadeIn 700ms'
      document.body.append(probe)
      const style = getComputedStyle(probe)
      // Parsed to seconds rather than string-compared: Chrome serialises
      // `0.01ms` as `1e-05s`, so an exact string match tests the serialiser.
      const read = {
        animation: Number.parseFloat(style.animationDuration),
        transition: Number.parseFloat(style.transitionDuration),
        iterations: style.animationIterationCount,
        scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
      }
      probe.remove()
      return read
    })

    // 0.01ms = 1e-5s. Anything a reader could perceive as motion fails this.
    expect(durations.animation).toBeLessThan(0.001)
    expect(durations.transition).toBeLessThan(0.001)
    expect(durations.iterations).toBe('1')
    expect(durations.scrollBehavior).toBe('auto')
  })

  test('leaves motion alone when the reader has not asked for less', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    await bootReady(page)

    const animation = await page.evaluate(() => {
      const probe = document.createElement('div')
      probe.style.transition = 'opacity 700ms'
      document.body.append(probe)
      const value = Number.parseFloat(getComputedStyle(probe).transitionDuration)
      probe.remove()
      return value
    })
    expect(animation).toBeCloseTo(0.7, 3)
  })
})
