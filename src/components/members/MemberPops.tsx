import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Dot } from '@/components/ui/Dot'
import { memberPopUrl, POP_PHOTO_COUNT } from '@/data/members'
import { UI_FIXED } from '@/data/ui'
import { useMemberPops, type Pop } from '@/hooks/useMemberPops'
import type { Member } from '@/types'

/**
 * One photograph in flight.
 *
 * It mounts unarmed and starts nothing. `decode()` resolves once the bitmap is
 * ready to paint, and only then does `data-armed` let
 * `styles/features/members.css` hand it to `memberPop` — which is what stops the
 * rise juddering on a phone. The utility's comment has the two mechanisms; the
 * short version is that a photo animating around a picture that has not arrived
 * yet is animating around the wrong width.
 *
 * BOTH settlements arm it. `decode()` rejects when the file is missing or
 * corrupt, and a pop that never animates never fires `animationend`, so it would
 * hold its slot for the life of the dialog and eventually strand the button at
 * `full` with nothing on screen. Arming on rejection keeps today's behaviour for
 * an absent file — an empty box that runs and retires on time — which is the
 * same call `PhotoPlate` makes for a photograph that has not been shot yet.
 */
function MemberPop({ member, pop, onRetire }: {
  member: Member
  pop: Pop
  onRetire: () => void
}) {
  const ref = useRef<HTMLImageElement>(null)
  const [armed, setArmed] = useState(false)

  /*
    `popScale` is keyed by the photograph's number, so this is the same 0-based
    index -> filename conversion `memberPopUrl` does, and it has to agree with it.
    Left undefined when there is no override, which drops the property from the
    element and lets `member-pop`'s own `var(--pop-scale, 1)` fallback do the
    work — 40 of the 42 photographs then render exactly as they always have.
  */
  const scale = member.popScale?.[pop.index + 1]

  useEffect(() => {
    const img = ref.current
    if (!img) return

    let live = true
    const arm = () => {
      if (live) setArmed(true)
    }

    img.decode().then(arm, arm)
    return () => {
      live = false
    }
  }, [])

  return (
    <img
      ref={ref}
      src={memberPopUrl(member, pop.index)}
      /*
        Decorative: the dialog is already labelled by the member's name, and
        announcing seven unnamed cut-outs would be noise. Same call the portrait
        in the header makes.
      */
      alt=""
      aria-hidden="true"
      decoding="async"
      draggable={false}
      data-armed={armed || undefined}
      onAnimationEnd={onRetire}
      style={
        {
          '--pop-x': `${pop.x}%`,
          '--pop-rise': `${pop.rise}rem`,
          '--pop-rot': `${pop.rot}deg`,
          ...(scale === undefined ? null : { '--pop-scale': `${scale}` }),
        } as CSSProperties
      }
      className="member-pop"
    />
  )
}

/**
 * How long the dialog gets to itself before the pop photographs are warmed.
 *
 * Long enough to clear the rise-in and the first frames behind it, short enough
 * that a reader who goes straight for the button still finds them ready — the
 * header and the bio are above it and take longer than this to read.
 */
const WARM_DELAY_MS = 900

/**
 * The "Click Me!" button under the detail modal, and the photographs it throws.
 *
 * Each click pops one of the member's seven photos up over the panel, where it
 * bounces, holds, then fades and frees its slot. `useMemberPops` owns which
 * photo and where; `styles/features/members.css`'s `member-pop` owns how it
 * moves; `MemberPop` above owns only when it is allowed to start.
 *
 * This renders INSIDE the dialog root, after the panel — which is what puts the
 * button below the modal on screen and, more importantly, inside the modal's
 * focus trap. A control outside that root would be unreachable by keyboard for
 * as long as the dialog is open.
 *
 * `lead` is rendered to the LEFT of the button, in a row the two share. It is a
 * slot rather than a second component beside this one because of where the pop
 * layer is anchored: that layer is `absolute inset-x-0 bottom-0` against the
 * DIALOG ROOT, and every photograph rises from its bottom edge. Wrapping this
 * component in a row to seat a sibling button next to it would re-anchor the
 * layer to the row, and all seven photographs would fly from the wrong place.
 *
 * So the fragment still returns the layer directly into the dialog root, and the
 * row lives inside — around the button and whatever `lead` is given. `mt-4` and
 * the centring move onto that row for the same reason: they belong to the pair
 * now, not to one of them.
 */
export function MemberPops({ member, lead }: { member: Member; lead?: ReactNode }) {
  const { pops, pop, retire, full } = useMemberPops()

  /*
    Warm the whole set shortly after the dialog opens, so the decode gate above
    usually has nothing left to wait for by the time a finger reaches the button
    — the reader spends a beat on the header and the bio first. Without this the
    gate would still be correct, but the first tap on each photo would answer
    late instead of instantly.

    The DELAY is the newer half, and it is about what else is happening in that
    first second. Seven decodes used to start on the same frame as the dialog's
    rise-in, while the WebGL scene is still drawing behind it and, on a phone,
    while whatever the reader scrolled past is still resident. Held back a beat
    they land on an idle page instead. `setTimeout` rather than
    `requestIdleCallback`, which Safari still does not ship — and Safari is the
    browser this was slowing down.

    The timer IS cleaned up, but the requests deliberately are not: the only
    lasting effect of them is a warm HTTP cache, which is exactly what should
    survive the dialog closing and reopening. Cancelling those by clearing `src`
    is the usual trick and it would throw away the work for no benefit.
  */
  useEffect(() => {
    const timer = window.setTimeout(() => {
      for (let i = 0; i < POP_PHOTO_COUNT; i += 1) {
        new Image().src = memberPopUrl(member, i)
      }
    }, WARM_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [member])

  return (
    <>
      {/*
        The layer is anchored to the bottom of the dialog root — the button's own
        edge — and every photo rises from there, so they always end up above it.
        It clips nothing: the dialog root sets no `overflow`, which is what lets
        a photo drift past the panel's sides.

        `pointer-events-none` is load-bearing rather than tidy: a photo passing
        over the ✕ would otherwise swallow the click that closes the dialog.
      */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20">
        {pops.map((item) => (
          <MemberPop
            key={item.key}
            member={member}
            pop={item}
            onRetire={() => retire(item.key)}
          />
        ))}
      </div>

      {/*
        `aria-disabled` when every photo is already up, never `disabled`: a
        disabled button loses focus, and inside this modal's focus trap that
        drops focus onto <body> — the exact failure the trap exists to prevent.
        It stays focusable and `pop()` no-ops on its own.

        The colours are plain and static, and they are the INVERTED pair: the
        button is a near-black block with near-white type in light mode and exactly
        the other way up in dark mode, so it opposes the panel it sits on instead
        of blending into it. `bg-inverse` and `text-page` are two halves of one
        thing and must move together: the ink that belongs on the inverted block IS
        the page colour, which is why the second half is an existing token rather
        than a new one. See the `--color-inverse` note in
        `styles/tokens/registry.css` for why no `text-inverse-*` twin exists.
        Nothing animates them, so there is no reduced-motion fallback to arrange:
        what you see is what everyone gets.

        The border is the same colour as the fill rather than a contrasting line.
        It is kept only so the control's outer dimensions do not change with it,
        and so the block reads as solid.

        No `backdrop-blur` any more: it was there to soften what showed THROUGH a
        translucent `bg-overlay-strong`, and an opaque fill has nothing behind it
        to soften — it would just cost a compositing layer for an invisible
        effect.

        Hover and press are `scale`. `active:scale-95` reads as the button taking
        the press — it is BELOW 1, against hover's 1.05, so the pointer travels up
        on approach and down on the click rather than easing between two
        enlargements. While the mouse is held down both variants match, so this
        only works because Tailwind emits `active` after `hover` and source order
        decides the winner — the same collision rule `Dot` and `PhotoPlate`
        document, relied on here rather than tripped over. Keep the two in one
        `className` so that order stays Tailwind's to control.

        Both scales are switched off when the button is spent, so a control that
        no longer does anything does not answer the pointer as though it does.

        `inline-flex items-center` is what seats the status dot on the label's
        line rather than above it, and the gap is the only thing between them.
      */}
      <div className="mt-4 flex items-center justify-center gap-3">
        {lead}
        <button
          type="button"
          onClick={pop}
          aria-disabled={full}
          className="inline-flex cursor-pointer items-center gap-2 border
            border-inverse bg-inverse px-4 py-2 font-body text-xs tracking-[0.15em]
            text-page uppercase transition-transform hover:scale-105 active:scale-95
            aria-disabled:opacity-40 aria-disabled:hover:scale-100
            aria-disabled:active:scale-100"
        >
          {/*
            The live dot in front of the label. `Dot` already owns this exact
            affordance — the LIVE indicator in `Nav` and the EVENTS title are the
            same component with the same `blink` — so this is that, not a second
            implementation of it.

            `accent="brand-mid"` rather than the member's own: the brand raws are
            identical across themes and the mid blue is the one stop that reads on
            near-white AND on near-black, so the dot needs no dark twin. `brand`
            goes muddy on the dark panel and `brand-light` all but vanishes on the
            light one, and a member accent can be either.

            `blink={!full}` rather than dropping the dot when the button is spent:
            the dot keeps its place in the row, so the label never shifts sideways
            as the state changes — it simply stops pulsing, which is what took the
            paused-animation job when the twinkle went. `glow` is what makes it
            read as lit rather than as a bullet point.

            The size is a PROP, not a `size-*` class. `Dot` says why: a class here
            would collide with its own default and be resolved by CSS source order.
          */}
          <Dot accent="brand-mid" size={7} blink={!full} glow />
          {UI_FIXED.clickMe}
        </button>
      </div>
    </>
  )
}
