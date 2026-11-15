'use client'

import dynamic from 'next/dynamic'
import { StrictMode } from 'react'

// The ONLY `'use client'` in the repo. The whole app is reached through this one
// dynamic import with `ssr: false`, so nothing under `@/App` is ever rendered on
// the server and there is no hydration-mismatch surface: the pre-paint scripts in
// layout.tsx write `lang` / `data-theme` before React runs, and the app reads
// them on mount, exactly as it did under Vite.
const App = dynamic(() => import('@/App'), { ssr: false })

export function ClientApp() {
  return (
    <StrictMode>
      <App />
    </StrictMode>
  )
}
