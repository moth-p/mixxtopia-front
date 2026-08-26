import { GridLabel } from '@/components/ui/GridLabel'
import { WireBox } from '@/components/ui/WireBox'

/** Shell for sectors that are scoped but not yet built (Shop, Cart). */
export function PlaceholderPage({ label }: { label: string }) {
  return (
    <div className="flex min-h-[calc(100vh-var(--nav-h))] items-center justify-center grid-bg bg-page">
      <WireBox
        className="border border-line bg-overlay-soft p-12 text-center"
        accent="brand-mid"
        cornerSize={16}
      >
        <GridLabel text={`SECTOR :: ${label}`} className="mb-6 block" />
        <h1 className="mb-4 font-title text-6xl text-section-num">{label}</h1>
        <p className="font-body text-xs tracking-[0.15em] text-brand">COMING SOON</p>
        <div className="mx-auto mt-6 h-px w-32 bg-linear-to-r from-transparent via-brand to-transparent" />
      </WireBox>
    </div>
  )
}
