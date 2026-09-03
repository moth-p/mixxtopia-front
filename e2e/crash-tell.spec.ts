import { expect, test } from '@playwright/test'
import { gotoBooted } from './helpers'

test.use({ contextOptions: { reducedMotion: 'reduce' } })

/*
 * TEMPORARY — delete with `src/diagnostics/crashTell.ts`, its call in
 * `main.tsx`, and the readout in `VoyageSection`. See **The decoded-image
 * budget** in CLAUDE.md.
 *
 * It is here rather than left unverified because of what this diagnostic is FOR.
 * The reader is going to carry the phone around for a day and then believe the
 * line at the bottom of section 06. A tell that quietly stops working reports
 * `CLEAN` — indistinguishable from the fix having worked, which is the one wrong
 * answer that ends the investigation early.
 */
test.describe('the crash tell', () => {
  test('does not cry wolf on an ordinary reload', async ({ page }) => {
    await gotoBooted(page)
    // First view in this tab: there is nothing to report yet.
    await expect(page.locator('html')).toHaveAttribute('data-prev-end', 'first')

    // `pagehide` runs on a real reload, so the beat is cleared and the next load
    // sees a clean exit. This is the assertion that matters most: a tell that
    // called every reload a kill would be worse than no tell.
    await page.reload()
    await gotoBooted(page)
    await expect(page.locator('html')).toHaveAttribute('data-prev-end', 'clean')

    await page.reload()
    await gotoBooted(page)
    await expect(page.locator('html')).toHaveAttribute('data-prev-end', 'clean')
  })

  test('reads a beat left behind as a kill, and says so on the page', async ({ page }) => {
    /*
     * A real WebContent kill runs no handler at all, so the beat is simply still
     * in `sessionStorage` on the next load. `addInitScript` runs before the app,
     * which reproduces exactly that — and `page.goto` cannot, because navigating
     * away fires `pagehide` and clears the very thing under test.
     */
    await page.addInitScript(() => {
      sessionStorage.setItem(
        'mixx-alive',
        JSON.stringify({ t: Date.now() - 4000, y: 4210 }),
      )
    })
    await gotoBooted(page)

    await expect(page.locator('html')).toHaveAttribute('data-prev-end', 'killed@4210')

    /*
     * And the reader can read it on the phone, which is the whole point — there
     * is no Web Inspector on an iPhone in someone's pocket.
     *
     * This half caught a real bug: the verdict was read at VoyageSection's
     * MODULE scope, and ES imports are evaluated before `main.tsx` reaches its
     * `install()` call — so the line rendered the placeholder while the
     * attribute above rendered the truth.
     */
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await expect(page.getByText(/LAST VIEW :: KILLED @ 4210PX/)).toBeVisible()
  })
})
