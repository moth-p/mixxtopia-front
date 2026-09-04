import type { CSSProperties, ReactNode } from "react";
import { GridLabel } from "@/components/ui/GridLabel";
import { Reveal, RevealGroup, type RevealDelay } from "@/components/ui/Reveal";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { WireBox } from "@/components/ui/WireBox";
import { SECTION_EYEBROWS, STATS } from "@/data/site";
import { useT } from "@/i18n/resolve";
import { FLIGHT_DOCK_ID } from "@/flight/anchors";
import type { Accent, Localized } from "@/types";

interface ConceptPanel {
  /** A stable React key that does not change with the language. */
  id: string;
  label: Localized;
  accent: Accent;
  /**
   * `Localized<ReactNode>`, not `Localized<string>`, and that is the reason
   * `Localized` is generic at all.
   *
   * This copy carries inline emphasis, and WHICH phrase is emphasised is a
   * property of the sentence rather than of the panel — the Chinese and Korean
   * translations put the stressed term in a different place, and sometimes in a
   * different number of words. Splitting the string around a marker would be
   * strictly worse: it would force all three languages to share one word order.
   */
  text: Localized<ReactNode>;
}

/** Inline emphasis used inside the concept copy. */
function Hi({ children }: { children: ReactNode }) {
  return <span className="font-bold underline text-ink-brand">{children}</span>;
}

const PANELS: ConceptPanel[] = [
  {
    id: "identity",
    label: { en: "IDENTITY", "zh-TW": "定位", ko: "아이덴티티" },
    accent: "brand",
    text: {
      en: (
        <>
          NMIXX consists of two parts: N carries multiple meanings, including
          Now, New, Next, and the unknown variable N, while MIX symbolizes the
          diverse aspects and identities that the group showcases. Together,
          NMIXX represents “the best group of the new era.
        </>
      ),
      "zh-TW": (
        <>
          NMIXX 由兩個部分組成：N 帶有多重含義，包括 Now、New、Next，以及未知數
          N；MIX 則象徵著團體所展現的多元面向與身分。合在一起，NMIXX 代表著
          「新世代最好的團體」。
        </>
      ),
      ko: (
        <>
          NMIXX는 두 부분으로 이루어져 있다. N은 Now, New, Next, 그리고 미지수 N
          비롯한 여러 의미를 담고 있고, MIX는 그룹이 보여주는 다양한 모습과
          정체성을 상징한다. 둘이 합쳐진 NMIXX는 “새로운 시대의 최고의 그룹”을
          뜻한다.
        </>
      ),
    },
  },
  {
    id: "mixx-pop",
    label: {
      en: "MIXX POP",
      "zh-TW": "MIXX POP",
      ko: "MIXX POP",
    },
    accent: "brand-mid",
    text: {
      en: (
        <>
          NMIXX perform in the <Hi>MIXX POP</Hi> genre — breaking away from
          traditional song structures by combining completely different melodies
          within a single song through sudden changes in tempo, shifts in rhythm,
          and clashes of contrasting sounds.
        </>
      ),
      "zh-TW": (
        <>
          NMIXX 採用 <Hi>MIXX POP</Hi> 曲風
          ——透過速度的驟變、節奏的轉換與相互衝撞的聲響，在同一首歌裡拼接完全不同的旋律，藉此掙脫傳統的歌曲結構。
        </>
      ),
      ko: (
        <>
          NMIXX가 선보이는 장르 <Hi>MIXX POP</Hi>은 급격한 템포 변화와 리듬의
          전환, 그리고 상반된 사운드의 충돌을 통해 한 곡 안에 전혀 다른 멜로디를
          결합하며 전통적인 곡 구조에서 벗어난다.
        </>
      ),
    },
  },
  {
    id: "nswer",
    /* A proper noun, so it is the same in all three — see `data/site.ts`. */
    label: { en: "NSWER", "zh-TW": "NSWER", ko: "NSWER" },
    accent: "brand-light",
    text: {
      en: (
        <>
          The fandom name is <Hi>NSWER</Hi> (엔써), which literally means
          “Answer.” It is also an acronym for North, South, West, East, Route.
          This represents NMIXX embarking on a journey and, even when they lose
          their way, finding their own path together with their fans.
        </>
      ),
      "zh-TW": (
        <>
          粉絲名為 <Hi>NSWER</Hi>（엔써），字面上就是「Answer（答案）」的意思，同時也是
          North、South、West、East、Route 的縮寫。這代表著 NMIXX
          踏上旅程，即使迷了路，也能和粉絲一起走出屬於自己的路。
        </>
      ),
      ko: (
        <>
          팬덤 이름은 <Hi>NSWER</Hi>(엔써)로, 말 그대로 “Answer”를 뜻한다. 동시에
          North, South, West, East, Route의 약자이기도 하다. 이는 여정에 나선
          NMIXX가 길을 잃더라도 팬들과 함께 자신들의 길을 찾아간다는 의미를 담고
          있다.
        </>
      ),
    },
  },
];

/**
 * Stagger slot per panel — the step itself is `--animate-delay` in `styles/motion.css`.
 * Indexed by position, so it stays in step with PANELS above.
 *
 * All three fire together off the enclosing <RevealGroup>, so the first one
 * takes slot 0 and the stagger here is the only thing separating them.
 */
const PANEL_DELAYS: RevealDelay[] = [0, 1, 2];

/** Rotating orbital diagram with the N/MIXX mark at its centre. */
function MixxDiagram() {
  return (
    <div
      className="relative flex items-center justify-center"
      aria-hidden="true"
    >
      {/* The submarine's landing pad — see `flight/anchors.ts`. */}
      <div id={FLIGHT_DOCK_ID} className="mixx-orbit relative size-80">
        <div className="absolute inset-0 animate-rotate-slow rounded-full border border-line" />
        <div className="absolute inset-8 rounded-full border border-dashed border-line-soft" />
        <div className="absolute inset-16 animate-rotate-inner border border-line" />

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="font-title text-7xl text-brand [text-shadow:var(--glow-mark)]">
            N
          </div>
          <div className="font-body text-xs tracking-badge text-brand-mid">
            MIXX
          </div>
        </div>

        <div className="absolute inset-x-0 top-1/2 -mt-px h-px bg-linear-to-r from-transparent via-line-soft to-transparent" />
        <div className="absolute inset-y-0 left-1/2 -ml-px w-px bg-linear-to-b from-transparent via-line-soft to-transparent" />

        {/*
          The angle is stamped and the RADIUS is not: which of the four this is
          is per-dot data CSS cannot know, while how far out the ring sits is a
          design value and lives in `features/concept.css` on `.mixx-orbit`
          above. The whole transform used to be written here, carrying a bare
          `-148px` — correct only for this element's fixed `size-80`, and
          invisible to every check the project has, since nothing greps a `.tsx`
          for geometry.
        */}
        {[0, 90, 180, 270].map((deg) => (
          <div
            key={deg}
            className="orbit-dot absolute top-1/2 left-1/2 -mt-1 -ml-1 size-2 rounded-full bg-brand
              shadow-[0_0_6px_var(--brand)]"
            style={{ "--orbit-deg": `${deg}deg` } as CSSProperties}
          />
        ))}
      </div>
    </div>
  );
}

export function ConceptSection() {
  const t = useT();

  return (
    <section
      id="concept"
      className="section-anchor relative min-h-section grid-bg-dense bg-alt px-6 py-20"
    >
      <div className="mx-auto max-w-7xl">
        <Reveal className="relative z-10 mb-16">
          <SectionHeader
            num="02"
            topic={t(SECTION_EYEBROWS.concept)}
            title="EXPERIMENT"
            accentTitle="UNLIMITED"
            rule
          />
        </Reveal>

        {/*
          No z-index here or on MixxDiagram, deliberately. The submarine's
          flight layer sits at z-0 during its traverse, so it passes BEHIND
          the copy above and below but lands ON TOP of the diagram.
        */}
        <div className="mb-16 grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/*
            One trigger for the column, not one per panel: observed separately,
            the lower two only start when they cross the line themselves, which
            reads as them catching up late. See <RevealGroup>.
          */}
          <RevealGroup className="relative z-10 space-y-6">
            {PANELS.map((panel, index) => (
              <Reveal key={panel.id} delay={PANEL_DELAYS[index]}>
                <WireBox
                  className="border border-line bg-overlay-soft p-6"
                  accent={panel.accent}
                >
                  <GridLabel text={t(panel.label)} className="mb-4 block" />
                  <p className="font-body leading-loose tracking-copy text-sm lg:text-base text-ink-muted">
                    {t(panel.text)}
                  </p>
                </WireBox>
              </Reveal>
            ))}
          </RevealGroup>

          <MixxDiagram />
        </div>

        <dl className="relative z-10 grid grid-cols-2 gap-px border border-line-soft md:grid-cols-3 lg:grid-cols-6">
          {STATS.map((stat) => (
            <div
              key={stat.label.en}
              className="border-r border-line-faint bg-overlay p-4"
            >
              <dt>
                <GridLabel text={t(stat.label)} className="mb-1 block" />
              </dt>
              <dd className="font-body text-sm tracking-copy font-semibold text-ink-brand">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
