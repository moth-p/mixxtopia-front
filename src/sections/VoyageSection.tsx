import { GridLabel } from "@/components/ui/GridLabel"
import { Reveal } from "@/components/ui/Reveal"
import { SectionHeader } from "@/components/ui/SectionHeader"
import { VoyageDock, type VoyagePhase } from "@/components/voyage/VoyageDock"
import { SECTION_EYEBROWS, SITE } from "@/data/site"
import { VOYAGE_IMAGE, VOYAGE_IMAGE_SIZE, VOYAGE_POD } from "@/data/voyage"
import { previousEnd } from "@/diagnostics/crashTell"
import { useT } from "@/i18n/resolve"
import { useEffect, useRef, useState, type CSSProperties } from "react"

/*
 * TEMPORARY — delete with `src/diagnostics/crashTell.ts`.
 *
 * One line saying how the previous view of this tab ended, rendered where a
 * phone with no Web Inspector attached can actually read it. `KILLED` means the
 * tab was terminated and silently re-loaded rather than reloaded by anyone,
 * which is the thing this whole change is trying to stop.
 *
 * A FUNCTION called during render, not a `const` read at module scope, and that
 * distinction is a bug this already had: `main.tsx` calls `install()` on the
 * line after its imports, but ES imports are evaluated first — so this module's
 * top level runs BEFORE the verdict exists and would capture the placeholder
 * every time. The attribute went on saying `killed` while the visible line said
 * nothing, which is the worst of both. Render happens after `install()`, so
 * reading here is correct, and the value is fixed for the life of the page.
 *
 * Fixed English, like `SITE.version` and `TOTAL UNITS` beside it — it is
 * instrument output, and it is not going to outlive the investigation.
 */
function crashTell(): string | null {
  const prev = previousEnd()
  if (prev.kind === "killed") {
    return `LAST VIEW :: KILLED @ ${prev.scrollY}PX, ${Math.round(prev.agoMs / 1000)}S AGO`
  }
  return prev.kind === "clean" ? "LAST VIEW :: CLEAN" : null
}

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
 * The maths lives here and the amplitude lives in `styles/features/voyage.css`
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
  const t = useT()

  // TEMPORARY — see crashTell() above. Bound once here rather than called twice
  // in the JSX below; it is fixed for the life of the page.
  const tell = crashTell()

  /**
   * The bay's three beats: the dock leaves, the wordmark arrives, the marks
   * follow. Forward-only WITHIN a visit — nothing here can step backwards — but
   * the whole run re-arms once the section has been scrolled away from, so the
   * submarine flies in again and GO can be pressed again. See the observer
   * below for what "away" means and why it has to be the whole section.
   *
   * `leaving` is not decoration. An exit animation needs its element still in
   * the tree while it plays, so the dock cannot be swapped out on the click; it
   * is held for the length of its own fade and unmounted when that fade ends.
   */
  const [phase, setPhase] = useState<VoyagePhase>("docked")

  const sectionRef = useRef<HTMLElement>(null)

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
   *
   * The CLEANUP is the other half of the reset, and it costs nothing extra:
   * returning to `docked` removes the attribute, `SubmarineCanvas`'s observer
   * fires on the removal exactly as it does on the addition, and its departure
   * latch re-arms off `departed()` going false. So the two ends of this feature
   * travel the same one-character channel.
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

  /**
   * What re-arms the departure.
   *
   * GO used to be one-way by construction, so a reader who pressed it lost the
   * submarine for the rest of the session — including on the way back up the
   * page, where leg 1's dock at CONCEPT was overridden too. The bay resets once
   * the section is off screen instead, and scrolling back down flies leg 2
   * again from the top.
   *
   * The WHOLE section, at threshold 0, rather than the bay alone: the swap has
   * to happen where it cannot be seen. Watching just the dock would put the
   * marks back in view mid-scroll and the button back under the reader's cursor
   * a moment after they had used it.
   *
   * Only `phase` is written, never the attribute — the effect above owns that,
   * and its cleanup does the removal. Resetting mid-`leaving` is safe: the
   * backstop timer above clears itself on the same change.
   */
  useEffect(() => {
    if (phase === "docked") return
    const host = sectionRef.current
    if (!host) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) setPhase("docked")
      },
      { threshold: 0 },
    )
    observer.observe(host)
    return () => observer.disconnect()
  }, [phase])

  return (
    <section
      id="voyage"
      ref={sectionRef}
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

          No `aside`. This header used to carry a POD SIZE counter in the slot
          MEMBERS and ALBUMS use for their unit counts; it was dropped on
          request. The prop is optional, so nothing else has to change if it
          ever comes back.
        */}
        <Reveal className="mb-16">
          <SectionHeader
            num="06"
            topic={t(SECTION_EYEBROWS.voyage)}
            title="BON"
            accentTitle="VOYAGE"
            rule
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

      {/*
        The build stamp — the last thing on the page before the footer, and it
        belongs to this section rather than to the footer's own copy.

        ABSOLUTE rather than in flow, and that is flight geometry rather than
        taste. `--voyage-tail` is the dead scroll this section's `pb` carries,
        and it is what frames the berth: `arrivalScroll` clamps to `maxScroll`,
        so anything that lengthens the document past the dock raises the pad in
        the viewport by the same amount (see the tail's measured table in
        CLAUDE.md). An in-flow row here would add its own height to that tail —
        and, in flow, would also sit a whole 16vh above the footer instead of on
        top of it. Pinned to the section's bottom edge it adds no height at all
        and lands where it is meant to.

        Safe to pin: the section is already `relative` for its own sake, and the
        submarine's layer is document-positioned outside it. It never meets the
        go-to-top chip either — that is right-aligned to the nav's content edge
        while this is centred and about 45px wide.
      */}
      <div className="absolute inset-x-0 bottom-6 flex flex-col items-center gap-1">
        {/*
          TEMPORARY, above the stamp — see CRASH_TELL at the top of this file.

          `max-w-[60%]` is not styling: the go-to-top chip is fixed to the right
          of this same band, and the version stamp only clears it because it is
          about 45px wide and centred. This line is much longer, so it is boxed
          well inside the chip's edge rather than trusted to miss it. It is also
          why the pair is a centred column instead of one wider line.
        */}
        {tell && (
          <div className="max-w-[60%] text-center">
            <GridLabel text={tell} />
          </div>
        )}
        <GridLabel text={SITE.version} />
      </div>
    </section>
  )
}
