import { Dot } from '@/components/ui/Dot'
import { GridLabel } from '@/components/ui/GridLabel'
import { Reveal } from '@/components/ui/Reveal'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { WireBox } from '@/components/ui/WireBox'
import { FEATURED_VIDEO, VIDEO_META } from '@/data/site'

const EMBED_PARAMS = new URLSearchParams({
  modestbranding: '1',
  rel: '0',
  color: 'white',
}).toString()

export function YouTubeSection() {
  return (
    <section
      id="youtube"
      className="section-anchor relative min-h-section grid-bg-dense bg-alt px-6 py-20"
    >
      <div className="mx-auto max-w-7xl">
        <Reveal className="mb-12">
          <SectionHeader
            num="04"
            eyebrow="SECTION 04 :: MEDIA"
            title="WATCH"
            accentTitle="NMIXX"
          />
        </Reveal>

        <WireBox className="w-full border border-line bg-page" accent="brand-light" cornerSize={16}>
          <div className="p-1">
            <div className="mb-1 flex items-center justify-between border-b border-line-muted px-4 py-2">
              <div className="flex items-center gap-3">
                <Dot blink />
                <GridLabel text={FEATURED_VIDEO.barLabel} />
              </div>
              <GridLabel text="YOUTUBE" />
            </div>

            <div className="relative aspect-video w-full">
              <iframe
                className="absolute inset-0 size-full border-none"
                src={`https://www.youtube.com/embed/${FEATURED_VIDEO.id}?${EMBED_PARAMS}`}
                title={`${FEATURED_VIDEO.artist} - ${FEATURED_VIDEO.title} MV`}
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </WireBox>

        <dl className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {VIDEO_META.map((item) => (
            <WireBox
              key={item.label}
              className="border border-line-soft bg-overlay-faint p-4"
              accent="brand"
              cornerSize={8}
            >
              <dt>
                <GridLabel text={item.label} className="mb-1 block" />
              </dt>
              <dd className="font-body text-sm text-brand-light">{item.value}</dd>
            </WireBox>
          ))}
        </dl>
      </div>
    </section>
  )
}
