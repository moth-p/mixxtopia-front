import { expect, test } from '@playwright/test'
import { DWELL_RATIO } from '@/events/reel'
import { gotoBooted, isPhone, reelOffset, scrollTo, sectionTop, settled } from './helpers'

/**
 * The pin's scroll span, the frame count, and how many pixels of the FIRST
 * frame's slice are plateau - all measured off the page.
 *
 * Derived rather than hardcoded: `useReel` computes p from
 * `track.offsetHeight - innerHeight`, so the plateau's length in pixels is a
 * property of the viewport and the frame count, not a number to copy out of a
 * document. DWELL_RATIO comes from the module itself for the same reason.
 */
async function reelGeometry(page: import('@playwright/test').Page) {
  return page.evaluate(() => {
    const track = document.querySelector('.reel-track') as HTMLElement | null
    if (!track) return null
    const frames = Number.parseFloat(getComputedStyle(track).getPropertyValue('--events-frames'))
    const span = track.offsetHeight - window.innerHeight
    return {
      frames,
      span,
      trackTop: track.getBoundingClientRect().top + window.scrollY,
    }
  })
}

// Reduced motion shortens the boot to ~1.5s — see `bootReady` in ./helpers for
// why. These specs are not testing the boot. As of Playwright 1.62
// reducedMotion lives under contextOptions.
test.use({ contextOptions: { reducedMotion: 'reduce' } })

test.describe('the events reel', () => {
  test('holds the strip completely still inside the dwell', async ({ page }, testInfo) => {
    test.skip(isPhone(testInfo.project.name), 'useReel does not run below 48rem')

    /*
     * The dwell is the whole reason this is not a scroll-snap container: a snap
     * stops on a frame and releases it in the same instant, it can never HOLD.
     * At a 900px screen the slice is 750px - a 225px hold and a 525px wipe -
     * and nudges inside the hold must move the strip not at all.
     */
    await gotoBooted(page)

    const geom = await reelGeometry(page)
    expect(geom, 'the reel track should exist above 48rem').not.toBeNull()

    const plateauPx = (geom!.span / geom!.frames) * DWELL_RATIO
    // ~225px at a 900px viewport with seven frames. Worth asserting: a plateau
    // that shrank to nothing would make every nudge below pass vacuously.
    expect(plateauPx).toBeGreaterThan(100)

    await scrollTo(page, geom!.trackTop)
    const parked = await settled(() => reelOffset(page))
    expect(parked, 'the rail should publish --reel-offset once pinned').toBe(0)

    // Sample across the hold, stopping just short of its end.
    for (const fraction of [0.1, 0.35, 0.6, 0.85, 0.95]) {
      await scrollTo(page, geom!.trackTop + plateauPx * fraction)
      // Exact equality: an offset that creeps by a fraction of a frame is the
      // failure this catches. You keep scrolling and the strip stays parked.
      expect(await settled(() => reelOffset(page))).toBe(0)
    }

    // ...and it does move once the plateau is over, so the hold is a hold and
    // not a dead reel.
    await scrollTo(page, geom!.trackTop + plateauPx * 1.6)
    expect(await settled(() => reelOffset(page))).toBeGreaterThan(0)
  })

  test('retraces exactly when scrubbed back up', async ({ page }, testInfo) => {
    test.skip(isPhone(testInfo.project.name), 'useReel does not run below 48rem')

    // A pure function of scroll progress, flight/path.ts's rule and for the
    // same reason. If it ever drifts, something started accumulating.
    await gotoBooted(page)
    const top = await sectionTop(page, 'events')

    const samples = [top + 100, top + 900, top + 1800, top + 2600]
    const down: (number | null)[] = []
    for (const y of samples) {
      await scrollTo(page, y)
      down.push(await settled(() => reelOffset(page)))
    }

    const up: (number | null)[] = []
    for (const y of [...samples].reverse()) {
      await scrollTo(page, y)
      up.unshift(await settled(() => reelOffset(page)))
    }

    expect(up).toEqual(down)
  })

  test('advances monotonically through the section', async ({ page }, testInfo) => {
    test.skip(isPhone(testInfo.project.name), 'useReel does not run below 48rem')

    await gotoBooted(page)
    const top = await sectionTop(page, 'events')

    let previous = -Infinity
    for (let i = 0; i <= 12; i += 1) {
      await scrollTo(page, top + i * 300)
      const offset = await settled(() => reelOffset(page))
      if (offset === null) continue
      expect(offset).toBeGreaterThanOrEqual(previous)
      previous = offset
    }
    expect(previous).toBeGreaterThan(0)
  })

  test('falls back to a vertical stack on a phone', async ({ page }, testInfo) => {
    test.skip(!isPhone(testInfo.project.name), 'the fallback is width-only, below 48rem')

    /*
     * The static fallback is WIDTH-only and deliberately not gated on
     * prefers-reduced-motion: the reel is scroll-linked, so the reader controls
     * every pixel and nothing plays on its own. Below 48rem the horizontal
     * mechanism is unset entirely - no transform on the rail - and the frames
     * stack, eating each other with position: sticky.
     */
    await gotoBooted(page)
    await scrollTo(page, await sectionTop(page, 'events'))

    const rail = page.locator('.events-rail')
    await expect(rail).toBeAttached()

    // No transform written by the loop, because the loop does not run.
    expect(await settled(() => reelOffset(page))).toBeNull()

    // The frames that eat carry position: sticky at this width.
    const stickyCount = await page.evaluate(
      () =>
        Array.from(document.querySelectorAll('.events-slide[data-eaten]')).filter(
          (el) => getComputedStyle(el).position === 'sticky',
        ).length,
    )
    expect(stickyCount).toBeGreaterThan(0)
  })

  test('sets frame 01 title on one row, clear of the copy, on a phone', async ({ page }, testInfo) => {
    test.skip(!isPhone(testInfo.project.name), 'the break-out lives below 48rem')

    /*
     * The cover frame keeps its composition on a phone - a landscape photograph
     * with the copy ON it - and 62% of a phone leaves the heading 154px to set
     * `World Tour Launch` in, which stacked it three deep over the subject.
     *
     * The heading breaks out of that column to the LEFT while `text-right` holds
     * its right edge, so what this asserts is the relationship, not a pixel: one
     * line box, a left edge at the slide's own padding rather than the copy's,
     * and the widened gap before the body.
     */
    await gotoBooted(page)
    const cover = page.locator(".events-slide[data-kind='cover']")
    await cover.scrollIntoViewIfNeeded()

    const m = await cover.evaluate((el) => {
      const h3 = el.querySelector('h3') as HTMLElement
      const body = el.querySelector('p') as HTMLElement
      const copy = el.querySelector('.reel-copy') as HTMLElement
      const head = h3.getBoundingClientRect()
      return {
        lines: head.height / Number.parseFloat(getComputedStyle(h3).lineHeight),
        headLeft: head.left,
        headRight: head.right,
        copyRight: copy.getBoundingClientRect().right,
        // Off the wrapper that applies it: `--events-slide-pad` is a clamp(), and
        // a custom property reads back as its unresolved text.
        slidePad: Number.parseFloat(getComputedStyle(copy.parentElement!).paddingInlineStart),
        copyPad: Number.parseFloat(getComputedStyle(copy).paddingInlineEnd),
        gap: body.getBoundingClientRect().top - head.bottom,
      }
    })

    expect(m.lines).toBeCloseTo(1, 1)
    expect(m.headLeft).toBeCloseTo(m.slidePad, 0)
    expect(m.headRight).toBeCloseTo(m.copyRight - m.copyPad, 0)
    // Wider than SlideCopyBlock's own mb-4 (16px), which every other frame keeps.
    expect(m.gap).toBeGreaterThan(16)

    // And the break-out must not push the page sideways.
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })

  test('leaves nothing inside a frame focusable', async ({ page }) => {
    /*
     * Deliberate. The page's scroll owns the position, so a click could not
     * centre anything - and a focusable child inside a horizontal scroller makes
     * the browser scroll the rail to reveal it and fight the loop on every Tab.
     */
    await gotoBooted(page)
    const focusables = await page.evaluate(
      () =>
        document.querySelectorAll(
          '.events-rail a, .events-rail button, .events-rail input, .events-rail [tabindex]:not([tabindex="-1"])',
        ).length,
    )
    expect(focusables).toBe(0)
  })
})
