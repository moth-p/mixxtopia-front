# The member modal's catch-game

Split out of `CLAUDE.md`, which keeps the summary and the five things most easily broken
from outside. Read this before touching `game/`, `components/members/MemberGame.tsx` or
`styles/tokens/game.css`.

---

## The member modal's catch-game

Section 03's detail modal has a second beat. **PLAY A GAME**, beside "Click Me!", fades the
profile out, counts 3-2-1, and hands the panel over to a game: icons fall, the member's own
pixel character runs along the bottom, and the reader catches the good ones and dodges the
bad ones. Six items to win; a penalty at zero loses. PAUSE sits between the two arrows; a win
gets fireworks.

Five files, split the way the flight and the reel already are:

| | |
|---|---|
| `game/catch.ts` | the rules. Pure, DOM-free, **unit-tested** — `flight/path.ts`'s sibling |
| `game/icons.ts` | Iconify glyph -> canvas raster, and the item colour table |
| `data/game-icons.ts` | the thirteen mdi bodies, extracted |
| `game/palette.ts` | reads the `--game-*` tokens out of CSS, once |
| `components/members/MemberGame.tsx` | the p5 instance, the stage, the controls, the phases |

**Two measurements are what the whole design rests on, and both were taken off the art
before a line was written.**

**The characters are near-WHITE pixel art on a transparent ground**, and on light mode's
`--surface-page` (`#f4f6ff`) they would be invisible. All six are 1920x1920 RGBA with alpha 0
at every corner and a figure around `#f5f5f5`. So the stage paints **its own dark ground in
both themes** — `styles/tokens/game.css` is declared once in `:root` and deliberately never
re-declared under `[data-theme='dark']`, which is `--ink-over`'s argument restated: a
photograph does not get lighter because the reader chose light mode, and neither does a bomb.
`e2e/member-game.spec.ts` asserts the two themes AGREE on that ground, which is the honest
form of the rule — a future edit that "completes" the token file with a dark twin fails there,
and nothing about the rendered game would otherwise look broken. The character would just
quietly vanish in one theme.

Note the `--shadow-theme-over` hazard does **not** apply to that file, and the reason is worth
keeping: that token is dangerous because it is declared in *both* `:root` and
`[data-theme='dark']`, which tie on specificity (0,1,0) so only source order separates them.
Nothing in `tokens/game.css` has a second declaration to tie with, so its position in the
`index.css` barrel cannot change what any of it resolves to. It is the one token file whose
place in that list is not load-bearing.

**Every sprite carries a "Made with MakeBead" watermark**, in exactly the same place in all
six, so the blit takes a source sub-rect that leaves it behind: `(0, 0, 480, 475)` out of a
480x480 file. `SPRITE_W` and `SPRITE_CROP_H` must always be the dimensions of the files ON
DISK, because the crop is expressed in source pixels — resize a sprite without them and it is
blitted from the wrong rectangle.

**The art was 1920x1920 and came down by exactly 4, and both halves of that matter.** A
1920-square RGBA bitmap costs **14.1 MB decoded** to draw a catcher about 100 CSS px wide
(`CATCHER_W` is 0.2 of the stage) — see **The decoded-image budget** (`docs/asset-budget.md`) for why that was
worth fixing. The factor is 4 and not 3.75 because the art is ~40px blocks: at quarter scale
every block is exactly 10px and every block boundary still lands on a pixel boundary, so an
averaging resize reproduces the flat colours exactly. Any other factor smears the edges, which
is the same hazard `image-rendering: pixelated` exists to head off on the voyage pod.

The watermark was measured, not estimated, and was identical across all six files: black text
spanning **x 1796-1915, y 1907-1915**, against a tallest character reaching y=1818. At quarter
scale that is x 449-479, y 477-479 — still inside the five rows the crop drops, and still 20
rows clear of the art. Verified after the resize by unfiltering the PNGs: alpha is 0 at every
corner, the character reaches full opacity inside rows 0-474, and the only ink in rows 475-479
is the watermark's. `e2e/image-budget.spec.ts` pins the 480x480 exactly rather than merely
bounding it, because these two constants depend on it.

Re-measure both if the art is ever redrawn or resized again; the failure mode is a smear of
grey riding on the character's shoulder, which at that size reads as a rendering artefact
rather than as text.

**The directory is `game-charaters`, missing the `c`.** That is what is on disk, and it gets
`dophin.png`'s treatment: `gameCharacterUrl()` says so in a comment, because "fixing" the
string without renaming the folder turns all six sprites into broken images.

**Good and bad are per MEMBER, and every member's hazard is now `bomb`.** `ItemKind` is one
shared vocabulary in `types.ts` and each member names two lists from it — six per-member lists
of loose strings would mean `bomb` written six times with the six spellings unrelated, and
nothing to stop a seventh drifting in. `Member.game` is **not optional**: a member added
without one is a compile error, which is `Localized<T>`'s argument one file over.

**That is a REVISED argument, and the old one is worth knowing.** The hazard used to differ per
member, which made the same kind mean opposite things to different members — `water` was
Sullyoon's hazard and Kyujin's prize, `vegetable` was Lily's and Jiwoo's hazard and Kyujin's
prize — and that *crossover* was what this file, `types.ts`, `data/members.ts` and the spec all
cited as the reason for a shared vocabulary. It was changed on request to one hazard for
everyone. The conclusion survives; the reason for it did not, and it was rewritten in all four
places rather than left standing, because a comment arguing from a property the data no longer
has is worse than no comment. `water` and `vegetable` remain as Kyujin's prizes.

The six identical `bad: ['bomb']` rows stay per member rather than being hoisted to a constant:
it is a table meant to be edited a row at a time, so giving one member her own hazard back
should cost one line and not a change of shape.

**The legend is part of the rules, not decoration.** The CATCH / AVOID rows shown during the
countdown are the only thing that tells a player what she is chasing before it starts falling.
That mattered more under the old crossover and still matters now — at the start score a single
bomb ends the run, so the first hazard must not be a surprise.

**The falling items are Iconify glyphs, and getting one onto a canvas is the one genuinely
new mechanism here.** They were hand-drawn rectangles first and that was reversed. The bodies
are extracted from `@iconify-json/mdi` into `data/game-icons.ts` — the house pattern
`social-icons.ts`, `theme-icons.ts` and `marquee-icon.ts` all follow, and no new dependency of
any kind, since `@iconify/react` is already a runtime dep and mdi already a dev one. Never
`addCollection`: mdi holds 7,638 icons to draw thirteen.

An Iconify body is SVG *markup* and a canvas draws pixels, so `game/icons.ts` substitutes the
colour, wraps the body in a real `<svg>`, encodes it as a `data:` URI, and `decode()`s it into
an `HTMLImageElement` once per run. **Two things in that chain fail silently and both are
load-bearing.** `encodeURIComponent` is not optional: palette values are `#rrggbb`, and a raw
`#` in a `data:` URI starts the *fragment*, truncating the document at the first colour with no
error anywhere. And the `<svg>` needs an explicit `width`/`height` as well as a `viewBox` — an
SVG with no intrinsic size in an `<img>` is undefined behaviour, rendered at 0x0 by some
engines and 300x150 by others.

Rasterised once at a fixed `RASTER_PX` and scaled down at draw time, **not** re-rasterised on
resize: the stage is measured and moves with the panel, so a size-matched raster would mean
thirteen image loads on every `ResizeObserver` callback.

**`game/palette.ts`'s `TOKENS` and `styles/tokens/game.css` are two lists that must agree, and
nothing checks that they do.** A name in `TOKENS` with no declaration behind it resolves to
`MISSING` — `'transparent'` — so the failure is silent ink. It has happened once: four stops
went out of the CSS while `TOKENS` still named them, and because three of them
(`pink`, `blue-pale`, `white`) are read only by the fireworks and by the catcher's
sprite-failure fallback, nothing about the game looked wrong until a win screen played with
half its bursts invisible. If you delete a stop, grep both files.

**The same thirteen icons reach their colour by two different routes, and only one of them was
forced.** The legend's chips are `<Icon>` in the DOM, where the body's `currentColor` resolves
from a CSS `color` of `var(--game-*)` — no `getComputedStyle`, and the token is followed live.
The canvas cannot consume a custom property, so the sketch is handed the resolved value. Neither
route spells a hex, so the grep invariant is untouched.

**Colour is per item and `red` is reserved.** At 30px and falling, a cake and a bomb have much
the same silhouette and very different colours, so `ITEM_COLOUR` gives each kind its own stop
and gives the hazard the only red on the stage. The spec asserts that reservation, because it
is the kind of rule that erodes silently the next time a prize is recoloured.

**The catcher is drawn SQUARE, and its height is derived from the stage's aspect.**
`catcherHeight(aspect)` is `CATCHER_W * aspect`, so the box the sprite fills is always square
and is always exactly the hit box — `catchY` puts the catch line on the sprite's top edge, so
an item is taken when it reaches the character rather than somewhere near her.

It used to be a `CATCHER_H` constant, a fraction of HEIGHT set beside a width in x-units, which
made a square sprite follow whatever shape the stage happened to be. Measured: **14% stretched**
at 1440x900, **25% flattened** at 375x667, and near-square at 390x844 — the one size that would
have hidden it. A 39% swing. The stage is measured rather than chosen, so its aspect was never
ours to assume, and a taller panel alone only moves the crossover point. `catcherHeight` is
clamped at both ends so a degenerate stage cannot put the catch line above the middle of the
field, and `catch.test.ts` asserts the square across four real viewports.

**Smoothing has to toggle mid-frame, and that is why it is written per frame.** The two halves
of the stage want opposite things: the icons are vector, rasterised large and scaled down, and
need antialiasing to keep their curves; the character is pixel art of ~40px blocks and needs
`noSmooth()`, or every block edge smears into a two-tone band. Setting either once makes the
other wrong. It has to be re-set each frame anyway — it is a flag on the drawing context, and
`resizeCanvas` re-establishes that context, so a value set only in `setup` is dropped by the
first resize, which the observer fires immediately on observe.

**The world is in NORMALISED units, and that is what lets the stage be measured.** x runs 0..1
across, y 0..1 down, every size a fraction of the field's width. The stage is sized by a
`ResizeObserver` — CSS has no unit for an element's own height, the wall `--slide-h` and
`--footer-h` both hit — so a resize changes what the game looks like and nothing about how it
plays, and the observer needs no handling beyond `resizeCanvas`.

**The stage caps its pixel density at 1.5, and that is the site's SECOND renderer making the
same decision as its first.** p5 defaults to `displayDensity()` — `window.devicePixelRatio`,
with no ceiling — and a canvas's backing store costs `w x h x density^2 x 4` bytes. DPR 3 is
ordinary on a phone, so the stage was allocating **nine times** its CSS area: ~8.7 MB at
390x844, against ~2.2 MB now. That is charged on top of a live WebGL context, the page's
resident images and whatever the video decoder is still holding, at the exact moment a reader
is deep enough into the page to have opened a member — see **The decoded-image budget** (`docs/asset-budget.md`)
for what runs out.

It is `MemberGame`'s own `MAX_PIXEL_RATIO` rather than a shared constant with
`SubmarineCanvas`'s `MAX_PIXEL_RATIO_PHONE`, and that is `PHONE_QUERY`'s argument restated one
file over: this one is about a 2D canvas's backing store on any device, that one is about GPU
memory below a phone breakpoint, and two unrelated decisions that agree on a number are not one
decision. It is applied **after** `createCanvas`, not before — p5's setter re-resizes the
current canvas, so it needs one to exist. `e2e/webgl.spec.ts` pins the renderer's cap; nothing
yet pins this one.

**The panel has TWO height tokens, and they measure different things.** `--modal-h` (`64svh`
phone / `80vh` from `sm:` up) is the profile's, taken as a **max**: a profile is content and
should be as tall as it needs to be up to a cap, and that value was measured for the dossier
once the bio became the only scroller. `--game-h` (`84svh` / `84vh`) is the game's, taken as a
**definite** height: a stage cannot take a `flex-1` share of a parent with no definite height
and would collapse to nothing.

They were one token, and splitting them is the fix for a cramped game rather than a tidy-up —
at 375x667 the stage was 325x270, wider than it was tall. The profile should not grow to pay
for that. Both are media-queried in `styles/features/members.css`, and `84svh` is verified to
fit inside `MembersSection`'s `p-6` wrapper at 1440x900, 390x844, 375x667 and 360x640.

Getting the definite half wrong does not overflow visibly — the `WireBox` is
`overflow-hidden`, so it silently clips the control row off the bottom and the player simply
has no buttons. That is what `e2e/member-game.spec.ts` asserts on, rather than on the panel.

**The controls are `--game-control` (56px), and the score sits ON the stage.** 44px was the
WCAG/Apple *minimum*, a floor rather than a target, and too tight for a thumb; the token also
fixes the control row's `min-height` so the panel does not jump when the arrows are swapped for
PLAY AGAIN / BACK. The score used to have a chrome band of its own above the play area, which
spent ~45px of the panel on a number you want to glance at without leaving the game — it is now
`absolute top-3 right-3` inside the stage, inked `--game-ink` and never `text-ink-brand`,
because the stage's ground is fixed dark in both themes and a theme-following ink resolves to a
mid blue on near-black in light mode.

**A `+1` / `-1` floats up from wherever the score moved.** `stepWorld` reports a `ScoreEvent`
— id, delta and the normalised point — for each resolution, because by the time a frame is
drawn the item is gone from `items` and its position is only knowable inside the step. Green
for a gain, red for a loss; red is `ITEM_COLOUR`'s hazard stop and reusing it here reinforces
rather than muddies it, since these are HUD rather than items and that table's reserved-red
rule is untouched.

**A dodged hazard emits NO event.** A bomb reaching the ground charges nothing — dodging it is
the correct play — so there is no delta to float, and a `0` would suggest a cost that is not
being taken. `catch.test.ts` asserts that no event ever carries a zero delta.

**The floaters are DOM, not p5**, like every other piece of text in this game: they position
themselves with `left` / `top` percentages, which the world's normalised units already are, so
a resize carries them along and nothing converts through pixels. They are `aria-hidden` because
the score above already carries `aria-live` and a reader would otherwise hear the change twice.
`.score-float` carries a reduced-motion twin at matching specificity for `member-pop`'s reason:
the global neutraliser would otherwise flash each one away inside a frame, and the number that
explains a score change is the last thing that should be unreadable.

**`next !== world` is what stops them raining.** `stepWorld` returns the SAME object once the
outcome has latched, and `events` is per-step — so between the latch and React committing the
`over` phase the loop keeps calling, and a caller that drained unconditionally would re-emit
the final frame's events every frame. The identity check is cheaper and more exact than
tracking which events have been seen.

**PLAY AGAIN and BACK are held INERT for `RESULT_ARM_MS` (700ms) after a run ends, and the
guard is a TIMER rather than a transition.** They arrive in exactly the seat PAUSE just
vacated, so a thumb already travelling when the last item lands would otherwise restart the run
the player is still reading the result of. The global reduced-motion rule cuts every
`transition-duration` to 0.01ms, so a protection window built out of a CSS fade would evaporate
for exactly the readers most likely to want it — the fade is decoration and may collapse, the
`setTimeout` cannot. Same reason the countdown is a timer: a stylesheet cannot reach a JS
clock.

**`countdown → playing → paused → over` is the game's own phase machine, and `paused` is a
PHASE rather than a boolean beside one.** The draw loop already gates every step on
`phase === 'playing'`, so a fourth phase freezes the world with no new branch, where a flag
would need a second test at each of those gates — and it publishes itself, so
`data-game-phase="paused"` is assertable like every other state on this site. Pausing must
**clear `inputRef`**: pause mid-hold and the direction is still latched, because the pointer-up
may never arrive once the buttons are swapped under the finger, and the catcher would set off
on resume as though the key had been held through a pause it could not act on. `togglePause`
refuses to move out of `countdown` — the count's effect is keyed on the phase, so pausing there
would strand the numbers and resume would drop straight into the run.

**`profile → leaving → game` is the MODAL's phase, not a boolean**, and it is `VoyageDock`'s machine for
`VoyageDock`'s reason: an exit animation needs its element still in the tree while it plays. A
boolean would swap the profile out on the click and leave nothing to fade. `animationend` on
the column promotes the phase — the right signal because it tracks whatever the duration
actually is, including the 0.01ms reduced motion forces — with `LEAVE_BACKSTOP_MS` riding
along, the belt-and-braces `VoyageDock` and `useScrollToCentre` both carry. The handler checks
`target === currentTarget`, so a pop-out photograph or the scroll-hint chevron cannot promote
it early. `gameOut` is a local keyframe rather than animate.css's `fadeOutUp`, which
translates 100% of the element's *own* height — on a panel this tall that is a fling, not a
lift.

**The `<h3>` survives the swap, and that is not a leftover.** The dialog's `aria-labelledby`
points at its id; unmounting it leaves the modal announced as an unnamed dialog. It is set a
step smaller in the game's chrome band so it reads as a title bar rather than as the header
that just faded away. Focus is returned to the panel on every swap for the same family of
reason: both halves unmount the element that was focused, so without it focus lands on
`<body>` and the very next Tab leaves the dialog.

**That guard is keyed on the FIRST RUN, not on the phase, and the difference is a bug that
shipped once.** The obvious form is `if (phase === 'profile') return` — the profile is the
phase the modal mounts in, and the open effect has already claimed focus by then. It is also
the phase BACK returns to, so the one swap the guard skipped was the one that most needed it:
BACK unmounts the very button holding focus. A mount ref leaves the open effect uncontested
without also skipping the return trip.

**`PLAY A GAME` is `aria-disabled`, never `disabled`** — its neighbour's rule, and this is the
worst possible case for breaking it: a `disabled` button loses focus, inside this modal's trap
that drops focus onto `<body>`, and this button disables itself under the cursor on its own
click. It stays focusable and the handler no-ops.

**The controls are hold-to-move, not tap-to-step.** Two arrow buttons and the two arrow keys,
both integrated by the loop. A tap-per-step control is unplayable at any fall speed worth
having — the catcher has to be able to cross the field while an item is in the air. The
release listener is on `window`, not on the button: a pointer that goes down on the arrow and
comes up somewhere else would otherwise never fire the button's own `pointerup`, and the
catcher would run into the wall and stay there. The key handler binds on `document` like the
modal's existing trap, claims **only** the two arrows, and `preventDefault`s them so a held
arrow cannot scroll a scrollable ancestor.

**Everything textual is DOM; only the stage, the items and the character are drawn.** The
score, the countdown, the legend and the result are React, which is what keeps the site's
fonts, its three languages and the modal's focus trap working on real elements — and it is why
the control buttons are reachable by Tab at all.

**The game's visible words are fixed English; its `aria-label`s are translated.** Exactly the
`UI_FIXED.goTop` / `UI.backToTop` split. `PLAY A GAME`, `CATCH`, `AVOID`, `SCORE`, `WIN!`,
`LOSE` are instrument output in the boot log's register; "Move left" is how a screen-reader
user operates the thing, and a 繁中 page announcing it in English is half translated.

**Reduced motion slows the game; it does not switch it off.** A single time scale
(`REDUCED_TIME_SCALE`) rather than a second set of constants, so the fall, the spawn clock and
the catcher all slow together and the run stays winnable at the same difficulty. Switching the
whole feature off would serve those readers a modal with a dead button — the mistake the reel's
static-fallback note records. It is read in JS, not left to CSS: the global
`animation-duration: 0.01ms` rule cannot reach a `requestAnimationFrame` timer.

**A win gets fireworks and a blinking WIN; a loss gets neither.** The particle system is in the
sketch, plays on the win screen only, and draws over the FROZEN board — the items and the
character stay where they stopped, under the result overlay's veil, so it reads as going off
above the game you just finished. Nothing has to be started for it: p5's loop never stops, so
the same `draw` that was stepping the world already has something else to do. It is the one
piece of the game that is deliberately not pure, and the reason it can be is that nothing
scrubs a firework — there is no backward pass for purity to protect, unlike `catch.ts`.

**A lose tableau was built and REVERSED, and it is worth knowing it was tried.** The member's
own character was drawn large behind the word with a sweat drop dripping beside her, which
meant top-anchoring her (the LOSE text is centred vertically, so bottom-anchoring lost the head
clearance on exactly the tall stages where the text sits lowest) and skipping the small catcher
so she was not on screen twice. All of it came out on request. If it ever comes back, those two
are the parts that were not obvious.

`animate-blink` on WIN is the token `Dot` and the nav's LIVE indicator share. LOSE deliberately
does not blink: the blink is a celebration, and a flashing LOSE reads as an error dialog. It is
safe under reduced motion without a guard, and that is worth stating rather than assuming —
`blink`'s 100% stop is `opacity: 1`, so the global `animation-duration: 0.01ms` /
`iteration-count: 1` rule lands it visible. A keyframe ending at 0 would be stranded invisible
by the same rule, which is the trap `<Reveal>` documents from the other side.

**Reduced motion gets no fireworks**, and that is the one part of this feature the preference
switches off outright rather than slows — decorative particle motion is exactly what it is
asking about, the same call `.reel-layer`'s parallax makes. The game itself is slowed instead,
because the reader is driving it.

**The first item of a run is always good**, and that is a branch rather than a probability. At
the start score a single bad item is fatal, so losing on the opening drop reads as the game
cheating rather than as a mistake. Swept across 200 seeds in the spec.

**Nothing has to be reset when the modal closes.** `MembersSection` remounts the panel per
member, so the phase state goes with it and reopening always lands on the profile. PLAY AGAIN
bumps a `run` counter that is a dependency of the sketch effect, so a replay tears the p5
instance down and stands a fresh one up rather than reaching into a running sketch. `remove()`
in the cleanup is load-bearing under `React.StrictMode`, which mounts the effect twice in
development: without it two loops draw over each other at half the frame budget each.

---

