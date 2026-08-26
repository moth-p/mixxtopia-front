import { useCallback, useState } from 'react'
import { Footer } from '@/components/layout/Footer'
import { Nav } from '@/components/layout/Nav'
import { HomePage } from '@/pages/HomePage'
import { PlaceholderPage } from '@/pages/PlaceholderPage'
import { ThemeProvider } from '@/theme/ThemeProvider'
import type { Page } from '@/types'

function Shell() {
  const [page, setPage] = useState<Page>('home')

  const navigate = useCallback((next: Page) => {
    setPage(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  return (
    // Colours come from CSS tokens keyed off `data-theme` on <html>, so a
    // theme switch repaints without re-rendering this tree.
    <div className="min-h-screen bg-page text-ink">
      <Nav page={page} onNavigate={navigate} />

      {/* Home also shows the section bar, so it needs the taller offset. */}
      <main className={page === 'home' ? 'pt-(--chrome-h)' : 'pt-(--nav-h)'}>
        {page === 'home' && <HomePage />}
        {page === 'shop' && <PlaceholderPage label="SHOP" />}
        {page === 'cart' && <PlaceholderPage label="CART" />}
      </main>

      <Footer />
    </div>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <Shell />
    </ThemeProvider>
  )
}
