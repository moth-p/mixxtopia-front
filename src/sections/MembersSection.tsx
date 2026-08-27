import type { CSSProperties } from 'react'
import { Dot } from '@/components/ui/Dot'
import { GridLabel } from '@/components/ui/GridLabel'
import { Reveal } from '@/components/ui/Reveal'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { WireBox } from '@/components/ui/WireBox'
import { MEMBERS } from '@/data/members'
import { SITE } from '@/data/site'
import { accentVar } from '@/theme/accent'
import type { Member } from '@/types'

/** Alternating card surface, with a deeper tone for the final card. */
function surfaceVar(index: number): string {
  if (index === MEMBERS.length - 1) return 'var(--surface-card-deep)'
  return index % 2 === 0 ? 'var(--surface-card)' : 'var(--surface-card-alt)'
}

function MemberCard({ member, index }: { member: Member; index: number }) {
  const accent = accentVar(member.accent)

  // Per-card variables consumed by the classes below. Hover is handled purely
  // in CSS via `group-hover:` — the old version held a `hovered` boolean in
  // state, re-rendering the card on every pointer enter and leave.
  const vars = {
    '--member-accent': accent,
    '--member-bg': surfaceVar(index),
    '--wire-color': accent,
  } as CSSProperties

  return (
    <WireBox
      as="article"
      cornerSize={12}
      style={vars}
      className="group border border-line bg-(--member-bg) transition-[border-color,transform,box-shadow]
        duration-250 hover:-translate-y-1 hover:border-(--member-accent)/67 hover:shadow-lift"
    >
      {/* Portrait placeholder */}
      <div className="relative h-55 overflow-hidden bg-media">
        <div className="absolute inset-0 grid-bg-dense" />

        <svg
          className="absolute inset-0 size-full opacity-5"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <line x1="0" y1="0" x2="100%" y2="100%" stroke={accent} strokeWidth="1" />
          <line x1="100%" y1="0" x2="0" y2="100%" stroke={accent} strokeWidth="1" />
        </svg>

        <div className="absolute top-3 left-3 font-body text-xs text-ink-dim">
          {String(index + 1).padStart(2, '0')}
        </div>

        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="font-title text-[96px] leading-none text-(--member-accent) opacity-20
              [text-shadow:0_0_40px_var(--member-accent)]"
            aria-hidden="true"
          >
            {member.initials}
          </div>
        </div>

        {/* Sweep, idle until hover */}
        <div
          className="pointer-events-none absolute inset-x-0 top-1/2 h-px opacity-0
            bg-linear-to-r from-transparent via-(--member-accent) to-transparent
            group-hover:animate-horz-scan group-hover:opacity-50"
          aria-hidden="true"
        />

        <div className="absolute inset-x-0 bottom-0 h-12 bg-linear-to-b from-transparent to-(--member-bg)" />
      </div>

      {/* Identity block */}
      <div className="p-4 pt-3">
        <div className="mb-1 flex items-baseline justify-between">
          <h3 className="font-title text-xl tracking-[0.05em] text-ink">{member.name}</h3>
          <span className="font-body text-xs text-ink-dim">{member.korean}</span>
        </div>

        <div className="mb-3 h-px w-full bg-linear-to-r from-(--member-accent)/38 to-transparent" />

        <p className="mb-2 font-body text-[11px] tracking-[0.05em] text-brand-mid">{member.role}</p>

        <div className="flex items-center justify-between">
          <GridLabel text={`B. ${member.born}`} />
          <Dot accent={member.accent} glow />
        </div>
      </div>
    </WireBox>
  )
}

export function MembersSection() {
  return (
    <section id="members" className="section-anchor relative min-h-section grid-bg bg-page px-6 py-20">
      <div className="mx-auto max-w-7xl">
        <Reveal className="mb-12">
          <SectionHeader
            num="03"
            eyebrow="SECTION 03 :: MEMBER UNITS"
            title="UNIT"
            accentTitle="ROSTER"
            aside={
              <>
                <GridLabel text="TOTAL UNITS" className="mb-1 block" />
                <div className="font-title text-4xl text-brand">
                  {String(MEMBERS.length).padStart(2, '0')}
                </div>
              </>
            }
          />
        </Reveal>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {MEMBERS.map((member, index) => (
            <MemberCard key={member.name} member={member} index={index} />
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border border-line-soft bg-overlay-faint p-4">
          <GridLabel text={SITE.credit} />
          <div className="flex gap-2">
            {MEMBERS.map((member) => (
              <Dot key={member.name} accent={member.accent} title={member.name} className="opacity-70" />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
