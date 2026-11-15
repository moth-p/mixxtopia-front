import '@/index.css'
import { BASE_URL } from '@/base'
import type { ReactNode } from 'react'

// The two pre-paint scripts, held as strings and injected as plain inline
// <script>s in <head>: no src, async, defer or type=module, so they run during
// parsing, before first paint and before any React code exists. Their text is
// the same text index.html carried under Vite.
const LANG_SCRIPT = `
      (function () {
        var lang = 'zh-TW'
        try {
          var stored = localStorage.getItem('nmixx-lang')
          if (stored === 'en' || stored === 'zh-TW' || stored === 'ko') lang = stored
        } catch (e) {
          lang = 'zh-TW'
        }
        document.documentElement.lang = lang
        document.documentElement.dataset.lang = lang
      })()
    `

const THEME_SCRIPT = `
      (function () {
        try {
          var stored = localStorage.getItem('nmixx-theme')
          var theme =
            stored === 'light' || stored === 'dark'
              ? stored
              : window.matchMedia('(prefers-color-scheme: dark)').matches
                ? 'dark'
                : 'light'
          document.documentElement.dataset.theme = theme
          document.documentElement.style.colorScheme = theme
        } catch (e) {
          document.documentElement.dataset.theme = 'light'
        }
      })()
    `

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // suppressHydrationWarning: the pre-paint scripts write `lang`, `data-lang`,
    // `data-theme` and `style` onto <html> before React sees it.
    <html lang="zh-TW" suppressHydrationWarning>
      <head>
        <title>Mixxtopia</title>
        {/*
          The tab icon. `BASE_URL` rather than a leading slash.

          That was load-bearing while the site was also published to GitHub Pages
          from the `/mixxtopia-front/` subpath, where `/img/favicon.ico` resolves
          against the DOMAIN root and 404s in production while looking perfect
          locally. That host is retired: Cloudflare Pages serves from the root and
          `src/base.ts` hard-codes `BASE_URL = '/'`, so this resolves to `/` and
          the trap is closed.

          It stays because it costs nothing and it is the one thing that would let a
          subpath host work again without rewriting every asset URL on the site -
          the same call `MODEL_URL` in `SubmarineCanvas.tsx` makes.
        */}
        <link rel="icon" type="image/x-icon" href={`${BASE_URL}img/favicon.ico`} />
        <meta name="robots" content="noindex, nofollow" />
        <meta
          name="description"
          content="Showcases the KPOP group NMIXX with member info, concept details, and videos while offering an integrated online shop for fans to explore and purchase merchandise."
        />
        <meta property="og:title" content="Mixxtopia" />
        <meta
          property="og:description"
          content="Showcases the KPOP group NMIXX with member info, concept details, and videos while offering an integrated online shop for fans to explore and purchase merchandise."
        />

        {/* Fonts: preconnect + async stylesheet beats a render-blocking CSS @import. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/*
          FOUR families on ONE link, deliberately. Google's css2 endpoint honours
          every `family=` param; the one-family-per-URL limit documented in CLAUDE.md
          is a FONTSHARE quirk and does not apply here. Do not "fix" this by
          splitting it - Pixelify and Orbitron have shared this link from the start.

          Noto Sans TC and KR are the CJK half of every font token's fallback stack:
          the four display faces are Latin-only, so without these, 繁中 and 한국어
          land on whatever the OS happens to have. They cost an English reader
          NOTHING - Google serves them subsetted by `unicode-range`, so a page that
          renders no CJK glyph downloads no CJK font file. That is why they are
          loaded unconditionally rather than switched on `data-lang`.

          TC BEFORE KR in the CSS stacks, not here: Noto Sans KR also carries Han
          glyphs, so KR-first would set Chinese in Korean Han forms. See `index.css`.
        */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;500;600;700&family=Orbitron:wght@400;500;600;700;800;900&family=Noto+Sans+TC:wght@400;500;700&family=Noto+Sans+KR:wght@400;500;700&display=swap"
        />

        {/* Array (Fontshare) — the marquee band's display face. Same pattern, other host. */}
        <link rel="preconnect" href="https://api.fontshare.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://api.fontshare.com/v2/css?f[]=array@400,700&display=swap"
        />

        {/*
          Neco (Fontshare) - the ALBUMS wordmark, the EVENTS title and the EVENTS
          frame headings.

          A SEPARATE link on purpose: the API honours only the FIRST `f[]` and
          silently drops the rest, so folding this into the Array URL above would
          quietly serve one family and not the other, with no error anywhere. That
          limit is per FAMILY, not per face - two weights inside ONE `f[]` are both
          served, which is what this asks for and what was checked against the live
          endpoint before it was written.

          `501` is Medium Italic and `701` is Bold Italic, and those two faces are
          ALL that is loaded - which is why the WEIGHT CLASS at a call site is now
          load-bearing: `font-medium` selects 500, `font-bold` selects 700.

          Omit it and CSS weight matching resolves 400 to the NEARER face, 500 - so
          a wordmark that loses `font-bold` silently renders Medium. Measured: the
          EVENTS title goes 458px -> 437px, same face, wrong weight. Before this
          link asked for two faces there was only one to match and the class could
          not change anything, so this hazard is new.

          It does NOT fall back to Pixelify Sans, and an older comment here said it
          did. Font matching exhausts the faces WITHIN a family before moving to the
          next family in the stack, so with 701 alone even a bare `font-display`
          rendered Neco 701. Verified both ways in a browser.
        */}
        <link
          rel="stylesheet"
          href="https://api.fontshare.com/v2/css?f[]=neco@501,701&display=swap"
        />

        {/*
          Resolve the language before first paint, for the same reason the theme is
          resolved below: the alternative is a flash of the wrong language before
          React mounts.

          It reads a STORED choice and nothing else — there is deliberately no
          `navigator.languages` sniffing, so the site opens in 繁中 for everybody
          until a visitor picks otherwise. `LangProvider` says why, and says why the
          opening language is not the same thing as the language the copy is
          authored in, which is still English.

          `'zh-TW'` here is `INITIAL_LANG` in `i18n/resolve.ts`, duplicated because
          no module has run yet at this point - which is the entire reason this
          script is inline. Change one and change the other, or the bootstrap paints
          one language and React swaps to another on mount.

          It writes `lang` as well as `data-lang`: `lang` is what makes the engine
          break Chinese between characters and pick the right Han forms, and it is
          wrong from the first paint if only the data attribute is set. That now
          matters on the DEFAULT page rather than only after a switch.
        */}
    
        <script dangerouslySetInnerHTML={{ __html: LANG_SCRIPT }} />

        {/* Resolve the theme before first paint so there is no flash of the wrong theme. */}
    
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
