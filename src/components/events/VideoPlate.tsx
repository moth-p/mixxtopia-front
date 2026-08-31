import { GridLabel } from '@/components/ui/GridLabel'
import { eventsPosterUrl, eventsVideoUrl } from '@/data/events'
import { UI } from '@/data/ui'
import { useReveal } from '@/hooks/useReveal'
import { prefersReducedMotion } from '@/hooks/viewport'
import { useT } from '@/i18n/resolve'
import { accentVar } from '@/theme/accent'
import type { EventsVideo } from '@/types'
import { useEffect, useRef, useState, type CSSProperties } from 'react'

interface VideoPlateProps {
  video: EventsVideo
  /**
   * Stretch to the whole positioned ancestor instead of sitting in flow.
   *
   * A PROP, for the reason `PhotoPlate` spells out at length: the plate sets a
   * position of its own, so a caller adding `absolute` through `className` puts
   * two position utilities on one element and CSS source order — not prop order
   * — decides which wins. That has now cost this project three bugs.
   */
  fill?: boolean
  className?: string
  style?: CSSProperties
}

/**
 * One silent, looping video, with the same fallback that lets a frame exist
 * before its file does.
 *
 * `PhotoPlate`'s sibling, and deliberately shaped like it: `bg-media` with the
 * blueprint underlay, a `NO SIGNAL` label when the source will not load, and the
 * media itself absolutely filling the plate. `public/video/` may well be empty —
 * that fallback is what makes this frame reviewable anyway, and it matters more
 * here than for a photograph, because this slide is a whole screen.
 *
 * **It plays only while it is on screen.** `useReveal` is the trigger — the same
 * repeatable observer every copy block uses — so arriving starts it, leaving
 * pauses it, and coming back resumes. Nothing decodes video off screen.
 *
 * **It is muted, and that is not a style choice**: every browser blocks
 * autoplay with sound, so an unmuted video here would simply never start.
 *
 * Nothing in a frame is focusable by design, and a `<video>` without `controls`
 * is not — the page's scroll owns the position, so there is nothing to operate.
 */
export function VideoPlate({ video, fill = false, className = '', style }: VideoPlateProps) {
  const t = useT()
  const [broken, setBroken] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const { ref, revealed } = useReveal<HTMLDivElement>()

  useEffect(() => {
    const element = videoRef.current
    if (!element) return

    /*
     * Live, not read once. `viewport.ts` is explicit that the OS setting can
     * change mid-session, and a looping video is exactly the motion this
     * preference is about — leaving one playing because the reader turned the
     * setting on after the slide arrived is the failure that matters.
     */
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')

    const apply = () => {
      if (revealed && !prefersReducedMotion()) {
        /*
         * Belt and braces on the JSX attribute below. React has a long history
         * of not reflecting `muted` onto the DOM node, and the failure mode is
         * not a silent bug — it is sound coming out of someone's laptop.
         */
        element.muted = true

        /*
         * `play()` returns a promise that rejects on its own for reasons that
         * are not errors: an autoplay policy, a backgrounded tab, a pause that
         * lands mid-call. Swallowed, the way `ScrambleText` swallows its import
         * failure — an unhandled rejection would log on a page that is working.
         */
        element.play().catch(() => {})
      } else {
        element.pause()
      }
    }

    apply()
    motion.addEventListener('change', apply)
    return () => motion.removeEventListener('change', apply)
  }, [revealed])

  return (
    <div
      ref={ref}
      style={{ '--plate-accent': accentVar(video.accent), ...style } as CSSProperties}
      className={`${fill ? 'absolute inset-0 size-full' : 'relative'}
        overflow-hidden bg-media ${className}`}
    >
      <div className="absolute inset-0 grid-bg-dense" />

      {broken ? (
        <div className="absolute inset-0 grid place-items-center p-2 text-center">
          <GridLabel text={t(UI.noSignal)} />
        </div>
      ) : (
        <video
          ref={videoRef}
          src={eventsVideoUrl(video)}
          poster={video.poster ? eventsPosterUrl(video.poster) : undefined}
          aria-label={t(video.alt)}
          muted
          loop
          playsInline
          // Headers only until it plays. `useReveal`'s root margin puts the
          // trigger below the fold, so the fetch has a lead-in before the slide
          // is actually on screen.
          preload="metadata"
          onError={() => setBroken(true)}
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </div>
  )
}
