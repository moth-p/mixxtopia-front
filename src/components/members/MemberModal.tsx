import { useEffect, useRef, type CSSProperties } from 'react'
import { GridLabel } from '@/components/ui/GridLabel'
import { WireBox } from '@/components/ui/WireBox'
import { MemberPops } from '@/components/members/MemberPops'
import { NATIONALITIES, memberAvatarUrl, memberFlagUrl } from '@/data/members'
import { UI, UI_FIXED, fill } from '@/data/ui'
import { useT } from '@/i18n/resolve'
import { accentVar } from '@/theme/accent'
import type { Member } from '@/types'

interface MemberModalProps {
  member: Member
  onClose: () => void
}

/**
 * One labelled row of the dossier list.
 *
 * The `dd`'s ink is a prop rather than something a caller passes through
 * `className`: two competing `text-*` utilities are resolved by CSS source
 * order, not prop order — the collision `Dot` and `GridLabel`'s `tone` already
 * document. `wide` spans both columns, for a value too long to sit in half of
 * one.
 */
function Field({
  label,
  value,
  tone = 'muted',
  wide = false,
}: {
  label: string
  value: string
  tone?: 'muted' | 'brand'
  wide?: boolean
}) {
  const ink = tone === 'brand' ? 'text-brand-mid' : 'text-ink-muted'

  return (
    <div className={wide ? 'col-span-2' : undefined}>
      <dt>
        <GridLabel text={label} />
      </dt>
      <dd className={`mt-1 font-body text-sm ${ink}`}>{value}</dd>
    </div>
  )
}

/** Everything focus can land on inside the panel. */
const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

/**
 * A member's detail, centred in the viewport over a blurred backdrop.
 *
 * A real modal, unlike `AlbumPopover` — that one is deliberately non-modal and
 * claims neither `aria-modal` nor a focus trap, because the ring stays usable
 * behind it. This one covers the whole page with an opaque scrim, so it has to
 * keep focus, and the trap below is what makes `aria-modal` honest. It cycles
 * between the ✕ and the "Click Me!" button under the panel — which is why
 * `MemberPops` renders inside this root rather than beside it.
 *
 * The trap is also standing in for `inert` on the page behind. This renders
 * inside <main>, alongside the content it covers, so there is nothing to mark
 * inert without a portal.
 *
 * Keys are bound on `document` rather than the panel, so they work no matter
 * where focus has wandered. Dismissal by clicking away is NOT handled here —
 * that is the backdrop's own `onClick`, in `MembersSection`.
 */
export function MemberModal({ member, onClose }: MemberModalProps) {
  const t = useT()
  const panelRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    panelRef.current?.focus()

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
        return
      }
      if (event.key !== 'Tab') return

      const panel = panelRef.current
      if (!panel) return

      const focusable = panel.querySelectorAll<HTMLElement>(FOCUSABLE)
      if (focusable.length === 0) {
        event.preventDefault()
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement

      // Leaving either end wraps to the other. Shift-tabbing off the panel
      // itself counts as leaving the top, since the panel is what holds focus
      // on open.
      if (event.shiftKey && (active === first || active === panel)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const accent = accentVar(member.accent)
  const vars = { '--member-accent': accent, '--wire-color': accent } as CSSProperties
  const titleId = `member-${member.name}-title`

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabIndex={-1}
      style={vars}
      /*
        342px, and it is DERIVED rather than picked: it is exactly what a 390px
        phone leaves this panel once MembersSection's `p-6` wrapper has taken
        its 24px either side (390 - 48). The cap used to be `max-w-md` (448px),
        so a desktop rendered a third wider than a phone did and the two read as
        different dialogs; every screen now gets the phone's proportion.

        Re-derive it if that wrapper's padding ever moves.
      */
      className="animate-rise-in relative z-10 flex w-full max-w-[21.375rem] flex-col"
    >
      {/*
        `relative` is load-bearing: the backdrop is absolutely positioned, and a
        statically positioned panel would be painted underneath it.

        Capping the flex column rather than the scrolling body avoids guessing
        the header's height, which changes with the length of a name.
      */}
      <WireBox
        cornerSize={14}
        className="flex max-h-[80vh] flex-col overflow-hidden border border-(--member-accent)
          bg-overlay-strong backdrop-blur-[10px]"
      >
        <div className="relative flex shrink-0 items-start justify-between border-b border-line-muted px-4 py-3">
          {/* Oversized initial, echoing the card this opened from. */}
          <div
            className="pointer-events-none absolute -top-6 right-12 font-title text-[110px]
              leading-none text-(--member-accent) opacity-10 select-none"
            aria-hidden="true"
          >
            {member.initials}
          </div>

          <div className="relative flex items-end gap-3">
            {/*
              `alt=""`: the name is right beside it in the <h3> this dialog is
              already labelled by, so a real alt would announce the member twice
              — the same call AlbumCard makes for the covers. `bg-media` is the
              underlay that shows while the portrait loads, so the ring is a
              framed disc rather than a hole, and `shrink-0` stops a long name
              squeezing the circle into an oval.
            */}
            <img
              src={memberAvatarUrl(member)}
              alt=""
              loading="lazy"
              decoding="async"
              draggable={false}
              className="size-14 shrink-0 rounded-full border border-(--member-accent) bg-media
                object-cover sm:size-16"
            />

            <div>
              {/*
                The name is inked from the theme, NOT from the member's accent.
                Several members resolve to `brand-light`, which on this panel's
                near-white fill in light theme leaves the one thing the dialog is
                labelled by barely legible — the same problem AlbumPopover's
                scroll chevron documents. `--ink-brand` is the one token that
                swaps two brand raws BY theme (deep brand on the light ground,
                brand-light on near-black), so this needs no `dark:` variant. The
                accent still owns the border, the wire corners, the avatar ring
                and the oversized initial behind it.
              */}
              <h3 id={titleId} className="font-title text-2xl text-ink-brand">
                {member.name}
              </h3>
              {/*
                The flags are drawn in a SQUARE box, not the 3:2 one the artwork
                looks like: each PNG is a square canvas with the flag letterboxed
                inside it in transparent bands, so giving it the flag's own ratio
                squashes it. 20px square puts the visible flag at roughly 20x13,
                which sits right against the caption's 10px type — and makes
                `object-contain` unnecessary.

                `alt` is real text here, unlike the portrait above, which is
                `alt=""` because the <h3> names the member right beside it. These
                are the only place the nationality appears, so they need saying.
                `shrink-0` keeps a long stage name from squeezing them.
              */}
              <div className="mt-1 flex items-center gap-1.5">
                {/*
                  NOT a `GridLabel`, and that is the point: it is set at the
                  flags' own 20px so the two read as equals, and `GridLabel`
                  hardcodes `text-[10px]`. Two competing font-size utilities are
                  resolved by CSS source order, not prop order — the collision
                  `Dot` and `PhotoPlate` both hit — so overriding it through
                  `className` would be a coin toss. At this size it is a name
                  rather than a HUD caption anyway. `leading-none` is what makes
                  the line box exactly `size-5`, which is what the row's
                  `items-center` then has to centre. `uppercase` is dropped: it
                  is a no-op on Hangul. The colour and tracking are carried over
                  unchanged, so the dim tone keeps it under the <h3>.
                */}
                <span className="font-body leading-none tracking-[0.15em] text-ink-label/60">
                  {member.korean}
                </span>
                {member.nationalities.map((code) => (
                  <img
                    key={code}
                    src={memberFlagUrl(NATIONALITIES[code].file)}
                    alt={t(NATIONALITIES[code].label)}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="size-5 shrink-0"
                  />
                ))}
              </div>
            </div>
          </div>

          {/*
            `relative` sits on the column rather than the ✕ itself, so both it and
            the unit label clear the oversized initial painted behind them.

            `self-stretch` + `justify-between` is what lines the unit label up with
            the Korean name: it overrides the row's `items-start` so the column
            fills the header's height, pinning the ✕ to the top and the label to
            the bottom edge — the same edge the left block's `items-end` puts the
            Korean line on. It is the BOX BOTTOMS that align, not the baselines:
            the two line boxes are different heights now that the Korean name is
            set at 20px against this label's 10px. It still reads level because
            Hangul is effectively descender-free, so at `leading-none` the ink
            sits right on that shared edge. A fixed gap here would drift with the
            avatar size instead.
          */}
          <div className="relative flex shrink-0 flex-col items-end justify-between self-stretch">
            <button
              type="button"
              onClick={onClose}
              aria-label={fill(t(UI.closeMemberDetails), { name: member.name })}
              className="cursor-pointer border border-line-faint px-2 py-1 font-body text-xs
                text-ink-faint transition-colors hover:border-line hover:text-ink"
            >
              ✕
            </button>

            <GridLabel text={UI_FIXED.memberUnit} />
          </div>
        </div>

        {/*
          The bottom padding has to clear `track-fade`, which masks the last
          2rem of this box to transparent as a scroll affordance. At `py-3` the
          final line of the profile sat inside that band and faded out at the
          end of the scroll — it read as text running off the panel rather than
          as a soft edge. Anything below 2rem brings it back.
        */}
        <div className="min-h-0 flex-1 overflow-y-auto track-fade px-4 pt-3 pb-9">
          {/*
            The real name takes the full width: it is long by construction —
            Hangul and Hanja, and sometimes a romanised name in front of them —
            and wraps badly in half a column.
          */}
          <dl className="mb-4 grid grid-cols-2 gap-x-4 gap-y-3 border-b border-line-faint pb-4">
            <Field label={t(UI.realName)} value={member.realName} wide />
            <Field label={t(UI.position)} value={member.role} tone="brand" />
            <Field label={t(UI.born)} value={member.born} />
          </dl>

          <GridLabel text={t(UI.profile)} className="mb-2 block" />
          <p className="font-body text-sm leading-relaxed text-ink-muted">{t(member.bio)}</p>
        </div>
      </WireBox>

      <MemberPops member={member} />
    </div>
  )
}
