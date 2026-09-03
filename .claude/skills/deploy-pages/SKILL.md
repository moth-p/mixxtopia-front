---
name: deploy-pages
description: Build and publish this site to GitHub Pages, and verify the deployed result. Use when asked to deploy, publish, ship the site, push it live, update the live site, or check whether the Pages deployment is healthy.
---

# Deploy to GitHub Pages

Publishes this Vite app to <https://moth-p.github.io/mixxtopia-front/> via GitHub Actions,
then **verifies the live site** rather than trusting a green check.

Repo: `moth-p/mixxtopia-front` (public) · Workflow: `.github/workflows/deploy-pages.yml`

---

## The one thing that breaks this deployment

The site is served from the **`/mixxtopia-front/` subpath**, not the domain root. Any
asset referenced with a hard-coded leading slash resolves against `moth-p.github.io/`
instead and 404s.

`vite.config.ts` derives `base` from the `GITHUB_REPOSITORY` env var that Actions sets, so
CI builds get `/mixxtopia-front/` while local builds stay at `/`. Anything referencing a
`public/` asset must go through `import.meta.env.BASE_URL` — see `MODEL_URL` in
`src/components/three/SubmarineCanvas.tsx`.

This is not hypothetical: the original Pages setup served the repo verbatim from the `main`
branch, so the live page shipped `<script src="/src/main.tsx">` and rendered blank.

---

## 1. Preflight

```bash
git status --short          # must be empty
git branch --show-current   # must be main
git fetch origin && git rev-list --left-right --count origin/main...main
```

**Refuse to deploy a dirty tree.** Pages publishes committed state, so uncommitted work
means the live site will not match what is on disk. Commit or stash first.

Deploys run from `main` only — that is the workflow's `push` trigger.

## 2. One-time setup

Idempotent; skip whatever is already true.

```bash
test -f .github/workflows/deploy-pages.yml && echo "workflow present"
grep -q GITHUB_REPOSITORY vite.config.ts && echo "base derivation present"
```

**Set the Pages source to GitHub Actions.** This cannot be done from inside the workflow,
and if it is left on *Deploy from a branch* the workflow will run green while the site
still serves raw repository files.

- With the `gh` CLI:
  ```bash
  gh api -X PUT repos/moth-p/mixxtopia-front/pages -f build_type=workflow
  ```
- Without it (**`gh` is not currently installed on this machine**): repo →
  **Settings** → **Pages** → *Build and deployment* → **Source: GitHub Actions**. The
  selection saves itself — there is no Save button. GitHub then offers "Get started with
  GitHub Actions" workflow cards (*Static HTML*, *Node.js*, …); **ignore them**. Clicking
  *Configure* writes a second workflow that competes with `deploy-pages.yml`.

Confirming the mode needs authentication — `GET /repos/{owner}/{repo}/pages` returns
`Not Found` unauthenticated, even for a public repo:

```bash
gh api repos/moth-p/mixxtopia-front/pages --jq .build_type    # expect: workflow
```

Without a token, confirm it behaviourally instead — after a deploy the live HTML must
reference `/mixxtopia-front/assets/index-*.js`. If it still shows `/src/main.tsx`, the
source is on the branch, not Actions. See step 4.

## 3. Deploy

Pushing to `main` publishes to the public internet — **confirm with the user first.**

```bash
git push origin main
```

Or re-run without new commits: repo → Actions → *Deploy to GitHub Pages* → Run workflow
(the `workflow_dispatch` trigger), or `gh workflow run deploy-pages.yml`.

Follow the run at <https://github.com/moth-p/mixxtopia-front/actions>, or
`gh run watch`. A deploy typically takes 1-2 minutes; Pages may then serve a stale cache
briefly.

## 4. Verify the live site

A green check only proves the artifact uploaded. Check what is actually served:

```bash
BASE=https://moth-p.github.io/mixxtopia-front
curl -s -o /dev/null -w "index: %{http_code}\n" -L "$BASE/"
curl -s -L "$BASE/" | grep -oE '<script[^>]*src="[^"]*"'
curl -s -o /dev/null -w "model: %{http_code} %{size_download}\n" -L "$BASE/models/mechanical-submarine.glb"
```

Expected:
- index **200**
- the script tag pointing at a hashed file under **`/mixxtopia-front/assets/`** — never
  `/src/main.tsx`, and never a bare `/assets/`
- model **200**, about **0.72 MB** (755,376 bytes). It was 5.87 MB until the GLB was
  packed with `gltfpack -cc`; the size is a useful tell that the deploy is the
  current build rather than a cached older one.

Those three are exactly what failed on the original setup, so they are the real proof.

Then open the site and confirm the boot gate completes, the submarine flies on scroll, the
album ring spins, and both themes survive a reload with `localStorage` cleared.

## 5. Test a subpath build locally

Reproduce the CI build without deploying:

```bash
GITHUB_REPOSITORY=moth-p/mixxtopia-front npm run build
grep -oE '(src|href)="/[^"]*"' dist/index.html    # every path prefixed /mixxtopia-front/
npx vite preview --base=/mixxtopia-front/
```

Afterwards run a plain `npm run build` again so `dist/` is not left holding subpath assets.

## Troubleshooting

| Symptom | Cause |
| --- | --- |
| Blank page, 404s on `/assets/*` | `base` did not apply — check `GITHUB_REPOSITORY` reached the build step |
| Live HTML shows `/src/main.tsx` | Pages source is still *Deploy from a branch*; switch it to GitHub Actions (step 2) |
| Submarine missing, model 404 | An asset path bypassed `import.meta.env.BASE_URL` |
| Workflow fails on `npm ci` | `package-lock.json` out of sync with `package.json` — run `npm install` and commit the lockfile |
| Workflow fails on engines | Node below the `>=22.12.0` floor in `package.json` |
| Deploy job fails with a permissions error | The workflow's `permissions` block or the repo's Actions permissions were changed |

## Notes

- The site carries `<meta name="robots" content="noindex, nofollow">` **deliberately** — it
  stays shareable by link but out of search results, appropriate for a fan project built on
  JYP Entertainment's trademarks (`project-scope.md` §6). Do not remove it without asking.
- No `.nojekyll` and no `404.html`: `upload-pages-artifact` publishes without a Jekyll pass,
  and the app is single-page with no router.
