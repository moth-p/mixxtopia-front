# Testing — what the suites pin, and what they learned the hard way

Split out of `CLAUDE.md`, which keeps the command list, the two viewports, the five
unit-tested modules and the five Playwright rules as one-liners. Read this before adding a
spec, changing a budget, or debugging an intermittent failure.

---

## Why `lint:palette` exists

**`lint:palette` exists because that pair failed silently once.** The catch-game's palette
crosses from CSS into JS *by name* — `game/palette.ts`'s `TOKENS` lists the custom properties
`readPalette()` will look up — and nothing type-checks a name against
`styles/tokens/game.css`. A name with no declaration behind it resolves to `MISSING`, which is
`transparent`, so the symptom is invisible ink rather than an error. Four stops went out of
the CSS while `TOKENS` still named them, and because three were read only by the win
fireworks and by the catcher's sprite-failure fallback, nothing looked wrong until a win
screen played with half its bursts missing. The check greps one list against the other and
names the offending token.

---

## The two specs that are not about behaviour

**`e2e/image-budget.spec.ts` is the one spec that is not about behaviour.** It measures decoded
bitmap memory, which nothing else on this list can see — see **The decoded-image budget** (`docs/asset-budget.md`)
for what it is guarding and why a `grep` cannot do it.

**`e2e/webgl.spec.ts` is its companion for the OTHER pool.** The image budget guards system
memory; this one guards the GPU's, from both ends — the drawing buffer's ceiling on the way in,
and the recovery from a lost context on the way out. The second half is not a performance test
at all: a restore that never asks for a frame leaves a permanently blank canvas, which is a
correctness bug wearing a rendering bug's clothes.

---

## Testing

Vitest over the pure modules, Playwright over everything that needs a real scroll. Both are
`devDependencies`; the bundle is unchanged.

**Only five modules are unit-tested, and that is the whole list on purpose.** `flight/path.ts`,
`events/reel.ts`, `i18n/segment.ts`, `theme/accent.ts` and `game/catch.ts` are the site's only
DOM-free logic — plus `data/*` for locale completeness. `game/catch.ts` was written that way in
order to qualify: the catch-game's rules are the one part of it a jsdom test can hold honestly,
so they were kept out of the p5 sketch entirely. Everything else reaches for `document`, `matchMedia` or a
`ResizeObserver`, and a jsdom test of a scroll-linked layout asserts jsdom's zero-height boxes
rather than the site. Specs are colocated as `src/**/*.test.ts`.

**What the unit specs actually pin is relationships, not measurements.** Purity above all —
a forward sweep and a backward sweep must agree *exactly*, which is a tripwire for the day
someone reintroduces an accumulator. Then: leg 2's entry is off the left edge for **any** pad
position, swept across the viewport at both widths, so the flight's one discontinuity stays
invisible without anyone remembering to re-check it; the reel's plateau is flat to the bit;
`departurePose` scores no landing blends; `slideTone(undefined)` stays `undefined`; and
`巡演 EPISODE` keeps the space that CSS would otherwise strip. Constants are **imported**
(`DWELL_RATIO`, `LAUNCH_BLEND_END`, …) rather than copied out of this file — a spec that
writes `0.3` inline stops testing the code the day someone tunes it.

**Playwright runs two viewports, 1440x900 and 390x844, and that is not decoration.** The code
genuinely branches at `48rem`: above it the reel is a pinned filmstrip, below it `useReel` does
not run at all and the frames stack. Reel specs `test.skip` on the side that does not apply, and
the phone gets its own spec asserting the static fallback. Nine files: `boot`, `theme-lang`,
`flight`, `reel`, `voyage`, `gotop`, `member-game`, `image-budget`, `webgl`. (There was a
tenth, `crash-tell`; it went with the diagnostic it covered — see **The decoded-image budget** (`docs/asset-budget.md`).

**`e2e/webgl.spec.ts` is the only spec that overrides the projects' device pixel ratio, and
that is what makes it a test rather than a tautology.** Both projects run at DPR 1, so
`Math.min(devicePixelRatio, MAX_PIXEL_RATIO_PHONE, …)` is satisfied by the *ratio* — an
assertion about the cap would pass against a renderer with no cap in it at all. It sets
`deviceScaleFactor: 3`, which is what an iPhone reports, and then reads the ceiling back off
the DOM as `canvas.width / canvas.clientWidth` rather than reaching for a renderer it cannot
see. It pins `devicePixelRatio === 3` first, because if the emulation ever stops taking, every
assertion after it passes vacuously — the trap `bootReady` documents from the other side.

**Its other half counts DRAW CALLS, and it counts them from outside the page.** The obvious
form is a counter in `SubmarineCanvas` published as an attribute, the way this suite asserts
everything else — but that component must never re-render and should not grow instrumentation
that exists only for a test, so the spec wraps the `WebGL*RenderingContext` prototypes in an
`addInitScript` instead. Same measurement, one layer down, and nothing ships. It also emulates
reduced motion for a reason beyond the short boot: that switches the idle spin and the loiter
off, so a parked submarine settles to drawing *nothing* — and that quiescence is the whole
reason the counter means "this restore rendered" rather than "the scene was animating anyway".
The assertion that matters is the one taken with **no scroll, resize or pointer**: a restore
changes no pose, so nothing would set `needsRender` on the reader's behalf. Drop either call in
`onContextRestored` and the sub stays blank until someone happens to scroll.

**Assert what the page publishes, never pixels.** This site writes its work into attributes and
custom properties on purpose — `data-theme`, `data-lang`, `data-voyage-depart`, `data-eaten`,
`--reel-offset` — and those are stable where a screenshot of a WebGL scene is not.

Five things the suite learned the hard way, all of them worth keeping:

- **`bootReady` waits for `<main>` to lose `inert`, not for `data-loading` to be absent.**
  That attribute is written by `LoadingProvider`'s *effect*, not by an inline script, so
  between navigation and React's first commit it is simply missing — and a wait for its
  absence passes vacuously before the app has mounted. That hid a broken measurement once.
- **Most specs emulate `prefers-reduced-motion`,** which runs the boot on `REDUCED_STEP_MS`
  (120) rather than `BOOT_STEP_MS` (900): ~1.5s instead of ~7.7s. `boot.spec.ts` is the
  exception, because the boot is what it is testing. As of Playwright 1.62 the option lives
  under `contextOptions`, not at the top level.
- **The reduced-motion check is a computed duration, not a stopwatch.** An earlier version
  timed a reduced boot against a full one; the ~4.7s gap is real, but a loaded runner
  compresses the *measurement* and the test failed while the behaviour was correct. It now
  reads `animation-duration` off a probe element and asserts `< 1ms`. Note Chrome serialises
  `0.01ms` as `1e-05s`, so parse it rather than string-comparing.
- **The per-test timeout is 60s and workers are capped at 2.** Every page boots a WebGL scene
  and downloads the model. Every intermittent failure in this suite was
  `Test timeout of 30000ms exceeded` under contention — never an assertion — so the budget
  was the bug. More workers buy contention, not throughput.
- **A one-shot DOM read right after `goto` must wait for its element first.** The site moved
  from a Vite SPA to Next.js with `dynamic(..., { ssr: false })`, so the App chunk now mounts
  *after* the `load` event: the HTML is only the shell. `boot.spec.ts` read `header`'s
  visibility once, immediately after `goto`, and found nothing there yet. It now waits for
  `header` to be attached before that single read. Polling assertions and `bootReady` were
  never affected; it is the one-shot read that has no retry to fall back on.

`grep`-able invariants live in `npm run lint:tokens` rather than in a spec, because a shell
one-liner that names the offending file beats a test that says `expected [] to equal [...]`.


---

## Why nothing gates the deploy

`ci.yml` runs exactly these, cheapest first, on every pull request and every push to `main`,
and it is now the **only** workflow — deployment moved to Cloudflare Pages' git integration,
so no workflow holds deploy credentials any more.

**Which means nothing gates the deploy on these passing, and that is a real change.** There
used to be a `deploy-pages.yml` that repeated `lint:tokens`, `lint:palette` and `npm test`
before it built, so a stray hex or a failing unit test could not reach the live site by that
route. Cloudflare builds from the push independently: it runs `npm run build` and therefore
typechecks, but it runs neither the lint checks nor either test suite. **A red `ci.yml` beside
a green Cloudflare deploy is possible and means the checks failed** — read CI before trusting
the live URL. The `deploy-cloudflare` skill says so as its first step.
