import { useCallback, useEffect, useRef, useState, type CSSProperties, type Ref } from 'react'
import { MemberModal } from '@/components/members/MemberModal'
import { Dot } from '@/components/ui/Dot'
import { GridLabel } from '@/components/ui/GridLabel'
import { Reveal, RevealGroup, type RevealDelay } from '@/components/ui/Reveal'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { WireBox } from '@/components/ui/WireBox'
import { MEMBERS, memberAvatarUrl } from '@/data/members'
import { SECTION_EYEBROWS, SITE } from '@/data/site'
import { UI_FIXED } from '@/data/ui'
import { useScrollToCentre } from '@/hooks/useScrollToCentre'
import { useT } from '@/i18n/resolve'
import { accentVar } from '@/theme/accent'
import type { Member } from '@/types'

/** Alternating card surface, with a deeper tone for the final card. */
function surfaceVar(index: number): string {
  if (index === MEMBERS.length - 1) return 'var(--surface-card-deep)'
  return index % 2 === 0 ? 'var(--surface-card)' : 'var(--surface-card-alt)'
}

/**
 * One stagger slot per card, the same shape as ConceptSection's PANEL_DELAYS.
 *
 * A table rather than `index as RevealDelay`: the slots stop at 5, and a seventh
 * member would index past DELAY_CLASS and write a literal "undefined" into the
 * className.
 */
const CARD_DELAYS: RevealDelay[] = [0, 1, 2, 3, 4, 5]

interface MemberCardProps {
  member: Member
  index: number
  onOpen: (index: number) => void
  /** The section keeps these so closing the modal can hand focus back. */
  buttonRef: Ref<HTMLButtonElement>
}

function MemberCard({ member, index, onOpen, buttonRef }: MemberCardProps) {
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
      className="group h-full border border-line bg-(--member-bg) transition-[border-color,transform,box-shadow]
        duration-250 hover:-translate-y-1 hover:border-(--member-accent)/67 hover:shadow-lift"
    >
      {/*
        The portrait. `aspect-square` rather than the fixed h-36/h-44/h-55 it
        replaced: the source files are square crops, and those heights made a
        1.9:1 letterbox on desktop that would have cropped straight through a
        face. It also keeps every card the same shape at every breakpoint.

        Everything after the <img> paints on top of it by DOM order alone —
        absolutely positioned siblings stack in source order, so none of this
        needs a z-index.
      */}
      <div className="relative aspect-square overflow-hidden bg-media">
        {/* Underlay, not decoration: it is what shows while the photo loads. */}
        <div className="absolute inset-0 grid-bg-dense" />

        {/*
          `alt=""`: the stretched button below carries the name and role, so a
          real alt would announce the member twice — the same call AlbumCard
          makes for the covers, and it documents `draggable` there too.
        */}
        <img
          src={memberAvatarUrl(member)}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          className="absolute inset-0 size-full object-cover"
        />

        {/*
          The number sits on a `bg-media` chip now. It used to be bare
          `text-ink-dim` — the brand colour at 40-50% alpha, which read fine on
          the old flat grid and disappears against a photographic background.
        */}
        <div className="absolute top-3 left-3 bg-media px-1.5 py-0.5 font-body text-xs tracking-copy text-ink-label">
          {String(index + 1).padStart(2, '0')}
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
      <div className="p-3 pt-2 sm:p-4 sm:pt-3">
        {/*
          `min-w-0 truncate` + `shrink-0`, not just `justify-between`: at two
          cards a row there is only ~131px between the paddings, and the
          longest name would otherwise shove the Korean text out of the card.
        */}
        <div className="mb-1 flex items-baseline justify-between gap-2">
          <h3 className="min-w-0 truncate font-title text-base tracking-[0.05em] text-ink sm:text-xl">
            {member.name}
          </h3>
          <span className="shrink-0 font-body text-xs tracking-copy text-ink-dim">{member.korean}</span>
        </div>

        <div className="mb-3 h-px w-full bg-linear-to-r from-(--member-accent)/38 to-transparent" />

        <p className="mb-2 font-body text-[11px] tracking-copy text-brand-mid">{member.role}</p>

        <div className="flex items-center justify-between gap-2">
          <GridLabel text={`B. ${member.born}`} />
          <Dot accent={member.accent} glow />
        </div>
      </div>

      {/*
        The click target: a stretched button rather than `WireBox as="button"`.
        WireBox forwards no `onClick`, and a <button> may not legally contain
        the <h3> and <div>s above. Absolute positioning needs no extra CSS —
        `wire-corners` already makes the box `position: relative`, and its
        `::before` is `pointer-events: none`, so nothing competes for the
        pointer. The button sits inside the `group`, so every `group-hover:`
        rule still fires, and :focus-visible rings the whole card.
      */}
      <button
        ref={buttonRef}
        type="button"
        onClick={() => onOpen(index)}
        aria-haspopup="dialog"
        aria-label={`${member.name} — ${member.role}`}
        className="absolute inset-0 z-10 cursor-pointer"
      />
    </WireBox>
  )
}

/**
 * Decorative measurement rail flanking the card grid at xl and above.
 *
 * Purely chrome: `aria-hidden`, and it renders nothing below xl, where the page
 * is narrow enough that the margins beside the grid are not worth dressing. The
 * card width is set by --member-card-w, not by the rails — they no longer buy
 * width back from the grid, they just fill the space a centred, capped grid
 * leaves on either side.
 *
 * Symmetric by construction: the ruler is centred in the rail rather than
 * anchored to an edge, so one component serves both sides with no mirrored
 * variant and no `side` prop.
 */
function MemberRail({ label }: { label: string }) {
  return (
    <div
      className="relative hidden w-36 shrink-0 items-center justify-center xl:flex"
      aria-hidden="true"
    >
      <div
        className="absolute inset-y-0 left-1/2 -ml-px w-px
          bg-linear-to-b from-transparent via-line-soft to-transparent"
      />
      <div className="rail-ticks absolute inset-y-0 left-1/2 -ml-2 w-4" />

      {/*
        Legend, breaking the rule at its centre — `bg-page` is what masks it.

        `whitespace-nowrap` keeps the label one column. In vertical-rl, the
        line length is the box's HEIGHT, and this box has no definite height,
        so the engine picks a fallback, and it is free to break at the spaces
        around ✦. Some engines and windows did, stacking the label into two
        side-by-side columns. GridLabel sets no white-space of its own, so this
        cannot collide with a default.
      */}
      <div className="relative flex flex-col items-center gap-3 bg-page py-4">
        <Dot glow />
        <GridLabel text={label} className="whitespace-nowrap [writing-mode:vertical-rl]" />
        <Dot glow />
      </div>
    </div>
  )
}

export function MembersSection() {
  const t = useT()
  const [selected, setSelected] = useState<number | null>(null)
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([])

  // Which card to hand focus back to. A ref rather than a read of `selected`,
  // so `close` stays stable and the focus call stays out of a state updater —
  // React is free to run those twice.
  const lastOpened = useRef<number | null>(null)

  // Bring the card the click landed on to the middle of the visible area
  // BEFORE the modal opens. It has to be in that order: the effect below locks
  // the page scroll the moment `selected` is set, which would cancel a scroll
  // still in flight.
  const { centreThen } = useScrollToCentre()

  const open = useCallback(
    (index: number) => {
      lastOpened.current = index
      // The stretched button is `absolute inset-0` inside the card's
      // `wire-corners` box, which is `position: relative` — so its rect is the
      // card's rect, and no second ref is needed.
      centreThen(cardRefs.current[index], () => setSelected(index))
    },
    [centreThen],
  )

  // Focus goes back to the card that opened the modal — otherwise closing from
  // the keyboard drops focus onto <body> and the tab order restarts at the nav.
  const close = useCallback(() => {
    setSelected(null)
    const index = lastOpened.current
    if (index !== null) cardRefs.current[index]?.focus()
  }, [])

  // The page scroll lock, on the same mechanism LoadingProvider uses for
  // `data-loading`.
  useEffect(() => {
    if (selected === null) return
    const root = document.documentElement
    root.dataset.memberModal = ''
    return () => {
      delete root.dataset.memberModal
    }
  }, [selected])

  const current = selected === null ? null : MEMBERS[selected]

  return (
    <section id="members" className="section-anchor relative min-h-section grid-bg bg-page px-6 py-20">
      <div className="mx-auto max-w-7xl">
        <Reveal className="mb-12">
          <SectionHeader
            num="03"
            topic={t(SECTION_EYEBROWS.members)}
            title="TEAMMATES"
            accentTitle="DATA"
            aside={
              <>
                <GridLabel text={UI_FIXED.totalUnits} className="mb-1 block" />
                <div className="font-title text-4xl text-brand">
                  {String(MEMBERS.length).padStart(2, '0')}
                </div>
              </>
            }
          />
        </Reveal>

        {/*
          `xl:flex` and nothing below it: at every smaller width this wrapper is
          a plain block and the grid is exactly what it always was. The rails
          are `shrink-0`, so the card width stays predictable, and the grid needs
          `min-w-0` because a grid inside a flex item will otherwise refuse to
          shrink below its content's intrinsic width.
        */}
        <div className="xl:flex xl:items-stretch xl:gap-8">
          <MemberRail label="요즘에는 ✦ 별별별" />

          {/*
            The tracks are capped at --member-card-w from sm up, so a card never
            grows past 250px no matter how much room the container offers, and
            `justify-center` centres the capped group in whatever is left. Both
            are inert below sm, where the two 1fr columns already fill the row.
            minmax(0, ...) rather than a flat width: the tracks must still be
            allowed to shrink, or the grid overflows a narrow sm viewport.

            One <RevealGroup> rather than a <Reveal> per card: observed on their
            own the six cards would each wait for their own box, so the lower
            row would arrive a scroll-length late and read as catching up. The
            column triggers once and animate__delay-* does the stagger.

            The <Reveal> wrapper is now the grid item, so it is what stretches to
            the row height — hence `h-full` here and on the card's WireBox, which
            is the half that actually fills the row.
          */}
          <RevealGroup
            className="grid grid-cols-2 justify-center gap-4 sm:gap-6
              sm:grid-cols-[repeat(2,minmax(0,var(--member-card-w)))]
              lg:grid-cols-[repeat(3,minmax(0,var(--member-card-w)))]
              xl:min-w-0 xl:flex-1"
          >
            {MEMBERS.map((member, index) => (
              <Reveal key={member.name} delay={CARD_DELAYS[index] ?? 5} className="h-full">
                <MemberCard
                  member={member}
                  index={index}
                  onOpen={open}
                  buttonRef={(node) => {
                    cardRefs.current[index] = node
                  }}
                />
              </Reveal>
            ))}
          </RevealGroup>

          <MemberRail label="이런저런 ✦ 별별별" />
        </div>
      </div>

      {/*
        z-60 clears the nav (z-50) and the section bar (z-40), so the modal and
        its blur cover the chrome. `fixed` resolves against the viewport here:
        no ancestor sets transform, filter or contain.

        The backdrop is a real element with its own onClick rather than a
        document `pointerdown` listener like AlbumPopover uses. `click` only
        fires when press AND release land on it, so a drag that starts inside
        the panel and ends outside does not close the modal — and there is no
        deferral needed to stop the opening click from closing it immediately.
      */}
      {current && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-6">
          <div
            onClick={close}
            aria-hidden="true"
            className="absolute inset-0 bg-scrim backdrop-blur-md"
          />
          <MemberModal member={current} onClose={close} />
        </div>
      )}
    </section>
  )
}
