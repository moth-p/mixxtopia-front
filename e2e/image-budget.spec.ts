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
 * That WebP line is no longer hypothetical: `public/img` has since been
 * converted, 4.3 MB -> 1.83 MB on disk, and **the numbers this spec asserts did
 * not move by a single byte**. Keep it that way. If a re-encode ever appears to
 * change them, something was resized at the same time.
 *
 * It lives in Playwright rather than in `lint:tokens` because it needs a real
 * layout — which images are mounted depends on the viewport, on `loading='lazy'`
 * and on the reel's arrangement. The `grep`-able invariants stay in `lint:*`.
 */

/**
 * Decoded ceiling for everything mounted at once, in MB — one PER PROJECT, and
 * that split is new.
 *
 * The two viewports used to load the same bytes, so one number covered both.
 * They no longer do: `PhotoPlate` serves `img/events/narrow/` below
 * `NARROW_MEDIA`, so the phone mounts 15.8 MB of photographs where the desktop
 * mounts 34.2. A single cap sized for the desktop would leave the phone — the
 * viewport whose browser actually kills the tab — around 25 MB of slack it could
 * never use, which is a guard that cannot fail.
 *
 * Both measured off this spec's own `decoded` annotation rather than computed:
 * **44.8 MB desktop, 26.4 MB phone**, across 24 distinct sources each. Roughly
 * 15-20% headroom on top, which is a photograph or two and not a
 * camera-resolution drop-in — the per-image cap below catches that anyway.
 *
 * The figure here said `55.6` for a long time and no longer matched anything;
 * it was ~11 MB above what the page actually loaded even before the narrow
 * variants landed. Re-measure rather than nudge this the next time it is wrong:
 * the run prints the number.
 */
const TOTAL_BUDGET_DESKTOP_MB = 52
const TOTAL_BUDGET_PHONE_MB = 32

/**
 * Decoded ceiling for any ONE image, in MB.
 *
 * The per-image cap is the more useful half in practice: the total can creep up
 * honestly as the site grows, but a single image over this is always a file that
 * was dropped in at camera resolution. It is also what names the offender, which
 * is the whole reason `lint:palette` exists in the form it does.
 */
const PER_IMAGE_BUDGET_MB = 8

/**
 * The member modal's pop-out cut-outs, which no `<img>` sweep can see — see the
 * last test in this file for why the list is taken off the network.
 *
 * `POP_PHOTO_COUNT` mirrors `data/members.ts`. It is the one value here that is
 * a copy rather than a measurement, and it is a cheap one: a seventh photograph
 * added without updating it fails this spec loudly rather than quietly.
 */
const POP_PHOTO_COUNT = 7

/**
 * Ceiling on a cut-out's HEIGHT, which is the only axis that binds.
 *
 * `styles/features/members.css` draws every pop at
 * `height: calc(--pop-size * --pop-scale)` with `width: auto`, so a photograph's
 * width is whatever its aspect ratio makes it and a cap across it means nothing.
 * This spec asserted the LONG EDGE at 480 for exactly one commit, which is the
 * same mistake `memberPopUrl`'s note had been making for far longer — it let the
 * widest file in the set (472x347, comfortably inside the rule) look like an
 * offender while three genuinely tall ones sat outside it.
 *
 * `memberPopUrl` owns the real rule: `round(89.6 * 2.5 * popScale)`, which is
 * 302 at the largest override in the data (jiwoo's 1.35). This is a ceiling
 * rather than that rule, because the list below is taken off the network and
 * does not know each file's `popScale`.
 *
 * It is held at 378 — the ceiling from when `--pop-size` was 7rem — because the
 * shipped files have not been re-exported since, so tightening it now would
 * fail on files that are merely oversharp rather than wrong. Take it to 302
 * with that re-export. It still catches the failure that costs megabytes, which
 * is a camera-resolution file dropped into the folder.
 */
const POP_MAX_HEIGHT = 378
const POP_SET_BUDGET_MB = 2.6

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
    // kills the tab — but the desktop runs it too, and now for a sharper reason
    // than before. The two no longer load the same bytes: `PhotoPlate` serves
    // the narrow variants below `NARROW_MEDIA`, so the desktop is the only run
    // that ever sees the full-size photographs at all. A camera-resolution file
    // dropped into `img/events/` would be invisible to the phone project.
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

    const budget = isPhone(info.project.name)
      ? TOTAL_BUDGET_PHONE_MB
      : TOTAL_BUDGET_DESKTOP_MB

    expect(
      totalMb,
      `Decoded bitmaps total ${totalMb.toFixed(1)} MB on ${info.project.name}, ` +
        `over its ${budget} MB budget.\n` +
        `A bitmap costs width * height * 4 bytes however small the file is, so\n` +
        `re-encoding will not help — resize the source. Largest:\n${report(images)}`,
    ).toBeLessThan(budget)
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
      img.src = new URL('img/game-charaters/lily.webp', document.baseURI).href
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

  /*
   * The other blind spot in the sweep above, and it is the same shape as the
   * sprite's: `document.images` can only see `<img>` elements, and `MemberPops`
   * warms the whole set through bare `new Image()` calls (WARM_DELAY_MS after
   * the dialog opens) so the decode gate has nothing left to wait for by the
   * time a finger reaches the button. Seven files land, none of them mounted,
   * all of them decoded — invisible to both tests above.
   *
   * The list is taken from the NETWORK rather than written out here. The
   * alternative is copying `popsDir` and POP_PHOTO_COUNT out of
   * `data/members.ts`, which would be a second copy of a table that already
   * exists and would keep passing after someone added an eighth photograph. What
   * the page actually fetches is also the more honest question: this is a test
   * of the warm loop, not of the directory listing.
   */
  test('the member modal warms only its own cut-outs, at cut-out size', async ({
    page,
  }, info) => {
    test.skip(
      !isPhone(info.project.name),
      'One check is enough; the files are shared between projects.',
    )

    const requested = new Set<string>()
    page.on('request', (request) => {
      const { pathname } = new URL(request.url())
      if (pathname.includes('/img/members-detail-btn/')) requested.add(pathname)
    })

    await gotoBooted(page)
    // `Lily` is a proper noun and so is not translated — the site opens in 繁中,
    // and a locator keyed on any translated string would have to know that.
    // Same call `member-game.spec.ts` makes.
    await page.getByRole('button', { name: /Lily/ }).first().click()
    await expect(page.getByRole('dialog')).toBeVisible()

    // Polled rather than slept: WARM_DELAY_MS is 900ms today, and a fixed wait
    // here would silently become a race the day it is tuned.
    await expect
      .poll(() => requested.size, { timeout: 15_000 })
      .toBe(POP_PHOTO_COUNT)

    const pops = await page.evaluate(async (paths: string[]) => {
      const out: { src: string; w: number; h: number }[] = []
      for (const path of paths) {
        const img = new Image()
        // Against `baseURI`, so this still resolves under the Pages subpath.
        img.src = new URL(path, document.baseURI).href
        try {
          await img.decode()
        } catch {
          continue
        }
        out.push({ src: path, w: img.naturalWidth, h: img.naturalHeight })
      }
      return out
    }, [...requested])

    expect(pops.length).toBe(POP_PHOTO_COUNT)

    const totalMb = pops.reduce((sum, p) => sum + p.w * p.h * 4, 0) / MB
    info.annotations.push({
      type: 'pops',
      description: `${totalMb.toFixed(2)} MB across ${pops.length} warmed cut-outs`,
    })

    /*
     * Per-file, on HEIGHT and not on bytes, because height is the axis
     * `--pop-size` actually pins — see POP_MAX_HEIGHT. A byte cap would let a
     * very wide file through on the strength of being short, which is the same
     * blind spot from the other direction.
     */
    const oversized = pops.filter((p) => p.h > POP_MAX_HEIGHT)
    expect(
      oversized,
      `Taller than ${POP_MAX_HEIGHT}px:\n` +
        oversized.map((p) => `  ${p.w}x${p.h}  ${p.src}`).join('\n') +
        `\nThese are drawn at 2.5x --pop-size (5.6rem), so the rule is\n` +
        `round(89.6 * 2.5 * popScale) — 224px unless the photograph has an\n` +
        `override in data/members.ts. Width is \`auto\` and never binds.`,
    ).toEqual([])

    /*
     * And the set as a whole, which is the number that reaches the memory pool.
     * Seven cut-outs are decoded in one burst while a WebGL context is live and
     * the page's own images are still resident. The worst member is jiwoo, at
     * **2.27 MB** once every file is held to the height rule — it was 3.92 while
     * the set was drifting between 1.74x and 4.04x. The budget leaves room for
     * one more photograph, not for a re-shoot.
     *
     * `Lily` is the member this opens, and hers is the LIGHTEST set at 1.78 MB,
     * so this passes with more margin than the name suggests. That is a known
     * weakness of testing one member: the guard is really the per-file height
     * cap above, which every file must satisfy whichever modal is opened.
     */
    expect(
      totalMb,
      `The warmed set decodes to ${totalMb.toFixed(2)} MB, over the ` +
        `${POP_SET_BUDGET_MB} MB budget.\n` +
        pops.map((p) => `  ${p.w}x${p.h}  ${p.src}`).join('\n'),
    ).toBeLessThan(POP_SET_BUDGET_MB)
  })
})
