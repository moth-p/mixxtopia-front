import { GridLabel } from '@/components/ui/GridLabel'
import { ScanLine } from '@/components/ui/ScanLine'
import { SysLogPanel } from '@/components/ui/SysLogPanel'
import { WireBox } from '@/components/ui/WireBox'
import { HUD_LABELS, SITE } from '@/data/site'
import { FLIGHT_ORIGIN_ID } from '@/flight/anchors'
import { DOCK_TARGET_ID } from '@/loading/dock'

function DecorativeField() {
  return (
    <div aria-hidden="true">
      <div className="pointer-events-none absolute inset-0 grid-bg-coarse" />

      {/* Orbital rings */}
      <div className="pointer-events-none absolute top-16 left-16 size-30 animate-rotate-slow rounded-full border border-brand opacity-(--deco-ring)" />
      <div className="pointer-events-none absolute top-16 left-16 m-5 size-20 rounded-full border border-dashed border-brand-mid opacity-(--deco-ring-soft)" />
      <div className="pointer-events-none absolute right-20 bottom-24 size-40 animate-rotate-reverse rounded-full border border-brand opacity-(--deco-ring)" />

      {/* Wireframe diamonds */}
      <div className="pointer-events-none absolute top-[15%] right-[8%] size-50 rotate-45 border border-brand-mid opacity-(--deco-diamond)" />
      <div className="pointer-events-none absolute top-[18%] right-[11%] size-35 rotate-45 border border-brand opacity-(--deco-diamond-soft)" />
      <div className="pointer-events-none absolute bottom-[15%] left-[5%] size-37.5 rotate-[22deg] border border-brand-mid opacity-(--deco-diamond)" />

      {/* Cross-hairs */}
      <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-linear-to-r from-transparent via-brand to-transparent opacity-(--deco-crosshair)" />
      <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-linear-to-b from-transparent via-brand to-transparent opacity-(--deco-crosshair)" />
    </div>
  )
}

/**
 * The submarine's panel — the SYS.LOG terminal's resting place.
 *
 * Carries DOCK_TARGET_ID because this is what the loading screen's copy of the
 * panel measures and flies onto at the end of the boot.
 *
 * The submarine itself is no longer here. It lives in a document-level layer
 * rendered from `App`, because it now flies out of this panel and across the
 * page to the concept section (`flight/path.ts`). What is left behind is an
 * empty marker box carrying FLIGHT_ORIGIN_ID: the canvas measures it to learn
 * where — and at what size — the flight begins.
 *
 * Deliberately un-transformed. A `scale()` anywhere above the marker would
 * scale its getBoundingClientRect, and the flight would measure a lie; the
 * boot's fade-in therefore lives on the flight layer instead.
 */
function SubmarinePanel() {
  return (
    <SysLogPanel id={DOCK_TARGET_ID} dim className="mb-8 w-full max-w-2xl">
      <div aria-hidden="true" className="pointer-events-none relative col-start-1 row-start-1">
        {/*
          42rem = the panel's own max-w-2xl. Centred and absolute, so it adds
          nothing to the row height — the log stack alone still sizes the panel
          — and the submarine freely overflows above and below it. Capped at
          90vw so a narrow viewport never overflows.

          This width is the knob for how big the submarine renders at rest; do
          NOT reach for FRAMING_MARGIN, which only crops.

          -mt-10 lifts the model 40px above the panel's centre line — the
          vertical knob. Reduce it if the nose rises above the panel's top
          border, which the taller 30-degree silhouette makes possible.
        */}
        <div
          id={FLIGHT_ORIGIN_ID}
          className="absolute top-1/2 left-1/2 -mt-10 aspect-square w-[min(42rem,90vw)] -translate-x-1/2 -translate-y-1/2"
        />
      </div>
    </SysLogPanel>
  )
}

/**
 * The hero.
 *
 * Everything but the panel is staged behind the `loaded:` variant — the section
 * is fully rendered from the first frame but stays invisible until
 * LoadingProvider drops `data-loading` off <html>, which it does once the panel
 * has finished docking. The staggered delays are the old boot-step cascade, now
 * expressed in CSS instead of a React step counter.
 */
export function AnimationSection() {
  return (
    <section id="animation" className="section-anchor relative min-h-section overflow-hidden grid-bg bg-page">
      <ScanLine />
      <DecorativeField />

      {/*
        Phones lift the whole stack 40px closer to the section bar. The two
        paddings are a pair, not two eyeballed numbers: for a lift L against the
        old symmetric 60px, `justify-center` re-splits the free space when the
        stack fits (lift = (pb - pt) / 2), while on a small phone the stack
        already overflows and centring is inert (lift = 60 - pt). Equal only when
        pt = 60 - L and pb = 60 + L — which is what makes the lift the same on
        every phone size. L = 40px here, and it is the single knob.
      */}
      <div
        className="relative z-10 flex min-h-section flex-col items-center justify-center px-6
          pt-5 pb-25 sm:py-15"
      >
        <SubmarinePanel />

        <div className="mb-6 text-center">
          <div
            className="mb-4 font-body text-xs tracking-wordmark uppercase text-brand opacity-0
              transition-opacity delay-150 duration-600 loaded:opacity-100"
          >
            {SITE.debutLine}
          </div>

          <h1
            className="animate-glitch font-title text-[clamp(64px,14vw,160px)] leading-none
              tracking-[0.12em] text-ink opacity-0 [text-shadow-(--glow-title)]
              transition-opacity duration-800 loaded:opacity-100"
          >
            {SITE.wordmark}
          </h1>

          <p
            className="mt-4 font-body text-xs tracking-tagline uppercase text-ink-label opacity-0
              transition-opacity delay-300 duration-600 loaded:opacity-100"
          >
            {SITE.tagline}
          </p>
        </div>

        <WireBox
          className="mt-2 border border-brand bg-chip px-6 py-2 opacity-0 transition-opacity
            delay-500 duration-600 loaded:opacity-100"
          accent="brand-light"
          cornerSize={6}
        >
          <span className="font-body text-xs tracking-badge uppercase text-brand-light">
            {SITE.badge}
          </span>
        </WireBox>

        {/* HUD corner readouts */}
        <div className="absolute top-6 left-6 hidden md:block">
          <GridLabel text={HUD_LABELS.topLeft} />
        </div>
        <div className="absolute top-6 right-6 hidden md:block">
          <GridLabel text={HUD_LABELS.topRight} />
        </div>
        <div className="absolute bottom-6 left-6 hidden md:block">
          <GridLabel text={HUD_LABELS.bottomLeft} />
        </div>
        <div className="absolute right-6 bottom-6 hidden md:block">
          <GridLabel text={HUD_LABELS.bottomRight} />
        </div>
      </div>
    </section>
  )
}
