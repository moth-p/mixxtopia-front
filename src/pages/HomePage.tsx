import { useCallback } from "react";
import { MarqueeBand } from "@/components/layout/MarqueeBand";
import { SectionBar } from "@/components/layout/SectionBar";
import { SECTION_TABS } from "@/data/site";
import { useActiveSection } from "@/hooks/useActiveSection";
import { useHideOnScroll } from "@/hooks/useHideOnScroll";
import { AlbumsSection } from "@/sections/AlbumsSection";
import { AnimationSection } from "@/sections/AnimationSection";
import { ConceptSection } from "@/sections/ConceptSection";
import { GallerySection } from "@/sections/GallerySection";
import { MembersSection } from "@/sections/MembersSection";
import type { SectionKey } from "@/types";

/** Module-level constant so the observer effect has a stable dependency. */
const SECTION_KEYS: readonly SectionKey[] = SECTION_TABS.map((tab) => tab.key);

export function HomePage() {
  const { active, jumpTo } = useActiveSection(SECTION_KEYS);
  const { hidden, hold } = useHideOnScroll();

  // A jump scrolls *down*, which would otherwise hide the bar you just clicked.
  const handleJump = useCallback(
    (key: SectionKey) => {
      hold();
      jumpTo(key);
    },
    [hold, jumpTo],
  );

  return (
    <>
      <SectionBar active={active} onJump={handleJump} hidden={hidden} />
      <AnimationSection />
      <ConceptSection />
      <MembersSection />

      {/*
        One containing block for the pair, and that is the whole trick behind
        GALLERY eating ALBUMS. `sticky` is bounded by its parent's box, so
        ALBUMS pins until the bottom of this wrapper — which is the end of
        GALLERY. GALLERY is the later sibling with the higher z-index and an
        opaque background, so it rises over a section that has stopped moving
        and covers it completely. Split them back into two siblings and ALBUMS
        unpins the instant its own box ends, which is the moment the effect
        would have to start.
      */}
      <div className="relative">
        <AlbumsSection />
        <MarqueeBand />
        <GallerySection />
      </div>
    </>
  );
}
