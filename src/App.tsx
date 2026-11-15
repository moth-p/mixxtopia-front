import { Footer } from '@/components/layout/Footer'
import { LoadingScreen } from '@/components/layout/LoadingScreen'
import { Nav } from '@/components/layout/Nav'
import { SubmarineCanvas } from '@/components/three/SubmarineCanvas'
import { LangProvider } from '@/i18n/LangProvider'
import { LoadingProvider, useLoadingStatus } from '@/loading/LoadingProvider'
import { HomePage } from '@/views/HomePage'
import { ThemeProvider } from '@/theme/ThemeProvider'
import type { ReactNode } from 'react'

/**
 * Wrapper that seals the page off behind the loading screen.
 *
 * It subscribes to the loading status, `Shell` does not — so when this
 * re-renders, `children` is the same element object it was handed last time and
 * React skips the whole page subtree. That is what keeps the boot's phase
 * changes off `SubmarineCanvas`, which has a WebGL context to protect.
 */
function MainGate({ children }: { children: ReactNode }) {
  const { phase } = useLoadingStatus()
  const sealed = phase !== 'reveal'

  // Offset clears both bars: the nav and the home page's section bar.
  return (
    <main inert={sealed || undefined} className="pt-(--chrome-h)">
      {children}
    </main>
  )
}

function Shell() {
  return (
    // Colours come from CSS tokens keyed off `data-theme` on <html>, so a
    // theme switch repaints without re-rendering this tree.
    // `relative` makes this the containing block for the submarine's flight
    // layer, which is positioned in document coordinates. z-index stays auto,
    // so it creates no stacking context and the z-30/40/50 order still holds.
    <div className="relative min-h-screen bg-page text-ink">
      <Nav />
      <LoadingScreen />

      <MainGate>
        <HomePage />
      </MainGate>

      {/*
        Outside <main>, so its `pt-(--chrome-h)` does not offset the document
        coordinates the flight is measured in, and outside MainGate, so the
        boot phase never re-renders the WebGL context.
      */}
      <SubmarineCanvas />

      <Footer />
    </div>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <LangProvider>
        <LoadingProvider>
          <Shell />
        </LoadingProvider>
      </LangProvider>
    </ThemeProvider>
  )
}
