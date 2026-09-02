/*
 * The member modal's catch-game, as pure maths.
 *
 * `flight/path.ts`'s sibling and `events/reel.ts`'s: no DOM in this file, no
 * `document`, no `window`, no p5. That is what makes it the one part of the game
 * that can be unit-tested honestly — a jsdom test of a canvas asserts jsdom's
 * empty context rather than the game.
 *
 * The field is in NORMALISED units: x runs 0..1 across, y runs 0..1 down, and
 * every size is a fraction of the field's width. The stage is measured at
 * runtime by a `ResizeObserver` and resolves differently on every device, so a
 * world in pixels would be a different game on a phone than on a desktop. In
 * these units the game is identical everywhere and the canvas is free to be
 * whatever size it turns out to be.
 *
 * Randomness is passed IN, never taken from `Math.random()`. `stepWorld` is then
 * a pure function of its arguments, which is what lets a spec drive a whole run
 * deterministically and assert where it ended — the same discipline that keeps
 * the flight and the reel scrubbable.
 */

import type { ItemKind, MemberGame } from '@/types'

/** A source of randomness in [0, 1). `Math.random` satisfies it; so does a seeded generator. */
export type Rng = () => number

/* ---- the rules, as named constants ------------------------------------- */

/** Catching every good item six times over wins. The score is shown as `n/6`. */
export const TARGET_SCORE = 6

/** Where a run begins, and also the floor a penalty cannot go below — see `applyScore`. */
export const START_SCORE = 0

/** Catching one of the member's good items. */
export const CATCH_GOOD = 1

/** Catching one of the member's bad items. */
export const CATCH_BAD = -1

/**
 * Letting a good item reach the ground.
 *
 * The same penalty as catching a bad one, deliberately: dropping the thing you
 * wanted and grabbing the thing you did not are the two ways to play badly, and
 * neither is worse than the other.
 */
export const MISS_GOOD = -1

/**
 * Letting a BAD item reach the ground — nothing at all.
 *
 * Not an oversight and not a rounding to zero: dodging a bad item is the correct
 * play, so it must not be punished. If this were negative the only way to
 * survive a bad item would be to catch it, which is the opposite of the game.
 */
export const MISS_BAD = 0

/* ---- pacing ------------------------------------------------------------- */

/** Field heights per second at the start of a run. */
export const FALL_SPEED = 0.42

/** How much is added to that, as a multiple, over `RAMP_SECONDS`. */
export const FALL_RAMP = 0.55

/** How long the ramp above takes to be applied in full. It keeps going after. */
export const RAMP_SECONDS = 30

/** Seconds between spawns. */
export const SPAWN_EVERY_S = 0.85

/** Field widths per second the catcher travels while a direction is held. */
export const CATCHER_SPEED = 0.95

/** The catcher's width, as a fraction of the field's WIDTH. Its hit box is this wide. */
export const CATCHER_W = 0.2

/** An item's size, as a fraction of the field's width. */
export const ITEM_SIZE = 0.11

/** How far up from the bottom the ground line sits, as a fraction of the field. */
export const CATCH_LINE = 0.02

/**
 * How often a spawn is a hazard rather than a prize.
 *
 * Kept well under a half deliberately, and it is a rule rather than a taste
 * call: at `START_SCORE` a single bad item ends the run, so a pool that is
 * mostly hazard is not a game but a coin toss.
 *
 * The FIRST spawn of a run ignores this entirely and is always good — see
 * `pickItem`'s `first`. A run cannot be lost before the player has caught
 * anything, because losing on the opening drop reads as the game cheating rather
 * than as a mistake.
 */
export const BAD_CHANCE = 0.34

/**
 * How tall the catcher is, in y-units, for a stage of a given aspect.
 *
 * `aspect` is `stageWidth / stageHeight`. The catcher's WIDTH is `CATCHER_W` of
 * the stage's width, and the sprite is square, so its height in pixels is that
 * same number — which in y-units is `CATCHER_W * aspect`.
 *
 * **Derived rather than a second constant, and that is a fix rather than a
 * tidy-up.** It used to be `CATCHER_H = 0.18`, a fraction of HEIGHT set beside a
 * width in x-units, so a square sprite was drawn into a box whose proportion
 * followed whatever shape the stage happened to be. Measured across real
 * viewports the character came out **14% stretched** at 1440x900 and **25%
 * flattened** at 375x667 — a 39% swing, landing near-square only at 390x844,
 * which is the one size that would have hidden it. The stage is measured, not
 * chosen, so its aspect was never ours to assume.
 *
 * Clamped at both ends. A degenerate landscape stage would otherwise put the
 * catch line above the middle of the field, and a very tall one would shrink the
 * catcher to a sliver; neither is reachable through the panel's own layout, but
 * neither should be expressible either.
 */
export function catcherHeight(aspect: number): number {
  return Math.min(0.35, Math.max(0.05, CATCHER_W * aspect))
}

/**
 * The y at which a catch is decided: the top of the catcher.
 *
 * ONE threshold rather than a band, and it is exact rather than approximate.
 * Items only ever move down, so "did this item's centre cross the catcher's top
 * edge this frame, and was the catcher under it when it did" answers the
 * question completely — where a band has to worry about an item being tested
 * twice on consecutive frames, or slipping between two tests at speed.
 *
 * It cannot be jumped: `dt` is capped at 50ms by the caller and the fastest the
 * ramp reaches inside a plausible run is a few field-heights per second, against
 * the ~0.2 of field between this line and the ground.
 */
export function catchY(aspect: number): number {
  return 1 - CATCH_LINE - catcherHeight(aspect)
}

/* ---- the world ---------------------------------------------------------- */

/** One thing falling. `x` is its centre, `y` is its centre, both normalised. */
export interface Item {
  /** Stable across frames, so a renderer can key on it. */
  id: number
  kind: ItemKind
  good: boolean
  x: number
  y: number
}

/** Terminal states. `null` while the run is still going. */
export type Outcome = 'win' | 'lose'

/**
 * One thing that moved the score, and where it happened.
 *
 * Reported so the renderer can float a `+1` or `-1` at the spot rather than
 * having to re-derive it — by the time a frame is drawn the item is gone from
 * `items`, so its position is only knowable here.
 *
 * **A delta of 0 is never an event.** A hazard reaching the ground charges
 * nothing, because dodging it is the correct play; floating a `0` over it would
 * suggest a cost that is not being taken.
 */
export interface ScoreEvent {
  /** The resolving item's id, so a renderer can key on it. */
  id: number
  /** `+1` or `-1`, never 0. */
  delta: number
  /** Where it happened, in the same normalised units everything else uses. */
  x: number
  y: number
}

export interface World {
  score: number
  items: Item[]
  /** The catcher's centre, normalised, clamped so the sprite never leaves the field. */
  catcher: number
  /** Seconds elapsed in this run — drives both the fall ramp and the spawn clock. */
  elapsed: number
  /** Seconds until the next spawn. */
  nextSpawn: number
  /** Counter for `Item.id`; never reset within a run. */
  nextId: number
  /**
   * What moved the score on the LAST step only — not accumulated.
   *
   * Transient by design: each `stepWorld` rebuilds it, so a renderer reads it
   * once per frame and never has to clear it. See `stepWorld`'s note on the
   * frozen-world early return for the one case where that needs care.
   */
  events: ScoreEvent[]
  outcome: Outcome | null
}

/** Which way the catcher is being pushed this frame. */
export type Input = -1 | 0 | 1

/** A fresh run. Pure — the caller owns the clock and the randomness. */
export function createWorld(): World {
  return {
    score: START_SCORE,
    items: [],
    catcher: 0.5,
    elapsed: 0,
    nextSpawn: 0,
    nextId: 0,
    events: [],
    outcome: null,
  }
}

/**
 * Apply a delta to the score and say what it means.
 *
 * The floor and the loss are ONE decision, which is why they are not two
 * functions: the brief is that the score runs `0/6`, and taking a penalty at 0
 * loses. So the score never goes negative — it ends. Clamping without the loss
 * would make a player at 0 invulnerable, and allowing -1 would put a number on
 * the HUD that the `n/6` readout has no way to show.
 */
export function applyScore(score: number, delta: number): { score: number; outcome: Outcome | null } {
  const next = score + delta
  if (next < START_SCORE) return { score: START_SCORE, outcome: 'lose' }
  if (next >= TARGET_SCORE) return { score: TARGET_SCORE, outcome: 'win' }
  return { score: next, outcome: null }
}

/**
 * How fast items fall right now.
 *
 * Ramped over the run rather than fixed, so the last point is harder to win than
 * the first. Linear in `elapsed` and unbounded by design: a run that has gone on
 * long enough to matter is one the player is surviving, and the ramp is what
 * ends it either way.
 */
export function fallSpeed(elapsed: number): number {
  return FALL_SPEED * (1 + (FALL_RAMP * elapsed) / RAMP_SECONDS)
}

/**
 * Choose the next item to drop.
 *
 * `first` forces a good one — see `BAD_CHANCE`. Two `rng()` calls in a fixed
 * order whatever the branch, so a seeded sequence lines up the same way every
 * run and a spec can predict it.
 */
export function pickItem(game: MemberGame, rng: Rng, first: boolean): { kind: ItemKind; good: boolean } {
  const roll = rng()
  const pick = rng()
  const good = first || roll >= BAD_CHANCE || game.bad.length === 0
  const pool = good ? game.good : game.bad
  const kind = pool[Math.min(pool.length - 1, Math.floor(pick * pool.length))]
  return { kind, good }
}

/**
 * Advance the world by `dt` seconds.
 *
 * Returns a NEW world; the argument is never mutated. That is not ceremony — it
 * is what lets a spec keep both sides of a step and compare them, and what stops
 * a render loop that drops a frame from corrupting the run it is drawing.
 *
 * A finished world is returned unchanged — the SAME object, not a copy — so the
 * caller does not have to stop calling on the frame it wins. That identity is
 * worth relying on: `events` is per-step, and a caller that drains it can tell a
 * fresh step from a frozen one by `next !== world` rather than by tracking which
 * events it has already seen.
 */
export function stepWorld(
  world: World,
  dt: number,
  input: Input,
  game: MemberGame,
  rng: Rng,
  aspect: number,
): World {
  if (world.outcome !== null) return world

  const elapsed = world.elapsed + dt
  const half = CATCHER_W / 2
  const catcher = Math.min(1 - half, Math.max(half, world.catcher + input * CATCHER_SPEED * dt))

  let score = world.score
  let outcome: Outcome | null = null
  const speed = fallSpeed(world.elapsed)
  const line = catchY(aspect)

  const events: ScoreEvent[] = []
  const items: Item[] = []
  for (let i = 0; i < world.items.length; i += 1) {
    const item = world.items[i]

    /*
     * Once the run is decided, everything still in flight is carried through
     * untouched and the loop stops resolving.
     *
     * Without this, a frame that resolves two items keeps scoring AFTER the
     * latch — so a bad catch at 0 could report `lose` and then a good catch in
     * the same frame could take the score to 1, and the panel would render
     * `LOSE 1/6`. `applyScore` promises that state is unreachable; this is what
     * keeps that promise, because several items are in flight at a 0.85s spawn
     * interval and two crossing on one frame is ordinary rather than a corner.
     */
    if (outcome !== null) {
      items.push(...world.items.slice(i))
      break
    }

    const y = item.y + speed * dt

    /*
     * Caught: the item's centre crossed the catcher's top edge THIS frame, and
     * the catcher was under it when it did.
     *
     * The crossing test is what makes this exact. Asking only "is it inside the
     * band" would test the same item on several consecutive frames — harmless
     * while it is removed on the first, and a live bug the moment anything ever
     * lets one through. Asking only "is it below the line" would catch an item
     * the player ran under after it had already passed.
     */
    const crossed = item.y < line && y >= line
    const overlaps = Math.abs(item.x - catcher) <= half + ITEM_SIZE / 2
    if (crossed && overlaps) {
      const delta = item.good ? CATCH_GOOD : CATCH_BAD
      const result = applyScore(score, delta)
      score = result.score
      outcome = outcome ?? result.outcome
      // At the catch line, where the character actually took it.
      events.push({ id: item.id, delta, x: item.x, y: line })
      continue
    }

    if (y - ITEM_SIZE / 2 > 1) {
      const delta = item.good ? MISS_GOOD : MISS_BAD
      const result = applyScore(score, delta)
      score = result.score
      outcome = outcome ?? result.outcome
      // A hazard reaching the ground costs nothing, and so is not an event.
      if (delta !== 0) events.push({ id: item.id, delta, x: item.x, y: 1 - CATCH_LINE })
      continue
    }

    items.push({ ...item, y })
  }

  let nextSpawn = world.nextSpawn - dt
  let nextId = world.nextId
  if (nextSpawn <= 0 && outcome === null) {
    const { kind, good } = pickItem(game, rng, nextId === 0)
    // Kept a half-item clear of both walls, so nothing spawns half off the field.
    const x = ITEM_SIZE / 2 + rng() * (1 - ITEM_SIZE)
    items.push({ id: nextId, kind, good, x, y: -ITEM_SIZE })
    nextId += 1
    nextSpawn += SPAWN_EVERY_S
  }

  return { score, items, catcher, elapsed, nextSpawn, nextId, events, outcome }
}

/**
 * A small deterministic generator, for specs and for nothing else.
 *
 * mulberry32. Exported from here rather than written in the spec so the spec is
 * testing the game's own sequence, not a second implementation of one.
 */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
