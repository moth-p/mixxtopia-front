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

/**
 * The catcher's height, as a fraction of the field's HEIGHT.
 *
 * A y-fraction and not an x-one, and that distinction is the whole reason this
 * constant exists separately from `CATCHER_W`. The field is normalised
 * independently on each axis — x over the width, y over the height — so a single
 * "size" would mean two different things depending on which axis read it, and a
 * hit box authored in width-units would be the wrong height on every stage that
 * is not square. Which is all of them: the stage is measured, and it is portrait
 * on a phone and closer to square on a desktop.
 *
 * The renderer draws the sprite to fill exactly this box, so the picture and the
 * hit box cannot disagree. It is slightly stretched on a stage far from square,
 * which on a chunky pixel character is invisible — and is much cheaper than a
 * catcher you can see an item pass through.
 */
export const CATCHER_H = 0.18

/** An item's size, as a fraction of the field's width. */
export const ITEM_SIZE = 0.11

/** How far up from the bottom the ground line sits, as a fraction of the field. */
export const CATCH_LINE = 0.02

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
export const CATCH_Y = 1 - CATCH_LINE - CATCHER_H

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
 * A finished world is returned unchanged, so the caller does not have to stop
 * calling on the frame it wins.
 */
export function stepWorld(world: World, dt: number, input: Input, game: MemberGame, rng: Rng): World {
  if (world.outcome !== null) return world

  const elapsed = world.elapsed + dt
  const half = CATCHER_W / 2
  const catcher = Math.min(1 - half, Math.max(half, world.catcher + input * CATCHER_SPEED * dt))

  let score = world.score
  let outcome: Outcome | null = null
  const speed = fallSpeed(world.elapsed)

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
    const crossed = item.y < CATCH_Y && y >= CATCH_Y
    const overlaps = Math.abs(item.x - catcher) <= half + ITEM_SIZE / 2
    if (crossed && overlaps) {
      const result = applyScore(score, item.good ? CATCH_GOOD : CATCH_BAD)
      score = result.score
      outcome = outcome ?? result.outcome
      continue
    }

    if (y - ITEM_SIZE / 2 > 1) {
      const result = applyScore(score, item.good ? MISS_GOOD : MISS_BAD)
      score = result.score
      outcome = outcome ?? result.outcome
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

  return { score, items, catcher, elapsed, nextSpawn, nextId, outcome }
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
