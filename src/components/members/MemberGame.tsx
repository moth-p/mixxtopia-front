import { Icon } from '@iconify/react/offline'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  CATCHER_W,
  CATCH_LINE,
  ITEM_SIZE,
  catchY,
  TARGET_SCORE,
  createWorld,
  stepWorld,
  type Input,
  type Outcome,
  type ScoreEvent,
  type World,
} from '@/game/catch'
import { readPalette, type Palette, type PaletteKey } from '@/game/palette'
import { ITEM_COLOUR, drawIcon, loadIcons } from '@/game/icons'
import { GAME_ICONS } from '@/data/game-icons'
import { gameCharacterUrl } from '@/data/members'
import { UI, UI_FIXED, fill } from '@/data/ui'
import { prefersReducedMotion } from '@/hooks/viewport'
import { useT } from '@/i18n/resolve'
import type { ItemKind, Member } from '@/types'

/*
 * p5 is the site's FOURTH runtime dependency and the third to be loaded this
 * way — `three` and `gsap` are the other two, and the rule they follow is the
 * one that matters: dynamically imported, so it lands in its own Vite chunk and
 * nobody who never presses PLAY A GAME downloads a megabyte of it.
 *
 * A module-scope promise rather than an import inside the effect, so opening the
 * game a second time reuses the first fetch — the singleton `ScrambleText`'s
 * `loadGsap()` already is, and for the same reason.
 *
 * `.then((m) => m.default)` because p5 ships `export default p5`; the namespace
 * object is not constructible.
 */
let p5Promise: Promise<typeof import('p5').default> | null = null
function loadP5() {
  p5Promise ??= import('p5').then((module) => module.default)
  return p5Promise
}

/**
 * The sprites are 480x480 and every one of them carries a "Made with MakeBead"
 * watermark in the bottom-right corner, so the blit takes the source sub-rect
 * `(0, 0, 480, 475)` to leave it behind.
 *
 * These two must always be the pixel dimensions of the files ON DISK — the crop
 * is expressed in source pixels, so a sprite resized without them is a sprite
 * blitted from the wrong rectangle.
 *
 * **They were 1920 / 1900, and the art was 1920x1920.** A 1920-square RGBA
 * bitmap costs 14.1 MB decoded to draw a catcher about 100 CSS px wide
 * (`CATCHER_W` is 0.2 of the stage), and six of those plus the rest of the
 * site's images were enough decoded memory to get the tab killed and silently
 * reloaded by iOS Safari. The files came down by exactly 4, which is what keeps
 * this honest: the art is ~40px blocks, so at quarter scale every block is
 * exactly 10px and every block boundary still lands on a pixel boundary. Any
 * other factor smears the edges of pixel art.
 *
 * The watermark was measured, not estimated, and was identical across all six
 * files: black text spanning x 1796-1915, y 1907-1915, against a tallest
 * character reaching y=1818. At quarter scale that is x 449-479, y 477-479 —
 * still inside the five rows this crop drops, and still 20 rows clear of the
 * art. Verified after the resize by unfiltering the PNGs: alpha is 0 at every
 * corner, the character reaches full opacity inside rows 0-474, and the only
 * ink in rows 475-479 is the watermark's.
 *
 * Re-measure both numbers if the art is ever redrawn or resized again — the
 * failure mode is a smear of grey pixels riding on the character's shoulder,
 * which at this size reads as a rendering artefact rather than as text.
 */
const SPRITE_W = 480
const SPRITE_CROP_H = 475

/**
 * Device pixel ratio ceiling for the stage's backing store.
 *
 * The same decision `SubmarineCanvas`'s MAX_PIXEL_RATIO_PHONE makes, and it has
 * to be made twice because this is the site's OTHER renderer: p5 defaults to
 * `displayDensity()`, i.e. `window.devicePixelRatio` with no cap at all, and a
 * canvas costs `w * h * density^2 * 4` bytes of backing store. DPR 3 is
 * ordinary on a phone, so the stage was allocating NINE times its CSS area —
 * ~8.7 MB at 390x844, against ~2.2 MB here.
 *
 * That is charged on top of a live WebGL context, the page's resident images
 * and whatever the video decoder is still holding, at the exact moment a reader
 * is deep enough into the page to have opened a member. iOS Safari kills the
 * whole tab when it runs short — see **The decoded-image budget** in CLAUDE.md
 * — so the second renderer gives back what the first one already does.
 *
 * Not shared with that constant, deliberately: this one is about a 2D canvas's
 * backing store on any device, and that one is about GPU memory below a phone
 * breakpoint. They agree on a number today and are not one decision.
 *
 * Applied AFTER `createCanvas`, not before: p5's setter re-resizes the current
 * canvas, so it needs one to exist.
 */
const MAX_PIXEL_RATIO = 1.5

/** Milliseconds per countdown beat: 3, 2, 1, GO. */
const COUNT_STEP_MS = 800

/**
 * The reduced-motion countdown, the same shape `BOOT_STEP_MS` /
 * `REDUCED_STEP_MS` take in the boot gate: shortened, not skipped. A countdown
 * is the one part of this that is pure anticipation, and anticipation is what
 * the preference is asking to be spared.
 */
const REDUCED_COUNT_MS = 200

/**
 * How much the whole simulation is slowed for a reader who asked for less
 * motion.
 *
 * A time scale rather than a second set of constants, so `game/catch.ts` stays
 * one game with one set of rules — the fall, the spawn clock and the catcher all
 * slow together, which keeps the run winnable at exactly the same difficulty
 * rather than making it a different, easier game.
 *
 * The game is NOT switched off for the preference. Doing that would serve those
 * readers a modal with a dead button, which is the mistake the reel's
 * static-fallback note records: switching a whole feature off for a preference
 * silently gives those users a different page.
 */
const REDUCED_TIME_SCALE = 0.6

/** Guards against a tab returning from the background with a huge `deltaTime`. */
const MAX_FRAME_MS = 50

/**
 * How long PLAY AGAIN and BACK stay unpressable after a run ends.
 *
 * They arrive in exactly the seat the arrows and PAUSE just vacated, so a thumb
 * already travelling toward PAUSE when the last item lands would otherwise come
 * down on PLAY AGAIN and restart the game the player was still reading the
 * result of.
 *
 * **It is a TIMER, not a transition, and that is the load-bearing part.** The
 * global `prefers-reduced-motion` rule cuts every `transition-duration` to
 * 0.01ms, so a protection window built out of a CSS fade would evaporate for
 * exactly the readers most likely to want it. The fade is decoration on top and
 * may collapse to nothing; this cannot. Same reason the countdown is a
 * `setTimeout` — a global stylesheet rule cannot reach a JS clock.
 */
const RESULT_ARM_MS = 700

/* ---- the win screen's fireworks ---------------------------------------- */

/** Particles per burst. Enough to read as a shell, few enough to stay cheap. */
const BURST_SIZE = 40

/** Seconds between bursts. */
const BURST_EVERY_S = 0.7

/** How long one particle lives, in seconds. */
const SPARK_LIFE_S = 1.4

/** Field heights per second squared. Positive is down — the canvas convention. */
const SPARK_GRAVITY = 0.55

/** Per-second velocity retained. Below 1 so the shell opens fast and then hangs. */
const SPARK_DRAG = 0.42

/**
 * The stops a burst is drawn from. Slots, not values — resolved from the palette.
 *
 * Five, not six: `orange` went when the last item using it moved to blue and the
 * token was deleted. Every name here must be declared in `styles/tokens/game.css`
 * — `npm run lint:palette` proves it, and it caught exactly this deletion, which
 * would otherwise have painted a sixth of the bursts `transparent` with nothing
 * to show for it but a win screen that stuttered.
 */
const SPARK_COLOURS: PaletteKey[] = ['yellow', 'pink', 'blue-pale', 'green', 'white']

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  /** Seconds remaining. Drives the fade as well as the removal. */
  life: number
  colour: string
}

/**
 * The win screen's fireworks.
 *
 * A class rather than a pure module, and it is the one piece of the game that is
 * deliberately NOT pure — unlike `game/catch.ts`, which is a pure function of
 * scroll-free inputs and is unit-tested for exactly that. The difference is that
 * nothing scrubs a firework: it plays forward on a real clock over a board that
 * has stopped, so there is no backward pass for purity to protect and no reason
 * to thread a seeded generator through it.
 *
 * It lives here rather than in `src/game/` for the same reason: `game/` is the
 * DOM-free half, and this exists only to be drawn.
 *
 * Positions are in the same NORMALISED units the world uses, so a resize moves
 * the fireworks with everything else.
 */
class Fireworks {
  private sparks: Spark[] = []
  private next = 0

  constructor(private readonly palette: Palette) {}

  private burst() {
    // Upper half only: a shell that goes off level with the score reads as an
    // explosion on the board rather than as a celebration above it.
    const x = 0.15 + Math.random() * 0.7
    const y = 0.15 + Math.random() * 0.35
    const colour = this.palette[SPARK_COLOURS[Math.floor(Math.random() * SPARK_COLOURS.length)]]

    for (let i = 0; i < BURST_SIZE; i += 1) {
      // An even angular sweep with a jittered radius, not a random angle: random
      // angles clump, and a shell with a bald patch reads as a bug rather than
      // as chance.
      const angle = (i / BURST_SIZE) * Math.PI * 2
      const speed = 0.25 + Math.random() * 0.35
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: SPARK_LIFE_S * (0.6 + Math.random() * 0.4),
        colour,
      })
    }
  }

  step(p: Painter, dt: number, w: number, h: number) {
    this.next -= dt
    if (this.next <= 0) {
      this.burst()
      this.next += BURST_EVERY_S
    }

    p.noStroke()
    const alive: Spark[] = []

    for (const spark of this.sparks) {
      const life = spark.life - dt
      if (life <= 0) continue

      // Exponential drag, framed as "what fraction of the velocity survives one
      // second" — so it takes the same time at 120Hz as at 60Hz. The reel's
      // damping is written the same way and for the same reason.
      const decay = Math.pow(SPARK_DRAG, dt)
      const vx = spark.vx * decay
      const vy = spark.vy * decay + SPARK_GRAVITY * dt

      const next: Spark = { ...spark, life, vx, vy, x: spark.x + vx * dt, y: spark.y + vy * dt }
      alive.push(next)

      // The fade is the remaining life, so a spark is brightest when the shell
      // opens and gone by the time it has fallen.
      p.fill(next.colour)
      const size = Math.max(1, w * 0.006)
      p.rect(next.x * w - size / 2, next.y * h - size / 2, size, size)
    }

    this.sparks = alive
  }
}

/** The drawing surface `Fireworks` needs, and nothing more. */
interface Painter {
  fill(colour: string): void
  noStroke(): void
  rect(x: number, y: number, w: number, h: number): void
}

/**
 * One legend chip: the item as it will fall, at DOM size.
 *
 * A plain `<Icon>` and no canvas at all. It used to be a `<canvas>` drawing the
 * item through a shared `Painter` interface, back when the items were hand-drawn
 * rectangles and the sprite table needed two renderers; with Iconify glyphs the
 * DOM renders one natively and the whole adapter went with it.
 *
 * The chip is handed the item's palette SLOT as `--chip-ink`; `.game-chip`
 * turns that into a `color` and the body's `currentColor` picks it up. So the
 * chip needs no `getComputedStyle`, follows the token live, and spells no
 * colour — where the canvas half has to be handed a resolved value. Two routes
 * to one token, and only one of them was ever forced.
 *
 * The `color` declaration itself lives in `features/members.css`, not here: the
 * `style` prop stamps a custom property and never a CSS property.
 */
function ItemChip({ kind }: { kind: ItemKind }) {
  return (
    <Icon
      icon={GAME_ICONS[kind]}
      aria-hidden="true"
      className="game-chip"
      style={{ '--chip-ink': `var(--game-${ITEM_COLOUR[kind]})` } as CSSProperties}
    />
  )
}

/** The CATCH / AVOID rows shown while the countdown runs. */
function Legend({ good, bad }: { good: ItemKind[]; bad: ItemKind[] }) {
  return (
    <div className="flex flex-col gap-2">
      {[
        { label: UI_FIXED.gameCatch, kinds: good },
        { label: UI_FIXED.gameAvoid, kinds: bad },
      ].map((row) => (
        <div key={row.label} className="flex items-center justify-center gap-2">
          {/*
            Deliberately NOT a `GridLabel`, and it is the collision rule rather
            than taste. `GridLabel` hardcodes `text-ink-label`, which follows the
            theme — and this label sits on the stage's fixed DARK ground, which
            cannot (see `styles/tokens/game.css`). Passing an override through
            `className` would put two `text-*` colour utilities on one element,
            resolved by CSS source order and not by prop order: the same coin
            toss `Dot` and `PhotoPlate` both lost. The caption's own size,
            tracking and case are carried over unchanged, so it still reads as
            one of the site's HUD labels.
          */}
          <span className="w-14 text-right font-body text-[10px] tracking-[0.15em] text-(--game-ink-dim) uppercase">
            {row.label}
          </span>
          {row.kinds.map((kind) => (
            <ItemChip key={kind} kind={kind} />
          ))}
        </div>
      ))}
    </div>
  )
}

interface MemberGameProps {
  member: Member
  /** Return to the profile. The modal owns that phase; this only asks. */
  onBack: () => void
}

/**
 * The member modal's catch-game.
 *
 * Items fall, the member's own pixel character runs along the bottom, and the
 * reader catches the good ones and dodges the bad ones. `game/catch.ts` owns the
 * rules and is pure; `game/icons.ts` owns the glyphs and their colours; this file owns the p5
 * instance, the stage's measurements, the controls and the three phases.
 *
 * ── The stage is measured, never chosen ────────────────────────────────────
 * A `ResizeObserver`, because CSS has no unit for an element's own height — the
 * wall `--slide-h` and `--footer-h` both hit. The panel is capped at
 * `--modal-h`, which is `svh` on a phone and `vh` from `sm:` up, so the stage
 * resolves to a different box on every device. The world is in NORMALISED units
 * for exactly that reason: a resize changes what the game looks like and nothing
 * about how it plays, so the observer needs no other handling than
 * `resizeCanvas`.
 *
 * ── Everything textual is DOM, not p5 ──────────────────────────────────────
 * The score, the countdown, the legend and the result are React. Only the stage,
 * the falling items and the character are drawn. That keeps the site's fonts,
 * its three languages and the modal's focus trap working on real elements
 * instead of on glyphs painted into a bitmap, and it is why the control buttons
 * are reachable by Tab at all.
 */
export function MemberGame({ member, onBack }: MemberGameProps) {
  const t = useT()

  /*
   * `paused` is a PHASE, not a boolean beside one. The draw loop already gates
   * every step on `phase === 'playing'`, so a fourth phase freezes the world for
   * free and with no new branch, where a flag would need a second test at each
   * of those gates. It also publishes itself: `data-game-phase="paused"` is
   * assertable, the way every other state on this site is.
   */
  const [phase, setPhase] = useState<'countdown' | 'playing' | 'paused' | 'over'>('countdown')
  const [count, setCount] = useState(3)
  const [score, setScore] = useState(0)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  /*
   * Bumped by PLAY AGAIN. It is a dependency of the sketch effect, so a replay
   * tears the p5 instance down and stands a fresh one up rather than reaching
   * into a running sketch to reset it — the same reason `MembersSection`
   * remounts this whole component per member instead of resetting it.
   */
  const [run, setRun] = useState(0)
  /** False for `RESULT_ARM_MS` after the run ends — see that constant. */
  const [resultArmed, setResultArmed] = useState(false)

  /*
   * The `+1` / `-1` markers currently in flight.
   *
   * `useMemberPops`' shape, one component over: a small array that the renderer
   * appends to and each element retires itself from on `animationend`, so the
   * lifetime lives in CSS (`--float-life`) and nothing here has to time it.
   *
   * Keyed by a counter rather than by the event's item id — an id is unique
   * within a run, but PLAY AGAIN starts the ids over while a floater from the
   * last run may still be fading, and two React children with one key is a
   * silent render bug.
   */
  const [floaters, setFloaters] = useState<Array<ScoreEvent & { key: number }>>([])
  const floaterKey = useRef(0)

  const stageRef = useRef<HTMLDivElement | null>(null)
  /** -1, 0 or 1. Written by the buttons and the arrow keys, read by the loop. */
  const inputRef = useRef<Input>(0)
  /** The sketch reads these every frame; state would be stale inside its closure. */
  const phaseRef = useRef(phase)
  phaseRef.current = phase
  const outcomeRef = useRef<Outcome | null>(null)

  /*
   * The sketch reports out through refs rather than through the state setters
   * directly, so its closure cannot go stale across a re-render — and so the
   * effect below does not have to list them and tear the instance down every
   * time the score moves.
   */
  const onScoreRef = useRef((next: number) => setScore(next))
  onScoreRef.current = (next: number) => setScore(next)
  const onEventsRef = useRef<(events: ScoreEvent[]) => void>(() => {})
  onEventsRef.current = (events: ScoreEvent[]) => {
    if (events.length === 0) return
    setFloaters((current) => [
      ...current,
      ...events.map((event) => {
        floaterKey.current += 1
        return { ...event, key: floaterKey.current }
      }),
    ])
  }

  const retireFloater = useCallback((key: number) => {
    setFloaters((current) => current.filter((item) => item.key !== key))
  }, [])

  const onOutcomeRef = useRef<(result: Outcome) => void>(() => {})
  onOutcomeRef.current = (result: Outcome) => {
    outcomeRef.current = result
    setOutcome(result)
    setPhase('over')
  }

  /* ---- the result controls' arming window ------------------------------ */
  useEffect(() => {
    if (phase !== 'over') {
      setResultArmed(false)
      return
    }
    const timer = window.setTimeout(() => setResultArmed(true), RESULT_ARM_MS)
    return () => window.clearTimeout(timer)
  }, [phase])

  /* ---- the countdown, on a real clock ---------------------------------- */
  useEffect(() => {
    if (phase !== 'countdown') return

    const step = prefersReducedMotion() ? REDUCED_COUNT_MS : COUNT_STEP_MS
    const timer = window.setTimeout(() => {
      // 3, 2, 1, then GO! (count 0) holds one more beat before the run starts.
      if (count > 0) setCount(count - 1)
      else setPhase('playing')
    }, step)

    return () => window.clearTimeout(timer)
  }, [phase, count])

  /* ---- keyboard ---------------------------------------------------------- */
  useEffect(() => {
    /*
     * Bound on `document`, like the modal's own Escape/Tab handler, so the keys
     * work wherever focus has wandered inside the panel.
     *
     * It claims ONLY the two arrows and leaves Tab and Escape to `MemberModal`'s
     * trap, which is still the thing keeping the dialog honest. `preventDefault`
     * is load-bearing rather than tidy: an arrow key with focus on the panel
     * scrolls the nearest scrollable ancestor, and holding right to chase an
     * item would otherwise drag the page under the dialog.
     */
    function direction(key: string): Input | null {
      if (key === 'ArrowLeft') return -1
      if (key === 'ArrowRight') return 1
      return null
    }

    function onKeyDown(event: KeyboardEvent) {
      const dir = direction(event.key)
      if (dir === null) return
      event.preventDefault()
      inputRef.current = dir
    }

    function onKeyUp(event: KeyboardEvent) {
      const dir = direction(event.key)
      if (dir === null) return
      event.preventDefault()
      // Only clear if this key is the one still being held: releasing left while
      // right is down should leave the catcher moving right, not stop it dead.
      if (inputRef.current === dir) inputRef.current = 0
    }

    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('keyup', onKeyUp)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('keyup', onKeyUp)
    }
  }, [])

  /* ---- the sketch -------------------------------------------------------- */
  useEffect(() => {
    const host = stageRef.current
    if (!host) return

    let cancelled = false
    let instance: import('p5').default | null = null
    let observer: ResizeObserver | null = null

    loadP5()
      .then((P5) => {
        /*
         * `main.tsx` renders under `React.StrictMode`, so this effect runs twice
         * in development and the import resolves after the first cleanup. Without
         * the guard the second sketch would be stood up on a host the first one
         * has already been removed from, and two loops would draw over each
         * other at half the frame budget each.
         */
        if (cancelled || !host.isConnected) return

        // The sketch's own read. The legend chips need none of this — they are
        // `<Icon>` elements resolving `var(--game-*)` in the DOM — so this is the
        // only consumer, and it exists because a canvas cannot take a custom
        // property. Read once per run rather than per frame: none of these
        // tokens has a dark twin, so a theme switch cannot invalidate it.
        const colours = readPalette()
        let world: World = createWorld()
        let sprite: import('p5').default.Image | null = null
        let icons = new Map<ItemKind, HTMLImageElement>()
        let lastScore = world.score
        const sparks = new Fireworks(colours)

        instance = new P5((p) => {
          p.setup = async () => {
            const box = host.getBoundingClientRect()
            p.createCanvas(Math.max(1, box.width), Math.max(1, box.height))
            p.pixelDensity(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO))

            /*
             * Every glyph this member can drop, rasterised before the first
             * frame. Awaited here rather than lazily in `draw`, so the loop can
             * never be asked to paint an item whose bitmap has not arrived —
             * which would show as items popping in a beat after they started
             * falling.
             */
            icons = await loadIcons([...member.game.good, ...member.game.bad], colours)


            try {
              sprite = await p.loadImage(gameCharacterUrl(member))
            } catch {
              /*
               * A missing or corrupt sprite leaves the catcher drawn as a plain
               * block below, which is `PhotoPlate`'s NO SIGNAL call one section
               * over: the game stays playable and the absence is visible, rather
               * than the run failing to start for a file that did not download.
               */
              sprite = null
            }
          }

          p.draw = () => {
            const w = p.width
            const h = p.height

            /* ---- the stage ---- */
            p.background(colours.stage)
            p.noStroke()

            p.fill(colours['stage-grid'])
            const step = w / 8
            for (let x = step; x < w; x += step) p.rect(Math.floor(x), 0, 1, h)
            for (let y = step; y < h; y += step) p.rect(0, Math.floor(y), w, 1)

            const ground = h * (1 - CATCH_LINE)
            p.fill(colours.floor)
            p.rect(0, Math.floor(ground), w, 1)

            /* ---- the run ---- */
            if (phaseRef.current === 'playing') {
              const dt =
                (Math.min(p.deltaTime, MAX_FRAME_MS) / 1000) *
                (prefersReducedMotion() ? REDUCED_TIME_SCALE : 1)
              /*
               * `next !== world` is what tells a real step from a frozen one.
               * `stepWorld` returns the SAME object once the outcome has latched,
               * and `events` is per-step — so without this the last frame's
               * events would be drained again on every frame between the latch
               * and React committing the `over` phase, raining duplicate
               * floaters.
               */
              const next = stepWorld(world, dt, inputRef.current, member.game, Math.random, w / h)
              if (next !== world) onEventsRef.current(next.events)
              world = next

              if (world.score !== lastScore) {
                lastScore = world.score
                onScoreRef.current(world.score)
              }
              if (world.outcome !== null) onOutcomeRef.current(world.outcome)
            }

            /*
             * ---- the items ----
             *
             * Smoothing ON here and OFF for the character below, and the toggle
             * is the whole reason it is written per frame rather than once in
             * `setup`. The two halves of this stage want opposite things: the
             * items are vector glyphs rasterised large and scaled down, which
             * need antialiasing to keep their curves; the character is pixel art
             * of ~40px blocks, which needs nearest-neighbour or every block edge
             * smears into a two-tone band. Setting either once would make the
             * other wrong.
             *
             * It also has to be re-set each frame regardless: it is a flag on the
             * drawing context, and `resizeCanvas` re-establishes that context —
             * so a value set only in `setup` is silently dropped by the first
             * resize, which the `ResizeObserver` fires immediately on observe.
             */
            p.smooth()
            const itemPx = w * ITEM_SIZE
            for (const item of world.items) {
              drawIcon(
                p.drawingContext as CanvasRenderingContext2D,
                icons,
                item.kind,
                item.x * w - itemPx / 2,
                item.y * h - itemPx / 2,
                itemPx,
              )
            }

            /*
             * The catcher, drawn into EXACTLY its hit box — `CATCHER_W` of the
             * width, `CATCHER_H` of the height, its top on `CATCH_Y`. Sizing the
             * square sprite off the width instead would look tidier and would
             * mean the picture and the rules disagreed on every stage that is
             * not square, which is all of them: an item would visibly pass
             * through the character's head, or be taken out of thin air above
             * it.
             */
            /*
             * The catcher, drawn SQUARE and exactly filling its hit box.
             *
             * Its height comes from `catcherHeight(aspect)` rather than from a
             * constant of its own, so the sprite — which is square — is never
             * scaled unevenly. It used to take a fraction of the WIDTH and a
             * fraction of the HEIGHT, which made the character 14% stretched at
             * 1440x900 and 25% flattened at 375x667, near-square only at
             * 390x844. See `catcherHeight` for the full measurement.
             *
             * One `size` for both axes is what keeps the picture and the rules
             * in agreement: `catchY` puts the catch line on the sprite's top
             * edge, so an item is taken exactly when it reaches the character
             * rather than somewhere near her.
             */
            p.noSmooth()
            const size = w * CATCHER_W
            const cx = world.catcher * w - size / 2
            const cy = catchY(w / h) * h
            if (sprite) {
              // The crop that drops the watermark. See SPRITE_CROP_H above.
              p.image(sprite, cx, cy, size, size, 0, 0, SPRITE_W, SPRITE_CROP_H)
            } else {
              p.fill(colours.white)
              p.rect(cx, cy, size, size)
            }

            /*
             * ---- the veil ----
             *
             * Drawn ON THE CANVAS rather than by the DOM overlay above it, and
             * that is the fireworks' doing. The overlay is `z-10` over the
             * canvas, so a veil living there would sit BETWEEN the frozen board
             * and nothing — the sparks are canvas pixels, so a 78%-opaque DOM
             * scrim would knock them back to under a quarter of their intensity
             * and the celebration would arrive as a grey smudge.
             *
             * With the veil painted here, the order is what it should be: board,
             * veil, fireworks, then the DOM's text on top. `paused` takes the
             * same treatment so the dimming has one implementation rather than
             * two that must be kept the same shade.
             */
            if (phaseRef.current === 'over' || phaseRef.current === 'paused') {
              p.fill(colours.veil)
              p.rect(0, 0, w, h)
            }

            /*
             * ---- the celebration ----
             *
             * Only on a win, and only once the run is over. It plays over the
             * FROZEN board rather than a cleared one — the items and the
             * character are still where they stopped, under the veil — so it
             * reads as going off above the game you just finished.
             *
             * Nothing has to be started for this: p5's loop never stops, so the
             * same `draw` that was stepping the world a moment ago is already
             * running. It just has something else to do now.
             */
            if (phaseRef.current === 'over' && outcomeRef.current === 'win' && !prefersReducedMotion()) {
              sparks.step(p, Math.min(p.deltaTime, MAX_FRAME_MS) / 1000, w, h)
            }
          }
        }, host)

        /*
         * The stage's box, not the window's: the panel is capped in `svh` and
         * `vh` and sits inside a flex column, so its height moves for reasons a
         * resize listener never hears — a webfont landing, a language switch, the
         * URL bar retracting. Same reason `useSlideHeights` and `Footer` both
         * reach for an observer.
         */
        observer = new ResizeObserver(([entry]) => {
          const box = entry.contentRect
          instance?.resizeCanvas(Math.max(1, box.width), Math.max(1, box.height))
        })
        observer.observe(host)
      })
      .catch(() => {
        /* p5 failed to load; the stage stays empty and the modal still closes. */
      })

    return () => {
      cancelled = true
      observer?.disconnect()
      // Stops the draw loop, removes the canvas and unbinds p5's own listeners.
      instance?.remove()
    }
  }, [member, run])

  /* ---- the on-screen controls -------------------------------------------- */
  const hold = useCallback((dir: Input) => {
    inputRef.current = dir
    /*
     * Released on `window`, not on the button. A pointer that goes down on the
     * arrow and comes up somewhere else — dragged off, or lifted after the panel
     * scrolled under it — would otherwise never fire the button's own `pointerup`
     * and the catcher would run into the wall and stay there.
     */
    const release = () => {
      inputRef.current = 0
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
    }
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
  }, [])

  /*
   * Pausing must CLEAR the latched direction. Pause mid-hold and `inputRef` is
   * still set — nothing clears it, because the pointer-up or key-up may never
   * come while the buttons are swapped out from under the finger. On resume the
   * catcher would then set off as though the key had been held through a pause
   * it could not act on, which reads as the game jumping.
   */
  const togglePause = useCallback(() => {
    inputRef.current = 0
    setPhase((current) => {
      // Only ever between these two. Pausing out of `countdown` would strand the
      // count where it stood — its effect is keyed on the phase — and resuming
      // would drop straight into the run without the rest of the numbers.
      if (current === 'playing') return 'paused'
      if (current === 'paused') return 'playing'
      return current
    })
  }, [])

  const replay = useCallback(() => {
    setFloaters([])
    setScore(0)
    setOutcome(null)
    outcomeRef.current = null
    setCount(3)
    setPhase('countdown')
    setRun((n) => n + 1)
  }, [])

  /*
   * Split into a shared CHROME and per-button geometry, rather than one class
   * with the arrows' size in it and the pause button overriding that size.
   *
   * `size-11` and a later `w-auto` are two competing width declarations resolved
   * by CSS SOURCE ORDER, not by the order they appear in the string — the
   * collision `Dot` and `PhotoPlate` both lost, and which this game has already
   * lost once (see the `.game-stage > canvas` note in
   * `styles/features/members.css`). The same goes for `text-base` against
   * `text-xs`. Neither element is given two of anything here, so there is no tie
   * to resolve.
   */
  const controlChrome =
    `flex cursor-pointer touch-none items-center justify-center border border-line
     font-body text-ink transition-colors select-none hover:border-(--member-accent)
     hover:text-ink-brand active:bg-chip aria-disabled:opacity-40`

  const arrowClass = `${controlChrome} size-(--game-control) text-xl`
  const pauseClass = `${controlChrome} h-(--game-control) px-4 text-xs tracking-[0.15em] uppercase`

  const buttonClass =
    `cursor-pointer border border-inverse bg-inverse px-4 py-2 font-body text-xs
     tracking-[0.15em] text-page uppercase transition-transform hover:scale-105 active:scale-95`

  return (
    /*
     * `data-game-phase` and `data-game-score` are what `e2e/member-game.spec.ts`
     * asserts, the way `data-eaten`, `data-gotop` and `data-voyage-depart`
     * already are. This site writes its work into attributes on purpose: a
     * screenshot of a canvas is exactly the thing that suite has learned not to
     * assert against.
     *
     * It takes the panel's remaining height rather than setting its own:
     * `MemberModal` gives the `WireBox` a DEFINITE `h-(--modal-h)` while the game
     * is up — the same token the panel's `max-h` is written in the rest of the
     * time — and this column claims what is left under the header with `flex-1`.
     * The stage then takes what is left under the HUD the same way.
     *
     * That chain is what makes the game fit at every viewport without a single
     * measured number in it. A guessed height, or an aspect ratio on the stage,
     * would overflow the panel on some phone and the `overflow-hidden` on the
     * `WireBox` would quietly clip the controls off the bottom.
     */
    <div
      role="group"
      aria-label={fill(t(UI.gameStage), { name: member.name })}
      data-game-phase={phase}
      data-game-score={score}
      className="flex min-h-0 flex-1 flex-col"
    >
      {/*
        A plain div, and NOT `role="img"` with a label, which was the first
        instinct and is wrong: `role="img"` makes its whole subtree
        presentational, so the countdown, the legend and the WIN / LOSE result —
        all of them real text, deliberately — would stop being readable at the
        moment they matter most. The canvas inside carries the picture; the
        group's label is on the root above.
      */}
      <div ref={stageRef} className="game-stage relative min-h-0 flex-1">
        {/*
          The score, on the play area rather than in a chrome band above it —
          which is where it used to be, spending ~45px of the panel's height on a
          number you want to glance at without leaving the game.

          Inked `--game-ink`, NEVER `text-ink-brand`. The stage paints its own
          fixed dark ground in both themes (the whole reason it exists: the
          sprites are near-white), so anything sitting on it has to be
          fixed-light too. `text-ink-brand` follows the theme and resolves to a
          mid blue in light mode, which on near-black is exactly the dim-on-dark
          bug the dark stage was built to prevent. Same rule the CATCH / AVOID
          labels follow.

          `aria-live` because the score is the only feedback a run gives and it
          changes without anything being focused or clicked; `polite` so it is
          read at the next pause rather than cutting across whatever is being
          said. The `sr-only` caption is what makes that announcement "SCORE 3/6"
          rather than a bare "3/6".
        */}
        <span
          aria-live="polite"
          className="pointer-events-none absolute top-3 right-3 z-10 font-title text-3xl
            leading-none text-(--game-ink)"
        >
          <span className="sr-only">{UI_FIXED.gameScore}: </span>
          {score}/{TARGET_SCORE}
        </span>

        {/*
          `aria-hidden` because the score above already carries `aria-live`: a
          screen reader announcing both would read the change twice, once as a
          number and once as a delta.
        */}
        {floaters.map((floater) => (
          <span
            key={floater.key}
            aria-hidden="true"
            onAnimationEnd={() => retireFloater(floater.key)}
            /*
              The world's normalised units, stamped raw. `score-float` does the
              `* 100%`, so nothing here converts through pixels — and they are
              `--score-*` because `useLayerFloat` already owns `--float-y`.
            */
            style={
              { '--score-x': floater.x, '--score-y': floater.y } as CSSProperties
            }
            className={`score-float ${
              floater.delta > 0 ? 'text-(--game-green)' : 'text-(--game-red)'
            }`}
          >
            {floater.delta > 0 ? `+${floater.delta}` : floater.delta}
          </span>
        ))}

        {phase === 'countdown' && (
          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-5">
            <Legend good={member.game.good} bad={member.game.bad} />
            <span className="font-title text-7xl leading-none text-(--game-ink)">
              {count > 0 ? count : UI_FIXED.gameGo}
            </span>
          </div>
        )}

        {phase === 'paused' && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <span className="font-title text-4xl leading-none text-(--game-ink)">
              {UI_FIXED.gamePaused}
            </span>
          </div>
        )}

        {phase === 'over' && (
          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2">
            {/*
              WIN blinks, LOSE does not, and that asymmetry is deliberate: the
              blink is a celebration, and a flashing LOSE reads as an error
              dialog. `animate-blink` is the token `Dot` and the nav's LIVE
              indicator already share.

              Safe under reduced motion without a guard, and it is worth saying
              why rather than assuming it: `blink`'s 100% stop is `opacity: 1`,
              so the global `animation-duration: 0.01ms` / `iteration-count: 1`
              rule lands it VISIBLE. A keyframe ending at 0 would be stranded
              invisible by the same rule — the trap `<Reveal>` documents from the
              other side.
            */}
            <span
              className={`font-title text-5xl leading-none text-(--game-ink)
                ${outcome === 'win' ? 'animate-blink' : ''}`}
            >
              {outcome === 'win' ? UI_FIXED.gameWin : UI_FIXED.gameLose}
            </span>
            <span className="font-body text-sm tracking-copy text-(--game-ink-dim)">
              {score}/{TARGET_SCORE}
            </span>
          </div>
        )}
      </div>

      {/*
        `min-h-(--game-control)` holds the row's height across the swap, so the
        panel does not jump as one pair of controls leaves and the other arrives.
      */}
      <div
        className="flex min-h-(--game-control) shrink-0 items-center justify-center gap-3
          border-t border-line-muted px-4 py-3"
      >
        {phase === 'over' ? (
          /*
            Rendered immediately but held INERT and transparent until
            `resultArmed`, which flips `RESULT_ARM_MS` after the run ends. That
            constant carries the reasoning; the short version is that these two
            appear exactly where PAUSE just was, and `inert` is what actually
            stops the press — the fade is only how it looks.
          */
          <div
            inert={!resultArmed}
            className={`flex items-center gap-3 transition-opacity duration-(--game-swap-duration)
              ${resultArmed ? 'opacity-100' : 'opacity-0'}`}
          >
            <button type="button" onClick={replay} className={buttonClass}>
              {UI_FIXED.gameAgain}
            </button>
            <button type="button" onClick={onBack} className={buttonClass}>
              {UI_FIXED.gameBack}
            </button>
          </div>
        ) : (
          <>
            {/*
              Hold to move, not tap to step. A tap-per-step control is unplayable
              at any fall speed worth having — the catcher has to be able to
              cross the field while an item is in the air.

              `onPointerDown` rather than `onMouseDown`, so one handler covers a
              finger and a mouse; `touch-none` stops the hold being read as a
              scroll gesture on a phone and dragging the panel out from under the
              thumb. They are real `<button>`s inside the modal's focus trap, so
              a keyboard reader can reach them — though the arrow keys are the
              better route and are bound above.
            */}
            <button
              type="button"
              aria-label={t(UI.moveLeft)}
              onPointerDown={() => hold(-1)}
              /*
                Belt to `[data-game-phase]`'s `-webkit-touch-callout` brace in
                `styles/features/members.css`. These are HELD, not tapped, so
                every real press is a long press — and a long press is what
                raises the context menu on both a phone and a desktop
                right-click. The CSS covers iOS; this covers the rest.
              */
              onContextMenu={(event) => event.preventDefault()}
              className={arrowClass}
            >
              ←
            </button>
            {/*
              PAUSE sits BETWEEN the arrows rather than off to one side. The two
              arrows are a pair and are reached by the thumbs; a control that
              stops the game belongs where neither thumb rests, which on a phone
              is the middle. It is also why it is wider and set in type rather
              than as a third glyph — it must not be mistaken for a third
              direction at speed.
            */}
            <button
              type="button"
              aria-label={t(phase === 'paused' ? UI.resumeGame : UI.pauseGame)}
              onClick={togglePause}
              /*
                `aria-disabled` during the countdown, never `disabled`: this
                button sits inside the modal's focus trap, and a disabled control
                drops focus onto <body> — the failure that trap exists to
                prevent. `togglePause` no-ops on its own.
              */
              aria-disabled={phase === 'countdown'}
              className={pauseClass}
            >
              {phase === 'paused' ? UI_FIXED.gameResume : UI_FIXED.gamePause}
            </button>

            <button
              type="button"
              aria-label={t(UI.moveRight)}
              onPointerDown={() => hold(1)}
              onContextMenu={(event) => event.preventDefault()}
              className={arrowClass}
            >
              →
            </button>
          </>
        )}
      </div>
    </div>
  )
}
