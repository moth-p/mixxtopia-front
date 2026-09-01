import { useCallback, useRef, useState } from 'react'
import { POP_PHOTO_COUNT } from '@/data/members'

/**
 * One photograph currently on screen.
 *
 * `key` is a counter, not `index`: an index pops again once its photo has
 * faded, so reusing it as the React key would let a new pop inherit the DOM
 * node — and the animation state — of the one that just left.
 */
export interface Pop {
  key: number
  /** Which of the member's photographs this is, counting from 0. */
  index: number
  /** Across the dialog, in per cent. */
  x: number
  /** How far above the button it settles, in rem. */
  rise: number
  /** Tilt, in degrees. */
  rot: number
}

/*
 * Where a photo lands. Constants live here rather than in `src/styles/` — the
 * same split `useCarousel.ts` and `flight/path.ts` use: values JS chooses stay
 * in JS, and CSS keeps the ones it owns (the lifetime and the drawn size).
 *
 * The horizontal spread is a percentage so it follows the dialog's width down
 * to a phone, where the panel is a good deal narrower than its max-w-md cap.
 */
const X_MIN = 12
const X_MAX = 88
const RISE_MIN = 9
const RISE_MAX = 20
const ROT_RANGE = 14

const between = (min: number, max: number) => min + Math.random() * (max - min)

/**
 * The pop-out photographs behind the member modal's "Click Me!" button.
 *
 * One click, one photo, chosen at random from the ones NOT currently up — so
 * nothing is ever on screen twice, and with all `POP_PHOTO_COUNT` showing there
 * is nothing left to give until one fades. Each pop retires itself through
 * `retire`, called from the element's `animationend`: the lifetime is a CSS
 * token, and a timer here would restate it and drift.
 */
export function useMemberPops() {
  const [pops, setPops] = useState<Pop[]>([])
  const nextKey = useRef(0)

  const pop = useCallback(() => {
    setPops((current) => {
      const taken = new Set(current.map((item) => item.index))
      const free = Array.from({ length: POP_PHOTO_COUNT }, (_, i) => i).filter(
        (i) => !taken.has(i),
      )
      if (free.length === 0) return current

      return [
        ...current,
        {
          key: (nextKey.current += 1),
          index: free[Math.floor(Math.random() * free.length)],
          x: between(X_MIN, X_MAX),
          rise: between(RISE_MIN, RISE_MAX),
          rot: between(-ROT_RANGE, ROT_RANGE),
        },
      ]
    })
  }, [])

  const retire = useCallback((key: number) => {
    setPops((current) => current.filter((item) => item.key !== key))
  }, [])

  return { pops, pop, retire, full: pops.length >= POP_PHOTO_COUNT }
}
