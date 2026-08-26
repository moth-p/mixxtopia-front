import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { DOCK_MS } from './dock'
import { useBootSequence, useBootSettled } from './useBootSequence'

/**
 * Hard stop. Nothing below is allowed to leave the page locked — not a hung
 * request, not a WebGL context that never came back, not an exception inside
 * the canvas. If this fires, the site opens anyway.
 */
const LOADING_CAP_MS = 15000

/**
 * The boot's three beats:
 *
 *   boot    the log decodes, centred, with the progress bar tracking it
 *   dock    the log is done and the model has landed — the panel travels to
 *           its resting place in the hero
 *   reveal  the gate is open: scroll unlocks, the submarine and the rest of
 *           the page come in around the docked panel
 */
export type LoadingPhase = 'boot' | 'dock' | 'reveal'

interface LoadingReportValue {
  /** The model is framed and a frame has been requested — or it failed to load. */
  reportModelReady: () => void
}

interface LoadingStatusValue {
  phase: LoadingPhase
  /** How many boot lines have started decoding. */
  step: number
  /** How many of those were already printed when this load joined the boot. */
  seeded: number
  bootSettled: boolean
  modelReady: boolean
}

/**
 * Two contexts, and the split is the whole point.
 *
 * `SubmarineCanvas` is the one component this app re-renders sparingly (see
 * CLAUDE.md — a theme swap is normally the only thing that touches it). It
 * subscribes to the reporter, whose identity never changes, so reporting in can
 * never re-render it.
 *
 * Defaults to a no-op outside a provider on purpose: the submarine is
 * decorative and must render anywhere, provider or not.
 */
const LoadingReportContext = createContext<LoadingReportValue>({ reportModelReady: () => {} })

const LoadingStatusContext = createContext<LoadingStatusValue | null>(null)

export function LoadingProvider({ children }: { children: ReactNode }) {
  const { step, seeded } = useBootSequence()
  const bootSettled = useBootSettled(step)

  const [modelReady, setModelReady] = useState(false)
  const [capped, setCapped] = useState(false)
  const [phase, setPhase] = useState<LoadingPhase>('boot')

  const gateOpen = (bootSettled && modelReady) || capped

  // The dock measures the hero panel with getBoundingClientRect, which is
  // viewport-relative — so a restored scroll offset would send the panel flying
  // to a destination that is no longer on screen. Start from the top, always;
  // the scroll lock below then holds it there.
  useLayoutEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    if (!gateOpen) return
    setPhase('dock')
    const id = setTimeout(() => setPhase('reveal'), DOCK_MS)
    return () => clearTimeout(id)
  }, [gateOpen])

  useEffect(() => {
    if (gateOpen) return
    const id = setTimeout(() => setCapped(true), LOADING_CAP_MS)
    return () => clearTimeout(id)
  }, [gateOpen])

  // The attribute is the whole mechanism: it locks the scroll and flips the
  // `loaded:` variant, so the page reveals itself in CSS with no re-render —
  // the same trick ThemeProvider plays with `data-theme`. It comes off at
  // `reveal` and not a beat earlier, which is what keeps the page shut while
  // the panel is still travelling.
  //
  // Written from React rather than from an inline script in index.html on
  // purpose: if the app never mounts, the page is simply never locked.
  useLayoutEffect(() => {
    const root = document.documentElement
    if (phase === 'reveal') delete root.dataset.loading
    else root.dataset.loading = ''
    return () => {
      delete root.dataset.loading
    }
  }, [phase])

  const report = useMemo(() => ({ reportModelReady: () => setModelReady(true) }), [])

  const status = useMemo(
    () => ({ phase, step, seeded, bootSettled, modelReady }),
    [phase, step, seeded, bootSettled, modelReady],
  )

  return (
    <LoadingReportContext value={report}>
      <LoadingStatusContext value={status}>{children}</LoadingStatusContext>
    </LoadingReportContext>
  )
}

export function useLoadingReport(): LoadingReportValue {
  return useContext(LoadingReportContext)
}

export function useLoadingStatus(): LoadingStatusValue {
  const context = useContext(LoadingStatusContext)
  if (!context) throw new Error('useLoadingStatus must be used within a LoadingProvider')
  return context
}
