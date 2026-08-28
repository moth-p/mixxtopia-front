import { AlbumsSection } from '@/sections/AlbumsSection'
import { AnimationSection } from '@/sections/AnimationSection'
import { ConceptSection } from '@/sections/ConceptSection'
import { MembersSection } from '@/sections/MembersSection'
import { YouTubeSection } from '@/sections/YouTubeSection'

export function HomePage() {
  return (
    <>
      <AnimationSection />
      <ConceptSection />
      <MembersSection />
      <AlbumsSection />
      <YouTubeSection />
    </>
  )
}
