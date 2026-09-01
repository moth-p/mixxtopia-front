import { defineConfig, devices } from '@playwright/test'

// `vite preview` reads PORT from vite.config.ts. The DEV server pins $PORT (default
// 8443) with strictPort, so giving the suite its own port is what stops a dev server
// left running from colliding with - or being silently reused as - the build under test.
const PORT = 4173
const BASE_URL = `http://localhost:${PORT}`

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,

  /*
   * 60s, not the 30s default. Every page here boots a WebGL scene and downloads
   * a 5.87 MB model before the gate opens, then scrolls a document several
   * viewports tall. Measured: the intermittent failures in this suite were all
   * `Test timeout of 30000ms exceeded` under worker contention - never an
   * assertion - so the budget was the bug, and raising it fixes the cause
   * rather than hiding it.
   */
  timeout: 60_000,

  /*
   * Capped at 2 locally rather than the default 50% of cores. The constraint
   * here is a WebGL context and a model download PER PAGE, not CPU, so more
   * workers buy contention rather than throughput.
   */
  workers: process.env.CI ? 1 : 2,

  // No retries locally: a flaky spec here is a spec to fix, not to paper over. CI
  // gets one, because a cold runner genuinely loses the odd first paint.
  retries: process.env.CI ? 1 : 0,

  // `forbidOnly` stops a stray .only from silently reducing CI to one spec.
  forbidOnly: !!process.env.CI,

  reporter: process.env.CI ? [['html'], ['github']] : [['list']],

  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },

  // The two viewports every measurement in CLAUDE.md was taken at, and they are not
  // decoration: the code genuinely branches at the 48rem breakpoint. Above it the
  // events reel is a pinned horizontal filmstrip; below it useReel does not run at all
  // and the frames stack vertically, eating each other with position: sticky. A
  // desktop-only suite tests half of section 05.
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'mobile',
      use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, isMobile: false },
    },
  ],

  // preview, not dev: the suite should exercise the built bundle, which is what both
  // hosts actually serve. reuseExistingServer locally so a preview already up is not
  // fought over; never in CI, where a stale server would test the wrong build.
  webServer: {
    // CI builds in its own step, so the build failure surfaces there as a build
    // failure rather than here as a confusing webServer timeout - and the bundle
    // is not built twice. Locally the build is folded in so `npm run test:e2e`
    // works from a clean checkout with no dist/.
    command: process.env.CI
      ? `PORT=${PORT} npm run preview`
      : `npm run build && PORT=${PORT} npm run preview`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    stdout: 'ignore',
    stderr: 'pipe',
  },
})
