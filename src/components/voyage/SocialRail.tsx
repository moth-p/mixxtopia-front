import { SOCIALS } from "@/data/social"
import { SITE } from "@/data/site"
import { GridLabel } from "@/components/ui/GridLabel"
import { Icon } from "@iconify/react/offline"
import type { CSSProperties } from "react"

/**
 * What takes the dock's place once the submarine has gone: the wordmark, then
 * the four marks, arriving one at a time from the left.
 *
 * The icons are Iconify's, but the data is bundled rather than fetched — see
 * `data/social-icons.ts` for why that matters and what the obvious alternative
 * would have cost.
 *
 * `animate-rise-in` is the dialogs' keyframe, chosen over a plain fade because
 * its `both` fill mode is what makes it safe under `prefers-reduced-motion`:
 * `styles/base.css` cuts every animation to 0.01ms globally, so anything relying on
 * the keyframe to raise its own opacity would simply never appear for those
 * readers. It lands on the `to` state instead.
 *
 * The stagger is a stamped index, not a class per position — the same shape
 * `EventsStrip` uses for `--slide-i` — so the step lives in
 * `styles/features/voyage.css` with every other motion value and adding a
 * fifth link needs no new CSS.
 *
 * **This mounts only after the dock has finished leaving**, so every delay here
 * is measured from the moment the bay is empty rather than from the click. That
 * is what makes the three beats read in order — dock out, wordmark, marks —
 * without any of them needing to know the others' timings.
 */
export function SocialRail() {
  return (
    <div className="flex flex-col items-center gap-14">
      {/*
        Index 0: first in, before any mark. The wordmark rather than a caption —
        `SITE.wordmark`, so the one place the name is spelled stays one place.

        The row centres itself with `justify-center` rather than leaning on the
        column's `items-center`. `w-full` is what makes that mean anything: a
        shrink-to-fit row has no free space for `justify-content` to distribute,
        so the pair has to be written together — and the width resolves against
        the column, whose own width is set by the wider marks grid below, so
        this row spans exactly the same band the marks do and the two centres
        are the same measurement rather than two that happen to agree.

        It does not replace the negative margin below. This centres the BOX;
        that is what puts the ink in the middle of it.
      */}
      <div
        className="voyage-mark flex w-full justify-center"
        style={{ "--icon-i": 0 } as CSSProperties}
      >
        <GridLabel tone="strong" text={SITE.wordmark}>
          {/*
            The negative inline-end margin is what actually centres this, and it
            is exactly one `--tracking-wordmark`.

            `letter-spacing` is applied AFTER every character including the last,
            so the box is 5x15px wider than the glyphs rather than 4x — measured,
            not assumed: "NMIXX" is 87.88px unspaced and 162.88px spaced, a clean
            5 x 15. Centring that box therefore parks the ink 7.5px LEFT of true
            centre, which is visible against the icon row below it. Cancelling the
            trailing step shrink-wraps the box back onto the glyphs.

            Written as the token, not as `0.5em`, so it cannot drift from the
            tracking it is undoing — change one and the other follows.
          */}
          <span className="-me-(--tracking-wordmark) font-title text-3xl tracking-wordmark">
            {SITE.wordmark}
          </span>
        </GridLabel>
      </div>

      {/*
        Two per row on a phone, four across from `sm` up. A grid rather than a
        flex row that becomes a grid: `display` is one property, so switching it
        at the breakpoint would be the same source-order collision `Dot` and
        `PhotoPlate` document. Only the column count changes, so there is nothing
        to collide.
      */}
      <ul className="grid grid-cols-2 justify-items-center gap-x-6 gap-y-8 sm:grid-cols-4 sm:gap-x-10 sm:gap-y-0">
        {SOCIALS.map((social, index) => (
          <li
            key={social.label}
            className="voyage-mark"
            /* +1: the wordmark holds slot 0, so the marks follow it in. */
            style={{ "--icon-i": index + 1 } as CSSProperties}
          >
            <a
              href={social.href}
              target="_blank"
              /*
               * `noreferrer` implies `noopener` in every engine that matters,
               * but both are spelled out: these are the only outbound links on
               * the site, so the one place it could go wrong is the one place
               * nobody would look.
               */
              rel="noreferrer noopener"
              className="group flex w-16 cursor-pointer flex-col items-center gap-2
                text-ink-faint transition-colors hover:text-brand-mid sm:w-20"
            >
              <Icon
                icon={social.icon}
                aria-hidden="true"
                className="size-(--voyage-icon) transition-transform
                  group-hover:-translate-y-0.5"
              />
              <GridLabel
                text={social.label}
                className="block text-center text-[9px] transition-colors
                  group-hover:text-brand-mid"
              />
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
