/** Small uppercase HUD caption used throughout the blueprint UI. */
export function GridLabel({ text, className = '' }: { text: string; className?: string }) {
  return (
    <span
      className={`font-body text-[10px] tracking-[0.15em] uppercase text-ink-label/60 ${className}`}
    >
      {text}
    </span>
  )
}
