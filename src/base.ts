// Cloudflare Pages serves this from the DOMAIN ROOT, so the base path is simply '/'.
//
// It used to be derived: a GitHub Pages project site is served from /<repo>/, so
// production had to be built against that prefix, and the value was read out of
// GITHUB_REPOSITORY with a `process.env.VERCEL` guard beside it because Vercel —
// the second host — served from the root while Actions still set that variable.
// Both of those hosts are retired. There is one host now and it serves from the
// root, so there is nothing left to decide.
//
// Deleting the derivation also fixes something it was quietly doing wrong:
// ci.yml runs `npm run build` inside Actions, where GITHUB_REPOSITORY IS set, so
// CI was building a /mixxtopia-front/ artifact that production would never serve
// — a green build of a different site.
//
// The two-host guard is in the git history if a subpath host ever comes back.
// Every asset URL is still built from this constant, which costs nothing at '/'
// and is what keeps that door open. It must equal `basePath` in next.config.ts
// ('' at the root) plus a trailing slash.
export const BASE_URL = '/'
