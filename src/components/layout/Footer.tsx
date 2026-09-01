import { GridLabel } from "@/components/ui/GridLabel";
import { SITE } from "@/data/site";
import { useReveal } from "@/hooks/useReveal";
import { useT } from "@/i18n/resolve";
import { useEffect } from "react";
import { GoTopButton } from "./GoTopButton";

/**
 * The page's foot, and the one thing that owns the go-to-top chip.
 *
 * The chip is `fixed` and belongs to the viewport rather than to this box, but
 * it is mounted from here rather than from `Shell` on purpose: `Shell` renders
 * `<SubmarineCanvas />`, which owns a WebGL context and must never re-render,
 * so the visibility flag must not live up there. See `GoTopButton`.
 *
 * `useReveal` is the observer, reused rather than rewritten — it already is
 * exactly this shape: a repeatable `IntersectionObserver` returning a boolean,
 * with a lead-in below the fold so the chip is there as the footer arrives, and
 * an asymmetric reset at ratio 0 so jitter on the trigger line cannot blink it.
 */
export function Footer() {
  const t = useT();
  const { ref, revealed } = useReveal<HTMLElement>();

  /*
   * Publish this box's own height as `--footer-h`, which `--gotop-lift` in
   * `styles/tokens/chrome.css` turns into the chip's bottom offset. CSS has no
   * unit for an element's own height — the wall `--slide-h` and
   * `useSlideHeights` hit one section up — and without it a `fixed` chip sits
   * ON the footer at the bottom of the page, which is the only place it is ever
   * shown.
   *
   * On <html>, beside `data-theme` and `data-loading`, because the chip is a
   * sibling of this element rather than a child and so inherits nothing from
   * it — and because a viewport-fixed offset is a viewport-level measurement.
   *
   * A ResizeObserver rather than a resize listener: the footer re-wraps on a
   * webfont landing and on a language switch, neither of which resizes the
   * window. The property is removed on cleanup so a stale value cannot outlive
   * the element it was measured from.
   */
  useEffect(() => {
    const footer = ref.current;
    if (!footer) return;

    const root = document.documentElement;
    const observer = new ResizeObserver(() => {
      root.style.setProperty("--footer-h", `${footer.offsetHeight}px`);
    });
    observer.observe(footer);

    return () => {
      observer.disconnect();
      root.style.removeProperty("--footer-h");
    };
  }, [ref]);

  return (
    <>
      <footer
        ref={ref}
        className="grid-bg-dense border-t border-line-muted bg-page p-6 opacity-0
          transition-opacity duration-600 loaded:opacity-100"
      >
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 md:flex-row">
          <GridLabel text={t(SITE.copyright)} />
          <a href="https://www.threads.com/@heli_ozoa" className="cursor-pointer" >
            <GridLabel text={SITE.footerNote} />
          </a>
        </div>
      </footer>

      <GoTopButton visible={revealed} />
    </>
  );
}
