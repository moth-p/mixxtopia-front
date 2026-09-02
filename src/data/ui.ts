import type { Localized } from '@/types'

/**
 * Copy that belongs to the CHROME and to individual components rather than to a
 * section's content — button labels, field names, HUD captions, and the
 * `aria-label`s on the controls.
 *
 * It lives here for the same reason the rest of the copy does: `data/` is the
 * only place words are written. Before multilingual these were literals sitting
 * in JSX, which was fine while there was one language and is not once there are
 * three — a translator should never have to open a component.
 *
 * `aria-label`s are translated alongside the visible text on purpose. A screen
 * reader on the 繁中 page announcing "Close album details" in English is a page
 * that is only half translated, and the cost is a handful of short strings.
 *
 * NOT here, deliberately, and listed so nobody goes looking: the section
 * HEADINGS (`title` / `accentTitle`, the section's name in a Latin-only face),
 * the boot terminal (`BOOT_LINES` / `LOADING` in `site.ts` — machine output),
 * section 01's HUD, and the marquee phrase. See the note at the top of
 * `site.ts`, which is also where the strings that ARE translated but belong to
 * a section rather than to the chrome live — the six tab labels, the eyebrow
 * topics and the ALBUMS hint.
 *
 * `UI_FIXED` below holds the labels that live in this file but stay English.
 */
export const UI = {
  /* ---- chrome ---- */
  themeLight: { en: 'LIGHT', 'zh-TW': '淺色', ko: '라이트' },
  themeDark: { en: 'DARK', 'zh-TW': '深色', ko: '다크' },
  themeToLight: {
    en: 'Switch to light mode',
    'zh-TW': '切換至淺色模式',
    ko: '라이트 모드로 전환',
  },
  themeToDark: {
    en: 'Switch to dark mode',
    'zh-TW': '切換至深色模式',
    ko: '다크 모드로 전환',
  },
  /**
   * The language control's own label. The OPTIONS inside it are not here — each
   * language is offered under its own name, which is `LANG_LABELS` in
   * `i18n/resolve.ts` and is the one piece of copy that must not change with the
   * current language.
   */
  languageLabel: { en: 'Language', 'zh-TW': '語言', ko: '언어' },
  sectionsNav: { en: 'Sections', 'zh-TW': '章節', ko: '섹션' },
  /**
   * The footer's go-to-top chip. The VISIBLE word on that button is `TOP` and
   * stays English in `UI_FIXED` below — this is the `aria-label`, and it is
   * translated for the reason the header of this file gives.
   */
  backToTop: { en: 'Back to top', 'zh-TW': '回到頂端', ko: '맨 위로' },

  /* ---- 03 MEMBERS ---- */
  realName: { en: 'REAL NAME', 'zh-TW': '本名', ko: '본명' },
  position: { en: 'POSITION', 'zh-TW': '擔當', ko: '포지션' },
  born: { en: 'BORN', 'zh-TW': '生日', ko: '생년월일' },
  profile: { en: 'PROFILE', 'zh-TW': '簡介', ko: '프로필' },
  /**
   * Takes the member's name, which is a proper noun and so is NOT translated —
   * it is substituted at the call site. A template rather than three
   * concatenations, because the name does not sit in the same place in every
   * language: Chinese and Korean both put it before the verb.
   */
  closeMemberDetails: {
    en: 'Close {name} details',
    'zh-TW': '關閉 {name} 的詳細資料',
    ko: '{name} 상세 정보 닫기',
  },
  /**
   * The catch-game's `aria-label`s.
   *
   * The game's VISIBLE words are all in `UI_FIXED` below — they are HUD, in the
   * boot log's register. These are not: a screen reader on the 繁中 page
   * announcing "Move left" in English is the half-translated page the header of
   * this file rules out, and it is the same split `goTop` / `backToTop` already
   * carries. The button that opens the game is the one item with both, because
   * `PLAY A GAME` is a label and "start the catch game" is a description.
   */
  playGame: { en: 'Play the catch game', 'zh-TW': '開始接接看小遊戲', ko: '캐치 게임 시작' },
  moveLeft: { en: 'Move left', 'zh-TW': '向左移動', ko: '왼쪽으로 이동' },
  moveRight: { en: 'Move right', 'zh-TW': '向右移動', ko: '오른쪽으로 이동' },
  pauseGame: { en: 'Pause the game', 'zh-TW': '暫停遊戲', ko: '게임 일시정지' },
  resumeGame: { en: 'Resume the game', 'zh-TW': '繼續遊戲', ko: '게임 계속하기' },
  /** Announced on the stage itself, so the run has a name in the accessibility tree. */
  gameStage: { en: '{name} catch game', 'zh-TW': '{name} 的接接看小遊戲', ko: '{name} 캐치 게임' },

  /* ---- 04 ALBUMS ---- */
  albumCarousel: { en: 'Album carousel', 'zh-TW': '專輯輪播', ko: '앨범 캐러셀' },
  closeAlbumDetails: {
    en: 'Close album details',
    'zh-TW': '關閉專輯詳細資料',
    ko: '앨범 상세 정보 닫기',
  },
  trackList: { en: 'TRACK LIST', 'zh-TW': '曲目', ko: '트랙 리스트' },
  /** Marks the lead single in a track list. */
  titleTrack: { en: 'TITLE', 'zh-TW': '主打', ko: '타이틀' },

  /* ---- 05 EVENTS ---- */
  noSignal: { en: 'NO SIGNAL', 'zh-TW': '無訊號', ko: '신호 없음' },
} satisfies Record<string, Localized>

/**
 * Labels that stay ENGLISH in every language.
 *
 * A separate export rather than three `Localized` entries repeating the same
 * string three times, because the TYPES then carry the intent: a `string` here
 * cannot be passed to `t()` and a `Localized` in `UI` above cannot be rendered
 * without it, so neither group can drift into the other by accident.
 *
 * They are instrument labels rather than prose — the group's own terminology and
 * the HUD's, in the same register as the boot log and section 01's captions,
 * which are excluded for the same reason. The member modal is the clearest case
 * of the split: `Member.role` renders in English while the field labels around
 * it (`REAL NAME`, `POSITION`, `BORN`, `PROFILE`) DO follow the language — and
 * three of those four are `sr-only` now, which changes where they are painted
 * and nothing about which group they belong to. Do not "finish" it in either
 * direction.
 *
 * `MEMBER UNIT` used to be here too, the stamp in the modal's top-right corner.
 * It was dropped from both the profile header and the catch-game's chrome band
 * together, and the key went with it rather than being left unused.
 *
 * `Member.role` belongs to this group too; it stays in `data/members.ts`, where
 * the value already lived. `ALBUMS_HINT` used to be named here as well and is
 * NOT in this group any more: it is an instruction rather than a label — the
 * only affordance the ring has for a touch reader — so it has to be understood
 * rather than merely recognised, and it is translated in `site.ts`.
 */
export const UI_FIXED = {
  /* ---- chrome ---- */
  /** The go-to-top chip's visible glyph. Its `aria-label` IS translated, above. */
  goTop: 'TOP',

  /* ---- 03 MEMBERS ---- */
  totalUnits: 'TOTAL UNITS',
  clickMe: 'Click Me!',

  /* ---- 03 MEMBERS — the catch-game ---- */
  /**
   * Everything the game SAYS. All of it stays English, and it belongs to this
   * group rather than to `UI` for the reason the block comment above gives: a
   * score readout, a countdown and a WIN/LOSE stamp are instrument output, in
   * the same register as `TOTAL UNITS` and the boot log's `OK`. The words the
   * reader needs in order to *operate* it — the arrow buttons' descriptions —
   * are translated, in `UI` above.
   *
   * `CATCH` and `AVOID` head the two rows of the pre-game legend, which is the
   * only thing that tells a player what she is chasing before it starts falling.
   * At the start score a single bomb ends the run, so the hazard must not be a
   * surprise — the legend is part of the rules rather than decoration.
   */
  playAGame: 'PLAY A GAME',
  gamePause: 'PAUSE',
  gameResume: 'RESUME',
  gamePaused: 'PAUSED',
  gameCatch: 'CATCH',
  gameAvoid: 'AVOID',
  gameGo: 'GO!',
  gameScore: 'SCORE',
  gameWin: 'WIN!',
  gameLose: 'LOSE',
  gameAgain: 'PLAY AGAIN',
  gameBack: 'BACK',
} satisfies Record<string, string>

/**
 * Fill a `{name}`-style placeholder.
 *
 * One tiny helper rather than string concatenation at the call site, because the
 * substitution point moves between languages — see `closeMemberDetails`.
 */
export function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) => values[key] ?? match)
}
