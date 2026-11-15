# CLAUDE.md — NMIXX Branding Site

Project memory. Read this before making changes.

This file holds the **rules**: the invariants a change can violate, the layout map, the
conventions and the verification commands. The **reasoning** — the measurements, the reversed
decisions, the bugs already paid for — lives in `docs/`, one file per subject. Every one of
those notes is the surviving record of something that broke once; read the relevant `docs/`
file before changing the thing it describes.

| Doc | Read before touching |
|---|---|
| `docs/submarine-flight.md` | `flight/`, `SubmarineCanvas`, either dock |
| `docs/events-reel.md` | `components/events/`, `useReel`, `useLayerFloat`, `useSlideHeights` |
| `docs/member-game.md` | `game/`, `MemberGame.tsx`, `tokens/game.css` |
| `docs/bon-voyage.md` | `VoyageSection`, `VoyageDock`, `SocialRail` |
| `docs/ui-chrome.md` | `Nav`, `SectionBar`, go-to-top, `useReveal`, `useCarousel`, `useScrollToCentre` |
| `docs/design-system.md` | tokens, dialog entrances, the cascade, the host history |
| `docs/i18n-and-fonts.md` | copy, a new language, a `<link>` in `app/layout.tsx` |
| `docs/asset-budget.md` | anything under `public/` |
| `docs/testing.md` | adding a spec, changing a budget, an intermittent failure |
| `docs/dependencies.md` | adding or removing a dependency |

Companion docs: **`project-scope.md`** (what exists / what doesn't) and **`tech-stack.md`**
(design system + conventions, the detailed reference).

---

## What this is

A single-page NMIXX brand site: React 19 + TypeScript + Tailwind CSS v4 + Next.js 16 (App Router, static export). It was a Vite SPA until the
`refactor/nextjs` branch; Vite 8 survives only as a dev dependency, for Vitest and `vite preview`
(Playwright's `webServer`).
Blueprint / terminal-HUD aesthetic. Light and dark themes.

One page, six scroll-linked sections (VISUAL, CONCEPT, MEMBERS, ALBUMS, EVENTS, BON VOYAGE),
behind a boot loading gate. There are no other routes — see `project-scope.md` §5 for what is
out of scope.

---

## The one rule that matters most

> **Never put a colour value in a `.tsx` file.**

All colour, spacing-chrome, typography, and motion values are CSS tokens in **`src/styles/`**.
Components use Tailwind utilities generated from those tokens (`bg-page`, `text-ink`,
`border-line`, `font-title`, `animate-glitch`, …). To add a colour: a token in
`styles/tokens/light.css` **and** `styles/tokens/dark.css`, registered in
`styles/tokens/registry.css`, then use the generated utility.

`grep -rn "#[0-9a-fA-F]\{3,6\}" src/` should match **only `src/styles/tokens/`**.

**A FEATURE file declares no colour either.** `--shadow-theme-over` is the only token declared
in both the light `:root` and `[data-theme='dark']`, and those two selectors **tie** on
specificity (0,1,0) — source order alone breaks it. `tokens/dark.css` loads after
`tokens/light.css`, so the dark value wins; move that light declaration into a later-loading
feature file and light mode's white halo would win in dark mode. This is why the reel's inks
live in `tokens/light.css` rather than beside the reel geometry they belong to by subject.

**The `style` prop stamps a CSS custom property, or it is not used.** A `.tsx` declares no CSS,
not just no colour.

**The exception is the whole point of the rule.** Stamping is how per-instance data crosses into
CSS when CSS cannot know it — `--slide-i`, `--icon-i`, `--depth`, `--layer-*`, `--plate-accent`,
`--score-*`, `--orbit-deg`, `--events-frames`. Every one is a number the data owns and a
stylesheet cannot reach.

**The test is the property NAME, and it is mechanical.** `style={{ '--depth': 0.4 }}` is data
crossing into CSS; `style={{ transform: 'rotate(90deg) translateY(-148px)' }}` is a stylesheet
written in the wrong language. It is also a **cascade** bug: an inline declaration outranks every
rule in `src/styles/` short of `!important`, so it silently wins arguments it was never meant to
be in. That killed the events layers' phone composition for as long as it had been commented.

**Imperative writes are deliberately NOT covered** — `useReel`'s `rail.style.transform`,
`SubmarineCanvas`'s layer transform, `useCarousel`'s `--ring-angle`, `Footer`'s `--footer-h`,
`useSlideHeights`' `--slide-h`, `useCopyRise`'s `--copy-rise`, `flowTop`'s stick-neutralising.
Those are per-frame or measured-value writes from a render loop. The rule is about the JSX prop.

`npm run lint:inline-style` enforces it — a tripwire, not a proof: it reads each prop up to the
first `}`, so a declaration hidden behind a `${…}` slips past.
→ `docs/design-system.md` for the cascade story and the linter's limits.

**There are exactly TWO exceptions, and they are the same exception**: a canvas cannot consume a
CSS custom property, so the values have to cross into JS.
`SubmarineCanvas.tsx` reads the `--model-*` tokens with `getComputedStyle` (a WebGL light cannot
take a `var()`) — the only component that subscribes to `useTheme()` and the only one a theme
switch re-renders. `game/palette.ts` reads the `--game-*` tokens the same way but **once per game
rather than per frame**, because none of those tokens has a dark twin, so a theme switch cannot
invalidate the read. In both cases the hex values still live only under `styles/tokens/`.
**A third of these wants a hard look first.**

---

## Design system essentials

Two layers, split across `src/styles/tokens/`:

```css
:root                { --surface-page: #f4f6ff; }   /* Layer 1: raw, light  */
[data-theme='dark']  { --surface-page: #050a14; }   /* Layer 1: raw, dark   */

@theme inline {                                      /* Layer 2: registration */
  --color-page: var(--surface-page);                 /* -> bg-page, text-page */
}
```

### ⚠️ `@theme inline` is load-bearing

Plain `@theme` **snapshots values at build time**. A themed colour declared that way compiles to
a fixed hex and will **silently stop responding to dark mode**. Always use `@theme inline` for
anything that must follow the theme.

### How theming switches

`ThemeProvider` writes `data-theme` on `<html>`. That's it — CSS does the rest, and **a theme
switch re-renders nothing**. No component reads a colour in JS.

Resolution order: `localStorage['nmixx-theme']` → OS `prefers-color-scheme` → light. An inline
script in `src/app/layout.tsx` applies it **before first paint** (no flash). While no explicit choice is
stored, the app keeps following live OS changes.

### Brand accents are slots, not strings

`Accent = 'brand' | 'brand-mid' | 'brand-light'`. `data/` stores the slot; `accentVar()`
(`theme/accent.ts`) resolves it to `var(--brand-*)`. Keeps content free of presentation values.

### `--tracking-copy` is applied by hand, per call site

0.05em (`styles/tokens/registry.css` is the authority), on every `--font-body` text bar the
`MemberModal` and `AlbumPopover` close buttons — `letter-spacing` is applied after *every*
character, so a lone ✕ in a centred box is pushed half a step off centre. It is per call site
rather than a base rule because `body` sets `--font-body`, so a `letter-spacing` beside it would
be inherited by the display faces too. Keep the value small: it is inherited by Han and Hangul.
→ `docs/design-system.md`.

### The dialogs rise on `animate-rise-in`, not `animate__fadeInUp`

`MemberModal` and `AlbumPopover` open on a local keyframe (`riseIn`, knobs in
`styles/motion.css`). animate.css's `fadeInUp` translates 100% of the element's *own* height —
on a panel capped at `max-h-[80vh]` that is a launch from the bottom of the screen. Don't
"simplify" it back to the library class. `menuIn` is its sibling for the nav's drop menu and
starts *above* its resting place. The `both` fill mode is load-bearing: `prefers-reduced-motion`
cuts every animation to 0.01ms, so the panel must land on the keyframe's `to` state.
→ `docs/design-system.md` for the modal's two widths, two heights, and the dossier layout.

### `wire-corners`

The signature corner brackets. Eight background gradients on **one** `::before` — not four
`<div>`s. Tune with `--wire-color`, `--wire-size`, `--wire-weight`. Use via `<WireBox>`.

---

## Layout

```
src/
  app/             the Next.js App Router entry — layout.tsx (server component: the <head>, the
                   two pre-paint scripts), page.tsx, ClientApp.tsx (the ONLY 'use client')
  base.ts          BASE_URL ('/') — must equal next.config's basePath
  App.tsx          ThemeProvider + Shell (page state, nav, main, footer)
  index.css        the barrel — @import lines and comments only. THE ORDER IS
                   LOAD-BEARING; the header comment says which three pairs and why
  styles/          ★ the entire design system
    variants.css     the two @custom-variants (dark, loaded)
    motion.css       cross-cutting motion knobs (animate.css's, --rise-*, --menu-*)
    tokens/          brand.css · light.css · dark.css (Layer 1 raw values),
                     game.css (the catch-game's palette — the one token file with
                     no dark twin, deliberately; its header says why),
                     chrome.css (nav/sectionbar/gotop geometry),
                     registry.css (Layer 2 — the one @theme inline block)
    keyframes.css    every @keyframes on the site
    base.css         reset, html/body, hidden scrollbars, the global reduced-motion cut
    utilities.css    grid-bg, wire-corners, marquee, rail-ticks, section-anchor,
                     orbit-dot, boot-bar-fill, boot-dock-shift, …
    features/        concept.css · albums.css · members.css · events.css ·
                     voyage.css — each owns its own geometry tokens AND the
                     rules that consume them
  types.ts         shared types
  theme/           ThemeProvider.tsx, accent.ts (accentVar + slideTone)
  data/            ★ all copy — site.ts, members.ts, albums.ts, events.ts, voyage.ts,
                   social.ts, ui.ts (chrome + component labels)
  hooks/           useReveal.ts (scroll reveal), useCarousel.ts (album ring rotation),
                   useActiveSection.ts (scroll spy + jump), useHideOnScroll.ts,
                   useScrollToCentre.ts (centre a card before its panel opens),
                   useReel.ts (scroll -> the events reel's transform),
                   useTypewriter.ts (word-by-word reveal clock),
                   viewport.ts (chromeHeight / prefersReducedMotion — not hooks)
  i18n/            LangProvider.tsx (language context, mirrors ThemeProvider),
                   resolve.ts (localize + useT + LANG_LABELS), segment.ts (the one
                   definition of a word - see Multilingual)
  flight/          path.ts (pure choreography maths) + anchors.ts (the two marker ids)
  events/         reel.ts (the dwell staircase — pure, no DOM, path.ts's sibling)
  game/            catch.ts (the catch-game's rules — pure, no DOM, reel.ts's sibling),
                   icons.ts (Iconify glyph -> canvas raster, + the colour table),
                   palette.ts (the one read of the --game-* tokens)
  components/ui/   WireBox, GridLabel, SectionHeader, ScanLine, Dot, Reveal,
                   ScrambleText, ScrambleWords
  components/members/ MemberModal, MemberPops, MemberGame (the p5 catch-game)
  components/albums/  AlbumCarousel, AlbumCard, AlbumPopover (the 3D ring)
  components/events/ EventsStrip, EventsSlide, EventsTitle, PhotoPlate (the pinned reel)
    slides/           Cover, Split, Duo, Statement, Layers + SlideCopyBlock
  components/three/   SubmarineCanvas (WebGL sub — rendered from App, not a section)
  components/layout/  Nav, SectionBar, Footer, ThemeToggle
  sections/        AnimationSection, ConceptSection, MembersSection, AlbumsSection,
                   EventsSection, VoyageSection
  views/           HomePage (not `pages/` — Next treats src/pages as the Pages Router)
public/
  img/             albums/ · avatars/ · events/ · members-detail-btn/ ·
                   game-charaters/ (sic — the folder really is missing the `c`)
                   — all resolved through `BASE_URL` (`@/base`), never a leading slash
    events/narrow/   the SAME eight photographs, sized for a phone. Same
                     filenames, so one URL helper reaches both; see
                     eventsPhotoNarrowUrl and NARROW_MEDIA in PhotoPlate
  models/          mechanical-submarine.glb — 3D assets live here, not in src/
                   — packed with `gltfpack -cc`, so loading it REQUIRES
                     three's MeshoptDecoder; see Deliberately absent
  video/           slide-4-video.mp4 — 1920x1080 H.264
    video/narrow/    the 1280x720 twin, same filename. Picked in JS, not by
                     markup: `media` on a <source> is ignored inside <video>
```

Layering: `views → sections → components → {data, theme, i18n, hooks, types}`. Never upward.

---

## Conventions

- Named exports everywhere **except `App.tsx`** (default export — `ClientApp.tsx` imports it as one).
- Import via the **`@/` alias**, never `../../`.
- **Copy lives in `data/`**, not JSX. (Exception: `ConceptSection`'s panels contain markup.)
- **Pure-visual state belongs in CSS**, not React. Use `group` / `group-hover:`.
- **Apostrophes**: double-quote the string (`"We're here"`) or escape it — an unescaped
  apostrophe in a single-quoted string breaks the build.
- Every effect cleans up; dependency arrays are honest (hoist constant arrays to module
  scope rather than passing `[]` and hoping).
- **Do not create `tailwind.config.js`.** Tailwind v4 is configured in CSS only.

---

## Gotchas

- **Utility collisions.** A component default (`size-2`) and a caller override (`size-1.5`) are
  resolved by CSS source order, *not* prop order. Expose a prop instead — this has bitten us
  **three times** (`Dot`, `PhotoPlate`'s `fill`, and a `.game-stage canvas` descendant selector
  that stretched the legend's chips). The lesson generalises past Tailwind: a descendant selector
  on a container is a claim about everything that will ever be put inside it.
  → `docs/design-system.md`.
- **The dev server.** `npm run dev` runs `next dev` on `$PORT` (default 8443). Check whether one
  is already running before starting another.
- **Next.js is a static export, and nothing under `App` is server-rendered.** `next.config.ts`
  sets `output: 'export'` and `distDir: 'dist'`, so the host and output directory are unchanged
  from the Vite days. `app/layout.tsx` (a server component) holds the `<head>` — title, favicon,
  meta, font links and the two pre-paint scripts, inline. `app/page.tsx` renders
  `app/ClientApp.tsx`, the **only `'use client'` in the repo**, which loads `@/App` with
  `dynamic(..., { ssr: false })`. So there is no hydration surface and components may touch
  `window` / `document` freely; **do not add `'use client'` elsewhere**. `<html
  suppressHydrationWarning>` exists because the pre-paint scripts mutate `<html>`. **Never
  recreate `src/pages/`** — Next would read it as the Pages Router. Tailwind runs through
  `@tailwindcss/postcss` (`postcss.config.mjs`); still CSS-configured, still no
  `tailwind.config.js`. `next-env.d.ts` and `.next/` are gitignored.
- **One host, serving from the domain root.** Cloudflare Pages, at <https://mixxtopia.pages.dev>,
  built from the git connection on every push to `main`. `src/base.ts` hard-codes `BASE_URL = '/'`, which must stay equal to `next.config.ts`'s `basePath`.
  Deploy with the `deploy-cloudflare` skill, which verifies the served HTML rather than trusting
  a green build. Asset URLs still go through `BASE_URL` from `@/base` (it was `import.meta.env.BASE_URL` under Vite); at `/` that is
  equivalent to a leading slash, kept because it is the one thing that would let a subpath host
  work again. → `docs/design-system.md` for the three-host history.
- **Caching lives in `public/_headers`.** Cloudflare Pages caches **nothing** by default.
  `public/_headers` grants `immutable` to `/_next/static/` (it was `/assets/` under Vite), `/img/`, `/video/` and
  `/models/`; Next copies `public/` verbatim into `dist/`. **The HTML is deliberately NOT in that file** — it
  carries the hashed asset names, so caching the document would pin a visitor to a stale deploy
  forever. `/_next/static/` is content-hashed and safe unconditionally; the other three are authored
  filenames, so **replacing one of those files in place is invisible to a returning visitor for a
  year — rename on replace** and update the reference in `data/`. Nothing enforces this.
- **There are no routes, but there is navigation.** One page, no router, no URLs, no deep links —
  adding a second page is a real decision, not a drive-by change. Two fixed bars: `Nav` at `z-50`
  and `SectionBar` at `z-40`; a go-to-top chip joins them at `z-50`. → `docs/ui-chrome.md`.
- **Chrome hides behind the boot gate.** Nav, section bar and footer are `opacity-0` until
  `loaded:` flips (`styles/variants.css`). Nav also carries `invisible`, to stay out of the tab
  order while the loading screen is up; the section bar renders inside `<main inert>` instead.
- **Scrollbars are hidden globally** (`scrollbar-width: none`) — a deliberate design choice with
  an accessibility cost. Keyboard focus rings were added to partly offset it.
- **Hiding one axis forces the other to `auto`.** Use `overflow-x-clip`, never
  `overflow-x-hidden`. This has caught `html, body`, the events rail and the voyage pod.

---

## The features, and what binds from outside

Each of these has a `docs/` file. What follows is only the part another change can violate.

**The submarine flight** (`docs/submarine-flight.md`). Rendered from `App.tsx`, not a section.
**Three legs**: hero → CONCEPT dock (scroll), off-screen left → BON VOYAGE pad (scroll), and the
pad → off the top-right (**real time**, latched by GO). Legs 1 and 2 are **pure functions of
scroll progress — no accumulators**, which is what makes scrubbing retrace exactly. Every
endpoint is measured from a marker element (`flight/anchors.ts`), never hard-coded and never
`position: fixed`. Tuning lives in `flight/path.ts`, which is pure and has no DOM in it.
`SubmarineCanvas` owns a WebGL context and **must never re-render** — it is outside `MainGate`,
it must never call `useT()`, and it is reached through `MutationObserver` on `data-*` attributes.

**The events reel** (`docs/events-reel.md`). Section 05: a horizontal filmstrip driven by
vertical scroll, `useReel` → a transform on the rail. **A pure function of scroll progress.**
Each frame owns a slice whose first `DWELL_RATIO` is a flat plateau — that dwell is why this is
not a scroll-snap container; snap was built twice and removed twice. `STATIC_REEL_QUERY`
(`48rem`) is duplicated between `hooks/viewport.ts` and `styles/features/events.css` — change one
and change the other. Below it `useReel` does not run and the frames stack and eat each other
with `position: sticky`. `#events` is the one section with a **zero** landing offset, wide only.
Every `.events-slide` is `position: relative` so a transformed slide cannot paint above the
sibling meant to cover it.

**The catch-game** (`docs/member-game.md`). The member modal's second beat, in `game/catch.ts`
(pure, unit-tested), `game/icons.ts`, `game/palette.ts` and `MemberGame.tsx` — the only file that
touches p5. `styles/tokens/game.css` is declared once in `:root` and **deliberately has no dark
twin**: the stage paints its own dark ground in both themes, because the sprites are near-white
pixel art. `game/palette.ts`'s `TOKENS` and that file are two lists that must agree; a name with
no declaration resolves to invisible ink, which is why `lint:palette` exists.

**BON VOYAGE** (`docs/bon-voyage.md`). Section 06 and the sign-off. It renders **outside** the
ALBUMS/EVENTS wrapper — folding it in would keep ALBUMS pinned behind the pod. `--voyage-tail` is
flight geometry wearing padding's clothes: it frames how high the pad sits when you arrive.
`SITE.version` (shown as `V x.x.x`) is bumped together with `package.json` and
`package-lock.json` by `scripts/version.mjs` — **push with `npm run push`**, which bumps, commits
and pushes. `.githooks/pre-push` (wired by `npm install` via `prepare`) refuses a push whose HEAD
is not a bump commit; `git push --no-verify` skips it.

**Chrome and scroll mechanics** (`docs/ui-chrome.md`). The section bar, the go-to-top chip, the
scroll reveals, the album ring, click-to-centre, and ALBUMS-eaten-by-EVENTS. Two rules recur:
`--chrome-h` **never changes at runtime** (it feeds `main`'s padding, `min-h-section`,
`section-anchor` and the flight's arrival maths), and a boot fade and a scroll-driven transform
must live on **separate elements** — `duration-*` is a single declaration, and a scroll-driven
`opacity-0` collides with the zero-specificity `loaded:opacity-100` variant.

**Assets** (`docs/asset-budget.md`). A picture costs `width × height × 4` bytes the moment it is
decoded, **whatever the file format** — only pixel dimensions move that number. It got the tab
killed on iPhone Safari once. Size images off where they are actually drawn.
`e2e/image-budget.spec.ts` guards it with a per-project total and a per-image cap; **re-measure
rather than nudge** a budget. The GLB is packed with `gltfpack -cc`, so loading it **requires**
`setMeshoptDecoder` — drop that import and the model does not load at all.

**Multilingual** (`docs/i18n-and-fonts.md`). Three languages; the site opens in **`zh-TW`** and
there is deliberately no `navigator.languages` sniffing. Locale lives on the **field**
(`Localized<T> = Record<Lang, T>`) in `data/`, never in a parallel file per language — which is
what makes **`npm run typecheck` the proof that every locale is complete**. `app/layout.tsx`'s
pre-paint script holds `'zh-TW'` as a literal; change one and change the other. Section headings,
the boot log, the marquee and proper nouns are **not** translated — the exclusions are recorded
at the top of `data/site.ts` and `data/ui.ts` so nobody "completes" them by mistake.

---

## Verification

```bash
npm run lint:tokens # no hex outside src/styles/tokens/ — must exit 0
npm run lint:palette # game/palette.ts's TOKENS all declared in tokens/game.css
npm run lint:inline-style # every `style` prop stamps a custom property, nothing else
npm run typecheck   # next typegen && tsc --noEmit (typegen makes route types, so a clean
                    # checkout typechecks before any build) — must be clean
npm test            # Vitest over the pure modules — must be green
npm run build       # typecheck, then next build — must succeed
npm run test:e2e    # Playwright, two viewports — must be green
```

`ci.yml` runs exactly these, cheapest first, on every pull request and every push to `main`, and
it is the **only** workflow — deployment moved to Cloudflare Pages' git integration.

**Which means nothing gates the deploy on these passing.** Cloudflare builds from the push
independently: it runs `npm run build` and therefore typechecks, but neither the lint checks nor
either test suite. **A red `ci.yml` beside a green Cloudflare deploy is possible and means the
checks failed** — read CI before trusting the live URL.

The suites do not replace looking at it. When touching theming, check **both themes** and a
reload with `localStorage` cleared — and remember the reel, the flight and the album ring are
felt rather than asserted.

---

## Testing

Vitest over the pure modules, Playwright over everything that needs a real scroll. Both are
`devDependencies`; the bundle is unchanged. → `docs/testing.md`.

**Only five modules are unit-tested, and that is the whole list on purpose.** `flight/path.ts`,
`events/reel.ts`, `i18n/segment.ts`, `theme/accent.ts` and `game/catch.ts` are the site's only
DOM-free logic — plus `data/*` for locale completeness. Everything else reaches for `document`,
`matchMedia` or a `ResizeObserver`, and a jsdom test of a scroll-linked layout asserts jsdom's
zero-height boxes rather than the site. Specs are colocated as `src/**/*.test.ts`.

**What the unit specs pin is relationships, not measurements** — a forward and a backward sweep
must agree *exactly*, which is the tripwire for a reintroduced accumulator. Constants are
**imported**, never copied out of this file: a spec that writes `0.3` inline stops testing the
code the day someone tunes it.

**Playwright runs two viewports, 1440x900 and 390x844, and that is not decoration** — the code
genuinely branches at `48rem`. Nine files: `boot`, `theme-lang`, `flight`, `reel`, `voyage`,
`gotop`, `member-game`, `image-budget`, `webgl`.

**Assert what the page publishes, never pixels** — `data-theme`, `data-lang`,
`data-voyage-depart`, `data-eaten`, `--reel-offset`. Those are stable where a screenshot of a
WebGL scene is not.

Five rules the suite learned the hard way, all with reasoning in `docs/testing.md`:

- **`bootReady` waits for `<main>` to lose `inert`**, not for `data-loading` to be absent — that
  attribute is missing before React's first commit, so waiting for its absence passes vacuously.
- **Most specs emulate `prefers-reduced-motion`** (~1.5s boot instead of ~7.7s); `boot.spec.ts`
  is the exception. As of Playwright 1.62 the option lives under `contextOptions`.
- **The reduced-motion check is a computed duration, not a stopwatch.** Chrome serialises
  `0.01ms` as `1e-05s`, so parse it rather than string-comparing.
- **The per-test timeout is 60s and workers are capped at 2.** Every intermittent failure was a
  timeout under contention, never an assertion. More workers buy contention, not throughput.
- **A one-shot DOM read right after `goto` must wait for its element first.** Under
  `ssr: false` the App chunk mounts after `load`, so `boot.spec.ts` waits for `header` to be
  attached before its single visibility read.

`grep`-able invariants live in `npm run lint:tokens` rather than in a spec, because a shell
one-liner that names the offending file beats a test that says `expected [] to equal [...]`.

---

## Project subagents

`.claude/agents/` holds five: `code-reviewer`, `unit-tester`, `e2e-tester`, `security-auditor`
and `simplifier`. They carry the invariants in this file so that work starts from the house
rules instead of rediscovering them. `code-reviewer` and `security-auditor` are read-only **by
capability** — neither has `Write`/`Edit`, and `security-auditor` has no `Bash` at all.

**Never name one after a global role.** A definition here shadows a same-named one in
`~/.claude/agents/`, silently replacing a role the orchestration policy dispatches to, and
nothing reports an error — the wrong prompt simply runs. The eight to avoid are `Explore`,
`scout`, `executor`, `mech-executor`, `verifier`, `plan-verifier`, `security-reviewer` and
`security-executor`. `security-auditor` is deliberately **not** `security-reviewer`: that one
reviews a Plan before approval, this one audits this codebase.

`simplifier` carries the sharpest constraint, and it is stated at the top of its own file:
**34% of this project's TS/TSX lines are comments (3,631 of 10,698), and that is the house
style, not bloat.** Those comments are usually the only surviving record of a bug already paid
for. Density is never a finding.

---

## Deliberately absent

Router · backend/API/auth · state library · UI kit · commerce of any kind ·
real member photography.

**Keep runtime JavaScript dependencies at five.** `next` is the fifth and the framework itself
(static, not dynamically imported; it replaced Vite as the build). Three of the others are
**dynamically imported**, so each lands in its own chunk rather than the initial bundle:

- **`three`** — the VISUAL section's 3D hero. Nothing around it: no `@react-three/fiber`, no
  `drei`. `@types/three` is a dev dependency because `three@0.185` ships no declarations.
  **Three modules are pulled, and the third is mandatory**: `three`,
  `addons/loaders/GLTFLoader.js`, and `addons/libs/meshopt_decoder.module.js`. The GLB is packed
  with `gltfpack -cc`, so **without `setMeshoptDecoder` the model does not load at all**. Asset
  and import move together in both directions.
- **`gsap`** — ScrambleTextPlugin, for the text decodes. Loaded through the promise singleton in
  `components/ui/ScrambleText.tsx`, so all call sites share one fetch and one `registerPlugin`.
  Needs **≥ 3.13**. It ships its own types.
- **`p5`** — the member modal's catch-game, through the same promise-singleton shape. It ships
  its own types. **Import the default export** (`import('p5').then((m) => m.default)`): the
  namespace object is not constructible.
- **`@iconify/react`** — the social marks, the theme toggle and the marquee's dinosaur. The
  exception to both rules above: imported **statically**, because the marks must paint the
  instant GO is pressed, and it costs +13.5 kB raw / +5.7 kB gzipped.

  **Import it from `@iconify/react/offline`** — the default entry carries the machinery for
  fetching icon data from Iconify's API at runtime. That change alone was worth 4 kB gzipped,
  and it means the marks cannot be broken by being offline or by the API being blocked.

  **And never `addCollection`.** `simple-icons` holds 3,730 icons to show four logos. The
  `@iconify-json/*` sets are **dev** dependencies (`simple-icons`, `lucide`, `mdi`) and the
  individual icon bodies are extracted into `data/social-icons.ts`, `data/theme-icons.ts` and
  `data/marquee-icon.ts`, then passed straight to `<Icon icon={...} />`. The bundle carries only
  those paths, and each body paints in `currentColor`, which keeps the grep invariant intact.
  `google-downasaur` is **deprecated upstream**: still shipped, but a future regeneration of that
  file will not find it, so the path already in the file is the artefact rather than the package.

The remaining dependency is **CSS only**: `animate.css` (4.x), imported at the top of the
`index.css` barrel and used for the scroll reveals. It ships no JavaScript — ~24 kB raw / ~3 kB
gzipped in the single stylesheet after Lightning CSS minifies it. Its `--animate-duration` /
`--animate-delay` knobs are re-declared as tokens in `styles/motion.css`, so the timings still
live in one place.

Vitest and Playwright are `devDependencies` and reach no bundle, so the runtime budget is
untouched by the test suites.
