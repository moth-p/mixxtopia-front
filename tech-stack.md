# Tech Stack — NMIXX Branding Site

## 1. Stack

| Layer | Choice | Version | Notes |
| --- | --- | --- | --- |
| UI | React | 19 | Function components + hooks only |
| Language | TypeScript | 5.7 | `strict: true`, `noEmit` |
| Styling | Tailwind CSS | v4 | Via `@tailwindcss/postcss` (`postcss.config.mjs`) — **no Tailwind config file** |
| Framework | Next.js | 16 | App Router, `output: 'export'`, `distDir: 'dist'`; static export. Replaced Vite. |
| Build | Vite | 8 | Dev dependency only: Vitest and `vite preview`; `@` → `src/` alias in `vite.config.ts` |
| Formatting | oxfmt | 0.2 | `npm run format` |
| Runtime | Node >= 22.12 / npm | | Floor set by Vite 8 / Next 16; recorded in `package.json` `engines` |

**Zero runtime dependencies beyond React.** No router, no state library, no UI kit, no
CSS-in-JS, no icon package (icons are inline SVG). Keep it that way unless there is a
concrete reason not to.

### Scripts

```bash
npm run dev        # next dev on port 8443
npm run typecheck  # next typegen && tsc --noEmit
npm run build      # typecheck, then next build
npm run preview    # serve dist/
npm run format     # oxfmt
```

---

## 2. The design system

This is the most important section. **The previous version of this app carried ~120 inline
`style={{}}` props fed by two 33-key JavaScript colour objects.** Every theme change
re-rendered the entire tree, and Tailwind's design tokens were bypassed completely. That
has been replaced with a two-layer CSS token architecture.

### 2.1 Architecture

All of it lives in **`src/index.css`**.

```
Layer 1   Raw values on :root and [data-theme="dark"]
          --surface-page, --ink, --line, --grid-1, ...
                    │
                    ▼
Layer 2   @theme inline maps them into Tailwind's namespaces
          --color-page: var(--surface-page)
                    │
                    ▼
Utilities bg-page, text-ink, border-line, ...
```

```css
:root                  { --surface-page: #f4f6ff; --ink: #080f28; }
[data-theme='dark']    { --surface-page: #050a14; --ink: #e8eeff; }

@theme inline {
  --color-page: var(--surface-page);
  --color-ink:  var(--ink);
}
```

### 2.2 Why `@theme inline` and not `@theme`

**This is the load-bearing detail.** A plain `@theme` block *snapshots* the value at build
time, so `bg-page` would compile to a fixed hex and would **not** follow a runtime theme
swap. `@theme inline` emits `var(--token)` at the use site instead:

```css
.bg-page { background-color: var(--surface-page) }   /* ✅ live, follows data-theme */
```

If you add a themed colour with plain `@theme`, dark mode will silently stop working for it.

### 2.3 How theming actually switches

`ThemeProvider` writes **one attribute** — `data-theme` on `<html>` — plus `color-scheme`.
CSS does the rest. **A theme switch causes no re-render of the component tree**, because no
component reads a colour value in JS.

The `dark:` variant is also wired up, for the rare case where a token is not the right tool:

```css
@custom-variant dark (&:where([data-theme='dark'], [data-theme='dark'] *));
```

### 2.4 Token reference

| Group | Tokens | Utilities |
| --- | --- | --- |
| Brand (theme-independent) | `brand`, `brand-mid`, `brand-light` | `text-brand`, `border-brand-mid`, … |
| Surfaces | `page`, `alt`, `card`, `card-alt`, `card-deep`, `nav`, `media` | `bg-page`, … |
| Overlays | `overlay-strong`, `overlay`, `overlay-soft`, `overlay-faint` | `bg-overlay`, … |
| Text (bright → dim) | `ink`, `ink-muted`, `ink-label`, `ink-dim`, `ink-faint`, `ink-ghost` | `text-ink`, … |
| Borders (strong → faint) | `line-nav`, `line`, `line-soft`, `line-muted`, `line-faint` | `border-line`, … |
| Accents | `section-num`, `tab-active`, `chip` | `text-section-num`, `bg-chip` |
| Type | `font-title` (Pixelify Sans), `font-body` (Orbitron) | `font-title`, `font-body` |
| Tracking | `label`, `tag`, `badge`, `wordmark`, `tagline` | `tracking-wordmark`, … |
| Shadow | `shadow-lift` | `shadow-lift` |
| Animation | `scanline`, `blink`, `glitch`, `rotate-slow`, `rotate-reverse`, `rotate-inner`, `horz-scan` | `animate-glitch`, … |

Raw-only variables (no utility; used directly via `var()` or arbitrary syntax):
`--glow-title`, `--glow-mark`, `--deco-ring`, `--deco-ring-soft`, `--deco-diamond`,
`--deco-diamond-soft`, `--deco-crosshair`, `--nav-h`, `--sectionbar-h`, `--chrome-h`.

**Read from JavaScript, not CSS** — `--model-key`, `--model-fill`, `--model-rim`,
`--model-ambient` and their four `--model-*-intensity` companions light the WebGL
submarine. They are resolved with `getComputedStyle` instead of being consumed by a
utility, because a `THREE.Light` cannot take a CSS custom property. They are therefore
*not* registered in `@theme inline` — nothing generates a utility from them. See
`components/three/SubmarineCanvas.tsx`; §2.6 rule 1 still holds, since the hex stays here.

The only other token read this way is `--chrome-h`, in `flight/anchors.ts`: the submarine's
flight has to know how much of the viewport the fixed nav and section bar eat, and that is
a number, not a utility. Read it — do not hard-code 108 in a `.tsx`.

### 2.5 Custom utilities

| Utility | Purpose |
| --- | --- |
| `grid-bg` / `grid-bg-dense` / `grid-bg-coarse` | Blueprint grid at 48 / 24 / 80 px |
| `wire-corners` | Four corner brackets (see below) |
| `min-h-section` | `100vh` minus the fixed chrome |
| `section-anchor` | `scroll-margin-top` so headings clear the chrome |

**`wire-corners`** draws all four brackets as **eight background gradients on a single
`::before`**, replacing four absolutely-positioned `<div>`s per panel. The page renders ~25
panels, so this removes ~100 DOM nodes. Tune per instance with `--wire-color`,
`--wire-size`, `--wire-weight`.

### 2.6 Rules for contributors

1. **Never write a hex or `rgba()` in a `.tsx` file.** Add a token to `index.css` instead.
   Currently enforced by convention — `grep -rn '#[0-9a-fA-F]\{3,6\}' src/**/*.tsx` returns
   nothing, and it should stay that way.
2. **Prefer a utility class over `style={{}}`.** Only four inline `style` props remain, and
   each passes a *computed runtime value* — a CSS custom property, a per-item rotation, a
   per-item pixel size. That is the intended escape hatch; hardcoded design values are not.
3. **Pass brand colours as an `Accent` slot**, not a colour string. `Accent` is
   `'brand' | 'brand-mid' | 'brand-light'`; `accentVar()` in `theme/accent.ts` resolves it to
   `var(--brand-*)`. This keeps `data/` free of presentation values.
4. **Hover and other pure-visual state belongs in CSS**, not React state. Use `group` /
   `group-hover:`. `MemberCard` previously held a `hovered` boolean and re-rendered on every
   pointer enter and leave.
5. **Do not create a `tailwind.config.js`.** Tailwind v4 is configured entirely in CSS.
6. Watch for **utility collisions** when a component sets a default and a caller overrides it
   (e.g. `size-2` vs `size-1.5` — CSS order decides, not prop order). Expose a prop instead.
7. **`@import` statements come first in `index.css`.** CSS requires it — `@import
   'tailwindcss'` and `@import 'animate.css/animate.min.css'` are lines 1–2, and any
   `@font-face` or other rule must follow them.

---

## 3. Project structure

```
next.config.ts                Next.js config — static export, distDir 'dist', basePath
postcss.config.mjs            Tailwind v4 via @tailwindcss/postcss
package.json                  Dependencies + the dev / build / typecheck / preview / format scripts
vite.config.ts                only the `@` -> src/ alias and preview host/port (Vitest, `vite preview`)

src/
  app/                        layout.tsx (<head>, pre-paint scripts), page.tsx, ClientApp.tsx (ssr:false loader)
  base.ts                     BASE_URL ('/'), equal to next.config basePath
  App.tsx                     ThemeProvider + LoadingProvider + Shell (nav, main, footer)
  index.css                   ★ The entire design system
  types.ts                    Theme, SectionKey, Accent, Member, SectionTab

  theme/
    ThemeProvider.tsx         Context, persistence, OS sync, data-theme writer
    accent.ts                 accentVar(): Accent -> var(--brand-*)

  data/                       ★ All copy and content. No presentation values.
    site.ts                   Wordmark, taglines, boot lines, stats, video, HUD labels
    members.ts                The six member records

  hooks/
    useActiveSection.ts       IntersectionObserver scroll-spy + smooth jump

  components/
    ui/                       Presentational primitives
      WireBox.tsx             Bracketed panel (polymorphic via `as`)
      GridLabel.tsx           Small uppercase HUD caption
      SectionHeader.tsx       Numbered section masthead
      ScanLine.tsx            CRT sweep
      Dot.tsx                 Status dot (blink / glow variants)
    layout/                   App chrome
      Nav.tsx, SectionBar.tsx, Footer.tsx, ThemeToggle.tsx

  sections/                   Home-page sections, one file each
    AnimationSection.tsx      01 VISUAL  — boot terminal + wordmark
    ConceptSection.tsx        02 CONCEPT — copy panels + orbital diagram + stats
    MembersSection.tsx        03 MEMBERS — roster grid
    AlbumsSection.tsx         04 ALBUMS  — 3D album ring
    GallerySection.tsx        05 GALLERY — scroll-pinned full-bleed slide reel

  views/
    HomePage.tsx              SectionBar + the five sections — the only page
```

**Layering rule:** `views → sections → components → {data, theme, hooks, types}`.
Nothing lower imports from something higher. `data/` and `types.ts` import nothing from the
app.

---

## 4. Conventions

- **Named exports everywhere except `App.tsx`**, which stays a default export (`ClientApp.tsx`
  imports it as one).
- **Imports use the `@/` alias**, not relative `../../` paths.
- **Content goes in `data/`**, not in JSX. Sections read from `site.ts` / `members.ts`.
  The one exception is `ConceptSection`'s copy panels, which contain inline markup.
- **Apostrophes**: use double-quoted strings (`"We're here"`) or escape them. An unescaped
  apostrophe in a single-quoted string breaks the build.
- **Effects clean up.** Every `setTimeout` / `setInterval` / observer / listener is torn down.
- **Effect dependencies are honest.** Array/object dependencies are hoisted to module scope
  (see `SECTION_KEYS` in `HomePage.tsx`) rather than silenced with an empty dep array.

---

## 5. Performance notes

| Decision | Why |
| --- | --- |
| Theme via CSS attribute, not React state | Theme switch = zero component re-renders |
| `wire-corners` as one pseudo-element | ~100 fewer DOM nodes |
| Hover via `group-hover:` | No re-render on pointer move |
| Fonts via `<link rel="preconnect">` in `app/layout.tsx` | CSS `@import` is render-blocking and serialises the font fetch behind the stylesheet fetch |
| Inline pre-paint theme script | No flash of wrong theme |
| Single shared `IntersectionObserver`, collapsed to a probe line | One observer instead of five, and immune to an occluded sticky section |
| `loading="lazy"` on the gallery and roster images | Both sit below the fold |
| The reel samples scroll into one rAF and stores only the active index in React | Six renders across the section, not sixty a second |
| Parallax derived in CSS from one `--reel-offset` | One property write a frame however many layers |
| `prefers-reduced-motion` guard | Stops seven infinite animations for users who ask |

Production output is ~214 KB JS (67 KB gzip) and ~33 KB CSS (7 KB gzip).

---

## 6. Verification

```bash
npm run typecheck   # must be clean
npm run build       # must succeed
```

There is **no test suite**. Changes are verified by typecheck, build, and manual review in
the dev server. When touching theming, check both themes *and* a reload with
`localStorage` cleared.
