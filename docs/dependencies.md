# The dependency budget — and how each one got in

Split out of `CLAUDE.md`, which keeps the budget itself (five runtime JS dependencies, three
dynamically imported, `@iconify/react/offline`, never `addCollection`). This file is the
reasoning: why each was added, which ones came *off* the "deliberately absent" list, and the
one that went the other way.

---

## Deliberately absent

Router · backend/API/auth · state library · UI kit ·
commerce of any kind · real member photography.

**Two things came OFF that list and the entries are gone rather than annotated.** `i18n`
left when the site became trilingual — see **Multilingual** (`docs/i18n-and-fonts.md`). `tests` left when Vitest
and Playwright were installed — see **Testing** (`docs/testing.md`). Both are `devDependencies` and
neither reaches the bundle, so the runtime-dependency budget is untouched: `npm test`
and `npm run test:e2e` add nothing a reader downloads.

**"No icon package" used to be on that list.** Section 06's social rail took it off, on
request. It is the one exception and it was made deliberately, so the reasoning is recorded
below rather than left to be rediscovered.

There are **five** runtime *JavaScript* dependencies beyond React. `next` is the fifth and the
framework itself: it replaced Vite as the build when the site moved to a static Next.js export
(`output: 'export'`), so it is statically present by definition and is not dynamically
imported. Vite 8 remains only as a dev dependency, for Vitest and `vite preview`;
`@tailwindcss/vite` and `@vitejs/plugin-react` were removed and `@tailwindcss/postcss` added.
Three of the other four follow the same rule — **dynamically imported**, so each lands in its
own chunk rather than the initial bundle.

- `three` — the VISUAL section's 3D hero (`await import('three')`). `@types/three` is a dev
  dependency because `three@0.185` ships no type declarations of its own. Nothing around it —
  no `@react-three/fiber`, no `drei`.

  **Three modules are pulled from it, not one, and the third is mandatory rather than
  optional.** `three` itself, `addons/loaders/GLTFLoader.js`, and
  `addons/libs/meshopt_decoder.module.js`. That last one exists because the GLB is packed
  with `gltfpack -cc`: the file carries `EXT_meshopt_compression`, which GLTFLoader cannot
  decode unaided, so **without `setMeshoptDecoder` the model does not load at all** and the
  hero simply has no submarine in it. Asset and import move together in both directions.
  It adds no npm dependency — it ships inside `three`, from the same `addons` tree the
  loader comes from, and is dynamically imported for the same reason.
- `gsap` — ScrambleTextPlugin, for the boot terminal's text decode. Loaded through the promise
  singleton in `components/ui/ScrambleText.tsx`, so all eight call sites share one fetch and one
  `registerPlugin`. Needs **≥ 3.13**, where the former Club plugins became free on public npm.
  GSAP ships its own types; there is no `@types/gsap`.
- `p5` — the member modal's catch-game, and the **fourth** of the original four. Loaded through the same
  promise-singleton shape `ScrambleText` uses, in `components/members/MemberGame.tsx`, so
  opening the game a second time reuses the first fetch and nobody who never presses
  PLAY A GAME downloads it at all. It ships its own types (`p5/types/p5.d.ts`), so there is no
  `@types/p5` — the gsap arrangement, not the three one. **Import the default export**
  (`import('p5').then((m) => m.default)`): the namespace object is not constructible.

  It is the only file on the site that touches p5, and that containment is deliberate. The
  game's rules are in `game/catch.ts`, which is pure and imports nothing; its glyphs are
  Iconify bodies in `data/game-icons.ts`, rasterised for the canvas by `game/icons.ts` — and
  the pre-game legend renders those same bodies through `<Icon>` in the DOM, so the thirteen
  items have one definition and no second p5 instance behind them.
- `@iconify/react` — the four social marks in BON VOYAGE's rail, and the exception to both
  rules above. It is imported **statically**, unlike the other two: the chunking rule exists
  to keep a heavy library out of the initial bundle, and this one costs **+13.5 kB raw /
  +5.7 kB gzipped** measured, against icons that have to paint the instant GO is pressed.

  **Import it from `@iconify/react/offline`.** The default entry carries the machinery for
  fetching icon data from Iconify's API at runtime; the offline entry drops it. That one
  change was worth 4 kB gzipped on its own, and it also means the marks cannot be broken by
  being offline, by the Pages subpath, or by the API being blocked.

  **And never `addCollection`.** Iconify's documented offline route is to import a whole
  `@iconify-json/*` set and register it — but `simple-icons` holds **3,730** icons, well over
  a megabyte, to show four logos. `@iconify-json/simple-icons` is therefore a *dev*
  dependency, and the four icon objects are extracted from it into `data/social-icons.ts` and
  passed straight to `<Icon icon={...} />`, which is equally supported. The bundle carries
  four paths. That file says all of this at the top; keep it there.

  **It renders the nav's theme toggle too, off a SECOND dev-only set.** `@iconify/react` ships
  no icon data at all — it is the renderer — and Simple Icons is brand logos, so it has no sun
  and no moon. `@iconify-json/lucide` is therefore a second *dev* dependency, and its two
  bodies are extracted into `data/theme-icons.ts` by the same rule. Runtime dependencies stay
  at three; the bundle gains two paths. Both bodies paint in `currentColor`, which is what
  keeps the grep invariant intact.

  **And the marquee band's dinosaur, off a THIRD** — `@iconify-json/mdi`, for
  `google-downasaur` in `data/marquee-icon.ts`. Same rule again: dev-only, one body
  extracted, `<Icon icon={...} />`, `currentColor`. Three dev icon sets is not sprawl; it is
  what one renderer over three unrelated icon vocabularies costs, and nothing but the
  extracted paths reaches the bundle.

  **That one went the other way, and the direction is the point.** The band used to carry
  Font Awesome's `person-skating` inlined as `components/ui/SkaterIcon.tsx`, from when the
  project had no icon renderer at all — its header argued, correctly for its time, that
  pulling a package for one glyph would be the first icon dependency. There is a renderer
  now, so the argument inverted: three icon sites sharing one renderer and one data-file
  pattern beats two conventions running side by side. `SkaterIcon` is gone.

  **`google-downasaur` is DEPRECATED upstream**, which is the one thing to know before
  touching `data/marquee-icon.ts`. Pictogrammers added it in MDI 4.9.95 and has marked it for
  removal; it is still shipped and unflagged in 1.2.3. Nothing breaks when it goes — the build
  never reads the dev dependency — but a future *regeneration* of that file will not find it,
  so the path already in the file is the artefact rather than the package. That file says so
  at the top; keep it there.

Keep it at five without a concrete reason. The last library to be added was p5 (then `next`, as the framework), and the concrete
reason was that the member modal's catch-game was asked for in p5 by name.

The remaining dependency is **CSS only**: `animate.css` (4.x), imported at the top of the `index.css`
barrel and used for the scroll reveals. It ships no JavaScript, so the rule above does not apply
to it — it costs ~24 kB raw / ~3 kB gzipped in the single stylesheet after Lightning CSS minifies
it. Its `--animate-duration` / `--animate-delay` knobs are re-declared as tokens in
`styles/motion.css`, so the timings still live in one place.
