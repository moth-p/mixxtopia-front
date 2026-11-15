# Multilingual, and the webfonts

Split out of `CLAUDE.md`, which keeps the rules that bind from outside — `Localized<T>` makes
a missing locale a compile error, and `typecheck` is what proves every locale is complete.
Read this before adding copy, adding a language, or touching a `<link>` in `app/layout.tsx`.

---

## Multilingual

Three languages: **English (the source), 繁體中文 (zh-TW) and 한국어 (ko)**. `LangProvider`
mirrors `ThemeProvider` almost exactly — context, `localStorage['nmixx-lang']`, an attribute
on `<html>`, and a pre-paint inline script in `app/layout.tsx` (it lived in `index.html` under Vite) so there is no flash of the wrong
language.

**Resolution is stored → `zh-TW`, and the missing step is deliberate.** There is no
`navigator.languages` sniffing: the site opens in 繁中 for everybody until a visitor picks
otherwise. That is where this parts company with `ThemeProvider`, which does follow the OS —
a wrong theme is a preference, a wrong language is a page you cannot read on arrival, so the
opening language is a decision the site makes rather than one it infers from a header. Do not
"improve" this by adding detection back.

**The opening language and the source language are two different jobs, and two constants.**
`i18n/resolve.ts` holds both: `INITIAL_LANG` (`zh-TW`) is what an arriving visitor sees, and
`DEFAULT_LANG` (`en`) is what `localize()` falls back to for a locale that somehow does not
resolve — which has to stay English, because English is the authored copy and the version that
is always complete. Fold them into one and a missing Korean string renders as Chinese. The
opening language **used to be English** on exactly the "authored copy" argument above; that was
changed on request, and the argument survives intact on `DEFAULT_LANG` where it belongs.

`app/layout.tsx`'s bootstrap holds `'zh-TW'` as a literal because no module has run at that point —
the same unavoidable duplication `STATIC_REEL_QUERY` has against `styles/features/events.css`.
Change one and change the other, or the pre-paint script paints one language and React swaps to
another.

The control is a **drop menu** in the nav (`LangToggle`), beside the theme toggle: the trigger
shows the current language and the panel lists all three. Only one label is ever in the bar,
so the control stays one short label wide however many languages there are — a segmented group
showing all three was the first design, and it fit 375px with only 20px to spare.

**A language switch does NOT keep the reader's place, and that is a reversal.** English runs
about twice the height of 繁中 in CONCEPT's panels and in a member bio, so the sections above
the reader grow on a switch and the page jumps under them. `LangProvider` used to correct for
that — it snapshotted the section the reader was in and its offset *before* the state change and
put it back in a `useLayoutEffect` on `lang`, measured with `flowTop()` so ALBUMS' sticky rect
could not lie about it. That was **removed on request**: the jump is acceptable, and the
correction is a scroll nobody asked for. The provider now only writes the attributes and
persists the choice. Do not add the anchor back without being asked.

**A language switch DOES re-render, and that is the one place this differs from the theme.**
CSS can re-skin the page on its own; it cannot swap prose. So components genuinely consume
the context, and the rule that protects `SubmarineCanvas` is simply that it must never call
`useT()` — it owns a WebGL context and carries no copy. A context change re-renders only its
actual consumers, so the canvas is safe where it sits.

**Locale lives on the FIELD, not in a parallel file per language.** A translatable field is
`Localized<T> = Record<Lang, T>` right where it already was, in `data/`. The alternative —
`i18n/zh-TW.ts` mirroring the data's shape — duplicates the *structure*, so an album or a
slide added in English can go silently missing in Korean. Here that is a compile error,
because `Record<Lang, T>` has no optional members: **`npm run typecheck` is what proves every
locale is complete.** It also keeps everything that is not copy — ids, filenames, dates,
`accent` and `tone` slots — single-valued, so a load-bearing filename cannot drift between
languages. (The example this used to give was `slide-2-photo.JPG`'s uppercase extension; the
WebP conversion retired that particular hazard, but the argument is about filenames in
general and still stands.)

Resolution is at the call site through `useT()`, `accentVar()`'s idiom one layer over:
`{t(member.role)}`. `localize()` beside it is the pure, React-free form.

`Localized` is generic because CONCEPT's panels are `ReactNode`. Their copy carries inline
`<Hi>` emphasis and **which phrase is emphasised moves between languages**, so splitting the
string around a marker would force all three to share one word order.

### What is deliberately NOT translated

Section **01 VISUAL**, the **boot terminal** (`BOOT_LINES` / `LOADING` — it reads as machine
output, and a log that says `OK` in three languages stops reading as one), **every
`SectionHeader`'s `title` and `accentTitle`**, the **marquee**, **EVENTS' slide `eyebrow`,
`heading` and `label`**, and all **proper nouns**.
That last one takes `data/albums.ts` out entirely: album titles, track titles and `korean` are
all names. It also keeps NMIXX, NSWER, MIXX POP, JYP and the campaign titles Latin *inside*
the translated prose — they read as untranslated because they are.

**Three things came OFF that list, and the line they draw is name versus caption.** A section's
display heading is its NAME, set in a Latin-only face; the words a reader *navigates* by are
captions about it, and those are translated: the six **section-bar tab labels**
(`SECTION_TABS[].label`, including BON VOYAGE → 啟航 / 출항), the **eyebrow's topic** — the part
after `SECTION xx ::` — and **`ALBUMS_HINT`**, which is the only affordance the ring has for a
touch reader and so has to be understood rather than recognised. Section 06 is therefore no
longer wholly excluded: its eyebrow follows the language while everything else in it does not.

**The `SECTION xx ::` prefix itself stays English, and `SectionHeader` composes it.** The
component already takes `num` for the ghost numeral, so it takes a localized `topic` and builds
the caption from the two — the number is written once per section rather than twice, and the
caption cannot drift out of step with the numeral beside it. `sectionEyebrow(num, topic)` is
exported from the same file for `EventsTitle`, which renders the same caption over the reel's
title slide and has no `SectionHeader` to get it from. That eyebrow goes through
**`ScrambleText`**, which decodes a string as one run and preserves character count — not
`ScrambleWords` — so translating it needed no segmenter work at all, and `EventsTitle`'s
module-scope `planWords` call for the English display lines is untouched.

The exclusions are recorded at the top of `data/site.ts` and `data/ui.ts` so nobody
"completes" them by mistake. `MARQUEE_PHRASE` being out is also why `--font-marquee` is the
one font stack with no CJK fallback.

Chrome and component labels that used to be literals in JSX now live in **`data/ui.ts`** —
`data/` stays the only place words are written, and a translator never has to open a
component. `aria-label`s are translated with the visible text: a 繁中 page announcing "Close
album details" in English is half-translated.

**繁中 is the source for the member bios, and all three now carry the same detail.** The 繁中
is written by hand and both 한국어 and English follow it in full. The English used to be the
shorter original, left that way by request — that was **reversed**, so an `en` or `ko` running
short of its 繁中 is now a bug rather than the intent. Read the Chinese when you touch one of
the three, and move all three together.

Length costs no layout: the modal's profile pane scrolls, and it carries the same chevron cue
`AlbumPopover`'s track list does — one `useScrollHint` keyed on the member (a language switch
swaps the whole bio with no scroll event to re-measure from), and a row gated on `overflows`
rather than `showHint` so reaching the bottom does not collapse it and jump the panel shorter
under the cursor. The chevron is `text-ink-label` rather than the member's accent, for the
reason the `<h3>` beside it already gives.

**Some labels stay English, and they are a separate export rather than three copies of one
string.** `UI_FIXED` in `data/ui.ts` holds `TOTAL UNITS`, `Click Me!` and the catch-game's own
words (`PLAY A GAME`, `PAUSE`, `CATCH` / `AVOID`, `SCORE`, `WIN!` / `LOSE`);
`Member.role` and `ALBUMS_HINT` stay plain strings in their own data files. `MEMBER UNIT` was
there until the modal's corner stamp was dropped, and the key went with it. These are
instrument labels and the group's own terminology, in the same register as the boot log — the
roles in particular are the same words on every fansite in every language, and translating
them makes the card look translated rather than read better.

The split is enforced by the types: a `string` in `UI_FIXED` cannot be passed to `t()`, and a
`Localized` in `UI` cannot be rendered without it, so neither group drifts into the other.
**MEMBERS is deliberately mixed** — the role value is English while the field labels around it
(`REAL NAME`, `POSITION`, `BORN`, `PROFILE`), the bio, the flag `alt`s and the close
`aria-label` all follow the language. Three of those four labels are `sr-only` now, which
changes where they are painted and nothing about which group they belong to. Do not "finish"
that in either direction.

### EVENTS is mixed-language, and the segmenter has to know

Only a slide's **`body`** and the photo/video **`alt`s** are localized. The `eyebrow`,
`heading` and `label` are plain strings and stay English: they are instrument captions in the
boot log's register — `FRAME 01`, a three-word frame title, `MEMORABLE :: TRIPS` — and the
body is the only real prose on a slide.

That makes one copy block mixed-language, and all four parts share a **single**
`useTypewriter` stagger. So **`planWords` takes a language per PART**, not one per block. Get
this wrong and the English parts are pushed through `Intl.Segmenter` as Chinese and joined
with the empty separator, so the heading loses its spaces: `World Tour Launch` renders as
`WorldTourLaunch`. `planWords` returns `separators` alongside `words` for the same reason it
returns `total` — a caller must not be able to pair a word list with the wrong gap.

### Word segmentation is the load-bearing part

`ScrambleWords` used to run `text.split(' ')` while its caller ran the same split *again* to
size `useTypewriter`. Two independent splits agree only until they don't — and
**Traditional Chinese has no spaces**, so `split(' ')` returns a whole paragraph as one word:
the block would appear at once instead of typing, and GSAP would churn the entire paragraph.

`i18n/segment.ts` now owns the one definition of a word. `planWords()` returns the words
**and** the count from a single pass, and the caller hands the same array to both — so they
cannot disagree by construction. `en` and `ko` keep `split(' ')` byte-for-byte (Korean is
space-delimited), which is what makes it provable that none of the reel's measured timings
moved. `zh-TW` uses `Intl.Segmenter` (platform API, no dependency; `ES2022.Intl` is in
`tsconfig`'s `lib` for the type alone, `target` stays ES2020).

**Trailing whitespace is lifted out of the word's box, and that one is a trap.** A Chinese
line contains real spaces around the Latin it embeds, and segmentation leaves them on the end
of the segment before them. Left inside the word's `inline-block` they are *stripped* — CSS
removes white space at the end of a line box, and that box is its own inline formatting
context — so `巡演 EPISODE` renders as `巡演EPISODE`. `ScrambleWords` splits the trailing
space off and renders it in the separator's place. It also keeps the gap out of the scramble,
which preserves character count and would otherwise churn the space into a visible glyph.
English words carry no trailing space, so nothing about English changed.

### Fonts

All four display faces are Latin-only. **Noto Sans TC and Noto Sans KR** are appended to
`--font-title`, `--font-body` and `--font-display`, **TC before KR** — Noto Sans KR also
carries Han glyphs, so KR-first sets Chinese in Korean Han forms.

They are fallbacks, never primary: per-character matching keeps Latin on Pixelify/Orbitron/Neco
and sends only CJK to Noto. **English pays nothing** — Google serves them subsetted by
`unicode-range`, so a page rendering no CJK glyph downloads no CJK file, which is why they are
loaded unconditionally rather than switched on `data-lang`. They ride the **existing** Google
Fonts `<link>`: css2 honours every `family=` param, and the one-family-per-URL limit documented
under Webfonts is a *Fontshare* quirk that does not apply there.

**What moved when the site started opening in 繁中** is who pays, not the arrangement. An
English reader still downloads no CJK file; it is now the *default* page that renders Han on
first paint and pulls the TC subset. That argues for loading them unconditionally rather than
against it — switching the `<link>` on `data-lang` would put the fetch after the pre-paint
script instead of alongside it, on the one language most visitors arrive in.

## Webfonts

Four families, from two hosts, all loaded in `app/layout.tsx` with `display=swap`. Google Fonts
serves Pixelify Sans (`--font-title`) and Orbitron (`--font-body`); Fontshare serves Array
(`--font-marquee`, the divider band) and **Neco** (`--font-display`, in two faces: Bold Italic
for the ALBUMS wordmark and the EVENTS title, Medium Italic for the five EVENTS frame headings,
and nothing else).

Two things about the Fontshare half are worth knowing before you touch it, because both fail
*silently* — the text simply renders in the fallback face, which looks like a webfont that did
not download rather than like a mistake in the markup.

- **The API honours only the FIRST `f[]` parameter and drops the rest.** Verified against the
  live endpoint: `?f[]=array@400,700&f[]=neco@701` returns Array alone, and the same URL with
  the two swapped returns Neco alone. So every family needs **its own `<link>`** — never fold a
  second one into an existing Fontshare URL. (One `preconnect` covers them all.) A quirk of the
  same endpoint: asking for Array also returns Telma's `@font-face` unasked. Harmless, since
  nothing references it and the file is never fetched.

  That limit is per **family**, not per face. Two weights inside ONE `f[]` are both served —
  `?f[]=neco@501,701` returns the pair — which is how `--font-display` carries two faces on a
  single `<link>`. Verified the same way.
- **`--font-display` loads only Neco's `501` and `701` faces**, i.e. 500 + italic and
  700 + italic, so the **weight class at the call site is what selects between them**:
  `font-medium` gets 500, `font-bold` gets 700. All four call sites carry `italic` plus one of
  the two, and say why — `AlbumRingTitle` and `EventsTitle` at 700, `SlideCopyBlock` and
  `StatementSlide` at 500.

  Omit the weight and CSS matching resolves 400 to the **nearer face, 500** — so a wordmark
  that loses `font-bold` silently renders Medium. Measured: the EVENTS title goes 458px → 437px,
  right family, wrong weight. That hazard is **new**. While `701` was the only face there was
  nothing for the class to choose between, which is why nothing caught it before.

  **It does not fall back to Pixelify Sans, and this file used to say it did.** Font matching
  exhausts the faces *within* a family before moving to the next family in the stack, so even
  with `701` alone a bare `font-display` rendered Neco 701 rather than the fallback. Verified
  in a browser both with one face loaded and with two. `italic` likewise selects nothing today,
  since both loaded faces are already italic — keep it for intent, and so an upright face added
  later is not silently slanted.

  The token itself is only the family name; weight and slant live at the call site. That is why
  adding Medium Italic changed the `<link>` and two classNames, and nothing in
  `styles/tokens/registry.css` but a comment.

Neco's shape is also load-bearing on the ALBUMS side: its ascenders rise *above* its own
capitals, and the wordmark is set mixed-case, so it has descenders that the old all-caps pixel
face did not. That is why `AlbumRingTitle`'s leading is `1` rather than `0.85`, and why
`--album-title-rise` is a **measured** number rather than the closed-form sum in its comment —
the formula gives where the line *box* ends, and the tails of `p` and `y` sit right on that
edge, so the front cover cut straight through them at the derived value.

**`--album-title-size`'s ceiling is a fit, not a taste call**, and it is the one number to
re-check if any of the ring's four geometry knobs move. `album-stage` is `overflow: hidden`, so
the wordmark has to live in the band between that clip edge and the top of the front cover —
**206px** on a wide screen, **114px** on a phone, both measured with the ring held at `0deg`.
Two lines at `leading-[1]` is a box of exactly `2 x --album-title-size`, which is what caps it
at `6rem` / `3rem`; at the old `6.5rem` the box overhung the clip edge by 2px.

Fit the **box**, not the ink. Neco's ink happens to sit ~13px inside its own line box at the
top, which is just enough to hide a box that overhangs — until `font-display: swap` paints the
Pixelify fallback first, whose caps fill the box, and the top of the word is visibly sliced for
as long as the swap takes. A wordmark that looks fine once loaded can still be cut on the way in.

