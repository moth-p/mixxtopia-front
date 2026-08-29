import type { ReactNode } from 'react'

/**
 * Small uppercase HUD caption used throughout the blueprint UI.
 *
 * `tone` is a prop rather than something a caller overrides through `className`
 * on purpose: the two tones differ only in text colour, and two competing
 * `text-*` utilities are resolved by CSS source order, not prop order — the
 * same collision `Dot` hit. 'dim' is the default, so every existing call site
 * renders exactly as it did.
 */
export function GridLabel({
  text,
  children,
  className = '',
  tone = 'dim',
}: {
  text: string
  /**
   * Rendered instead of `text`, for a caller that needs to wrap the string —
   * `<ScrambleText>`, in the events reel. `text` stays required and is what that
   * wrapper is given, so the label always has its real content to fall back on
   * and no call site can pass markup with nothing to read.
   */
  children?: ReactNode
  className?: string
  /** 'strong' for captions that sit on their own surface and must carry weight. */
  tone?: 'dim' | 'strong'
}) {
  const ink = tone === 'strong' ? 'text-ink-label' : 'text-ink-label/60'

  return (
    <span className={`font-body text-[10px] tracking-[0.15em] uppercase ${ink} ${className}`}>
      {children ?? text}
    </span>
  )
}
