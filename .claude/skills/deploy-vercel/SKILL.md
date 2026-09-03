---
name: deploy-vercel
description: Publish this site to Vercel and verify the deployed result. Use when asked to deploy to Vercel, set up the Vercel project, check the Vercel deployment, or compare the two hosts. For GitHub Pages use deploy-pages instead.
---

# Deploy to Vercel

The site's **second** host. GitHub Pages remains the first — see the `deploy-pages` skill.
Both are published from the same `main`, and the whole reason they can coexist is one line
in `vite.config.ts`.

Repo: `moth-p/mixxtopia-front` · Config: `vercel.json` · No workflow, no GitHub secrets.

---

## The one thing that breaks this deployment

**Pages serves from `/mixxtopia-front/`. Vercel serves from `/`.** `vite.config.ts` derives
`base` from the environment:

```ts
const repo = process.env.VERCEL ? undefined : process.env.GITHUB_REPOSITORY?.split('/')[1]
const base = repo && !repo.endsWith('.github.io') ? `/${repo}/` : '/'
```

Vercel's builders never set `GITHUB_REPOSITORY`, so **Git integration is correct by
construction** — that is why it was chosen over a workflow driving the Vercel CLI, where
Actions *does* set that variable and every asset would 404 on a green build. The `VERCEL`
guard closes that door for good.

Verified locally, all three modes:

| Build | `base` |
| --- | --- |
| `npm run build` | `/` |
| `GITHUB_REPOSITORY=moth-p/mixxtopia-front npm run build` | `/mixxtopia-front/` |
| `VERCEL=1 GITHUB_REPOSITORY=… npm run build` | `/` ← the guard wins |

**Do not add a Vercel deploy to `.github/workflows/`** without re-reading this. If you ever
do, the guard is what keeps it working, so do not "simplify" it away either.

## 1. Preflight

```bash
git status --short          # must be empty
git branch --show-current   # must be main
```

**Refuse to deploy a dirty tree**, exactly as for Pages: Vercel builds committed state, so
uncommitted work means the live site will not match what is on disk.

## 2. One-time setup (dashboard only)

Vercel Git integration cannot be configured from inside the repo. Ask before doing this —
see the note on preview URLs below.

1. <https://vercel.com/new> → import `moth-p/mixxtopia-front`.
2. Framework preset: **Vite**. Leave Build Command, Output Directory and Install Command
   **blank** — `vercel.json` already sets `npm run build`, `dist` and `npm ci`, and a
   dashboard value silently overrides the file.
3. Node version: **22.x**. `package.json` engines pins `>=22.12.0`; a lower runtime fails
   the build.
4. No environment variables are needed. There is no backend, no API and no secret in this
   app — if the settings page ever grows one, something is wrong.

> **Preview deployments are a second public surface.** By default Vercel builds every push
> on every branch and gives each a public `*.vercel.app` URL. This is a fan project built on
> JYP Entertainment's trademarks (`project-scope.md` §6). The `noindex, nofollow` meta in
> `index.html` travels with every build and keeps them out of search results, but the URLs
> are still shareable. **Confirm with the user** whether previews should be limited to `main`
> (Settings → Git → Ignored Build Step, or deploy only production branches).

## 3. Deploy

Pushing to `main` publishes to the public internet on **both** hosts — confirm with the user
first.

```bash
git push origin main
```

Vercel builds on the push; no `workflow_dispatch` equivalent is needed. Watch it in the
project's Deployments tab. A build takes 1–2 minutes, roughly the same as Pages.

Note that `ci.yml` and `deploy-pages.yml` run on the same push. Vercel does **not** wait for
them: it has its own build, which runs `npm run build` and therefore typechecks, but it does
not run `lint:tokens` or the test suites. A red CI and a green Vercel deploy is possible, and
means the tests failed — check CI before trusting the Vercel URL.

## 4. Verify the live site

A green deployment only proves the build succeeded. Check what is actually served —
substitute the real production domain for `$BASE`:

```bash
BASE=https://<project>.vercel.app
curl -s -o /dev/null -w "index: %{http_code}\n" -L "$BASE/"
curl -s -L "$BASE/" | grep -oE '<script[^>]*src="[^"]*"'
curl -s -L "$BASE/" | grep -c 'noindex, nofollow'
curl -s -o /dev/null -w "model: %{http_code} %{size_download}\n" -L "$BASE/models/mechanical-submarine.glb"
```

Expected:

- index **200**
- the script tag pointing at a hashed file under **bare `/assets/`** — **never**
  `/mixxtopia-front/assets/`. This single check is what proves the `base` hazard is closed,
  and it is the exact inverse of what the Pages skill looks for.
- `noindex, nofollow` present — **1**
- model **200**, about **0.72 MB** (755,376 bytes) — it was 5.87 MB before the GLB
  was packed with `gltfpack -cc`

Then open the site and confirm the boot gate completes, the submarine flies on scroll, the
album ring spins, the events reel dwells, GO launches the sub, and both themes survive a
reload with `localStorage` cleared. Compare against the Pages URL: the two must be identical
apart from the path prefix.

## 5. Test a root build locally

Reproduce Vercel's build without deploying — this is just the default:

```bash
npm run build
grep -oE '(src|href)="/[^"]*"' dist/index.html   # every path bare, no /mixxtopia-front/
npx vite preview
```

And confirm the guard still beats the trap:

```bash
VERCEL=1 GITHUB_REPOSITORY=moth-p/mixxtopia-front npm run build
grep -c 'mixxtopia-front/assets' dist/index.html   # must be 0
npm run build                                       # leave dist/ at the local default
```

## Troubleshooting

| Symptom | Cause |
| --- | --- |
| Blank page, 404s on `/mixxtopia-front/assets/*` | A build ran with `GITHUB_REPOSITORY` set and `VERCEL` unset — an Actions-driven deploy. See the top of this file. |
| Blank page, 404s on `/assets/*` | Output directory is not `dist`, or a dashboard setting is overriding `vercel.json`. |
| Submarine missing, model 404 | An asset path bypassed `import.meta.env.BASE_URL`. |
| Build fails on engines | Project Node version is below the `>=22.12.0` floor. |
| Build fails on `npm ci` | `package-lock.json` out of sync with `package.json`. |
| Fonts unstyled | Google Fonts / Fontshare blocked or slow; both are third-party render-path CSS. Not a Vercel-specific fault — check it on Pages too before chasing it here. |

## Notes

- **`vercel.json` deliberately has no SPA rewrite.** There is no router and no deep links,
  which is the same reasoning that gives Pages no `404.html`. A catch-all rewrite would turn
  genuine 404s into a silently blank page.
- **Cache headers cover `/assets/*` and `/models/*`.** Both are content-hashed or immutable,
  and the model is 0.72 MB — without the header it is refetched on every cold load.
  (It was 5.87 MB before `gltfpack -cc`; the header mattered more then and still
  earns its place, since `/assets/*` is the larger share now.)
- `public/` is copied verbatim into `dist`, so everything in it ships to both hosts. The
  events video is ~18 MB, plus a ~6 MB 720p variant under `video/narrow/`; GitHub's
  100 MB per-file limit is what governs them, and that is
  documented in `CLAUDE.md` rather than here.
