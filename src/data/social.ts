import {
  INSTAGRAM_ICON,
  SPOTIFY_ICON,
  X_ICON,
  YOUTUBE_ICON,
} from "@/data/social-icons"
import type { IconifyIcon } from "@iconify/react/offline"

export interface SocialLink {
  /** Shown under the mark, in the HUD's caption style. */
  label: string
  href: string
  icon: IconifyIcon
}

/**
 * Where section 06 sends you once the submarine has left.
 *
 * The official accounts, in the order they are read: listen, follow, watch.
 * Every one opens in a new tab — this is the end of the page, not a detour
 * through it, and nothing here should throw away the reader's scroll position.
 *
 * URLs rot. Spotify and YouTube are the brittle two, because both are opaque
 * ids rather than handles: there is no way to tell from reading them that they
 * still point at the right artist, and no build step can check. If one ever
 * 404s, that is the reason.
 */
export const SOCIALS: SocialLink[] = [
  {
    label: "SPOTIFY",
    href: "https://open.spotify.com/artist/28ot3wh4oNmoFOdVajibBl",
    icon: SPOTIFY_ICON,
  },
  { label: "X", href: "https://x.com/NMIXX_official", icon: X_ICON },
  {
    label: "INSTAGRAM",
    href: "https://www.instagram.com/nmixx_official/",
    icon: INSTAGRAM_ICON,
  },
  {
    label: "YOUTUBE",
    href: "https://www.youtube.com/channel/UCnUAyD4t2LkvW68YrDh7fDg",
    icon: YOUTUBE_ICON,
  },
]

/** The dock's label and the button on it. */
export const VOYAGE_DOCK = {
  label: "DOCK :: BAY 06",
  cta: "GO",
} as const
