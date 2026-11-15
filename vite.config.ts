import { defineConfig } from 'vite'
import path from 'node:path'

// Vite no longer builds the site - Next.js does (next.config.ts). What is left here
// is what Vitest and `vite preview` still need: the `@` alias, so the unit specs
// resolve modules the way the app does, and the preview server that serves the
// static export in dist/ to Playwright. The base-path history that used to live
// here is in src/base.ts.
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  preview: {
    host: '0.0.0.0',
    port: parseInt(process.env.PORT || '8443'),
  },
})
