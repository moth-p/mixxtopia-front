import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { GridLabel } from '@/components/ui/GridLabel'
import { SysLogPanel } from '@/components/ui/SysLogPanel'
import { LOADING } from '@/data/site'
import { useLoadingStatus } from '@/loading/LoadingProvider'
import { measureDock } from '@/loading/dock'
import type { DockOffset } from '@/loading/dock'
import { useBootProgress, useEllipsis } from '@/loading/useBootSequence'

/** Must match the fade duration on the overlay root. */
const FADE_MS = 600

/**
 * The site's loading gate: the SYS.LOG terminal, promoted out of the hero and
 * across the whole viewport, in three beats.
 *
 *   boot    the log decodes centred, the bar filling at the log's own pace
 *   dock    the loading chrome fades and the panel travels onto the hero's copy
 *   reveal  the whole overlay dissolves off the page underneath
 *
 * Covers the viewport whole — the nav hides behind the same gate, so there is
 * no chrome to sit below — and is opaque, because the page behind it is fully
 * rendered: the submarine can only download if its canvas is mounted, so the
 * content is covered, never unmounted.
 */
export function LoadingScreen() {
  const { phase, step, seeded, bootSettled, modelReady } = useLoadingStatus()
  const [mounted, setMounted] = useState(true)
  const [offset, setOffset] = useState<DockOffset | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const booting = phase === 'boot'
  const progress = useBootProgress(booting)
  const dots = useEllipsis(booting)

  // Measure on the way into the dock. Safe from a layout effect: the panel has
  // been painting at `transform: none` for the whole boot, and that previous
  // computed style is what the transition interpolates from.
  useLayoutEffect(() => {
    if (booting || !panelRef.current) return
    setOffset(measureDock(panelRef.current))
  }, [booting])

  // Outlive the fade, then leave for good. The overlay never comes back.
  useEffect(() => {
    if (phase !== 'reveal') return
    const id = setTimeout(() => setMounted(false), FADE_MS)
    return () => clearTimeout(id)
  }, [phase])

  if (!mounted) return null

  const pct = Math.round(progress)

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-0 z-40 flex items-center justify-center
        overflow-hidden grid-bg bg-page px-6 transition-opacity duration-600
        ${phase === 'reveal' ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
    >
      {/* The only thing announced. The visual readout changes ~100 times; a
          live region reading every tick would be unusable. */}
      <span className="sr-only">{LOADING.label}</span>

      <div aria-hidden="true" className="w-full max-w-2xl">
        <SysLogPanel
          ref={panelRef}
          scramble
          step={step}
          seeded={seeded}
          dots={dots}
          // Dims on the way out, so it lands already settled and the hero's
          // copy underneath is an exact match at the handover.
          dim={!booting}
          className={`w-full transition-transform duration-800 ease-in-out
            ${offset ? 'boot-dock-shift' : ''}`}
          /*
            The measured delta, stamped; `boot-dock-shift` builds the transform.
            The class is applied only once there IS an offset, so the panel is
            genuinely `transform: none` for the whole boot — which is the
            previous computed style the transition interpolates from, and the
            thing the measurement note above depends on.
          */
          style={
            offset
              ? ({ '--dock-x': `${offset.x}px`, '--dock-y': `${offset.y}px` } as CSSProperties)
              : undefined
          }
        />

        {/*
          Loading chrome, deliberately outside the panel: the panel has to be
          the same box as the hero's copy for the dock to land, so anything
          only one of the two carries lives out here. Fades on opacity alone —
          collapsing its height would move the panel mid-flight.
        */}
        <div
          className={`mt-5 transition-opacity duration-300
            ${booting ? 'opacity-100' : 'opacity-0'}`}
        >
          <div className="mb-2 flex items-center justify-between">
            <GridLabel text={LOADING.barLabel} />
            <span className="font-body text-[10px] tracking-label tabular-nums text-brand-light">
              {pct}%
            </span>
          </div>

          {/*
            Width is layout, not colour — the fill's colour is a token utility.

            The number is stamped UNITLESS and `boot-bar-fill` applies the `%`,
            because the unit is a presentation detail: this component knows how
            far along the boot is, not that the bar spends that as a width.
          */}
          <div className="h-1 w-full overflow-hidden bg-chip">
            <div
              className="boot-bar-fill h-full bg-brand-mid transition-[width] duration-150 ease-out"
              style={{ '--boot-progress': pct } as CSSProperties}
            />
          </div>

          {/*
            The log can run out before the model does. Rather than dead-ending
            on a finished log while the page stays shut, the wait says so.
          */}
          <div
            className={`mt-2 font-body text-xs leading-relaxed tracking-copy text-ink-label transition-opacity
              duration-300 ${bootSettled && !modelReady ? 'opacity-100' : 'opacity-0'}`}
          >
            {LOADING.awaiting}
          </div>
        </div>
      </div>
    </div>
  )
}
