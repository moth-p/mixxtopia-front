import { expect, test, type Page } from '@playwright/test'
import { gotoBooted } from './helpers'

// Reduced motion shortens the boot to ~1.5s — see `bootReady` in ./helpers. It
// also shortens the game's own countdown from COUNT_STEP_MS (800) to
// REDUCED_COUNT_MS (200), which is why every wait below is comfortable rather
// than tight. These specs are not testing the boot, and they are not testing the
// countdown's duration either.
test.use({ contextOptions: { reducedMotion: 'reduce' } })

/**
 * The game, found by the state it publishes.
 *
 * `data-game-phase` and `data-game-score` exist for this, the way `data-eaten`,
 * `data-gotop` and `data-voyage-depart` do. This site writes its work into
 * attributes on purpose: a screenshot of a canvas is exactly the thing this
 * suite has learned not to assert, and the character is drawn from a 5 MB PNG
 * through p5 at whatever size the panel turned out to be.
 */
function game(page: Page) {
  return page.locator('[data-game-phase]')
}

/**
 * Open a member's modal.
 *
 * The card is located by the member's name, which is a PROPER NOUN and so is not
 * translated — the site opens in 繁中 and a locator keyed on any translated
 * string would have to know that. `Lily` is the first member in the roster.
 *
 * Clicking a card scroll-centres it before the panel opens (`useScrollToCentre`),
 * so the dialog is awaited rather than assumed.
 */
async function openModal(page: Page, name = 'Lily') {
  await gotoBooted(page)
  await page.getByRole('button', { name: new RegExp(name) }).first().click()
  await expect(page.getByRole('dialog')).toBeVisible()
}

/**
 * Press PLAY A GAME and wait out the fade.
 *
 * Matched on the ARIA label, not the visible word. The button reads PLAY A GAME
 * in every language — it is fixed English, in the boot log's register — but an
 * `aria-label` overrides content for the accessible name, so that is not what
 * `getByRole({ name })` sees. The site opens in 繁中, hence the Chinese.
 *
 * This was `/play/i` and matched NOTHING, which meant every test in this file
 * failed on its first click and the whole spec was unrun evidence rather than
 * passing evidence. The PAUSE locator below always had it right.
 */
async function startGame(page: Page) {
  await page.getByRole('button', { name: /開始接接看小遊戲/ }).click()
  await expect(game(page)).toBeVisible()
}

/*
 * Everything that has to assert something WHILE the countdown is up runs here,
 * at full motion, while every other spec in the file emulates reduced motion.
 *
 * Reduced motion puts the countdown at REDUCED_COUNT_MS (200) x 4 beats — about
 * 800ms — which is not enough to assert a phase and then do something else. Both
 * tests below were written under it and both raced: the chip test could find
 * zero chips (they exist only while the countdown is up), and the pause test
 * could land its click AFTER the countdown had handed over, pausing a running
 * game and then failing for having successfully paused it. At the full
 * COUNT_STEP_MS (800) the window is 3.2s, which is not a race.
 *
 * Note which way round that is: reduced motion makes this window SMALLER, so the
 * usual reason for emulating it here — a faster boot — buys a flaky test.
 *
 * The boot costs ~7.7s instead of ~1.5s here, comfortably inside the 60s budget.
 */
test.describe('during the countdown', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } })

  test('the chips stay small — they do not swallow the countdown', async ({ page }) => {
    await openModal(page)
    await startGame(page)
    await expect(game(page)).toHaveAttribute('data-game-phase', 'countdown')

    /*
     * The regression test for the bug that prompted this: the chips were
     * <canvas> elements nested inside the stage, and the stage's own
     * `.game-stage canvas` rule — a DESCENDANT selector, 0,1,1 — beat
     * `.game-chip` at 0,1,0 and stretched every one of them to 100% of the
     * overlay. Fourteen enormous icons on top of the countdown.
     *
     * Asserted as a FRACTION of the stage rather than as a pixel size: the stage
     * is measured and differs at both viewports, and what was actually wrong was
     * that a chip filled its container.
     */
    const stage = await page.locator('.game-stage').boundingBox()
    expect(stage).not.toBeNull()

    const chips = page.locator('.game-chip')
    await expect(chips.first()).toBeVisible()
    expect(await chips.count()).toBeGreaterThan(0)

    for (const chip of await chips.all()) {
      const box = await chip.boundingBox()
      expect(box).not.toBeNull()
      expect(box!.width).toBeLessThan(stage!.width / 4)
      expect(box!.height).toBeLessThan(stage!.height / 4)
    }
  })

  test('pause cannot eat the countdown', async ({ page }) => {
    await openModal(page)
    await startGame(page)
    await expect(game(page)).toHaveAttribute('data-game-phase', 'countdown')

    // `aria-disabled`, never `disabled` — a disabled control inside the modal's
    // focus trap drops focus onto <body>. So the button stays clickable and the
    // handler is what refuses.
    const pause = page.getByRole('button', { name: /暫停遊戲/ })
    await expect(pause).toHaveAttribute('aria-disabled', 'true')

    /*
     * `dispatchEvent`, NOT `click()`, and that is measured rather than stylistic.
     *
     * Playwright's `click()` runs actionability checks first, and on this button
     * they take **~3.8s** — longer than the countdown itself, which is 3.2s at
     * full motion (COUNT_STEP_MS x 4). Probed directly: phase is `countdown`
     * 43ms in, the click resolves at 3861ms, and by then the run has legitimately
     * started, so the click pauses a PLAYING game and the test fails for the
     * feature working. Reduced motion makes it worse, not better — an 800ms
     * countdown loses the race even harder.
     *
     * `dispatchEvent` fires the event straight at the node with no waiting, which
     * is the right instrument here anyway: what is under test is the handler's
     * refusal, not whether a human could reach the button. The `aria-disabled`
     * assertion above is what covers the affordance.
     */
    await pause.dispatchEvent('click')
    expect(await game(page).getAttribute('data-game-phase')).toBe('countdown')

    // And the countdown still finishes on its own, unharmed by the press.
    await expect(game(page)).toHaveAttribute('data-game-phase', 'playing', { timeout: 15_000 })
  })
})

test.describe('the member modal catch-game', () => {
  test('PLAY A GAME swaps the profile for the stage, and BACK is reachable', async ({ page }) => {
    await openModal(page)

    await expect(game(page)).toHaveCount(0)

    await startGame(page)

    /*
     * The profile really left, rather than merely being covered. The dossier
     * `<dl>` is the probe — the <h3> cannot be, because it survives the swap on
     * purpose: `aria-labelledby` points at it and a dangling reference leaves
     * the dialog announced as unnamed.
     *
     * That `<dl>` is load-bearing on the other side too. Its labels are
     * `sr-only`, so nothing about it is visible, and it would be an easy thing
     * to "simplify" into plain divs — at which point this assertion passes
     * VACUOUSLY, with the profile still on screen. `MemberModal`'s `Field` says
     * the same from its end.
     */
    await expect(page.getByRole('dialog').locator('dl')).toHaveCount(0)
    await expect(page.getByRole('dialog')).toHaveAttribute('aria-labelledby', /.+/)
    const labelledBy = await page.getByRole('dialog').getAttribute('aria-labelledby')
    await expect(page.locator(`#${labelledBy}`)).toBeVisible()
  })

  test('the countdown runs and hands over to the run', async ({ page }) => {
    await openModal(page)
    await startGame(page)

    await expect(game(page)).toHaveAttribute('data-game-phase', 'countdown')
    // 3, 2, 1, GO at REDUCED_COUNT_MS each — well inside the default timeout.
    await expect(game(page)).toHaveAttribute('data-game-phase', 'playing', { timeout: 15_000 })
  })

  test('the score starts at 0 and is published', async ({ page }) => {
    await openModal(page)
    await startGame(page)

    await expect(game(page)).toHaveAttribute('data-game-score', '0')
  })

  test('the arrow keys move the catcher and do NOT scroll the page', async ({ page }) => {
    await openModal(page)
    await startGame(page)
    await expect(game(page)).toHaveAttribute('data-game-phase', 'playing', { timeout: 15_000 })

    /*
     * Honest about its own reach: `data-member-modal` already locks the body, so
     * `scrollY` could not move here whether or not `preventDefault` fires —
     * removing it from the handler would not fail this. What this actually pins
     * is that ten rapid key events leave the run alive and the canvas mounted,
     * which is what a throwing or unmounting handler would break.
     */
    const before = await page.evaluate(() => window.scrollY)
    for (let i = 0; i < 10; i += 1) await page.keyboard.press('ArrowRight')
    expect(await page.evaluate(() => window.scrollY)).toBe(before)

    await expect(game(page)).toHaveAttribute('data-game-phase', 'playing')
    await expect(page.locator('[data-game-phase] canvas').first()).toBeVisible()
  })

  test('the two arrow buttons are real, labelled controls', async ({ page }) => {
    await openModal(page)
    await startGame(page)

    /*
     * Their `aria-label`s ARE translated while the game's visible words are not
     * — the `goTop` / `backToTop` split, restated. The site opens in 繁中, so
     * these are matched on the Chinese.
     */
    await expect(page.getByRole('button', { name: /向左移動/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /向右移動/ })).toBeVisible()

    // Inside the dialog, therefore inside its focus trap.
    await expect(page.getByRole('dialog').getByRole('button', { name: /向左移動/ })).toHaveCount(1)
  })

  test('the panel still fits the viewport with the game up', async ({ page }) => {
    await openModal(page)
    await startGame(page)

    /*
     * The whole reason the game takes its height from `--modal-h` rather than
     * choosing one: the `WireBox` is `overflow-hidden`, so a game one pixel too
     * tall does not overflow visibly — it silently clips its own control row off
     * the bottom, and the player simply has no buttons.
     *
     * So the assertion is on the CONTROLS, not on the panel: if they are inside
     * the viewport, everything above them is too.
     */
    const box = await page.getByRole('button', { name: /向左移動/ }).boundingBox()
    expect(box).not.toBeNull()

    const viewport = page.viewportSize()
    expect(viewport).not.toBeNull()
    expect(box!.y).toBeGreaterThanOrEqual(0)
    expect(box!.y + box!.height).toBeLessThanOrEqual(viewport!.height)
  })

  test('the stage paints its own dark ground, in BOTH themes', async ({ page }) => {
    await openModal(page)
    await startGame(page)

    /*
     * The measurement this whole feature turns on: the six sprites are near-WHITE
     * pixel art on a transparent ground, so on light mode's page colour the
     * character would be invisible. `--game-*` is declared once in `:root` and
     * deliberately never re-declared under `[data-theme='dark']`.
     *
     * Asserting the two themes AGREE is the honest form of that. A future edit
     * that "completes" the token file with a dark twin fails here, which is
     * exactly the mistake worth catching — nothing about the rendered game would
     * look broken, the character would just quietly vanish in one theme.
     */
    const groundIn = async (theme: 'light' | 'dark') => {
      await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme)
      return page.locator('.game-stage').evaluate((el) => getComputedStyle(el).backgroundColor)
    }

    const light = await groundIn('light')
    const dark = await groundIn('dark')
    expect(light).toBe(dark)

    // And it is genuinely dark, not merely consistent: the sprite needs contrast,
    // not agreement. Parsed rather than string-matched, since the serialisation
    // of a colour is the browser's business.
    const [r, g, b] = light.match(/\d+/g)!.map(Number)
    expect((r + g + b) / 3).toBeLessThan(60)
  })

  test('PAUSE freezes the run and RESUME restarts it', async ({ page }) => {
    await openModal(page)
    await startGame(page)
    await expect(game(page)).toHaveAttribute('data-game-phase', 'playing', { timeout: 15_000 })

    /*
     * Matched on the ARIA label, not the visible word. The button reads PAUSE in
     * every language — it is fixed English, in the boot log's register — but an
     * `aria-label` overrides content for the accessible name, so PAUSE is not
     * what `getByRole({ name })` sees. The site opens in 繁中, hence the Chinese.
     */
    const pause = page.getByRole('button', { name: /暫停遊戲/ })
    await pause.click()
    await expect(game(page)).toHaveAttribute('data-game-phase', 'paused')

    /*
     * Frozen means frozen: the score cannot move while paused. Waiting a beat
     * and re-reading is the honest form of that — a paused game that is still
     * stepping would drop an item past the catcher inside a second.
     */
    const paused = await game(page).getAttribute('data-game-score')
    await page.waitForTimeout(1_200)
    await expect(game(page)).toHaveAttribute('data-game-score', paused!)

    await page.getByRole('button', { name: /繼續遊戲/ }).click()
    await expect(game(page)).toHaveAttribute('data-game-phase', 'playing')
  })

  test('PLAY AGAIN is held inert while the controls swap', async ({ page }) => {
    await openModal(page)
    await startGame(page)
    await expect(game(page)).toHaveAttribute('data-game-phase', 'playing', { timeout: 15_000 })

    /*
     * Drive the run to its end rather than playing it: catching six items or
     * dropping one is not something a spec can do reliably against a real clock.
     * Holding left parks the catcher in the corner, so the first good item lands
     * on the floor and the score goes below zero.
     */
    await page.keyboard.down('ArrowLeft')
    await expect(game(page)).toHaveAttribute('data-game-phase', 'over', { timeout: 30_000 })
    await page.keyboard.up('ArrowLeft')

    /*
     * The mis-tap guard. PLAY AGAIN and BACK land in exactly the seat PAUSE just
     * vacated, so they are rendered but `inert` for RESULT_ARM_MS.
     *
     * Asserted on the attribute, not by timing a click: `click()` on these
     * buttons can spend seconds in Playwright's actionability wait — that is
     * what made the pause test flaky and why it uses `dispatchEvent`. The
     * attribute is what the guard actually is.
     */
    const again = page.getByRole('button', { name: /PLAY AGAIN/i })
    await expect(again.locator('xpath=..')).toHaveAttribute('inert', /.*/)

    // And it lifts on its own, without anything being pressed.
    await expect(again.locator('xpath=..')).not.toHaveAttribute('inert', /.*/, { timeout: 5_000 })
  })

  test('closing and reopening lands back on the profile', async ({ page }) => {
    await openModal(page)
    await startGame(page)

    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)

    /*
     * There is no reset code for this, and the spec exists to keep it that way:
     * the panel is remounted per member by `MembersSection`, so the phase state
     * goes with it. If someone ever lifts that state up, this fails.
     */
    await page.getByRole('button', { name: /Lily/ }).first().click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(game(page)).toHaveCount(0)
  })
})
