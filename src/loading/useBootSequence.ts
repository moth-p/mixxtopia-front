import { useEffect, useState } from 'react'
import { SCRAMBLE_DURATION_S } from '@/components/ui/ScrambleText'
import { BOOT_LINES } from '@/data/site'

/**
 * Reveal cadence for the boot terminal, in ms per step.
 *
 * Deliberately shorter than SCRAMBLE_DURATION_S: a row starts decoding while the
 * one above it still has ~200 ms to run, so the log reads as a continuous roll
 * rather than a row-pause-row stutter.
 */
const BOOT_STEP_MS = 900
const BOOT_START_MS = 400

export const TOTAL_STEPS = BOOT_LINES.length

/**
 * How long after the last step before the log is actually *finished*.
 *
 * A step only marks where a line starts decoding, so the final line is still
 * scrambling for a full tween after the counter tops out. Derived from the tween
 * itself so the two can never drift apart.
 */
const SCRAMBLE_MS = SCRAMBLE_DURATION_S * 1000

/**
 * Collapsed cadence for reduced motion.
 *
 * `ScrambleText` skips its tween entirely under that preference, so the normal
 * six-second roll would be six seconds of a static log holding the page shut.
 * The lines still appear in order — just fast — and the gate reduces in practice
 * to "wait for the model".
 */
const REDUCED_STEP_MS = 120
const REDUCED_START_MS = 0

function cadence() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const startMs = reduced ? REDUCED_START_MS : BOOT_START_MS
  const stepMs = reduced ? REDUCED_STEP_MS : BOOT_STEP_MS
  const scrambleMs = reduced ? 0 : SCRAMBLE_MS

  return {
    startMs,
    stepMs,
    scrambleMs,
    /*
     * When the log is actually finished: the last line starts decoding on the
     * final step and runs one full tween past it. Derived here so the progress
     * bar and `useBootSettled` cannot drift — they are reading the same number.
     */
    totalMs: startMs + (TOTAL_STEPS - 1) * stepMs + scrambleMs,
  }
}

type Cadence = ReturnType<typeof cadence>

/**
 * Where this load joins the boot, as the percentage the bar opens on.
 *
 * The percentage and the position on the log's timeline are the same fact, and
 * that is the whole point of the number: one roll drives both the bar and how
 * much of the log has already printed, so the two cannot disagree. Moving only
 * the bar is what made earlier versions crawl — the log still had a full roll
 * ahead of it, so the bar had to stretch what was left of its range across it.
 *
 * Weighted to the two values the site wants to open on most of the time, with
 * an occasional near-full boot for variety.
 */
const ENTRY_ANCHORS = [
  { base: 55, jitter: 3, weight: 0.4 },
  { base: 74, jitter: 3, weight: 0.4 },
  { base: 20, jitter: 12, weight: 0.2 },
] as const

/**
 * Never far enough in that the last line has already landed.
 *
 * The final row is the bold one and its decode is the log's closing beat — a
 * boot that opened past it would show a finished log and nothing but a bar.
 * The last step lands at 80.4% of the window, so this stays clear of it.
 */
const MAX_ENTRY_PCT = 78

function rollEntry() {
  let roll = Math.random()

  for (const { base, jitter, weight } of ENTRY_ANCHORS) {
    roll -= weight
    if (roll <= 0) {
      const pct = base + (Math.random() * 2 - 1) * jitter
      return Math.min(MAX_ENTRY_PCT, Math.max(0, pct))
    }
  }

  // Only reachable on floating-point crumbs, the weights summing to 1.
  return ENTRY_ANCHORS[ENTRY_ANCHORS.length - 1].base
}

/**
 * One roll per page load, frozen at module scope: the log and the bar read it
 * from separate hooks and have to agree, and neither may re-roll on a re-render.
 */
const BOOT_ENTRY_PCT = rollEntry()

/** Where on the timeline this load starts, in ms. */
function entryMs({ startMs, totalMs }: Cadence) {
  return startMs + (BOOT_ENTRY_PCT / 100) * (totalMs - startMs)
}

/**
 * How many lines had already landed by the entry, and so open already decoded.
 *
 * `ceil` rather than `floor`: an entry falling exactly on a step means that
 * line is landing right now, so it still gets its decode instead of arriving
 * pre-printed.
 */
function seededSteps(c: Cadence) {
  return Math.min(TOTAL_STEPS, Math.max(0, Math.ceil((entryMs(c) - c.startMs) / c.stepMs)))
}

/**
 * Drives the boot sequence with a single interval instead of a stack of
 * setTimeouts.
 *
 * Returns how many lines should currently be visible, and how many of those
 * were already on screen when this load picked the log up — the caller needs
 * the second number to know which rows to decode and which to simply print.
 */
export function useBootSequence() {
  const [seeded] = useState(() => seededSteps(cadence()))
  const [step, setStep] = useState(seeded)

  useEffect(() => {
    const c = cadence()
    if (seeded >= TOTAL_STEPS) return

    // The next line still lands where it always did on the timeline; wait out
    // only the part of that gap this load did not skip.
    const delay = Math.max(0, c.startMs + seeded * c.stepMs - entryMs(c))
    let interval: ReturnType<typeof setInterval> | undefined

    const start = setTimeout(() => {
      setStep((current) => current + 1)
      interval = setInterval(() => {
        setStep((current) => {
          if (current >= TOTAL_STEPS) {
            clearInterval(interval)
            return current
          }
          return current + 1
        })
      }, c.stepMs)
    }, delay)

    return () => {
      clearTimeout(start)
      clearInterval(interval)
    }
  }, [seeded])

  return { step, seeded }
}

/** Animated `...` cursor shown while the boot sequence is still running. */
export function useEllipsis(active: boolean) {
  const [dots, setDots] = useState('')

  useEffect(() => {
    // Reset rather than freeze: bailing out early would strand the prompt on
    // whatever it happened to be showing, e.g. `> ..`.
    if (!active) {
      setDots('')
      return
    }
    const id = setInterval(() => setDots((d) => (d.length >= 3 ? '' : `${d}.`)), 300)
    return () => clearInterval(id)
  }, [active])

  return dots
}

/**
 * True once the final line has finished decoding — not merely started.
 *
 * The distinction matters: `step` tops out at the instant the last line begins
 * its tween, so keying the handoff off the counter alone would call the log done
 * mid-scramble. This is one half of the loading gate; the model is the other.
 */
export function useBootSettled(step: number) {
  const [settled, setSettled] = useState(false)

  useEffect(() => {
    if (step < TOTAL_STEPS) {
      setSettled(false)
      return
    }
    const id = setTimeout(() => setSettled(true), cadence().scrambleMs)
    return () => clearTimeout(id)
  }, [step])

  return settled
}

/**
 * The boot log's own progress, 0-100.
 *
 * Deliberately a function of time rather than of anything downloading: the bar
 * is labelled BOOT PROGRESS and it means it. Tied to the cadence above, it
 * tops out on the same frame the final scramble resolves — on a fast connection
 * and a slow one alike.
 *
 * It opens on BOOT_ENTRY_PCT because the whole boot does, and then fills at the
 * one rate there has ever been: 100 points across the log's window. That is why
 * a high entry cannot make it crawl — the range and the duration are shortened
 * by the same fraction, because they are the same number read two ways. It
 * reaches 100 exactly as the last line settles, whatever this load rolled.
 *
 * Published only when the rounded percentage changes, so a boot costs a render
 * per whole percent rather than one per frame.
 */
export function useBootProgress(active: boolean) {
  // Seeded, not zeroed: the first painted frame already reads the entry value,
  // so the bar opens where the log does instead of flashing 0%.
  const [progress, setProgress] = useState(BOOT_ENTRY_PCT)

  useEffect(() => {
    if (!active) {
      setProgress(100)
      return
    }

    const { startMs, totalMs } = cadence()
    const started = performance.now()
    // First line on screen -> final scramble resolved.
    const span = totalMs - startMs
    let frame = 0

    const tick = () => {
      frame = requestAnimationFrame(tick)
      const elapsed = performance.now() - started
      const pct = Math.min(100, BOOT_ENTRY_PCT + (elapsed / span) * 100)
      setProgress((current) => (Math.round(current) === Math.round(pct) ? current : pct))
      if (pct >= 100) cancelAnimationFrame(frame)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [active])

  return progress
}
