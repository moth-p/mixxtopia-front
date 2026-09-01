import { MARQUEE_PHRASE } from '@/data/site'
import { DOWNASAUR_ICON } from '@/data/marquee-icon'
import { Icon } from '@iconify/react/offline'

/**
 * The divider band between MEMBERS and ALBUMS.
 *
 * Deliberately not a section: it has no `id`, no `section-anchor`, and no entry
 * in SECTION_TABS. Those five tabs drive HomePage's scroll spy and are sized to
 * fit a 375px screen — a sixth would renumber the bar for a strip that is not a
 * destination.
 *
 * Full-bleed by having no horizontal padding of its own: the sections either
 * side carry `px-6`, so a bare sibling already spans the viewport.
 */

/**
 * Enough copies that one half of the track is wider than any viewport, so the
 * seam never opens into a gap. A layout count, not a motion value — the speed
 * lives in `--marquee-duration`.
 */
const REPEAT = 2

/**
 * One half of the track. Both halves render from this component, so they are
 * structurally identical and the keyframe's `-50%` lands exactly on the seam.
 *
 * The font size sits here rather than on the text, so the icon's `0.7em` height
 * resolves against the phrase it follows and the two scale together. That is the
 * whole reason the glyph is sized in `em` at all, and it survived the icon
 * becoming Iconify's rather than an inline <svg>.
 */
function MarqueeHalf({ hidden = false }: { hidden?: boolean }) {
  return (
    <div className="flex items-center" aria-hidden={hidden || undefined}>
      {Array.from({ length: REPEAT }, (_, i) => (
        <span
          key={i}
          className="font-marquee flex shrink-0 items-center gap-6 px-6 text-6xl md:text-9xl"
        >
          <span className="whitespace-nowrap text-ink-dim">{MARQUEE_PHRASE}</span>
          {/*
            `h-[0.7em] w-auto`, not a `size-*`: the height is relative to the
            span above and the viewBox carries the ratio, so a glyph that is not
            square would not be squashed. <Icon> writes width/height as
            presentational ATTRIBUTES, which a class's CSS beats — measured, not
            assumed, since the failure mode is a 1em square that looks nearly
            right.
          */}
          <Icon
            icon={DOWNASAUR_ICON}
            aria-hidden="true"
            className="h-[0.8em] w-auto shrink-0 text-ink-dim"
          />
        </span>
      ))}
    </div>
  )
}

export function MarqueeBand() {
  return (
    <div className="group relative overflow-hidden border-y border-line bg-alt py-5 select-none">
      <div className="marquee-track flex w-max items-center group-hover:marquee-hold">
        <MarqueeHalf />
        {/*
          The second half is the loop's other end, not content: announcing the
          phrase 2 x REPEAT times is noise, so only the first half is readable.
        */}
        <MarqueeHalf hidden />
      </div>
    </div>
  )
}
