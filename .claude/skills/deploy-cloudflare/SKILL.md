---
name: deploy-cloudflare
description: Publish this site to Cloudflare Pages and verify the deployed result. Use when asked to deploy, publish, ship the site, push it live, update the live site, or check whether the deployment is healthy.
---

# Deploy to Cloudflare Pages

Publishes this Vite app to <https://mixxtopia.pages.dev>, then **verifies what is actually
served** rather than trusting a green build.

Repo: `moth-p/mixxtopia-front` (public) · Host: Cloudflare Pages, git-connected

This replaced `deploy-pages` and `deploy-vercel`. GitHub Pages and Vercel are both retired;
if either URL is still resolving, it is a stale copy and should be taken down.

## 1. Check CI first

Cloudflare builds on the push and runs `npm run build`, so it typechecks — but it does **not**
run `lint:tokens`, `lint:palette`, `lint:inline-style` or either test suite. `ci.yml` does, on
the same commit. **A red CI and a green Cloudflare deploy is possible and means the checks
failed.** Check CI before trusting the live URL.

```bash
gh run list --branch main --limit 3
```

## 2. Deploy

Push to `main`. Cloudflare Pages builds automatically — 1–2 minutes — and gives every other
branch a preview URL. Watch it in the Cloudflare dashboard under Workers & Pages → mixxtopia.

## 3. Verify the live site

A green build only proves the build succeeded.

```bash
B=https://mixxtopia.pages.dev

curl -s -o /dev/null -w "index: %{http_code}\n" -L "$B/"
curl -s -L "$B/" | grep -oE '<script[^>]*src="[^"]*"'
curl -s -L "$B/" | grep -c 'noindex, nofollow'
curl -s -o /dev/null -w "model: %{http_code} %{size_download}\n" -L "$B/models/mechanical-submarine.glb"
curl -s -o /dev/null -w "video: %{http_code} %{size_download}\n" -L "$B/video/slide-4-video.mp4"
```

Expected:

- index **200**
- the script tag pointing at a hashed file under **bare `/assets/`** — never
  `/mixxtopia-front/assets/`. `vite.config.ts` now hard-codes `base: '/'`, so this should be
  unconditional; it is still worth checking, because the failure is a green build of a site
  where every asset 404s.
- `noindex, nofollow` present — **1**. Deliberate: this is a fan project built on JYP
  Entertainment's trademarks (`project-scope.md` §6), shareable by link but out of search
  results. Its removal is a finding.
- model **200**, about **0.72 MB** (755,376 bytes)
- video **200**, about **8.05 MB** (8,443,248 bytes)

## 4. Verify the cache headers — the half that cannot be checked locally

`public/_headers` is the only thing standing between this site and Cloudflare Pages' default
of `max-age=0, must-revalidate` on **everything**, the hashed bundle included. It is a plain
file copied into `dist/` by Vite, so nothing fails loudly if it goes missing.

```bash
B=https://mixxtopia.pages.dev
for p in /assets/ /img/events/slide-1-photo.webp /video/slide-4-video.mp4 \
         /models/mechanical-submarine.glb; do
  echo "--- $p"; curl -sSI "$B$p" | grep -iE '^(HTTP|cache-control|content-length)'
done
```

Every one must return `cache-control: public, max-age=31536000, immutable`.

The **HTML must not**. It stays on Cloudflare's default, because it carries the hashed asset
names — cache the document and a deploy never reaches anyone, since they hold an old page
pointing at old hashes that are themselves immutable.

Then load the page twice with DevTools open: the second load should show `(disk cache)` for
the bundle, the GLB and the images, not a row of 304s.

## 5. Remember the rename rule

`/img/`, `/video/` and `/models/` filenames are **not** content-hashed, and they are served
`immutable`. **Replacing one of those files in place is invisible to a returning visitor for a
year.** Any replacement must change the filename — `slide-4-video-v2.mp4`, keeping the frame
number the events convention requires — and update its reference in `data/`. `/assets/` is
exempt: Vite hashes it.

## 6. Test a root build locally

```bash
npm run build
grep -oE '(src|href)="/[^"]*"' dist/index.html   # every path bare
test -f dist/_headers && cat dist/_headers        # proves public/ carried it through
npx vite preview
```

Then open it and confirm the boot gate completes, the submarine flies on scroll, the album
ring spins, the events reel dwells, GO launches the sub, and both themes survive a reload
with `localStorage` cleared.
