import { useEffect, useRef, type CSSProperties } from 'react'
import { GridLabel } from '@/components/ui/GridLabel'
import { WireBox } from '@/components/ui/WireBox'
import { MemberPops } from '@/components/members/MemberPops'
import { NATIONALITIES, memberAvatarUrl, memberFlagUrl } from '@/data/members'
import { UI, UI_FIXED, fill } from '@/data/ui'
import { useScrollHint } from '@/hooks/useScrollHint'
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
      <dd className={`mt-1 font-body text-xs tracking-copy ${ink}`}>{value}</dd>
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
  // Keyed on the member: the pane can be handed a different dossier while it
  // stays mounted — a language switch swaps the whole bio — and that reflow
  // fires no scroll event to re-measure from. Same call AlbumPopover makes.
  const { ref: bodyRef, showHint, overflows } = useScrollHint<HTMLDivElement>(member.name)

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
        Two widths. 342px is the PHONE value and it is DERIVED rather than
        picked: it is exactly what a 390px phone leaves this panel once
        MembersSection's `p-6` wrapper has taken its 24px either side
        (390 - 48). Re-derive it if that wrapper's padding ever moves.

        `sm:max-w-md` puts a tablet and a desktop back at 448px. Every screen
        used to get the phone's proportion — that was deliberate and it was
        reversed: the profile copy is longer now, and 342px of it on a 1440px
        screen is a column of text in the middle of an empty page. 448 + the
        wrapper's 48px still fits inside the 640px `sm:` breakpoint with room,
        so the wide value can never be the one that overflows.
      */
      className="animate-rise-in relative z-10 flex w-full max-w-[21.375rem] flex-col
        sm:max-w-md"
    >
      {/*
        `relative` is load-bearing: the backdrop is absolutely positioned, and a
        statically positioned panel would be painted underneath it.

        Capping the flex column rather than the scrolling body avoids guessing
        the header's height, which changes with the length of a name.
      */}
      {/*
        `64svh` on a phone, `80vh` from `sm:` up, and the UNIT is the point on
        the narrow half: `vh` on a mobile browser measures the viewport with the
        URL bar retracted, so an 80vh panel is taller than the screen actually
        is while the bar is showing — the same call the events stack's
        `top: min(0px, calc(100svh - var(--slide-h)))` makes. `svh` is the small
        viewport, which is the one that is always really there.

        The phone value was 70svh and came down a step once the dossier stopped
        scrolling with the bio (below): the panel is no longer as tall as its
        longest profile, so the extra height was being spent on empty scroller
        rather than on copy.

        The wide step keeps `vh`: there is no retracting chrome to allow for,
        and the panel has never been the thing that overflowed on a desktop.
      */}
      <WireBox
        cornerSize={14}
        className="flex max-h-[64svh] flex-col overflow-hidden border border-(--member-accent)
          bg-overlay-strong backdrop-blur-[10px] sm:max-h-[80vh]"
      >
        {/*
          `py-4` and a bigger portrait, against the dossier's step down to
          `text-xs` below: the header is the member's identity and the rows under
          it are reference data, so the two moved in opposite directions rather
          than the panel simply growing. Nothing here needs re-measuring for the
          extra height — the right-hand column is `self-stretch` precisely so the
          ✕ and the unit label track the band instead of a fixed gap.
        */}
        <div className="relative flex shrink-0 items-start justify-between border-b border-line-muted px-4 py-4">
          {/* Oversized initial, echoing the card this opened from. */}
          <div
            className="pointer-events-none absolute -top-6 right-12 font-title text-[110px]
              leading-none text-(--member-accent) opacity-10 select-none"
            aria-hidden="true"
          >
            {member.initials}
          </div>

          {/*
            `items-center`, not `items-end`. The portrait is the tallest thing in
            this row — 64px on a phone, 80px from `sm:` up — against a text column
            of the <h3> plus the Korean/flags line, which measures ~56px. Bottom
            alignment therefore hung the whole of that difference off the TOP of
            the name, so the disc sat visibly high against the two lines beside
            it. Centring splits it, and it stays correct at both avatar sizes
            without either one being written down here.
          */}
          <div className="relative flex items-center gap-3">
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
              className="size-16 shrink-0 rounded-full border border-(--member-accent) bg-media
                object-cover sm:size-20"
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

            `self-stretch` + `justify-between` overrides the row's `items-start`
            so the column fills the header's height, pinning the ✕ to the top and
            the unit label to the bottom edge. A fixed gap here would drift with
            the avatar size instead.

            That bottom edge is the PORTRAIT's, not the Korean name's, and that
            is a change: the label used to land level with that line, because the
            left block was `items-end` and the two shared one bottom. Centring
            the portrait against its text column (above) took that shared edge
            away, so the label now sits a few pixels below the Korean line — 4 on
            a phone, 12 from `sm:` up, half the difference between the disc and
            the column either side of it. It reads as a stamp in the corner of the
            band rather than as a caption trying and failing to line up with the
            name, which is what a partial alignment would have looked like.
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
          The dossier and the PROFILE caption are PINNED — `shrink-0`, outside
          the scroller — so the only thing that ever moves is the bio. They are
          three short measured rows and a heading: scrolling them bought nothing
          and cost the reader the member's real name and birth date the moment
          the copy ran long, which is exactly what happens in English.

          That is also what makes `track-fade` below honest. The mask now sits
          over prose only, so its soft edge always reads as "there is more of
          this paragraph" rather than fading out a `<dl>` row mid-value.

          The real name takes the full width: it is long by construction —
          Hangul and Hanja, and sometimes a romanised name in front of them —
          and wraps badly in half a column.
        */}
        <div className="shrink-0 px-4 pt-3">
          <dl className="mb-3 grid grid-cols-2 gap-x-4 gap-y-2 border-b border-line-faint pb-3">
            <Field label={t(UI.realName)} value={member.realName} wide />
            <Field label={t(UI.position)} value={member.role} tone="brand" />
            <Field label={t(UI.born)} value={member.born} />
          </dl>

          <GridLabel text={t(UI.profile)} className="mb-2 block" />
        </div>

        {/*
          The bottom padding has to clear `track-fade`, which masks the last
          2rem of this box to transparent as a scroll affordance. At `py-3` the
          final line of the profile sat inside that band and faded out at the
          end of the scroll — it read as text running off the panel rather than
          as a soft edge. Anything below 2rem brings it back.

          No top padding: the pinned block above already ends on the caption's
          own `mb-2`, and adding one here would double that gap.
        */}
        <div
          ref={bodyRef}
          className="min-h-0 flex-1 overflow-y-auto track-fade px-4 pb-9"
        >
          <p className="font-body text-sm leading-relaxed tracking-copy text-ink-muted">{t(member.bio)}</p>
        </div>

        {/*
          The same cue AlbumPopover's track list carries, and it sits BELOW the
          scroller rather than over it for the reason recorded there: floating it
          on top always leaves a line of the profile underneath the arrow
          mid-scroll, and it has to stay outside `track-fade`, which is a
          mask-image and would fade the arrow along with everything inside it.

          `shrink-0` is what keeps the row out of the flex column's height
          negotiation — the scroller above is `flex-1` and takes what is left.

          Keyed off `overflows`, not `showHint`, so the row keeps its height once
          you reach the bottom and the panel does not jump a row shorter under
          the cursor. A profile short enough to fit renders no row at all — which
          is most of them in 繁中 and 한국어, and few of them in English.
        */}
        {overflows && (
          <div
            aria-hidden="true"
            className="pointer-events-none flex h-7 shrink-0 items-center justify-center pb-1"
          >
            <svg
              width="14"
              height="9"
              viewBox="0 0 14 9"
              fill="none"
              stroke="currentColor"
              // text-ink-label, not the member's accent: several members resolve
              // to `brand-light`, which on this panel's near-white fill in light
              // theme would leave a 14px chevron all but invisible — the same
              // call the <h3> above and the popover's chevron both make.
              className={`text-ink-label transition-opacity
                ${showHint ? 'animate-hint-down opacity-100' : 'opacity-0'}`}
            >
              <path d="M1 1.5 L7 7 L13 1.5" strokeWidth="2" />
            </svg>
          </div>
        )}
      </WireBox>

      <MemberPops member={member} />
    </div>
  )
}
