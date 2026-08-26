import type { ReactNode } from 'react'
import { GridLabel } from '@/components/ui/GridLabel'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { WireBox } from '@/components/ui/WireBox'
import { STATS } from '@/data/site'
import type { Accent } from '@/types'

interface ConceptPanel {
  label: string
  accent: Accent
  text: ReactNode
}

/** Inline emphasis used inside the concept copy. */
function Hi({ children }: { children: ReactNode }) {
  return <span className="text-brand-light">{children}</span>
}

const PANELS: ConceptPanel[] = [
  {
    label: 'IDENTITY',
    accent: 'brand',
    text: (
      <>
        NMIXX stands for <Hi>N(ew)</Hi> fused with <Hi>MIXX</Hi> — an ensemble that transcends the
        boundaries of conventional K-pop. Each unit carries a distinct voice, converging into one
        unstoppable force.
      </>
    ),
  },
  {
    label: 'MIXX POP PROTOCOL',
    accent: 'brand-mid',
    text: (
      <>
        NMIXX pioneered a new genre — <Hi>MIXX POP</Hi> — where contrasting musical styles collide
        within a single track. Two worlds, one song, zero compromise.
      </>
    ),
  },
  {
    label: 'NSWER',
    accent: 'brand-light',
    text: (
      <>
        The official fandom <Hi>NSWER</Hi> (엔써) answers every call. A community bound not merely by
        fandom, but by the shared belief that unlimited experimentation is the only path forward.
      </>
    ),
  },
]

/** Rotating orbital diagram with the N/MIXX mark at its centre. */
function MixxDiagram() {
  return (
    <div className="relative flex items-center justify-center" aria-hidden="true">
      <div className="relative size-80">
        <div className="absolute inset-0 animate-rotate-slow rounded-full border border-line" />
        <div className="absolute inset-8 rounded-full border border-dashed border-line-soft" />
        <div className="absolute inset-16 animate-rotate-inner border border-line" />

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="font-title text-7xl text-brand [text-shadow:var(--glow-mark)]">N</div>
          <div className="font-body text-xs tracking-badge text-brand-mid">MIXX</div>
        </div>

        <div className="absolute inset-x-0 top-1/2 -mt-px h-px bg-linear-to-r from-transparent via-line-soft to-transparent" />
        <div className="absolute inset-y-0 left-1/2 -ml-px w-px bg-linear-to-b from-transparent via-line-soft to-transparent" />

        {[0, 90, 180, 270].map((deg) => (
          <div
            key={deg}
            className="absolute top-1/2 left-1/2 -mt-1 -ml-1 size-2 rounded-full bg-brand
              shadow-[0_0_6px_var(--brand)]"
            style={{ transform: `rotate(${deg}deg) translateY(-148px)` }}
          />
        ))}
      </div>
    </div>
  )
}

export function ConceptSection() {
  return (
    <section
      id="concept"
      className="section-anchor relative min-h-section grid-bg-dense bg-alt px-6 py-20"
    >
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          num="02"
          eyebrow="SECTION 02 :: CONCEPT"
          title="EXPERIMENT"
          accentTitle="UNLIMITED"
          rule
          className="mb-16"
        />

        <div className="mb-16 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="space-y-6">
            {PANELS.map((panel) => (
              <WireBox
                key={panel.label}
                className="border border-line bg-overlay-soft p-6"
                accent={panel.accent}
              >
                <GridLabel text={panel.label} className="mb-4 block" />
                <p className="font-body text-sm leading-loose text-ink-muted">{panel.text}</p>
              </WireBox>
            ))}
          </div>

          <MixxDiagram />
        </div>

        <dl className="grid grid-cols-2 gap-px border border-line-soft md:grid-cols-3 lg:grid-cols-6">
          {STATS.map((stat) => (
            <div key={stat.label} className="border-r border-line-faint bg-overlay p-4">
              <dt>
                <GridLabel text={stat.label} className="mb-1 block" />
              </dt>
              <dd className="font-body text-sm font-semibold text-brand-light">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
