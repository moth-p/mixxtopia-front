import { GridLabel } from '@/components/ui/GridLabel'
import { eventsPosterUrl, eventsVideoNarrowUrl, eventsVideoUrl } from '@/data/events'
import { UI } from '@/data/ui'
import { useReveal } from '@/hooks/useReveal'
import { NARROW_MEDIA_QUERY, prefersReducedMotion } from '@/hooks/viewport'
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
 * autoplay with sound, so an unmuted video here would simply never start. Which
 * is also why `public/video/narrow/` carries **no audio track at all** — the
 * 1080p original still has its AAC stream, and that stream has never once been
 * audible.
 *
 * **A phone gets a different encode.** 1280x720 at 3.1 Mbps (6.5 MB) rather
 * than 1920x1080 at 8.9 (18.9), for a picture drawn about 390 CSS px wide. See
 * the `narrow` read below for why that choice is made in JS where `PhotoPlate`
 * makes its in markup.
 *
 * Nothing in a frame is focusable by design, and a `<video>` without `controls`
 * is not — the page's scroll owns the position, so there is nothing to operate.
 */
export function VideoPlate({ video, fill = false, className = '', style }: VideoPlateProps) {
  const t = useT()
  const [broken, setBroken] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const { ref, revealed } = useReveal<HTMLDivElement>()

  /*
   * Which encode this device gets, decided ONCE.
   *
   * `PhotoPlate` expresses the same choice declaratively, with a `media` on a
   * `<source>` inside a `<picture>`. That is not available here: `media` is only
   * honoured when the source's parent is a `<picture>`, and browsers ignore it
   * outright inside a `<video>`. So it is read in JS — the same call
   * `SubmarineCanvas` makes for `PHONE_QUERY`, and for the same shape of reason.
   *
   * Read once rather than subscribed to, and that half is load-bearing: changing
   * a `<video>`'s `src` tears down its buffer and starts the download again, so
   * a resize that crossed the breakpoint mid-playback would restart the clip and
   * throw away everything already fetched. A device does not cross 30rem in
   * practice; a desktop window being dragged narrow is not worth that.
   *
   * The lazy initialiser keeps it to one `matchMedia` call for the life of the
   * component rather than one per render.
   */
  const [narrow] = useState(() => window.matchMedia(NARROW_MEDIA_QUERY).matches)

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
          src={narrow ? eventsVideoNarrowUrl(video) : eventsVideoUrl(video)}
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
