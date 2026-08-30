import type { CSSProperties } from 'react'
import { Dot } from '@/components/ui/Dot'
import { memberPopUrl } from '@/data/members'
import { useMemberPops } from '@/hooks/useMemberPops'
import type { Member } from '@/types'

/**
 * The "Click Me!" button under the detail modal, and the photographs it throws.
 *
 * Each click pops one of the member's seven photos up over the panel, where it
 * bounces, holds, then fades and frees its slot. `useMemberPops` owns which
 * photo and where; `index.css`'s `member-pop` owns how it moves.
 *
 * This renders INSIDE the dialog root, after the panel — which is what puts the
 * button below the modal on screen and, more importantly, inside the modal's
 * focus trap. A control outside that root would be unreachable by keyboard for
 * as long as the dialog is open.
 */
export function MemberPops({ member }: { member: Member }) {
  const { pops, pop, retire, full } = useMemberPops()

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
        {pops.map(({ key, index, x, rise, rot }) => (
          <img
            key={key}
            src={memberPopUrl(member, index)}
            /*
              Decorative: the dialog is already labelled by the member's name,
              and announcing seven unnamed cut-outs would be noise. Same call
              the portrait in the header makes.
            */
            alt=""
            aria-hidden="true"
            decoding="async"
            draggable={false}
            onAnimationEnd={() => retire(key)}
            style={
              {
                '--pop-x': `${x}%`,
                '--pop-rise': `${rise}rem`,
                '--pop-rot': `${rot}deg`,
              } as CSSProperties
            }
            className="member-pop"
          />
        ))}
      </div>

      {/*
        `aria-disabled` when every photo is already up, never `disabled`: a
        disabled button loses focus, and inside this modal's focus trap that
        drops focus onto <body> — the exact failure the trap exists to prevent.
        It stays focusable and `pop()` no-ops on its own.

        The colours are plain and static, and they are the INVERTED pair: the
        button is a near-black block with near-white type in light mode and
        exactly the other way up in dark mode, so it opposes the panel it sits on
        instead of blending into it. `bg-inverse` and `text-page` are two halves of
        one thing and must move together: the ink that belongs on the inverted
        block IS the page colour, which is why the second half is an existing
        token rather than a new one. See the `--color-inverse` note in
        `index.css` for why no `text-inverse-*` twin exists. Nothing animates them, so there is no reduced-motion
        fallback to arrange: what you see is what everyone gets.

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
      <button
        type="button"
        onClick={pop}
        aria-disabled={full}
        className="mt-4 inline-flex cursor-pointer items-center gap-2 self-center border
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
        Click Me!
      </button>
    </>
  )
}
