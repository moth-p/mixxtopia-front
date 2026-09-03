import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { GridLabel } from '@/components/ui/GridLabel'
import { WireBox } from '@/components/ui/WireBox'
import { MemberGame } from '@/components/members/MemberGame'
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
 * One row of the dossier list — the value visible, the label spoken only.
 *
 * The `dd`'s ink is a prop rather than something a caller passes through
 * `className`: two competing `text-*` utilities are resolved by CSS source
 * order, not prop order — the collision `Dot` and `GridLabel`'s `tone` already
 * document. With the labels gone from the screen that ink is now the ONLY thing
 * telling the two rows apart, so it earns its place twice over.
 *
 * **The `<dt>` is `sr-only`, not deleted, and the `<dl>` stays a `<dl>`.** The
 * captions were dropped on request and the values read plainly enough in
 * sequence — but stripped of their labels entirely they are two floating strings
 * to a screen reader, one of which is a bare date. Hiding them visually costs
 * nothing and keeps `UI.position` / `UI.born` translated and in use.
 *
 * Keeping the list semantics also keeps `e2e/member-game.spec.ts` honest: it
 * probes for `dialog >> dl` to prove the profile left when the catch-game takes
 * over, and against markup with no `<dl>` anywhere that assertion would pass
 * VACUOUSLY — the trap `bootReady` documents in `e2e/helpers.ts`.
 *
 * There is no `wide` any more. It spanned both columns for the real name, which
 * has moved up into the header, and nothing left here is long enough to need it.
 * `align` took its place — a prop rather than a `className` for the reason the
 * ink already is, since `text-right` and `text-left` would collide the same way.
 */
function Field({
  label,
  value,
  tone = 'muted',
  align = 'left',
}: {
  label: string
  value: string
  tone?: 'muted' | 'brand'
  align?: 'left' | 'right'
}) {
  const ink = tone === 'brand' ? 'text-brand-mid' : 'text-ink-muted'

  return (
    <div>
      <dt className="sr-only">{label}</dt>
      <dd
        className={`font-body text-sm tracking-copy ${ink}
          ${align === 'right' ? 'text-right' : ''}`}
      >
        {value}
      </dd>
    </div>
  )
}

/**
 * The character `Member.realName` separates a member's name FORMS with —
 * romanisation, Hangul, Hanja. U+FF5C, not an ASCII pipe.
 */
const NAME_SEPARATOR = '｜'

/**
 * A real name, broken only between its forms and never inside one.
 *
 * Left to the browser, `Lily Jin Park Morrow｜박진｜朴珍` breaks wherever it runs
 * out of room — and U+FF5C is not a break opportunity in UAX #14, so the split
 * lands between Hangul syllables or between the Hangul and the Hanja, cutting a
 * name in half. Which of those you get depends on the font that happened to
 * load, which is why it looked stable in one measurement and wrong on a real
 * phone.
 *
 * So the tail — everything after the FIRST separator — is one `nowrap` unit.
 * Lily's `박진｜朴珍` therefore stays whole and lands on row 2 together, and the
 * romanised head keeps its spaces as break opportunities, so a head too long for
 * the column still wraps at a space instead of overflowing. The five members
 * whose names are seven characters never reach a break at all.
 *
 * Splitting at the first separator rather than at every one is deliberate: three
 * `nowrap` segments would let `박진｜` and `朴珍` come apart, which is the same
 * bug one separator further along.
 */
function RealName({ value }: { value: string }) {
  const at = value.indexOf(NAME_SEPARATOR)
  if (at === -1) return <>{value}</>

  const head = value.slice(0, at + NAME_SEPARATOR.length)
  const tail = value.slice(at + NAME_SEPARATOR.length)

  return (
    <>
      {head}
      <span className="whitespace-nowrap">{tail}</span>
    </>
  )
}

/** Everything focus can land on inside the panel. */
const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

/**
 * What the panel is showing.
 *
 * A phase and not a boolean, and it is `VoyageDock`'s machine for `VoyageDock`'s
 * reason: an exit animation needs its element still in the tree while it plays.
 * A boolean would swap the profile out on the click and leave nothing to fade.
 *
 * So PLAY A GAME moves `profile -> leaving -> game`: the content column lifts and
 * fades on `animate-game-out`, `animationend` on that element promotes the phase,
 * and only then is the game mounted — which is what lets its countdown start from
 * an empty panel rather than from behind a profile that is still dissolving.
 */
type Phase = 'profile' | 'leaving' | 'game'

/**
 * If `animationend` never arrives, promote anyway.
 *
 * The same belt-and-braces `VoyageDock`'s `LEAVE_BACKSTOP_MS` and
 * `useScrollToCentre`'s `MAX_WAIT_MS` both carry. `animationend` is the right
 * signal because it tracks whatever the duration actually IS, including the
 * 0.01ms `prefers-reduced-motion` forces globally — but a lost event would strand
 * the panel showing a faded-out profile and no game, with the only way out being
 * to close the dialog. Comfortably longer than `--game-out-duration` (0.24s).
 */
const LEAVE_BACKSTOP_MS = 800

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
  const [phase, setPhase] = useState<Phase>('profile')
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

  /*
   * The backstop above. It clears itself on any phase change, so returning to
   * the profile mid-fade — or closing the dialog — cannot fire it late.
   */
  useEffect(() => {
    if (phase !== 'leaving') return
    const timer = window.setTimeout(() => setPhase('game'), LEAVE_BACKSTOP_MS)
    return () => window.clearTimeout(timer)
  }, [phase])

  const onLeaveEnd = useCallback((event: React.AnimationEvent<HTMLDivElement>) => {
    // Only the column's own animation counts. Anything nested that animates —
    // the pop-out photographs, the scroll-hint chevron — would otherwise promote
    // the phase early and swap the profile out mid-fade.
    if (event.target !== event.currentTarget) return
    setPhase('game')
  }, [])

  const backToProfile = useCallback(() => setPhase('profile'), [])

  /*
   * Lock text selection for the whole DOCUMENT while the game is up.
   *
   * This started on the game's own root, then on the dialog root, and both were
   * too small a net: a long press lands wherever a thumb lands, including the
   * scrim outside the panel and the page still sitting behind it, and a
   * selection begun out there drags into the panel regardless of what the panel
   * says about itself.
   *
   * On <html>, which is `MembersSection`'s own `data-member-modal` pattern one
   * step over — that one stops the page scrolling away under the modal, this one
   * stops it being selected. `styles/base.css` consumes both.
   *
   * Phase-scoped, and that is the part not to lose: the PROFILE view has to stay
   * selectable, because its bio is prose somebody may want to copy.
   */
  useEffect(() => {
    if (phase !== 'game') return
    const root = document.documentElement
    root.dataset.gameOpen = ''
    return () => {
      delete root.dataset.gameOpen
    }
  }, [phase])

  /*
   * Put focus back on the panel whenever the two halves swap.
   *
   * Both swaps unmount the element that was focused — PLAY A GAME is inside the
   * column that fades away, and BACK is inside the game's control row — so
   * without this, focus lands on <body> and the very next Tab leaves the dialog
   * entirely. The panel is `tabIndex={-1}` and is already what the open effect
   * focuses, so this is the same landing place a freshly opened modal uses, and
   * the trap's shift-Tab branch already treats the panel itself as "the top".
   *
   * Skipped on the FIRST run only, not on the `profile` phase. Excluding the
   * phase was the obvious guard and it was wrong: BACK returns `game -> profile`
   * and unmounts the very button that was focused, so the one swap the guard
   * skipped is the one that most needed this. A mount ref keeps the open
   * effect's claim uncontested without also skipping the return trip.
   */
  const swappedRef = useRef(false)
  useEffect(() => {
    if (!swappedRef.current) {
      swappedRef.current = true
      return
    }
    panelRef.current?.focus()
  }, [phase])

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
      <WireBox
        cornerSize={14}
        /*
          `--modal-h` is one token holding both steps — `64svh` on a phone,
          `80vh` from `sm:` up, media-queried in `styles/features/members.css`.
          It used to be the two arbitrary values written here; it moved to a
          token because the catch-game needs the SAME number and two spellings of
          one measurement drift.

          Two tokens, and two shapes of measurement. The profile takes `--modal-h`
          as a MAX: it is content, and should be as tall as it needs to be up to a
          cap. The game takes `--game-h` as a DEFINITE height: it is a fixed
          layout of stage and controls that has to fill the panel and be told how
          tall it is, or the stage has no definite parent to take a `flex-1` share
          of and collapses to nothing.

          They are separate tokens because the game is TALLER. `--modal-h` was
          measured for the dossier once the bio became the only scroller, and it
          should not grow just because the game was cramped on a short phone. See
          both in `styles/features/members.css`.
        */
        className={`flex flex-col overflow-hidden border border-(--member-accent)
          bg-overlay-strong backdrop-blur-[10px]
          ${phase === 'game' ? 'h-(--game-h)' : 'max-h-(--modal-h)'}`}
      >
        {phase === 'game' ? (
          <>
            {/*
              The game's own chrome band. Slimmer than the profile's header and
              carrying only what the dialog cannot do without: the ✕ and the <h3>.
              It used to hold the MEMBER UNIT stamp too, which was dropped from
              both bands together.

              That <h3> is NOT decoration and must not be dropped for being
              "info". `aria-labelledby` on the dialog root points at its id, and
              a dangling `aria-labelledby` leaves the modal announced as an
              unnamed dialog. It is set a step down from the profile's `text-2xl`
              so it reads as a title bar rather than as the header that just
              faded away.
            */}
            <div className="flex shrink-0 items-center justify-between border-b border-line-muted px-4 py-3">
              <h3 id={titleId} className="font-title text-lg leading-none text-ink-brand">
                {member.name}
              </h3>

              <button
                type="button"
                onClick={onClose}
                aria-label={fill(t(UI.closeMemberDetails), { name: member.name })}
                className="cursor-pointer border border-line-faint px-2 py-1 font-body text-xs
                  text-ink-faint transition-colors hover:border-line hover:text-ink"
              >
                ✕
              </button>
            </div>

            <MemberGame member={member} onBack={backToProfile} />
          </>
        ) : (
          /*
            The profile column. It is one element so that ONE animation covers
            the header, the dossier and the bio together — three staggered fades
            would read as the panel falling apart rather than as it handing over.

            `onAnimationEnd` promotes the phase; see `onLeaveEnd` for why it
            checks the target, and `LEAVE_BACKSTOP_MS` for what happens if the
            event never comes.
          */
          <div
            onAnimationEnd={onLeaveEnd}
            className={`flex min-h-0 flex-col ${phase === 'leaving' ? 'animate-game-out' : ''}`}
          >
        {/*
          `py-4` and a bigger portrait: the header is the member's identity and
          the row under it is reference data, so the two moved in opposite
          directions rather than the panel simply growing.

          It now carries the real name as well, which came UP out of the dossier
          — so the band is a line taller and the block below it a row shorter,
          which is roughly a wash on the panel's total height. The ✕ is the only
          thing left in the right-hand column and simply sits at the row's top,
          which is what `items-start` above already does.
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
              `items-center`, not `items-end`. The portrait is the tallest thing
              in this row — 64px on a phone, 80px from `sm:` up — against a text
              column of the identity line plus the real name. Bottom alignment hung
              the whole of that difference off the TOP of the name, so the disc sat
              visibly high; centring splits it, and stays correct at both avatar
              sizes without either being written down here.

              `min-w-0` on the text column is what lets it shrink: a flex item
              with a text child has a `min-width: auto` floor of its longest
              unbreakable run, and without this the column refuses to go below
              that and pushes the ✕ off the panel instead of wrapping.
            */}
            <div className="relative flex min-w-0 items-center gap-3">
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

              <div className="min-w-0">
                {/*
                  Row 1 — everything short about the member on one line: the
                  stage name, the Korean name and the flags.

                  `flex-wrap` is not decoration. Once the avatar, the gaps and
                  the ✕ are taken out, a 390px panel leaves this column roughly
                  194px, and the widest combination — `Sullyoon` + `설윤` + one
                  flag — measures about 181px. It fits, with no margin worth
                  relying on, so the flags dropping to a second line is the
                  failure this is choosing: far better than overflowing the
                  panel or squeezing the name.
                */}
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  {/*
                    The name is inked from the theme, NOT from the member's
                    accent. Several members resolve to `brand-light`, which on
                    this panel's near-white fill in light theme leaves the one
                    thing the dialog is labelled by barely legible — the same
                    problem AlbumPopover's scroll chevron documents.
                    `--ink-brand` is the one token that swaps two brand raws BY
                    theme (deep brand on the light ground, brand-light on
                    near-black), so this needs no `dark:` variant. The accent
                    still owns the border, the wire corners, the avatar ring and
                    the oversized initial behind it.
                  */}
                  <h3 id={titleId} className="font-title text-2xl text-ink-brand">
                    {member.name}
                  </h3>

                  {/*
                    NOT a `GridLabel`, and that is the point: it is set at the
                    flags' own 20px so the two read as equals, and `GridLabel`
                    hardcodes `text-[10px]`. Two competing font-size utilities
                    are resolved by CSS source order, not prop order — the
                    collision `Dot` and `PhotoPlate` both hit — so overriding it
                    through `className` would be a coin toss. At this size it is
                    a name rather than a HUD caption anyway. `leading-none` is
                    what makes the line box exactly `size-5`, which is what the
                    row's `items-center` then centres — now against the <h3>'s
                    line box rather than against the flags alone. `uppercase` is
                    dropped: it is a no-op on Hangul.

                    It moved up here from the flags line below and is otherwise
                    untouched — same size, same tracking, same dim tone, which
                    is what keeps it subordinate to the name it now sits beside.
                  */}
                  <span className="font-body leading-none tracking-[0.15em] text-ink-label/60">
                    {member.korean}
                  </span>

                  {/*
                    The flags are drawn in a SQUARE box, not the 3:2 one the
                    artwork looks like: each PNG is a square canvas with the flag
                    letterboxed inside it in transparent bands, so giving it the
                    flag's own ratio squashes it. 20px square puts the visible
                    flag at roughly 20x13, which sits right against the Korean
                    name beside it — and makes `object-contain` unnecessary.

                    `alt` is real text here, unlike the portrait above, which is
                    `alt=""` because the <h3> names the member right beside it.
                    These are the only place the nationality appears, so they
                    need saying. `shrink-0` keeps a long stage name from
                    squeezing them.
                  */}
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

                {/*
                  Row 2 — the real name, under the stage name and aligned with it.

                  **It wraps to two lines for Lily, and that is accepted rather
                  than worked around.** Hers is `Lily Jin Park Morrow｜박진｜朴珍`,
                  THIRTY characters against about seven for every other member,
                  and at 390px this column offers 205px against the ~263px it
                  wants. The other five never come close.

                  **The break is FORCED, not left to the browser.** U+FF5C is
                  not a break opportunity in UAX #14, so left alone the line
                  splits between Hangul syllables or between the Hangul and the
                  Hanja — cutting a name in half, and differently depending on
                  which font finished loading. `RealName` keeps everything after
                  the first separator in one `nowrap` unit, so `박진｜朴珍` stays
                  whole on row 2.

                  **A full-width row of its own was tried and rolled back.** It
                  did fit her name on one line (340px against 205), but out there
                  it starts at the panel's padding instead of under the stage
                  name, which misaligns the line on all six cards to solve a
                  problem one member has. Alignment won.

                  The `sr-only` label is a span inside the line rather than a
                  one-pair `<dl>` of its own: this sits in an identity block, not
                  a data list. The captions were dropped on request, and dropping
                  them for a screen reader too would leave a name with nothing
                  saying it is one.
                */}
                <p className="mt-1 font-body text-sm tracking-copy text-ink-muted">
                  <span className="sr-only">{t(UI.realName)}: </span>
                  <RealName value={member.realName} />
                </p>

              </div>
            </div>

            {/*
              `relative` sits on the ✕ itself now rather than on a column around
              it, and the column is gone because it had nothing else left to hold.

              It used to be `self-stretch` + `justify-between`, which overrode the
              row's `items-start` so the box filled the header's height and pinned
              the ✕ to the top with the MEMBER UNIT stamp at the bottom. The stamp
              was dropped on request, so a wrapper whose whole job was to hold two
              things apart went with it — `items-start` on the row already puts the
              ✕ where it belongs.

              `shrink-0` stays and matters more than before: the text column beside
              it is now `min-w-0` and will happily wrap, so without this the ✕
              would be the thing that gave way on a narrow panel.
            */}
            <button
              type="button"
              onClick={onClose}
              aria-label={fill(t(UI.closeMemberDetails), { name: member.name })}
              className="relative shrink-0 cursor-pointer border border-line-faint px-2 py-1
                font-body text-xs text-ink-faint transition-colors hover:border-line
                hover:text-ink"
            >
              ✕
            </button>
          </div>


          {/*
            The dossier and the PROFILE caption are PINNED — `shrink-0`, outside
            the scroller — so the only thing that ever moves is the bio. They are
            two short measured values and a heading: scrolling them bought nothing
            and cost the reader the member's role and birth date the moment the
            copy ran long, which is exactly what happens in English.

            That is also what makes `track-fade` below honest. The mask now sits
            over prose only, so its soft edge always reads as "there is more of
            this paragraph" rather than fading out a `<dl>` row mid-value.

            It was three rows with visible `GridLabel` captions above each value.
            The captions were dropped on request and the real name moved up into
            the header, which leaves two facts on one line. The labels survive as
            `sr-only` `<dt>`s — see `Field` for why that is not the same as
            deleting them, and for why this stays a `<dl>`.
          */}
          <div className="shrink-0 px-4 pt-3">
            <dl className="mb-3 grid grid-cols-2 gap-x-4 border-b border-line-faint pb-3">
              <Field label={t(UI.position)} value={member.role} tone="brand" />
              {/*
                `text-right` on the date, so the two values sit against the
                block's outer edges rather than leaving a ragged gutter down the
                middle where the second column starts. With the captions gone
                there is nothing else giving the row a structure.
              */}
              <Field label={t(UI.born)} value={member.born} align="right" />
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
          </div>
        )}
      </WireBox>

      {/*
        The game's own controls live inside its panel, so the pair under the
        dialog is hidden while it is up — a "Click Me!" that throws photographs
        over a running game, and a PLAY A GAME that restarts the one being
        played, are both nonsense. They come back with the profile.
      */}
      {phase !== 'game' && (
        <MemberPops
          member={member}
          lead={
            /*
              The chrome is the Click Me! button's, deliberately: the two are one
              control group and should read as a pair rather than as a button and
              a link.

              `aria-disabled` while the profile is already leaving, never
              `disabled`, and that is its sibling's rule rather than a style
              choice: a disabled button loses focus, and inside this modal's trap
              that drops focus onto <body> — the exact failure the trap exists to
              prevent. It is also the worst possible moment for it, since this
              button disables itself under the cursor on its own click. It stays
              focusable and the handler no-ops instead.
            */
            <button
              type="button"
              onClick={() => {
                if (phase === 'profile') setPhase('leaving')
              }}
              aria-disabled={phase === 'leaving'}
              aria-label={t(UI.playGame)}
              className="cursor-pointer border border-inverse bg-inverse px-4 py-2 font-body
                text-xs tracking-[0.15em] text-page uppercase transition-transform
                hover:scale-105 active:scale-95 aria-disabled:opacity-40
                aria-disabled:hover:scale-100 aria-disabled:active:scale-100"
            >
              {UI_FIXED.playAGame}
            </button>
          }
        />
      )}
    </div>
  )
}
