import { Dot } from "@/components/ui/Dot"
import { GridLabel } from "@/components/ui/GridLabel"
import { SocialRail } from "@/components/voyage/SocialRail"
import { VOYAGE_DOCK } from "@/data/social"
import { FLIGHT_VOYAGE_DOCK_ID } from "@/flight/anchors"
import type { AnimationEvent, CSSProperties } from "react"

/** Where the orbit markers sit, one per quadrant of the ring. */
const ORBIT_DEGREES = [0, 90, 180, 270]

/**
 * How the bay reads, in order.
 *
 * `leaving` exists only because an exit animation needs its element to still be
 * in the tree while it plays — a boolean would swap the dock out on the click
 * and there would be nothing left to fade.
 */
export type VoyagePhase = "docked" | "leaving" | "gone"

/**
 * The berth the submarine lands on, and what replaces it.
 *
 * Drawn in LINES, not on a plate. The concept diagram's idiom — rotating rings
 * and a crosshair — because the submarine has to sit *in* this, and a filled
 * panel behind a 3D model reads as a card with a sticker on it.
 *
 * The sizing box carrying `FLIGHT_VOYAGE_DOCK_ID` is the whole DOM contract with
 * the flight — `measureFlight` reads its rect. It carries NO z-index, exactly as
 * `MixxDiagram`'s ring does, so the model paints over it; the label and the
 * button carry `relative z-10` so they stay on top of the hull.
 *
 * **The bay reserves its height across the swap** (`--voyage-bay-h`). The marks
 * are far shorter than the dock, and the reader is at the very bottom of the
 * page when they press GO — so without it the document shortens under them and
 * the browser scrolls to compensate, which reads as the page lurching away from
 * the click.
 *
 * **Unmounting the dock is safe**, which it was not before: `departurePose`
 * flies from a snapshot taken when GO is pressed, not from the live anchors, so
 * the berth disappearing cannot move the exit curve out from under a departure
 * already in flight.
 */
export function VoyageDock({
  phase,
  onGo,
  onLeft,
}: {
  phase: VoyagePhase
  onGo: () => void
  onLeft: () => void
}) {
  /*
    The rings spin on infinite animations, and an infinite animation never fires
    `animationend` — so the only event that can reach here is the leave itself.
    The target check is belt and braces for anything added later.
  */
  const handleEnd = (event: AnimationEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onLeft()
  }

  return (
    <div className="flex min-h-(--voyage-bay-h) flex-col items-center justify-center">
      {phase === "gone" ? (
        <SocialRail />
      ) : (
        <div
          onAnimationEnd={handleEnd}
          className={`flex flex-col items-center gap-6 ${
            phase === "leaving" ? "voyage-leave" : ""
          }`}
        >
          <GridLabel
            text={VOYAGE_DOCK.label}
            tone="strong"
            className="relative z-10"
          />

          <div
            id={FLIGHT_VOYAGE_DOCK_ID}
            aria-hidden="true"
            className="voyage-orbit relative mb-8 size-(--voyage-dock-size)"
          >
            <div className="absolute inset-0 animate-rotate-slow rounded-full border border-line" />
            <div className="absolute inset-[12%] rounded-full border border-dashed border-line-soft" />
            <div className="absolute inset-[26%] animate-rotate-inner border border-line" />

            <div className="absolute inset-x-0 top-1/2 -mt-px h-px bg-linear-to-r from-transparent via-line-soft to-transparent" />
            <div className="absolute inset-y-0 left-1/2 -ml-px w-px bg-linear-to-b from-transparent via-line-soft to-transparent" />

            {/*
              The orbit markers. Only the ANGLE is stamped — which of the four
              this is, which CSS cannot know — while the radius is a design
              value and is declared on `.voyage-orbit` in `features/voyage.css`,
              where it stays DERIVED from the dock size rather than copied. That
              file carries the argument: `MixxDiagram`'s is a measured 148px,
              right only for its own fixed `size-80`, and this berth is a
              `clamp()` ranging 144-256px, so a borrowed 148 would put every dot
              off the ring at every width but one.
            */}
            {ORBIT_DEGREES.map((deg) => (
              <div
                key={deg}
                className="orbit-dot absolute top-1/2 left-1/2 -mt-1 -ml-1 size-2 rounded-full bg-brand
                  shadow-[0_0_6px_var(--brand)]"
                style={{ "--orbit-deg": `${deg}deg` } as CSSProperties}
              />
            ))}
          </div>

          {/*
            The house's one prominent action, and it is `MemberPops`' button
            rather than a second implementation of it: the inverted fill, the two
            scales, and the blinking `Dot` in front of the label. That file
            documents why the dot is `brand-mid` rather than themed — the brand
            raws are identical across themes and mid is the one stop that reads
            on both grounds — and why hover and press must share one `className`
            for source order to pick the winner. Both apply here unchanged.
          */}
          <button
            type="button"
            onClick={onGo}
            className="relative z-10 inline-flex cursor-pointer items-center gap-2 border
              border-inverse bg-inverse px-8 py-2 font-body text-xs tracking-[0.3em]
              text-page uppercase transition-transform hover:scale-105 active:scale-95"
          >
            <Dot accent="brand-mid" blink />
            {VOYAGE_DOCK.cta}
          </button>
        </div>
      )}
    </div>
  )
}
