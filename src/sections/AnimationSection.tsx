import { useEffect, useState } from 'react'
import { SubmarineCanvas } from '@/components/three/SubmarineCanvas'
import { GridLabel } from '@/components/ui/GridLabel'
import { ScanLine } from '@/components/ui/ScanLine'
import { WireBox } from '@/components/ui/WireBox'
import { BOOT_LINES, HUD_LABELS, SITE } from '@/data/site'

/** Reveal cadence for the boot terminal, in ms per step. */
const BOOT_STEP_MS = 700
const BOOT_START_MS = 400
const TOTAL_STEPS = BOOT_LINES.length

/** Handoff cadence: the log fades out, the terminal sits empty, then the model arrives. */
const LOG_FADE_MS = 400
const HOLD_MS = 150

/**
 * Drives the boot sequence with a single interval instead of a stack of
 * setTimeouts, and returns how many lines should currently be visible.
 */
function useBootSequence() {
  const [step, setStep] = useState(0)

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined

    const start = setTimeout(() => {
      setStep(1)
      interval = setInterval(() => {
        setStep((current) => {
          if (current >= TOTAL_STEPS) {
            clearInterval(interval)
            return current
          }
          return current + 1
        })
      }, BOOT_STEP_MS)
    }, BOOT_START_MS)

    return () => {
      clearTimeout(start)
      clearInterval(interval)
    }
  }, [])

  return step
}

/** Animated `...` cursor shown while the boot sequence is still running. */
function useEllipsis(active: boolean) {
  const [dots, setDots] = useState('')

  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setDots((d) => (d.length >= 3 ? '' : `${d}.`)), 300)
    return () => clearInterval(id)
  }, [active])

  return dots
}

/**
 * Holds the submarine back until the boot log has faded out and the terminal
 * has sat empty for a beat, so the two never overlap.
 */
function useTerminalHandoff(complete: boolean) {
  const [modelVisible, setModelVisible] = useState(false)

  useEffect(() => {
    if (!complete) {
      setModelVisible(false)
      return
    }
    const id = setTimeout(() => setModelVisible(true), LOG_FADE_MS + HOLD_MS)
    return () => clearTimeout(id)
  }, [complete])

  return modelVisible
}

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

function BootTerminal({ step }: { step: number }) {
  const booting = step < TOTAL_STEPS
  const dots = useEllipsis(booting)
  const modelVisible = useTerminalHandoff(!booting)

  return (
    <WireBox
      className="mb-12 w-full max-w-2xl border border-line bg-overlay-strong p-5"
      accent="brand"
      cornerSize={12}
    >
      <GridLabel text="SYS.LOG :: TERMINAL" className="mb-3 block" />

      {/*
        Log and submarine share one grid cell, so the panel is exactly as tall as
        the log stack in both states and the handoff moves nothing on the page.
      */}
      <div className="grid">
        <div
          aria-hidden={!booting}
          className={`col-start-1 row-start-1 space-y-1 transition-opacity duration-400
            ${booting ? 'opacity-100' : 'opacity-0'}`}
        >
          {BOOT_LINES.map((line, i) => {
            const isFinal = i === BOOT_LINES.length - 1
            return (
              <div
                key={line}
                className={`font-body text-xs leading-relaxed transition-opacity duration-400
                  ${step > i ? 'opacity-100' : 'opacity-0'}
                  ${isFinal ? 'font-bold text-brand-light' : 'text-ink-label'}`}
              >
                {line}
              </div>
            )
          })}
          {/*
            Kept mounted and faded rather than unmounted: removing the row would
            shorten the panel by a line at the exact moment of the handoff.
          */}
          <div
            className={`font-body text-xs leading-relaxed transition-opacity duration-400
              ${booting ? 'opacity-100' : 'opacity-0'}`}
          >
            {'>'} {dots}
          </div>
        </div>

        {/*
          Mounted from first paint so the 5.9 MB model downloads during the boot
          sequence — held invisible, not unmounted, so it is ready on cue.
        */}
        <div
          aria-hidden="true"
          className={`pointer-events-none relative z-20 col-start-1 row-start-1 origin-center
            transition-[opacity,transform] duration-600
            ${modelVisible ? 'scale-100 opacity-100' : 'scale-[0.92] opacity-0'}`}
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
      </div>
    </WireBox>
  )
}

export function AnimationSection() {
  const step = useBootSequence()

  return (
    <section id="animation" className="section-anchor relative min-h-section overflow-hidden grid-bg bg-page">
      <ScanLine />
      <DecorativeField />

      <div className="relative z-10 flex min-h-section flex-col items-center justify-center px-6 py-15">
        <BootTerminal step={step} />

        <div className="mb-6 text-center">
          <div
            className={`mb-4 font-body text-xs tracking-wordmark uppercase text-brand
              transition-opacity duration-600 ${step >= 2 ? 'opacity-100' : 'opacity-0'}`}
          >
            {SITE.debutLine}
          </div>

          <h1
            className={`animate-glitch font-title text-[clamp(64px,14vw,160px)] leading-none
              tracking-[0.12em] text-ink [text-shadow:var(--glow-title)]
              transition-opacity duration-800 ${step >= 1 ? 'opacity-100' : 'opacity-0'}`}
          >
            {SITE.wordmark}
          </h1>

          <p
            className={`mt-4 font-body text-sm tracking-tagline uppercase text-ink-label
              transition-opacity duration-600 ${step >= 3 ? 'opacity-100' : 'opacity-0'}`}
          >
            {SITE.tagline}
          </p>
        </div>

        <WireBox
          className={`mt-2 border border-brand bg-chip px-6 py-2 transition-opacity duration-600
            ${step >= TOTAL_STEPS ? 'opacity-100' : 'opacity-0'}`}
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
