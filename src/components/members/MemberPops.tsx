import type { CSSProperties } from 'react'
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
        It stays focusable and `pop()` no-ops on its own. It also stops
        twinkling, so a button with nothing to give stops inviting the click.

        `border-line text-brand` are the RESTING colours, not decoration under
        the animation: `twinkle` carries no fill mode, so under reduced motion —
        where the global rule cuts it to 0.01ms — these are what is left on
        screen.

        Hover is `scale`, not colour. A running animation beats a plain
        declaration on the properties it animates, so `hover:text-ink` would
        simply never appear; transform is a property the twinkle never touches.
      */}
      <button
        type="button"
        onClick={pop}
        aria-disabled={full}
        className="animate-twinkle mt-4 cursor-pointer self-center border border-line
          bg-overlay-strong px-4 py-2 font-body text-xs tracking-[0.15em] text-brand uppercase
          backdrop-blur-[10px] transition-transform hover:scale-105 aria-disabled:opacity-40
          aria-disabled:[animation-play-state:paused] aria-disabled:hover:scale-100"
      >
        Click Me!
      </button>
    </>
  )
}
