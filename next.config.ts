import type { NextConfig } from 'next'

// A static export: `next build` writes plain files into `dist/` and there is no
// server. `distDir: 'dist'` keeps the directory Cloudflare Pages and Playwright
// already point at. No `basePath` - the site is served from the domain root, which
// is what `BASE_URL` in src/base.ts says.
const config: NextConfig = {
  output: 'export',
  distDir: 'dist',
  images: { unoptimized: true },
  trailingSlash: false,
  // Hides the round "N" badge that `next dev` puts in the bottom-left corner.
  // It sits on top of the page and gets in the way of judging the layout. It is
  // dev-only and never reaches the export. Build errors still show their overlay.
  devIndicators: false,
}

export default config
