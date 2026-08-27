import { AlbumCarousel } from '@/components/albums/AlbumCarousel'
import { GridLabel } from '@/components/ui/GridLabel'
import { Reveal } from '@/components/ui/Reveal'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { ALBUMS } from '@/data/albums'

export function AlbumsSection() {
  return (
    <section
      id="albums"
      className="section-anchor relative min-h-section grid-bg bg-page px-6 py-20"
    >
      <div className="mx-auto max-w-7xl">
        {/*
          Header only, like MEMBERS and MEDIA. The carousel is deliberately not
          wrapped in <Reveal>: its animation leaves a permanent transform, and a
          containing block in the middle of the perspective chain is a needless
          risk.
        */}
        <Reveal className="mb-12">
          <SectionHeader
            num="04"
            eyebrow="SECTION 04 :: ALBUMS"
            title="DISCO"
            accentTitle="GRAPHY"
            rule
            aside={
              <>
                <GridLabel text="RELEASES" className="mb-1 block" />
                <div className="font-title text-4xl text-brand">
                  {String(ALBUMS.length).padStart(2, '0')}
                </div>
              </>
            }
          />
        </Reveal>

        <AlbumCarousel albums={ALBUMS} />
      </div>
    </section>
  )
}
