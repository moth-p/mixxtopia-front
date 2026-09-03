import { expect, test, type Page } from '@playwright/test'
import { gotoBooted, isPhone, scrollTo } from './helpers'

test.use({ contextOptions: { reducedMotion: 'reduce' } })

/*
 * A budget on DECODED bitmap bytes, which is the number that got the tab killed.
 *
 * The site was reloading itself at random on iPhone Safari. Nothing in the app
 * reloads the page, so the reload was iOS Safari terminating the WebContent
 * process under memory pressure and quietly re-loading the tab — and the page
 * was shipping 218 MB of decoded bitmaps to earn it. `public/img` was sized for
 * nothing in particular: a 512x512 flag drawn at 20px, six 1920x1920 game
 * sprites drawn at about 100, 2048px event photographs behind a 60% veil.
 *
 * A decoded bitmap costs `width * height * 4` bytes REGARDLESS of file size or
 * display size, so none of this shows up in a bundle report, in a Lighthouse
 * score, or in `du`. Re-encoding to WebP would not have moved it either — only
 * the pixel dimensions do. That is precisely why it needs a test: there is no
 * other signal, and the failure is a browser killing the tab hours later.
 *
 * It lives in Playwright rather than in `lint:tokens` because it needs a real
 * layout — which images are mounted depends on the viewport, on `loading='lazy'`
 * and on the reel's arrangement. The `grep`-able invariants stay in `lint:*`.
 */

/**
 * Decoded ceiling for everything mounted at once, in MB. Measured at 55.6.
 *
 * Headroom for a photograph or two, not for a camera-resolution drop-in — which
 * the per-image cap below catches on its own anyway.
 */
const TOTAL_BUDGET_MB = 65

/**
 * Decoded ceiling for any ONE image, in MB.
 *
 * The per-image cap is the more useful half in practice: the total can creep up
 * honestly as the site grows, but a single image over this is always a file that
 * was dropped in at camera resolution. It is also what names the offender, which
 * is the whole reason `lint:palette` exists in the form it does.
 */
const PER_IMAGE_BUDGET_MB = 8

const MB = 1024 * 1024

interface Decoded {
  src: string
  w: number
  h: number
  bytes: number
}

/** Every `<img>` currently in the DOM that has actually decoded something. */
async function decodedImages(page: Page): Promise<Decoded[]> {
  return page.evaluate(() =>
    [...document.images]
      .filter((img) => img.complete && img.naturalWidth > 0)
      .map((img) => ({
        src: new URL(img.currentSrc || img.src).pathname,
        w: img.naturalWidth,
        h: img.naturalHeight,
        bytes: img.naturalWidth * img.naturalHeight * 4,
      })),
  )
}

/**
 * Walk the whole document so every lazy image has had its chance to load.
 *
 * In steps of most-of-a-viewport rather than one jump to the bottom: `loading`
 * is `lazy` everywhere, and a single jump would skip past most of the page
 * without ever intersecting it — which would pass this spec by measuring
 * nothing. The reel needs the scroll for its own sake too.
 */
async function walkThePage(page: Page) {
  const height = await page.evaluate(
    () => document.documentElement.scrollHeight,
  )
  const step = await page.evaluate(() => Math.round(window.innerHeight * 0.8))
  for (let y = 0; y <= height; y += step) {
    await scrollTo(page, y)
  }
  await scrollTo(page, height)
  // Lazy images decode off the main thread; give the last screenful a beat to
  // land rather than measuring a page that is still fetching.
  await page.waitForLoadState('networkidle')
}

function report(images: Decoded[]): string {
  return [...images]
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, 10)
    .map((i) => `  ${(i.bytes / MB).toFixed(2)} MB  ${i.w}x${i.h}  ${i.src}`)
    .join("\n")
}

test.describe('decoded image budget', () => {
  test('the whole page stays inside its decoded-bitmap budget', async ({
    page,
  }, info) => {
    // The phone is the viewport that matters here — it is the one whose browser
    // kills the tab — but the desktop runs it too: the images are one set for
    // both, so an oversized file dropped in is oversized in both projects, and a
    // desktop-only regression would otherwise pass unseen until someone
    // happened to run the phone project.
    await gotoBooted(page)
    await walkThePage(page)

    const images = await decodedImages(page)
    expect(images.length).toBeGreaterThan(0)

    /*
     * Summed over DISTINCT sources, not over elements.
     *
     * `PhotoPlate` mounts each photograph twice when it carries a backdrop — a
     * blurred ground and the picture over it, same URL — and the browser decodes
     * that source once and shares it between the two. Counting elements would
     * charge the cover slide 13 MB for the 6.5 MB it actually holds, which would
     * make this number wrong in the one direction that matters: a budget that
     * over-reports is a budget someone eventually raises to shut it up.
     */
    const bySource = new Map(images.map((i) => [i.src, i.bytes]))
    const totalMb = [...bySource.values()].reduce((sum, b) => sum + b, 0) / MB
    info.annotations.push({
      type: 'decoded',
      description: `${totalMb.toFixed(1)} MB across ${bySource.size} distinct sources`,
    })

    expect(
      totalMb,
      `Decoded bitmaps total ${totalMb.toFixed(1)} MB, over the ${TOTAL_BUDGET_MB} MB budget.\n` +
        `A bitmap costs width * height * 4 bytes however small the file is, so\n` +
        `re-encoding will not help — resize the source. Largest:\n${report(images)}`,
    ).toBeLessThan(TOTAL_BUDGET_MB)
  })

  test('no single image is oversized for where it is drawn', async ({
    page,
  }) => {
    await gotoBooted(page)
    await walkThePage(page)

    const over = (await decodedImages(page)).filter(
      (i) => i.bytes > PER_IMAGE_BUDGET_MB * MB,
    )

    expect(
      over,
      `Over ${PER_IMAGE_BUDGET_MB} MB decoded each:\n${report(over)}`,
    ).toEqual([])
  })

  test('the catch-game sprite is small enough to draw a catcher with', async ({
    page,
  }, info) => {
    // Not an `<img>` and so not in the sweep above: p5 loads it itself, which is
    // exactly how it stayed at 1920x1920 — 14.1 MB decoded — to be drawn at
    // about 100 CSS px. It is fetched here the same way the browser would.
    test.skip(
      !isPhone(info.project.name),
      'One check is enough; the file is shared.',
    )

    await gotoBooted(page)
    const size = await page.evaluate(async () => {
      const img = new Image()
      // Relative to baseURI, so this still resolves under the Pages subpath.
      img.src = new URL('img/game-charaters/lily.png', document.baseURI).href
      await img.decode()
      return { w: img.naturalWidth, h: img.naturalHeight }
    })

    const mb = (size.w * size.h * 4) / MB
    info.annotations.push({
      type: 'sprite',
      description: `${size.w}x${size.h}, ${mb.toFixed(2)} MB`,
    })

    /*
     * The exact dimensions, not just a budget, because `MemberGame`'s SPRITE_W
     * and SPRITE_CROP_H are the source rectangle it blits — they are expressed
     * in these pixels. A sprite resized without them is a sprite drawn from the
     * wrong rectangle, and the 'Made with MakeBead' watermark rides back into
     * frame. That failure looks like a rendering artefact, not like a wrong
     * number, so it is worth pinning rather than bounding.
     */
    expect(size).toEqual({ w: 480, h: 480 })
  })
})
