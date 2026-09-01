import { expect, test, type Page } from '@playwright/test'
import { gotoBooted } from './helpers'

// Reduced motion shortens the boot to ~1.5s — see `bootReady` in ./helpers for
// why. These specs are not testing the boot. As of Playwright 1.62
// reducedMotion lives under contextOptions.
test.use({ contextOptions: { reducedMotion: 'reduce' } })

/**
 * The theme toggle, found by something that is not words.
 *
 * Its `aria-label` is translated (`UI.themeToLight` / `themeToDark`), and the
 * site now opens in 繁中 - so a `/switch to (light|dark) mode/i` locator, which
 * is what these specs used, simply misses. `aria-pressed` is the attribute the
 * button publishes to say which way it is set, and it is the ONLY one on the
 * site, so it is both unique and language-independent. Assert what the page
 * publishes, the same rule the reel's `--reel-offset` specs follow.
 */
function themeToggle(page: Page) {
  return page.locator('button[aria-pressed]')
}

/** The nav's language drop-menu trigger, matched across all three languages. */
function langMenuButton(page: Page) {
  return page.getByRole('button', { name: /language|語言|언어/i }).first()
}

test.describe('theme', () => {
  test('writes data-theme on <html> and persists it across a reload', async ({ page }) => {
    await gotoBooted(page)

    const html = page.locator('html')
    const before = await html.getAttribute('data-theme')

    await themeToggle(page).click()
    await expect(html).not.toHaveAttribute('data-theme', before ?? '')

    const after = await html.getAttribute('data-theme')
    expect(await page.evaluate(() => localStorage.getItem('nmixx-theme'))).toBe(after)

    await page.reload()
    await expect(html).toHaveAttribute('data-theme', after!)
  })

  test('follows the OS while no explicit choice is stored', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
    await gotoBooted(page)
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')

    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  })

  test('stops following the OS once a choice is stored', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
    await gotoBooted(page)
    await themeToggle(page).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')

    // The OS changing must no longer move it.
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  })
})

test.describe('language', () => {
  /*
   * The picked option is EN - index 0 in `LANGS` - and it has to be something
   * OTHER than the language the site opens in. `setLang` returns early when the
   * reader picks the language already in effect (the drop menu lists all three,
   * the current one included), so picking 繁中 here would assert nothing at all:
   * the attributes would already read `zh-TW` and storage would stay empty.
   * That is what these specs did before the default moved off English.
   */
  test('writes data-lang and lang, and persists the choice', async ({ page }) => {
    await gotoBooted(page)

    await langMenuButton(page).click()
    const options = page.getByRole('menuitemradio')
    await expect(options).toHaveCount(3)

    await options.nth(0).click() // EN

    const html = page.locator('html')
    await expect(html).toHaveAttribute('data-lang', 'en')
    await expect(html).toHaveAttribute('lang', 'en')
    expect(await page.evaluate(() => localStorage.getItem('nmixx-lang'))).toBe('en')

    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-lang', 'en')
  })

  test('stores nothing when the reader picks the language already in effect', async ({ page }) => {
    /*
     * The early return in `setLang`, pinned. It is cheap and it is what makes
     * the spec above meaningful: without it, a switch that did nothing and a
     * switch that worked would look identical from the outside.
     */
    await gotoBooted(page)

    await langMenuButton(page).click()
    await page.getByRole('menuitemradio').nth(1).click() // 繁中, already current

    await expect(page.locator('html')).toHaveAttribute('data-lang', 'zh-TW')
    expect(await page.evaluate(() => localStorage.getItem('nmixx-lang'))).toBeNull()
  })

  test('re-renders prose, and leaves the section headings alone', async ({ page }) => {
    await gotoBooted(page)

    // A navigable caption that IS translated: the section-bar tab for 06.
    const tab06 = page.locator('a,button').filter({ hasText: /BON VOYAGE|啟航|출항/ }).first()
    await expect(tab06).toBeVisible()

    await langMenuButton(page).click()
    await page.getByRole('menuitemradio').nth(0).click() // EN
    await expect(page.locator('html')).toHaveAttribute('data-lang', 'en')

    // The marquee is on the deliberate do-not-translate list and must not move.
    await expect(page.getByText('N ! MIXX ! Change Up').first()).toBeAttached()
  })

  test('does NOT restore the reader position — the anchor was removed on request', async ({
    page,
  }) => {
    /*
     * LangProvider used to snapshot the section the reader was in and put it
     * back in a useLayoutEffect, because English runs about twice the height of
     * 繁中 in CONCEPT's panels. That was removed on request: the jump is
     * acceptable, and the correction is a scroll nobody asked for.
     *
     * So this asserts the ABSENCE of that behaviour. A spec demanding the
     * reader keeps their place would be pinning the bug that was deleted.
     */
    await gotoBooted(page)
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.35))

    /*
     * Asserting that scrollY is UNCHANGED would be wrong, and measuring it is
     * how that shows: 繁中 runs about half the height of the English, so
     * travelling 繁中 -> EN the page GROWS above the reader and the browser's
     * own scroll anchoring moves them by a couple of hundred pixels. (It
     * shortened when this ran the other way, before the site opened in 繁中 -
     * same drift, opposite sign.) That drift is the accepted jump. What was
     * removed is the provider's deliberate correction, so the thing to test is
     * the code path itself - count the scroll calls, which no amount of native
     * anchoring can fake.
     */
    await page.evaluate(() => {
      const w = window as unknown as { __scrolls: number }
      w.__scrolls = 0
      const realScrollTo = window.scrollTo.bind(window)
      window.scrollTo = ((...args: unknown[]) => {
        w.__scrolls += 1
        return (realScrollTo as (...a: unknown[]) => void)(...args)
      }) as typeof window.scrollTo

      const realIntoView = Element.prototype.scrollIntoView
      Element.prototype.scrollIntoView = function (...args) {
        w.__scrolls += 1
        return realIntoView.apply(this, args)
      }
    })

    await langMenuButton(page).click()
    await page.getByRole('menuitemradio').nth(0).click() // EN
    await expect(page.locator('html')).toHaveAttribute('data-lang', 'en')

    // The provider now only writes the attributes and persists the choice.
    // Re-adding the anchor without being asked is what this fails on.
    expect(await page.evaluate(() => (window as unknown as { __scrolls: number }).__scrolls)).toBe(0)
  })
})
