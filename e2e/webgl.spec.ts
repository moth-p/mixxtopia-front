import { expect, test, type Page } from '@playwright/test'
import { gotoBooted, isPhone, settled } from './helpers'

/*
 * The two things `SubmarineCanvas` does for a memory-constrained browser, and
 * neither of them was covered by anything.
 *
 * Both are about the same device and the same failure. iOS Safari reclaims GPU
 * memory under pressure — see **The decoded-image budget** in CLAUDE.md — which
 * shows up here as a capped drawing buffer on the way in and a lost context on
 * the way out. The cap is a performance choice and a regression would be
 * invisible; the recovery is a CORRECTNESS requirement and a regression would
 * look like a broken model rather than like a lost context, which is the kind of
 * bug that gets chased in the wrong file for a day.
 *
 * `deviceScaleFactor: 3` is what makes the first half a real test. The suite's
 * two projects both run at DPR 1 by default, so `Math.min(devicePixelRatio, ...)`
 * would be satisfied by the ratio rather than by either ceiling and the assertion
 * would pass against a renderer with no cap in it at all. Three is what an iPhone
 * actually reports.
 *
 * Reduced motion is emulated for a second reason here beyond the short boot: it
 * switches the idle spin and the loiter off, so a parked submarine draws NOTHING
 * once it has settled. That quiescence is what lets the draw counter below mean
 * "this restore rendered" rather than "the scene happened to be animating".
 */
test.use({
  contextOptions: { reducedMotion: 'reduce' },
  deviceScaleFactor: 3,
})

/** The renderer's effective ceiling, per `SubmarineCanvas`'s own constants. */
const MAX_PIXEL_RATIO_PHONE = 1.5
const MAX_PIXEL_RATIO = 2
const MAX_BUFFER_PX = 2048

/**
 * Count every draw the page issues, from outside the page.
 *
 * Deliberately NOT a counter added to `SubmarineCanvas` and published as an
 * attribute, which is how this suite asserts everything else: the component owns
 * a WebGL context and must never re-render, and production code should not grow
 * instrumentation that exists only for a test. Wrapping the GL prototypes in an
 * init script measures the same thing one layer down and ships nothing.
 *
 * It must be installed before any page script runs, so it goes in
 * `addInitScript` rather than `evaluate`.
 */
async function countDraws(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const probe = window as unknown as { __draws: number }
    probe.__draws = 0

    const protos: unknown[] = []
    if (typeof WebGLRenderingContext !== 'undefined') {
      protos.push(WebGLRenderingContext.prototype)
    }
    if (typeof WebGL2RenderingContext !== 'undefined') {
      protos.push(WebGL2RenderingContext.prototype)
    }

    const names = [
      'drawArrays',
      'drawElements',
      'drawArraysInstanced',
      'drawElementsInstanced',
    ]

    for (const proto of protos) {
      const target = proto as Record<string, unknown>
      for (const name of names) {
        const original = target[name]
        if (typeof original !== 'function') continue
        const call = original as (...args: unknown[]) => unknown
        target[name] = function (this: unknown, ...args: unknown[]) {
          probe.__draws += 1
          return call.apply(this, args)
        }
      }
    }
  })
}

const draws = (page: Page): Promise<number> =>
  page.evaluate(() => (window as unknown as { __draws: number }).__draws)

/** The scene stops drawing once the parked sub has settled; wait for that floor. */
const quiesced = (page: Page): Promise<number> => settled(() => draws(page))

test.describe('the submarine canvas under memory pressure', () => {
  test('renders again after the GL context is lost and restored', async ({
    page,
  }) => {
    await countDraws(page)
    await gotoBooted(page)

    // Parked in the hero, on screen, with reduced motion holding it still.
    const quiet = await quiesced(page)
    expect(quiet, 'the scene should have drawn at least once by now').toBeGreaterThan(0)

    /*
     * Listeners of our own, counting the pair. The component and three both
     * already listen; adding a third changes nothing, and order does not matter
     * for counting. The extension object is STASHED rather than re-fetched:
     * `getExtension` returns null on a lost context, so the handle to restore it
     * with has to be taken while the context is still alive.
     */
    const armed = await page.evaluate(() => {
      const canvas = document.querySelector('canvas')
      if (!canvas) return false
      const gl =
        canvas.getContext('webgl2') ?? canvas.getContext('webgl')
      if (!gl) return false
      const extension = gl.getExtension('WEBGL_lose_context')
      if (!extension) return false

      const probe = window as unknown as {
        __lost: number
        __restored: number
        __ext: WEBGL_lose_context
      }
      probe.__lost = 0
      probe.__restored = 0
      probe.__ext = extension
      canvas.addEventListener('webglcontextlost', () => {
        probe.__lost += 1
      })
      canvas.addEventListener('webglcontextrestored', () => {
        probe.__restored += 1
      })
      return true
    })
    expect(armed, 'WEBGL_lose_context should be available in Chromium').toBe(true)

    // ---- lose it -----------------------------------------------------------
    await page.evaluate(() =>
      (window as unknown as { __ext: WEBGL_lose_context }).__ext.loseContext(),
    )
    await page.waitForFunction(
      () => (window as unknown as { __lost: number }).__lost > 0,
    )

    /*
     * Nothing may draw while the context is dead. three's `render()` is a no-op
     * in that state, so this cannot fail by drawing — what it pins is that the
     * loop PARKED rather than spinning against a canvas that cannot paint,
     * which is the half `onContextLost` is responsible for.
     */
    const whileLost = await settled(() => draws(page))
    expect(
      whileLost,
      'no draw call should be issued while the context is lost',
    ).toBe(quiet)

    // ---- give it back ------------------------------------------------------
    await page.evaluate(() =>
      (window as unknown as { __ext: WEBGL_lose_context }).__ext.restoreContext(),
    )
    await page.waitForFunction(
      () => (window as unknown as { __restored: number }).__restored > 0,
    )

    /*
     * THE assertion, and the reason this file exists.
     *
     * No scroll, no resize, no pointer — nothing that would ask for a frame on
     * the reader's behalf. `onContextRestored` has to call `requestRender()` and
     * `play()` itself, because a restore sets no state that the loop would
     * otherwise notice: the pose has not changed, so the transform guard writes
     * nothing and `needsRender` stays false forever. Drop either call and the
     * submarine stays blank until the reader happens to scroll, which reads as a
     * model that failed to load.
     *
     * Under reduced motion the scene is quiescent, so the expected recovery is
     * exactly one more draw. Asserting `>` rather than `=== quiet + 1` leaves
     * room for three's own re-initialisation to draw as well.
     */
    await page.waitForFunction(
      (floor) => (window as unknown as { __draws: number }).__draws > floor,
      whileLost,
      { timeout: 5_000 },
    )
  })

  /*
   * That the packed model actually decodes, which nothing else here can tell you.
   *
   * The GLB is built with `gltfpack -cc`, so it carries EXT_meshopt_compression
   * and `SubmarineCanvas` must hand GLTFLoader a MeshoptDecoder. Drop that one
   * import and the load fails — and the failure is SILENT by design: the error
   * handler still calls `reportModelReady()`, because a missing model must not
   * take the hero down with it or the boot gate would never open.
   *
   * So the site keeps working with no submarine in it, and every other spec in
   * this suite still passes: `flight` asserts the LAYER's transform, which the
   * loop writes whether or not anything is inside it, and `voyage` berths that
   * same empty box on the pad. An asset repacked without the import, or the
   * import dropped without repacking the asset, would sail through all of them.
   *
   * Two independent signals, because either alone is weak: the loader's own
   * console error, and the fact that an empty scene issues no draw calls at all
   * (three clears the buffer and returns, so `drawElements` is never reached).
   */
  test('decodes the meshopt-packed model and gets it into the scene', async ({
    page,
  }) => {
    const errors: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    page.on('pageerror', (error) => errors.push(error.message))

    await countDraws(page)
    await gotoBooted(page)

    const drawn = await quiesced(page)

    expect(
      errors.filter((e) => /SubmarineCanvas|glTF|meshopt|GLTF/i.test(e)),
      'the model failed to load — if the GLB was repacked, check that\n' +
        "SubmarineCanvas still calls setMeshoptDecoder, and vice versa",
    ).toEqual([])

    expect(
      drawn,
      'no geometry was drawn. The renderer is alive (the buffer test passes),\n' +
        'so an empty scene means the GLB never reached it.',
    ).toBeGreaterThan(0)
  })

  test('caps the drawing buffer below the device pixel ratio', async ({
    page,
  }, info) => {
    await gotoBooted(page)

    const buffer = await page.evaluate(() => {
      const canvas = document.querySelector('canvas')
      if (!canvas) return null
      return {
        bufferW: canvas.width,
        bufferH: canvas.height,
        cssW: canvas.clientWidth,
        cssH: canvas.clientHeight,
        dpr: window.devicePixelRatio,
      }
    })

    expect(buffer, 'the WebGL canvas should be mounted').not.toBeNull()
    if (!buffer) return

    // If the emulation ever stops taking, every assertion below passes
    // vacuously — the trap `bootReady` documents. Pin it first.
    expect(buffer.dpr, 'deviceScaleFactor: 3 should be in effect').toBe(3)
    expect(buffer.cssW).toBeGreaterThan(0)

    // three floors the buffer (`Math.floor(width * pixelRatio)`), so the
    // effective ratio read back is never above the one that was set.
    const ratio = buffer.bufferW / buffer.cssW
    const ceiling = isPhone(info.project.name)
      ? MAX_PIXEL_RATIO_PHONE
      : MAX_PIXEL_RATIO

    info.annotations.push({
      type: 'buffer',
      description:
        `${buffer.bufferW}x${buffer.bufferH} from ${buffer.cssW}x${buffer.cssH} CSS px ` +
        `= DPR ${ratio.toFixed(2)} at devicePixelRatio ${buffer.dpr}`,
    })

    expect(
      ratio,
      `The drawing buffer is at DPR ${ratio.toFixed(2)}, over the ${ceiling} cap.\n` +
        `Buffer bytes scale with the SQUARE of this, so DPR 3 costs 4x DPR 1.5 —\n` +
        `which on a phone is memory taken from the same pool that decides whether\n` +
        `iOS Safari keeps the tab. See MAX_PIXEL_RATIO_PHONE in SubmarineCanvas.`,
    ).toBeLessThanOrEqual(ceiling)

    // The third ceiling, which binds on a very wide canvas rather than a dense one.
    expect(Math.max(buffer.bufferW, buffer.bufferH)).toBeLessThanOrEqual(MAX_BUFFER_PX)
  })
})
