import { GridLabel } from "@/components/ui/GridLabel";
import { SITE } from "@/data/site";
import { useT } from "@/i18n/resolve";

export function Footer() {
  const t = useT();

  return (
    <footer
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
  );
}
