import { GridLabel } from "@/components/ui/GridLabel"
import { Reveal } from "@/components/ui/Reveal"
import { SectionHeader } from "@/components/ui/SectionHeader"
import { VoyageDock, type VoyagePhase } from "@/components/voyage/VoyageDock"
import { VOYAGE_IMAGE, VOYAGE_IMAGE_SIZE, VOYAGE_POD } from "@/data/voyage"
import { useEffect, useState, type CSSProperties } from "react"

/**
 * Ceiling on how long the dock's exit may take before the marks are shown
 * regardless. Comfortably past `--voyage-leave-duration`; see the effect below.
 */
const LEAVE_BACKSTOP_MS = 1200

/**
 * Where row `i` sits, as a fraction of the sway amplitude.
 *
 * One full sine period spread across the column: centre, out one way, back
 * through centre at the halfway row, out the other way, and back to centre on
 * the last row. Traced top to bottom that is an S — without bending any of the
 * art itself, which is the whole point. Factors, for a pod of ten:
 *
 *   0, .64, .98, .87, .34, -.34, -.87, -.98, -.64, 0
 *
 * The maths lives here and the amplitude lives in `index.css`
 * (`--voyage-sway`) — the same split `flight/path.ts` and `events/reel.ts` use,
 * choreography in TS and geometry in CSS. Deliberately NOT CSS `sin()`:
 * dividing by a `var()` inside `calc()` is the shakiest corner of trig support,
 * and when it is not understood the whole declaration is dropped and all ten
 * dolphins stack in a straight line — a silent failure that looks like the S was
 * never written.
 */
function swayAt(index: number, count: number) {
  return Math.sin((2 * Math.PI * index) / (count - 1))
}

/**
 * Section 06 — BON VOYAGE. The sign-off: a pod of ten pixel dolphins, one per
 * row, swimming an S down the page.
 *
 * A `SectionHeader` in the house style tops it — the same component MEMBERS and
 * CONCEPT use, in the same `<Reveal>`, so it fades up on approach exactly as
 * they do. Below it there is no copy at all, and nothing else here moves: no
 * scroll-linked drift, no loop, no observer of its own, no React state. The S is
 * fixed geometry, painted once.
 *
 * It must render OUTSIDE the ALBUMS/EVENTS wrapper in `HomePage` — see the
 * comment at the call site.
 */
export function VoyageSection() {
  /**
   * The bay's three beats: the dock leaves, the wordmark arrives, the marks
   * follow. One-way — GO is a departure, not a toggle, so this only ever moves
   * forward and scrolling away and back cannot replay it.
   *
   * `leaving` is not decoration. An exit animation needs its element still in
   * the tree while it plays, so the dock cannot be swapped out on the click; it
   * is held for the length of its own fade and unmounted when that fade ends.
   */
  const [phase, setPhase] = useState<VoyagePhase>("docked")

  /**
   * How the click reaches the submarine.
   *
   * `SubmarineCanvas` owns a WebGL context and must never re-render, so it
   * cannot take a prop or read a context for this. It watches <html> for the
   * attribute instead — the same channel `MembersSection` uses for
   * `data-member-modal`, and the same one the boot reveal already travels on.
   *
   * Raised on `leaving` rather than on `gone`, so the submarine pulls away at
   * the same moment the dock starts to lift rather than after it.
   */
  useEffect(() => {
    if (phase === "docked") return
    const root = document.documentElement
    root.dataset.voyageDepart = ""
    return () => {
      delete root.dataset.voyageDepart
    }
  }, [phase])

  /**
   * A backstop on the dock's exit.
   *
   * `animationend` is the real signal and it is the accurate one — it tracks
   * whatever `--voyage-leave-duration` actually is, including the 0.01ms that
   * reduced motion forces. But if it never arrives the bay is stranded showing a
   * faded-out dock and no marks, which is a worse failure than being a little
   * early. Same belt-and-braces shape as `useScrollToCentre`'s `MAX_WAIT_MS`.
   */
  useEffect(() => {
    if (phase !== "leaving") return
    const id = setTimeout(() => setPhase("gone"), LEAVE_BACKSTOP_MS)
    return () => clearTimeout(id)
  }, [phase])

  return (
    <section
      id="voyage"
      /*
       * `overflow-x-clip`, never `overflow-x-hidden`: hiding one axis silently
       * forces the other to `auto`, the trap `html, body` and the events rail
       * both document. `clip` does not, and it is what stops a wide sway on a
       * narrow screen from adding horizontal scroll to the page.
       */
      className="section-anchor relative min-h-section grid-bg-coarse
        overflow-x-clip bg-alt px-6 pt-20 pb-(--voyage-tail)"
    >
      <div className="mx-auto max-w-7xl">
        {/*
          The one thing in the section that moves, and it moves exactly the way
          MEMBERS' and CONCEPT's headers do — the same <Reveal>, so the sign-off
          arrives on the page with the same beat as every heading above it. The
          pod below stays still.

          The margin belongs on the wrapper, not on SectionHeader: <Reveal> is
          the element in flow, so a mb-* handed to the header would be collapsed
          inside a box whose own height the animation is transforming.

          The aside counts the pod off VOYAGE_POD rather than a literal, so the
          HUD cannot drift from the column the way a hand-written 10 would.
        */}
        <Reveal className="mb-16">
          <SectionHeader
            num="06"
            eyebrow="SECTION 06 :: DEPARTURE"
            title="BON"
            accentTitle="VOYAGE"
            rule
            aside={
              <>
                <GridLabel text="POD SIZE" className="mb-1 block" />
                <div className="font-title text-4xl text-brand">
                  {String(VOYAGE_POD).padStart(2, "0")}
                </div>
              </>
            }
          />
        </Reveal>

        {/*
          Decorative, so the list is hidden and every `alt` is empty. The
          header's <h2> is what names the section for assistive tech.

          Ten <img>s of ONE url: the browser fetches the file once and paints it
          ten times, so this costs a single request however long the pod gets.
        */}
        <ul aria-hidden="true" className="mb-20 flex flex-col items-center">
          {Array.from({ length: VOYAGE_POD }, (_, index) => (
            <li
              key={index}
              className="voyage-row"
              style={
                { "--voyage-x": swayAt(index, VOYAGE_POD) } as CSSProperties
              }
            >
              <img
                src={VOYAGE_IMAGE}
                alt=""
                width={VOYAGE_IMAGE_SIZE}
                height={VOYAGE_IMAGE_SIZE}
                loading="lazy"
                decoding="async"
                className="voyage-dolphin"
              />
            </li>
          ))}
        </ul>

        {/*
          Where the pod is heading. The dolphins run out onto the pad, the
          submarine comes in over it, and GO sends it away — see the flight
          notes in CLAUDE.md for why leg 2 starts off-screen rather than
          continuing from the concept dock.
        */}
        <VoyageDock
          phase={phase}
          onGo={() => setPhase("leaving")}
          onLeft={() => setPhase("gone")}
        />
      </div>
    </section>
  )
}
