import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

// GitHub Actions sets GITHUB_REPOSITORY to "owner/repo". A project Pages site is served
// from /<repo>/, so production assets must be built against that prefix. The variable is
// unset locally, so `npm run dev` and a local `npm run build` stay at '/'.
//
// The VERCEL guard is what makes the two hosts coexist. Vercel serves this from the
// DOMAIN ROOT, so it needs base '/' - and its own builders never set GITHUB_REPOSITORY,
// so today it gets that for free. The guard is for tomorrow: drive a Vercel deploy from
// a GitHub Actions workflow and the variable IS set, base becomes /mixxtopia-front/, and
// every asset 404s on a green build. Vercel sets VERCEL=1 on every build it runs.
const repo = process.env.VERCEL ? undefined : process.env.GITHUB_REPOSITORY?.split('/')[1]
const base = repo && !repo.endsWith('.github.io') ? `/${repo}/` : '/'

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
