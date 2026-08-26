/** Decorative CRT sweep that falls down a section. */
export function ScanLine() {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px] animate-scanline
        bg-linear-to-r from-transparent via-brand-light to-transparent"
      aria-hidden="true"
    />
  )
}
