import { describe, expect, it } from 'vitest'
import {
  BAD_CHANCE,
  CATCHER_W,
  CATCH_LINE,
  catchY,
  catcherHeight,
  ITEM_SIZE,
  MISS_BAD,
  START_SCORE,
  TARGET_SCORE,
  applyScore,
  createWorld,
  fallSpeed,
  pickItem,
  seededRng,
  stepWorld,
  type Item,
  type World,
} from '@/game/catch'
import { MEMBERS } from '@/data/members'
import { GAME_ICONS } from '@/data/game-icons'
import { ITEM_COLOUR } from '@/game/icons'
import type { MemberGame } from '@/types'

/*
 * What these pin is the RULES, not the numbers — the same discipline the flight
 * and reel specs follow. Every constant is imported rather than written inline,
 * so a spec that says `6` cannot go on passing after someone tunes TARGET_SCORE.
 *
 * The one thing that genuinely is a number here is the arithmetic of the score,
 * because that arithmetic IS the brief: `0/6`, win at 6, and a penalty at 0 ends
 * the run rather than going negative.
 */

const GAME: MemberGame = { character: 'x.webp', good: ['star', 'cake'], bad: ['bomb'] }

/*
 * A SQUARE stage. The catcher's height is now derived from the stage's aspect,
 * so every call has to name one — and 1 keeps the arithmetic below readable
 * while `describe('the catcher's proportion')` covers the aspects that are not.
 */
const SQUARE = 1

/** Drop one item straight onto the catcher, or straight past it. */
function worldWith(item: Partial<Item> & Pick<Item, 'good' | 'x' | 'y'>): World {
  return {
    ...createWorld(),
    // Far in the future, so a spawn cannot join the frame under test.
    nextSpawn: 999,
    nextId: 1,
    items: [{ id: 0, kind: 'star', ...item }],
  }
}

describe('applyScore', () => {
  it('starts at 0 and counts up to the target', () => {
    expect(createWorld().score).toBe(START_SCORE)
    expect(applyScore(0, 1)).toEqual({ score: 1, outcome: null })
    expect(applyScore(TARGET_SCORE - 1, 1)).toEqual({ score: TARGET_SCORE, outcome: 'win' })
  })

  it('LOSES on a penalty at zero rather than going negative', () => {
    // The whole shape of the brief: the score is shown as `n/6`, so there is no
    // way to render a negative one — a penalty at the floor ends the run.
    expect(applyScore(START_SCORE, -1)).toEqual({ score: START_SCORE, outcome: 'lose' })
  })

  it('does not lose on a penalty above zero', () => {
    expect(applyScore(1, -1)).toEqual({ score: 0, outcome: null })
  })

  it('never reports a score outside 0..TARGET', () => {
    for (let score = START_SCORE; score <= TARGET_SCORE; score += 1) {
      for (const delta of [-1, 1]) {
        const result = applyScore(score, delta)
        expect(result.score).toBeGreaterThanOrEqual(START_SCORE)
        expect(result.score).toBeLessThanOrEqual(TARGET_SCORE)
      }
    }
  })
})

describe('stepWorld scoring', () => {
  /*
   * A catch is decided on the frame an item CROSSES `CATCH_Y`, so a test has to
   * step across that line rather than start on it. `justAbove` plus one frame of
   * `fall` puts the item over the edge exactly once, which is the real thing the
   * loop does. Both are derived from the constants, so a retune moves them too.
   */
  const justAbove = catchY(SQUARE) - 0.01
  const fall = 0.2
  const belowGround = 1 + ITEM_SIZE

  it('catching a good item scores', () => {
    const next = stepWorld(worldWith({ good: true, x: 0.5, y: justAbove }), fall, 0, GAME, Math.random, SQUARE)
    expect(next.score).toBe(1)
    expect(next.items).toHaveLength(0)
  })

  it('catching a bad item costs, and at zero it loses', () => {
    const next = stepWorld(worldWith({ good: false, x: 0.5, y: justAbove }), fall, 0, GAME, Math.random, SQUARE)
    expect(next.outcome).toBe('lose')
    expect(next.score).toBe(START_SCORE)
  })

  it('a good item reaching the ground costs', () => {
    const world = { ...worldWith({ good: true, x: 0.1, y: belowGround }), score: 2 }
    expect(stepWorld(world, 0.001, 0, GAME, Math.random, SQUARE).score).toBe(1)
  })

  it('a BAD item reaching the ground costs nothing — dodging is the correct play', () => {
    // The one rule that is easy to "tidy" into symmetry with the line above and
    // must not be: if this were negative, the only way to survive a bad item
    // would be to catch it, which inverts the game.
    expect(MISS_BAD).toBe(0)
    const world = { ...worldWith({ good: false, x: 0.1, y: belowGround }), score: 2 }
    const next = stepWorld(world, 0.001, 0, GAME, Math.random, SQUARE)
    expect(next.score).toBe(2)
    expect(next.outcome).toBeNull()
  })

  it('misses an item the catcher is not under', () => {
    // Crosses the same line on the opposite side of the field.
    const next = stepWorld(worldWith({ good: true, x: 0.05, y: justAbove }), fall, 0, GAME, Math.random, SQUARE)
    expect(next.score).toBe(START_SCORE)
    expect(next.items).toHaveLength(1)
  })

  it('does NOT catch an item the player ran under after it had passed', () => {
    // The bug a "below the line" test would have: the item is already past the
    // catcher's top edge at the start of the frame, so it can only be missed.
    const past = { ...worldWith({ good: true, x: 0.5, y: catchY(SQUARE) + 0.01 }), score: 1 }
    const next = stepWorld(past, 0.001, 0, GAME, Math.random, SQUARE)
    expect(next.score).toBe(1)
    expect(next.items).toHaveLength(1)
  })

  it('stops scoring the moment the run is decided, mid-frame', () => {
    /*
     * The regression this exists for: two items resolving on ONE frame. A bad
     * catch at 0 latches `lose`, and before this was fixed the loop carried on
     * and let a good catch in the same frame take the score to 1 — so the panel
     * rendered `LOSE 1/6`, a state `applyScore`'s docblock calls unreachable.
     *
     * Ordinary rather than a corner case: spawns are SPAWN_EVERY_S apart and
     * several items are in flight, so two crossing together is routine.
     */
    const world: World = {
      ...createWorld(),
      nextSpawn: 999,
      nextId: 2,
      items: [
        { id: 0, kind: 'bomb', good: false, x: 0.5, y: justAbove },
        { id: 1, kind: 'star', good: true, x: 0.5, y: justAbove },
      ],
    }

    const next = stepWorld(world, fall, 0, GAME, Math.random, SQUARE)
    expect(next.outcome).toBe('lose')
    expect(next.score).toBe(START_SCORE)
  })

  it('a decided run never reports a score its outcome contradicts', () => {
    // The general form, swept over both orderings and both outcomes.
    for (const order of [0, 1]) {
      const pair = [
        { id: 0, kind: 'bomb' as const, good: false, x: 0.5, y: justAbove },
        { id: 1, kind: 'star' as const, good: true, x: 0.5, y: justAbove },
      ]
      const world: World = {
        ...createWorld(),
        nextSpawn: 999,
        nextId: 2,
        items: order ? [...pair].reverse() : pair,
      }
      const next = stepWorld(world, fall, 0, GAME, Math.random, SQUARE)
      if (next.outcome === 'lose') expect(next.score).toBe(START_SCORE)
      if (next.outcome === 'win') expect(next.score).toBe(TARGET_SCORE)
    }
  })

  it('a finished world is returned untouched', () => {
    const done: World = { ...createWorld(), outcome: 'win', score: TARGET_SCORE }
    expect(stepWorld(done, 1, 1, GAME, Math.random, SQUARE)).toBe(done)
  })
})

describe('score events', () => {
  const justAbove = catchY(SQUARE) - 0.01
  const fall = 0.2
  const belowGround = 1 + ITEM_SIZE

  it('reports a catch at the catch line, with the item x', () => {
    const next = stepWorld(worldWith({ good: true, x: 0.42, y: justAbove }), fall, 0, GAME, Math.random, SQUARE)
    expect(next.events).toHaveLength(1)
    expect(next.events[0]).toMatchObject({ id: 0, delta: 1, x: 0.42 })
    expect(next.events[0].y).toBeCloseTo(catchY(SQUARE), 5)
  })

  it('reports a bad catch as -1', () => {
    const next = stepWorld(worldWith({ good: false, x: 0.5, y: justAbove }), fall, 0, GAME, Math.random, SQUARE)
    expect(next.events).toHaveLength(1)
    expect(next.events[0].delta).toBe(-1)
  })

  it('reports a dropped GOOD item at the floor', () => {
    const world = { ...worldWith({ good: true, x: 0.2, y: belowGround }), score: 2 }
    const next = stepWorld(world, 0.001, 0, GAME, Math.random, SQUARE)
    expect(next.events).toHaveLength(1)
    expect(next.events[0]).toMatchObject({ delta: -1, x: 0.2 })
    expect(next.events[0].y).toBeCloseTo(1 - CATCH_LINE, 5)
  })

  it('reports NOTHING for a dodged hazard', () => {
    /*
     * The rule the floaters have to respect: a bomb reaching the ground charges
     * nothing, because dodging it is the correct play. A `0` floating up would
     * suggest a cost that is not being taken.
     */
    const world = { ...worldWith({ good: false, x: 0.2, y: belowGround }), score: 2 }
    const next = stepWorld(world, 0.001, 0, GAME, Math.random, SQUARE)
    expect(next.events).toEqual([])
    expect(next.score).toBe(2)
  })

  it('never reports a zero delta, over a long seeded run', () => {
    const rng = seededRng(5)
    let world = createWorld()
    for (let frame = 0; frame < 2000; frame += 1) {
      world = stepWorld({ ...world, outcome: null, score: 3 }, 1 / 60, 0, GAME, rng, SQUARE)
      for (const event of world.events) expect(event.delta).not.toBe(0)
    }
  })

  it('is per-step, not accumulated', () => {
    // A renderer drains it once per frame and never clears it, so a step that
    // resolves nothing must hand back an empty list rather than the last one.
    const world = worldWith({ good: true, x: 0.5, y: 0.1 })
    const next = stepWorld(world, 1 / 60, 0, GAME, Math.random, SQUARE)
    expect(next.events).toEqual([])
  })

  it('returns the SAME object once finished, so events cannot be drained twice', () => {
    /*
     * `MemberGame` tells a real step from a frozen one by `next !== world`.
     * Between the outcome latching and React committing the `over` phase the
     * loop keeps calling, and without this identity those events would rain
     * duplicate floaters every frame.
     */
    const done: World = { ...createWorld(), outcome: 'lose', events: [{ id: 0, delta: -1, x: 0.5, y: 0.9 }] }
    expect(stepWorld(done, 1 / 60, 0, GAME, Math.random, SQUARE)).toBe(done)
  })
})

describe('stepWorld purity', () => {
  it('does not mutate the world it is given', () => {
    const world = worldWith({ good: true, x: 0.5, y: 0.2 })
    const before = JSON.stringify(world)
    stepWorld(world, 0.5, 1, GAME, seededRng(1), SQUARE)
    expect(JSON.stringify(world)).toBe(before)
  })

  it('is a pure function of its arguments — same seed, same run', () => {
    // The tripwire for the day someone reaches for Math.random() inside the
    // module, or starts accumulating in a module-scope variable. It is the same
    // guarantee flight/path.ts and events/reel.ts are held to.
    function play(seed: number) {
      let world = createWorld()
      const rng = seededRng(seed)
      for (let frame = 0; frame < 400 && world.outcome === null; frame += 1) {
        world = stepWorld(world, 1 / 60, frame % 90 < 45 ? 1 : -1, GAME, rng, SQUARE)
      }
      return world
    }

    expect(play(7)).toEqual(play(7))
  })
})

describe("the catcher's proportion", () => {
  /*
   * The regression these exist for: `CATCHER_H` used to be a fraction of HEIGHT
   * beside a width in x-units, so a square sprite was drawn into a box whose
   * shape followed the stage's. Measured on real viewports that was 14%
   * stretched at 1440x900 and 25% flattened at 375x667 — a 39% swing that
   * happened to land near-square at 390x844, the one size that would have hidden
   * it.
   */
  const STAGES: Array<[string, number, number]> = [
    ['1440x900 desktop', 446, 632],
    ['390x844 phone', 340, 585],
    ['375x667 phone', 325, 436],
    ['360x640 phone', 310, 414],
  ]

  it('draws square at every real stage size', () => {
    for (const [label, w, h] of STAGES) {
      const widthPx = w * CATCHER_W
      const heightPx = catcherHeight(w / h) * h
      // Within a pixel: the two are the same number by construction.
      expect(Math.abs(widthPx - heightPx), label).toBeLessThan(1)
    }
  })

  it('puts the catch line exactly on the sprite top edge', () => {
    // What keeps the picture and the rules in agreement — an item is taken when
    // it reaches the character, not somewhere near her.
    for (const [label, w, h] of STAGES) {
      const topPx = catchY(w / h) * h
      const groundPx = (1 - CATCH_LINE) * h
      expect(Math.abs(groundPx - topPx - w * CATCHER_W), label).toBeLessThan(1)
    }
  })

  it('clamps, so a degenerate stage cannot move the line past the middle', () => {
    // Not reachable through the panel's own layout, but it should not be
    // expressible either: an unclamped wide stage would put the catch line above
    // the halfway mark and items would be caught in mid-air.
    expect(catcherHeight(100)).toBeLessThanOrEqual(0.35)
    expect(catchY(100)).toBeGreaterThan(0.5)
    expect(catcherHeight(0.0001)).toBeGreaterThanOrEqual(0.05)
    expect(catchY(0.0001)).toBeLessThan(1)
  })
})

describe('the catcher', () => {
  const half = CATCHER_W / 2

  it('never leaves the field, however long a direction is held', () => {
    for (const dir of [-1, 1] as const) {
      let world = createWorld()
      for (let frame = 0; frame < 300; frame += 1) {
        world = stepWorld(world, 1 / 60, dir, GAME, seededRng(3), SQUARE)
        expect(world.catcher).toBeGreaterThanOrEqual(half)
        expect(world.catcher).toBeLessThanOrEqual(1 - half)
      }
    }
  })

  it('stands still with no input', () => {
    const world = stepWorld(createWorld(), 1, 0, GAME, seededRng(3), SQUARE)
    expect(world.catcher).toBe(0.5)
  })
})

describe('spawning', () => {
  it('the FIRST item of a run is always good', () => {
    // A run cannot be lost before the player has caught anything: at the start
    // score a single bad item is fatal, and losing on the opening drop reads as
    // the game cheating. Swept across seeds, because the guard is a branch and
    // not a probability.
    for (let seed = 0; seed < 200; seed += 1) {
      const world = stepWorld(createWorld(), 0.001, 0, GAME, seededRng(seed), SQUARE)
      expect(world.items).toHaveLength(1)
      expect(world.items[0].good).toBe(true)
    }
  })

  it('later items can be bad', () => {
    let sawBad = false
    for (let seed = 0; seed < 200 && !sawBad; seed += 1) {
      const rng = seededRng(seed)
      let world = { ...createWorld(), nextId: 1 }
      world = stepWorld(world, 0.001, 0, GAME, rng, SQUARE)
      sawBad = world.items.some((item) => !item.good)
    }
    expect(sawBad).toBe(true)
  })

  it('spawns inside the field, never half off an edge', () => {
    const rng = seededRng(11)
    let world = createWorld()
    for (let frame = 0; frame < 2000; frame += 1) {
      world = stepWorld({ ...world, outcome: null, score: 1 }, 1 / 60, 0, GAME, rng, SQUARE)
      for (const item of world.items) {
        expect(item.x).toBeGreaterThanOrEqual(ITEM_SIZE / 2)
        expect(item.x).toBeLessThanOrEqual(1 - ITEM_SIZE / 2)
      }
    }
  })

  it('draws only from the member own lists', () => {
    // Every kind that can fall for a member is one she declared, on the side she
    // declared it. What this guards is the shape: good and bad are per-member
    // lists, so a `pickItem` that ever reached for a global table — which is
    // tempting now that all six hazards are the same — would fail here.
    for (const member of MEMBERS) {
      for (let seed = 0; seed < 60; seed += 1) {
        const { kind, good } = pickItem(member.game, seededRng(seed), false)
        expect(good ? member.game.good : member.game.bad).toContain(kind)
      }
    }
  })

  it('BAD_CHANCE leaves the majority of drops good', () => {
    // Not a taste assertion: at the start score one bad item ends the run, so a
    // pool that is mostly hazard is not a game, it is a coin toss.
    expect(BAD_CHANCE).toBeLessThan(0.5)
  })
})

describe('the roster', () => {
  it('every member has a sprite and both lists', () => {
    // `Member.game` is not optional, so this cannot catch an omission — that is
    // a compile error. What it catches is an EMPTY list, which types cannot.
    for (const member of MEMBERS) {
      // WebP since the sprites were re-encoded LOSSLESS — they are pixel art, and
      // lossy would soften the block edges in the file where `noSmooth()` cannot
      // undo it. `img/pixel-img/dophin.png` stays PNG for a different reason.
      expect(member.game.character).toMatch(/\.webp$/)
      expect(member.game.good.length).toBeGreaterThan(0)
      expect(member.game.bad.length).toBeGreaterThan(0)
    }
  })

  it('no kind is both good and bad for the same member', () => {
    // A member who both wants and dodges the same item is unplayable: the legend
    // would list it under CATCH and AVOID at once.
    for (const member of MEMBERS) {
      const overlap = member.game.good.filter((kind) => member.game.bad.includes(kind))
      expect(overlap).toEqual([])
    }
  })

  it('every kind a member can drop has a glyph and a colour', () => {
    // The two tables that have to stay in step with `ItemKind` and cannot be
    // held in step by the type alone once something is added to the union with a
    // `Record` filled in by hand. Both are `Record<ItemKind, …>`, so a MISSING
    // key is a compile error — what this catches is a key present but empty,
    // which is what a half-finished extraction leaves behind.
    for (const member of MEMBERS) {
      for (const kind of [...member.game.good, ...member.game.bad]) {
        expect(GAME_ICONS[kind]?.body ?? '').toContain('currentColor')
        expect(ITEM_COLOUR[kind]).toBeTruthy()
      }
    }
  })

  it('the hazard is the only thing drawn in red', () => {
    // Colour is what separates a prize from a hazard at speed — see ITEM_COLOUR.
    // Reserving one stop for the bad item is the rule that makes that work, and
    // it is the kind of thing that erodes silently when a prize is recoloured.
    for (const member of MEMBERS) {
      for (const kind of member.game.good) expect(ITEM_COLOUR[kind]).not.toBe('red')
      for (const kind of member.game.bad) expect(ITEM_COLOUR[kind]).toBe('red')
    }
  })
})

describe('fallSpeed', () => {
  it('ramps over the run, and never backwards', () => {
    let previous = fallSpeed(0)
    for (let elapsed = 0; elapsed < 60; elapsed += 1) {
      const speed = fallSpeed(elapsed)
      expect(speed).toBeGreaterThanOrEqual(previous)
      previous = speed
    }
  })
})
