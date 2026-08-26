import { useEffect, useState } from 'react'
import { GridLabel } from '@/components/ui/GridLabel'
import { ScanLine } from '@/components/ui/ScanLine'
import { WireBox } from '@/components/ui/WireBox'
import { BOOT_LINES, HUD_LABELS, SITE } from '@/data/site'

/** Reveal cadence for the boot terminal, in ms per step. */
const BOOT_STEP_MS = 700
const BOOT_START_MS = 400
const TOTAL_STEPS = BOOT_LINES.length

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
  const dots = useEllipsis(step < TOTAL_STEPS)

  return (
    <WireBox
      className="mb-12 w-full max-w-2xl border border-line bg-overlay-strong p-5"
      accent="brand"
      cornerSize={12}
    >
      <GridLabel text="SYS.LOG :: TERMINAL" className="mb-3 block" />
      <div className="space-y-1">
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
        {step < TOTAL_STEPS && (
          <div className="font-body text-xs text-brand">
            {'>'} {dots}
          </div>
        )}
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
