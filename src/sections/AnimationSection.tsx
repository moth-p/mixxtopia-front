import { SubmarineCanvas } from '@/components/three/SubmarineCanvas'
import { GridLabel } from '@/components/ui/GridLabel'
import { ScanLine } from '@/components/ui/ScanLine'
import { SysLogPanel } from '@/components/ui/SysLogPanel'
import { WireBox } from '@/components/ui/WireBox'
import { HUD_LABELS, SITE } from '@/data/site'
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
 * panel measures and flies onto at the end of the boot. It is laid out from the
 * first frame, behind the loading overlay: the submarine can only download from
 * inside a mounted canvas, and the loading screen is waiting on that download.
 *
 * The canvas is therefore merely held invisible — never unmounted, and never
 * `display: none`, which would make its IntersectionObserver report the section
 * off-screen and park the render loop.
 */
function SubmarinePanel() {
  return (
    <SysLogPanel id={DOCK_TARGET_ID} dim className="mb-12 w-full max-w-2xl">
      {/*
        z-20 puts it over the log's grid cell, and it renders on a transparent
        canvas, so the dimmed text reads through around the hull.
      */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative z-20 col-start-1 row-start-1 origin-center
          scale-[0.92] opacity-0 transition-[opacity,transform] duration-600
          loaded:scale-100 loaded:opacity-100"
      >
        {/*
          42rem = the panel's own max-w-2xl. Centred and absolute, so it adds
          nothing to the row height — the log stack alone still sizes the panel
          — and freely overflows above and below it, which is what the z-20
          above is for. Capped at 90vw so a narrow viewport never overflows.

          This width is the knob for how big the submarine renders; do NOT
          reach for FRAMING_MARGIN, which only crops.

          -mt-16 lifts the model 64px above the panel's centre line — the
          vertical knob. Reduce it if the nose rises above the panel's top
          border, which the taller 30-degree silhouette makes possible.
        */}
        <div className="absolute top-1/2 left-1/2 -mt-10 aspect-square w-[min(42rem,90vw)] -translate-x-1/2 -translate-y-1/2">
          <SubmarineCanvas />
        </div>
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

      <div className="relative z-10 flex min-h-section flex-col items-center justify-center px-6 py-15">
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
              tracking-[0.12em] text-ink opacity-0 [text-shadow:var(--glow-title)]
              transition-opacity duration-800 loaded:opacity-100"
          >
            {SITE.wordmark}
          </h1>

          <p
            className="mt-4 font-body text-sm tracking-tagline uppercase text-ink-label opacity-0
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
