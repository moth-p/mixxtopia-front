import { useCallback } from 'react'
import { MarqueeBand } from '@/components/layout/MarqueeBand'
import { SectionBar } from '@/components/layout/SectionBar'
import { SECTION_TABS } from '@/data/site'
import { useActiveSection } from '@/hooks/useActiveSection'
import { useHideOnScroll } from '@/hooks/useHideOnScroll'
import { AlbumsSection } from '@/sections/AlbumsSection'
import { AnimationSection } from '@/sections/AnimationSection'
import { ConceptSection } from '@/sections/ConceptSection'
import { MembersSection } from '@/sections/MembersSection'
import { YouTubeSection } from '@/sections/YouTubeSection'
import type { SectionKey } from '@/types'

/** Module-level constant so the observer effect has a stable dependency. */
const SECTION_KEYS: readonly SectionKey[] = SECTION_TABS.map((tab) => tab.key)

export function HomePage() {
  const { active, jumpTo } = useActiveSection(SECTION_KEYS)
  const { hidden, hold } = useHideOnScroll()

  // A jump scrolls *down*, which would otherwise hide the bar you just clicked.
  const handleJump = useCallback(
    (key: SectionKey) => {
      hold()
      jumpTo(key)
    },
    [hold, jumpTo],
  )

  return (
    <>
      <SectionBar active={active} onJump={handleJump} hidden={hidden} />
      <AnimationSection />
      <ConceptSection />
      <MembersSection />
      <MarqueeBand />
      <AlbumsSection />
      <YouTubeSection />
    </>
  )
}
