import { useEffect, useRef, type CSSProperties } from 'react'
import { Dot } from '@/components/ui/Dot'
import { GridLabel } from '@/components/ui/GridLabel'
import { WireBox } from '@/components/ui/WireBox'
import { memberAvatarUrl } from '@/data/members'
import { accentVar } from '@/theme/accent'
import type { Member } from '@/types'

interface MemberModalProps {
  member: Member
  onClose: () => void
}

/** Everything focus can land on inside the panel. */
const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

/**
 * A member's detail, centred in the viewport over a blurred backdrop.
 *
 * A real modal, unlike `AlbumPopover` — that one is deliberately non-modal and
 * claims neither `aria-modal` nor a focus trap, because the ring stays usable
 * behind it. This one covers the whole page with an opaque scrim, so it has to
 * keep focus, and the trap below is what makes `aria-modal` honest. The panel
 * currently holds a single focusable (the ✕), so the trap collapses to keeping
 * focus on it; it is written generally in case the panel grows.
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
      className="animate__animated animate__fadeIn relative z-10 w-full max-w-md"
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
              <h3 id={titleId} className="font-title text-2xl text-(--member-accent)">
                {member.name}
              </h3>
              <GridLabel text={member.korean} className="mt-1 block" />
            </div>
          </div>

          {/*
            `relative` sits on the column rather than the ✕ itself, so both it and
            the unit label clear the oversized initial painted behind them.

            `self-stretch` + `justify-between` is what lines the unit label up with
            the Korean name: it overrides the row's `items-start` so the column
            fills the header's height, pinning the ✕ to the top and the label to
            the bottom edge — the same edge the left block's `items-end` puts the
            Korean line on. Both are `GridLabel`s, so identical line boxes flush to
            one edge share a baseline. A fixed gap here would drift with the
            avatar size instead.
          */}
          <div className="relative flex shrink-0 flex-col items-end justify-between self-stretch">
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${member.name} details`}
              className="cursor-pointer border border-line-faint px-2 py-1 font-body text-xs
                text-ink-faint transition-colors hover:border-line hover:text-ink"
            >
              ✕
            </button>

            <div className="flex items-center gap-2">
              <Dot accent={member.accent} blink />
              <GridLabel text="MEMBER UNIT" />
            </div>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto track-fade px-4 py-3">
          <dl className="mb-4 grid grid-cols-2 gap-x-4 gap-y-3 border-b border-line-faint pb-4">
            <div>
              <dt>
                <GridLabel text="POSITION" />
              </dt>
              <dd className="mt-1 font-body text-sm text-brand-mid">{member.role}</dd>
            </div>
            <div>
              <dt>
                <GridLabel text="BORN" />
              </dt>
              <dd className="mt-1 font-body text-sm text-ink-muted">{member.born}</dd>
            </div>
          </dl>

          <GridLabel text="PROFILE" className="mb-2 block" />
          <p className="font-body text-sm leading-relaxed text-ink-muted">{member.bio}</p>
        </div>
      </WireBox>
    </div>
  )
}
