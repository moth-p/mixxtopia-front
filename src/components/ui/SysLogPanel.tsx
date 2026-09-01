import type { CSSProperties, ReactNode, Ref } from 'react'
import { GridLabel } from '@/components/ui/GridLabel'
import { ScrambleText } from '@/components/ui/ScrambleText'
import { WireBox } from '@/components/ui/WireBox'
import { BOOT_LINES, LOADING } from '@/data/site'

interface SysLogPanelProps {
  /** How many lines have started decoding. Ignored unless `scramble` is set. */
  step?: number
  /** Prompt animation, from `useEllipsis`. */
  dots?: string
  /**
   * How many leading lines were already on screen when the log was picked up.
   * They render as finished text: they decoded before this load was watching.
   */
  seeded?: number
  /** Decode the lines on their step edge. Off = already-decoded, static text. */
  scramble?: boolean
  /** Settle the log back to --log-dim, its backdrop-to-the-submarine state. */
  dim?: boolean
  id?: string
  className?: string
  style?: CSSProperties
  ref?: Ref<HTMLDivElement>
  /** Dropped into the same grid cell as the log — the hero passes the submarine. */
  children?: ReactNode
}

/**
 * The SYS.LOG terminal, rendered twice: once by the loading screen and once by
 * the hero, which is where it comes to rest.
 *
 * One component rather than two copies of the markup, because the loading
 * screen *flies* its copy onto the hero's at the end of the boot (see
 * `loading/dock.ts`) and measures the two boxes to do it. Their heights have to
 * match exactly, so that has to be structural — anything that belongs to only
 * one of the two, like the progress bar, lives outside this box.
 */
export function SysLogPanel({
  step = 0,
  dots = '',
  seeded = 0,
  scramble = false,
  dim = false,
  id,
  className = '',
  style,
  ref,
  children,
}: SysLogPanelProps) {
  return (
    // No padding or margin of its own: this wrapper's rect *is* the panel's, so
    // whatever spacing a caller adds cannot skew the dock measurement.
    <div ref={ref} id={id} className={className} style={style}>
      <WireBox
        className="w-full border border-line bg-overlay-strong p-5"
        accent="brand"
        cornerSize={12}
      >
        <GridLabel text={LOADING.terminalLabel} className="mb-3 block" />

        {/*
          Log and submarine share one grid cell, so the panel is exactly as tall
          as the log stack and the submarine's arrival moves nothing.
        */}
        <div className="grid">
          <div
            className={`col-start-1 row-start-1 space-y-1 transition-opacity duration-800
              ${dim ? 'opacity-(--log-dim)' : 'opacity-100'}`}
          >
            {BOOT_LINES.map((line, i) => {
              const isFinal = i === BOOT_LINES.length - 1
              const shown = !scramble || step > i
              const decodes = scramble && i >= seeded
              return (
                <div
                  key={line}
                  className={`font-body text-xs leading-relaxed tracking-copy transition-opacity duration-150
                    ${shown ? 'opacity-100' : 'opacity-0'}
                    ${isFinal ? 'font-bold text-brand-light' : 'text-ink-label'}`}
                >
                  {decodes ? <ScrambleText text={line} active={step > i} /> : line}
                </div>
              )
            })}

            {/*
              Kept in both copies, mounted and empty when idle: it is a line of
              panel height, and the two panels have to agree on that.
            */}
            <div className="font-body text-xs leading-relaxed tracking-copy text-ink-label">
              {'>'} {dots}
            </div>
          </div>

          {children}
        </div>
      </WireBox>
    </div>
  )
}
