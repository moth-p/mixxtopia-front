import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

// Cloudflare Pages serves this from the DOMAIN ROOT, so `base` is simply '/'.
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
// Every asset URL is still built from import.meta.env.BASE_URL, which costs
// nothing at '/' and is what keeps that door open.
const base = '/'

// Vite config — https://vitejs.dev/config/
export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: parseInt(process.env.PORT || '8443'),
    strictPort: true,
  },
  preview: {
    host: '0.0.0.0',
    port: parseInt(process.env.PORT || '8443'),
  },
})
