# Assets — the decoded-image budget, WebP, the model and the video

Split out of `CLAUDE.md`, which keeps the summary and the rules that bind a new file.
Read this before adding, replacing or resizing anything under `public/`.

---

## The decoded-image budget

**A picture in `public/img/` costs `width x height x 4` bytes of memory the moment it is
decoded, however small the file is and however small it is drawn.** That is the number this
section is about, and it is invisible everywhere you would normally look: not in the bundle
report, not in a Lighthouse score, not in `du`. Re-encoding to WebP or AVIF does not move it
at all — only the pixel dimensions do.

**It got the tab killed.** The site was reloading itself at random on iPhone Safari, on all
three hosts. Nothing in this codebase reloads the page — there is no `location.reload`, no
meta refresh, no service worker, no router, no `beforeunload` — so the reload was iOS Safari
terminating the WebContent process under memory pressure and quietly re-loading the tab when
the reader next touched it, which is exactly that symptom: random, silent, no error, no
pattern. `public/img/` was shipping **218 MB** of decoded bitmaps to earn it, on top of a live
WebGL context, a 5.6 MB / 323k-triangle model and an 18.9 MB 1080p video. The model is
0.72 MB now and the video is 3.35 MB on a phone; both are below.

The images were sized for nothing in particular. A **512x512 flag** drawn at `size-5` (20px).
Six **1920x1920 game sprites** drawn at about 100. **2048px event photographs**, one of them
behind a 55–70% veil. **1000px avatars** in a 250px card. They are now sized off where they
are actually drawn — long edge ≈ 2x the largest CSS size the image ever renders at — which
took the library to **67 MB**. A walked page then went to **44.8 MB**, and to **26.4 MB** on a
phone once `PhotoPlate` started serving the narrow variants below.

**Those two numbers are measured, and this file used to carry a third that was not.** It said
55.6 MB for a long time — about 11 MB above what the page actually loaded, even before the
narrow variants existed — and `e2e/image-budget.spec.ts` repeated it in a comment while its
budget was set from it. A stale baseline is worse than none: it makes the headroom look
tighter than it is, so the guard reads as nearly-failing when it is nowhere near. Both budgets
are now taken from the spec's own `decoded` annotation, which it prints on every run, and they
are **per project** — 52 MB desktop, 32 MB phone — because the two viewports genuinely load
different bytes now. Re-measure rather than nudge them.

Two files are deliberately left alone, and it is worth knowing why before "finishing" the
pass: `img/albums/*` is already 316–320px against a 180px card, and `img/pixel-img/dophin.png`
is `image-rendering: pixelated` art and is 1.2 MB decoded **once**, because ten `<img>` share
the one URL.

**`members-detail-btn` used to be listed here as a third, and the reason it was is the most
useful thing in this section.** The claim was "39 of the 42 were already under 472px" — and
472 is a LONG EDGE, while `styles/features/members.css` draws every cut-out at
`height: calc(--pop-size * --pop-scale)` with `width: auto`. **Width never binds anything.** So
that exemption, and `memberPopUrl`'s own "~360px on the long edge" note, were both measured
across the one axis the layout ignores.

**A rule stated against the wrong axis is not a loose rule, it is an unfollowable one**, and
the set drifted accordingly: source height against drawn height ran from **1.74x to 4.04x**
across the 42, with the widest file in the whole folder (472x347) comfortably inside the
"rule" and three tall ones well outside it. Nobody was being careless — the number they were
given could not be applied. The same note also carried a hand-written "jiwoo's `3.png` is
452px" that had been false since an earlier resize.

They are now **2.5x the drawn HEIGHT** — `round(89.6 * 2.5 * popScale)`, so 224px unless the
photograph has an override (the shipped files are still the 280 / 377 / 207 exported when
`--pop-size` was 7rem, so the set currently runs ~3.1x — oversharp, not soft; a re-export is
worth about a third of its decoded memory) — and **WebP**: 16.94 MB decoded became 11.98, the
worst member's seven-at-once peak went 3.92 -> 2.27 MB, and the folder went 4.99 MB -> 0.31 on disk. 2.5x
rather than the 3x that note asked for, because 3x is DPR-3 sharp and would put decorative
cut-outs on a finer budget than the full-screen event photographs, which serve their phone
variant at about 2.05x. Decoration should not out-resolve the content it decorates.

**The WebP half moved no memory at all and was never expected to** — a decoded bitmap is
`width * height * 4` bytes whatever the container, which is this whole section's first
sentence. It is a download saving, and it matters here only because `MemberPops` waits on
`decode()` before it will animate, so a heavy file is a photo that answers the tap late. The
game sprites and `dophin.png` stay PNG: the first are near-white figures where the alpha *is*
the asset, the second is pixel art that has to stay lossless.

**The dolphin's exemption was argued from a wrong measurement, and the number is worth
knowing before anyone re-opens it.** This paragraph used to say its block grid "divides
cleanly by nothing useful". Measured off the file rather than estimated — every common run
length in the image is a multiple of 20 — it is **540x579 on a 20px grid, 27 blocks across**,
so halving it to 270 would land every block boundary on a pixel boundary at 10px, exactly the
property that made the game sprites safe to quarter. It is left alone anyway: 1.19 MB decoded
once is not worth a re-export, and 540 is only ~2.4x the ~224px the largest `--voyage-size`
draws. But the reason is now "not worth it", not "cannot be done cleanly".

**`e2e/image-budget.spec.ts` is what stops it coming back**, and it is in Playwright rather
than in `lint:*` because it needs a real layout — which images are mounted depends on the
viewport, on `loading="lazy"` and on the reel's arrangement. It walks the page a screen at a
time (a single jump to the bottom would skip past most of the lazy images and pass by measuring
nothing), then asserts a total and a per-image cap. The per-image cap is the more useful half:
a total creeps up honestly as a site grows, but one image over 8 MB decoded is always a file
dropped in at camera resolution — and it names the offender, the way `lint:palette` does.

**Its `document.images` sweep has a blind spot, and there are now two tests patching it.** That
list only holds `<img>` ELEMENTS, so anything decoded through a bare `new Image()` or by a
library is simply not in it — which is exactly how the game sprite stayed at 1920x1920 and
14.1 MB while every other file was being resized. The sprite has its own check; so does
`MemberPops`' warm loop, which fires seven cut-outs through `new Image()` a beat after the
dialog opens and shows up nowhere else. **The pop check takes its file list off the NETWORK
rather than copying `popsDir` out of `data/members.ts`** — a copied table keeps passing after
someone adds an eighth photograph, and what the page actually fetches is the more honest
question anyway. If anything else on this site ever decodes an image without mounting it, it
needs a third.

**The pop check asserts HEIGHT, not the long edge, and it briefly did the opposite.** Width is
`auto` on these, so a long-edge cap is the unfollowable rule described above wearing a test's
clothes — it would have called the folder's widest file an offender and waved three tall ones
through. It caps height at 378, which is the rule at the largest `popScale` in the data rather
than the per-file rule itself, because the spec takes its list off the network and so cannot
know any one file's override. The per-file rule stays in `memberPopUrl`.

Note the per-member total beside it is the weaker of the two assertions: the spec opens
**Lily**, whose set is the lightest at 1.78 MB, so it passes with more margin than its budget
suggests. The height cap is what every file has to satisfy whichever modal is opened.

**It sums over distinct SOURCES, not over elements**, and that is not a detail. `PhotoPlate`
mounts each photograph twice when it carries a backdrop — a blurred ground and the picture over
it, same URL — and the browser decodes that source once and shares it. Counting elements
charges the cover slide 13 MB for the 6.5 MB it holds, and a budget that over-reports is a
budget somebody eventually raises to shut it up.

**Where the bulk was, and the lever that has now been pulled.** The event photographs were the
largest remaining term by a distance — 34.2 MB decoded, about three quarters of the walked
page — because a single source file cannot serve both a 390px phone and a 1440px retina laptop.
`PhotoPlate` now serves `img/events/narrow/` below `NARROW_MEDIA`, which takes that set to
**15.8 MB on a phone** and the transfer from 1.79 MB to 0.82. It is still the only one of the
six `<img>` call sites that needs it.

**It is `<picture>` with a `media` source, NOT `srcset`/`sizes`, and that is the whole reason
it works.** This file used to name `srcset` as the next move, and `srcset` would have saved
nothing on the device the change is for: `w` descriptors are multiplied by the DEVICE PIXEL
RATIO, so a DPR-3 iPhone at 100vw computes 390 x 3 = 1170 and picks the 1600px candidate. The
memory only comes back if the phone is *prevented* from asking for more, and a `<picture>`
whose narrow `<source>` carries a single candidate with no descriptor is the only construction
that overrules the ratio.

**Which means the saving is paid for in sharpness, and the amount was chosen rather than
stumbled into.** At 390 the cover slide renders 800px across 390 CSS px — an effective DPR of
2.05 against the 3 the panel could show; at 430 it is 1.86. That is the trade, it applies to
photographs that are a whole screen, and it should be looked at before it is tuned further.

**The narrow files are not all one width, and the app does not know that.** The directory means
"the phone's copy"; each file was sized from how wide that photograph is actually drawn below
the breakpoint. Full-bleed frames are 800px; the layers slide's three plates are **560**,
because `styles/features/events.css` gave them `width: 62%` — 242 CSS px at 390 — and 800
there is three times what they can show. Sizing them per use rather than blanket-800 is worth
5.4 MB of the 18.4, and it is a build step recorded in `eventsPhotoNarrowUrl`'s comment rather
than a field on every photograph, because it is a fact about the LAYOUT and would go stale in
the data the day a slide's composition changed.

**`NARROW_MEDIA` is `30rem`, and it deliberately DISAGREES with `STATIC_REEL_QUERY`'s 48rem.**
That is `PHONE_QUERY`'s argument with the numbers finally pulling apart instead of coinciding:
48rem means "the reel is stacked", and it reaches to 767px, where a full-bleed frame is 767 CSS
px wide and an 800px file is barely 1x — visibly soft in a narrow desktop window. 30rem means
"a phone", and every phone in portrait (390, 393, 414, 430) is inside it. Three queries, three
meanings, three constants.

**Wrapping the images in `<picture>` broke a selector, and the breakage was silent.**
`styles/features/events.css` scoped the narrow `object-fit: contain` with
`.plate-backdrop ~ .plate-photo`; the two images now sit in separate `<picture>` elements and
are no longer siblings, so the rule matched nothing. It is `.plate-grounded .plate-photo` now —
a class on the plate root, set from the same `backdrop` prop that renders the ground, so the
scoping means exactly what it always meant. `.plate-picture { display: contents }` goes with
it: a `<picture>` is `display: inline`, and an inline box whose only child is absolutely
positioned still contributes a line box to any plate whose height comes from its content.

**The renderer gives back what it can, but it was never the main term.** `SubmarineCanvas`
drops `antialias` and caps DPR at 1.5 below `PHONE_QUERY`, and asks for `low-power`. That query
is deliberately **not** `hooks/viewport.ts`'s `STATIC_REEL_QUERY`, which carries the same string
today: that one means "the EVENTS reel is stacked rather than pinned" and is quoted in
`styles/features/events.css` as well, while this one means "the device is likely
memory-constrained". Two unrelated decisions that agree on a number are not one decision. It is
read ONCE, at renderer creation, because the renderer is built once and never rebuilt.

**And the canvas now survives losing its context**, which is a separate bug the same pressure
causes. three's own `WebGLRenderer` already listens for the pair — it `preventDefault()`s the
loss, which is what makes a restore possible at all, and re-initialises its GL state on restore
— but it knows nothing about *our* render loop. While the context is lost `renderer.render()`
is a no-op, so a loop left running consumes `needsRender` against a canvas that cannot draw, and
then nothing sets it again: the restored context renders nothing until the reader happens to
scroll, and the submarine simply stays blank. So the loop parks on loss and asks for a frame
explicitly on restore. `requestRender` and not `markDirty` — a restore changes no layout, so
there is nothing to re-measure and everything to redraw.

## Format: WebP, and the two things that stayed behind

`public/img` is WebP, apart from one file. It went **4.3 MB → 1.83 MB** on disk.

**This moved ZERO decoded memory, and the distinction is the whole point of the section
above.** A decoded bitmap costs `width x height x 4` whatever the container, so re-encoding
changes the download and nothing else — the budgets in `e2e/image-budget.spec.ts` are
unchanged at 44.8 MB desktop / 26.4 MB phone, and they were re-run afterwards to prove it.
Do not credit this change for any of the headroom there; the resizing earned all of it. What
it buys is first paint, and on the pop cut-outs specifically it buys the decode `MemberPops`
waits on before it will animate.

**`img/pixel-img/dophin.png` stays PNG, and it is the counter-example worth keeping.** It is
**656 bytes** as a 2-bit indexed PNG and **2,770 as WebP — four times larger**. Four-colour
pixel art is exactly what indexed PNG is for, and "convert everything to WebP" would have
made this file worse while looking like progress. Measure before converting; the answer is
not always the modern format.

**The catch-game sprites are LOSSLESS WebP, and that is not caution — it is required twice
over.** They are bead-style pixel art with hard block edges, and lossy compression softens
those edges *in the file*, where `MemberGame`'s `noSmooth()` cannot undo it — the same
hazard `image-rendering: pixelated` exists for on the dolphin. And `MemberGame` blits the
sub-rect `(0, 0, 480, 475)` to leave the "Made with MakeBead" watermark behind: the
watermark's only ink is in rows **476-478**, rows 464-474 are fully transparent, and rows
**464-479 are a single 16x16 macroblock** under lossy WebP. Lossless removes the question
instead of reasoning about whether the bleed would be visible. Verified: all six decode
**bit-exact** against the PNGs they replaced, and rows 464-474 hold zero opaque pixels.

The flags are lossless too, for the cheaper version of the same reason — flat graphics with
hard edges, and at 2 KB each there is nothing to gain from lossy. Everything else (events,
albums, avatars, the pop cut-outs) is `-q 82`, because photographs are what lossy is for.

## The two assets that are not images

Bitmaps were the biggest term but never the only one. The other two are the model and the
video, and both were single files serving every device.

**The GLB is packed with `gltfpack -cc`, and the packing is LOSSLESS in geometry.** It went
**5.60 MB → 0.72 MB** on the wire and **5.55 MB → 2.78 MB** in GPU buffers, with
`323,230` triangles and `161,745` vertices before and after — verified by parsing both files,
not inferred from the tool's summary. The saving comes from format rather than from detail:
`KHR_mesh_quantization` stores positions as `u16` instead of `f32` and indices as `u16`
instead of `u32`, which is where the halved buffer comes from, and `EXT_meshopt_compression`
does the rest on the wire. At `TARGET_SIZE = 2` and ~350 CSS px on screen, 16-bit precision
across the bounding box is far below a pixel.

**Simplification was measured and deliberately NOT taken.** `-si 0.5` gives 0.43 MB and
1.39 MB of buffers, but it halves the triangles — a visible change to the hero asset, on a
model with no `NORMAL` attribute, so `GLTFLoader` flat-shades it and every facet edge is a
shading edge. That is a judgment call that wants a human eye on the result, and the
compression above already collects most of the benefit without one. The numbers are in the
plan file if it is ever revisited.

**It costs one more import, and that import is not optional** — see the `three` entry under
**Deliberately absent**. Drop `setMeshoptDecoder` and the model fails to load outright.

**The video has a phone encode, and it had to be chosen in JS.** `public/video/narrow/` holds
a 1280x720 / 1.6 Mbps / **3.35 MB** twin of the 1920x1080 / 3.9 Mbps / 8.05 MB original, for a
picture drawn about 390 CSS px wide. **Neither carries an audio track now**; the 1080p file
used to keep an AAC stream that has never once been audible, since `VideoPlate` is muted by
construction, and it was dropped in the re-encode below.

**Both were re-encoded down from 18.94 MB and 6.54 MB, and the curve is the useful part.**
The originals ran at 8.74 Mbps, roughly three times what a muted decorative loop needs. The
footage is a live stage performance — dark arena, moving crowd, spotlights, sequins — which
is close to worst-case for H.264, so it resists compression far harder than the file size
suggests: measured at `preset slow`, CRF 23 still landed at 13.83 MB and CRF 32 only reached
5.50 MB. A light denoise moved it barely at all (9.79 → 9.35 MB at CRF 26), which is the
evidence that it is genuine detail rather than grain, and the reason there is no cheap win
left here.

**CRF 28 is the knee, and it was chosen on measurements rather than on taste.** SSIM against
the source runs 0.9926 / 0.9889 / 0.9859 / 0.9818 / 0.9770 at CRF 23 / 26 / 28 / 30 / 32, so
the MB saved per unit of SSIM lost falls off sharply after 28. Confirmed by eye on a
frame-accurate 2x crop of the darkest passage: CRF 28 holds the dark blue gradient with only
faint blockiness that is invisible at actual size, and CRF 32 plainly does not. The narrow
file takes CRF 30, because 720p downscaled into ~390 CSS px is a 1.85x supersample and
forgiving.

**Do not change the wide file's pixel dimensions.** It was cropped from a letterboxed
1920x1204 master to a true 1920x1080, and being *exactly* 16:9 is what makes the phone rule's
`aspect-ratio: 16 / 9` band exact rather than approximate. Both files are `faststart`
(`ftyp moov free mdat`), so `preload="metadata"` is a small front-of-file read — verified,
and the reason a poster image buys nothing here.

**`PhotoPlate` can express its choice in markup and `VideoPlate` cannot**, and that asymmetry
is worth stating because it looks like an inconsistency. `media` on a `<source>` is only
honoured when the parent is a `<picture>`; inside a `<video>` browsers ignore it outright. So
the clip is picked with `matchMedia` — **read once**, because changing a playing `<video>`'s
`src` tears down its buffer and restarts the download, so a window dragged across the
breakpoint mid-playback would restart the clip.

**There WAS a crash tell here, and it has been removed.** `src/diagnostics/crashTell.ts`, its
call in the old `main.tsx`, the `LAST VIEW ::` readout above `SITE.version` in `VoyageSection` and
`e2e/crash-tell.spec.ts` are all gone, along with the now-empty `src/diagnostics/`. It was
always marked temporary; it existed to turn the diagnosis above from an inference into an
observation, and the work it was watching is done.

**How it worked, in case the reloads ever come back and it has to be rebuilt.**
`sessionStorage` is scoped to the tab and survives a WebContent kill, so a beat written every
two seconds is still there on the next load. A normal reload, navigation or close runs
`pagehide` first and clears it; a process kill runs nothing at all — so **a beat still in
storage on load means the last view was killed**. Three details made it trustworthy rather
than merely suggestive, and all three are easy to leave out: a second marker that is never
cleared separates "first view in this tab" from "previous view exited cleanly" (without it a
first visit reports `clean`, which is not false but is not an observation either); `pageshow`
re-arms the beat, or a bfcache restore reads as a crash on the following load; and every
storage access is wrapped, because Safari throws on `sessionStorage` outright in Lockdown
Mode. It published `data-prev-end` on `<html>` beside the visible line, the way `data-eaten`
and `data-voyage-depart` do, so Playwright could assert it.

It is in the git history if it is wanted again. Do not re-add it speculatively — a diagnostic
nobody is currently reading is just a `setInterval` and a line of chrome on the page.

---

