import type { Dispatch, SetStateAction } from "react";

import type { Comparison } from "@/components/comparisons/comparison";
import { LeadComparison } from "@/components/comparisons/lead-comparison";
import { SectionHead } from "@/components/site/section-head";
import { cn } from "@/lib/cn";

interface LandingWorkProps {
  comparisons: Comparison[];
  intro: string;
  onPick: Dispatch<SetStateAction<number>>;
  shown: number;
  title: string;
}

// One Service after another goes from before to after, round and round,
// until a visitor takes hold of it or picks a Service.
export const LandingWork = ({
  comparisons,
  intro,
  onPick,
  shown,
  title,
}: LandingWorkProps) => {
  const current = comparisons[shown];
  if (!current) {
    return null;
  }
  return (
    <section
      aria-labelledby="work-h"
      className="scroll-mt-[calc(var(--sec)/-2)] pt-(--sec)"
      id="work"
    >
      <SectionHead id="work-h" intro={intro} title={title} />
      <div className="mx-auto max-w-[440px]" data-enter>
        <LeadComparison
          className="desk:aspect-[4/3] aspect-square"
          comparisons={comparisons}
          onPlayed={
            comparisons.length > 1
              ? () => onPick((index) => (index + 1) % comparisons.length)
              : undefined
          }
          photoClassName="drop-shadow-[0_16px_18px_rgb(0_0_0/0.13)]"
          shown={shown}
          sizes="(min-width: 861px) 440px, 100vw"
          wordClassName="py-1.5 text-[20px]"
        />
      </div>
      <div
        className="border-line desk:mt-7 desk:grid-cols-2 mt-7 grid gap-x-(--gap) gap-y-5 border-t pt-6"
        data-enter
      >
        <div>
          <p className="min-h-[1.3em] text-[19px] leading-[1.3] tracking-[-0.01em]">
            {current.serviceName}
          </p>
          {/* Two lines' room: the next Service comes up by itself and must not move the page. */}
          <p className="text-soft desk:max-w-[340px] mt-1 min-h-[3.1em]">
            {current.sentence}
          </p>
        </div>
        <div
          aria-label="Choose a Service"
          className="desk:justify-end flex flex-wrap content-start gap-x-6 gap-y-1.5"
          role="group"
        >
          {comparisons.map((comparison, index) => (
            <button
              aria-pressed={index === shown}
              className={cn(
                "hover:text-ink border-b py-0.5 transition-colors duration-250",
                index === shown
                  ? "border-ink text-ink"
                  : "text-faint border-transparent"
              )}
              key={comparison.id}
              onClick={() => onPick(index)}
              type="button"
            >
              {comparison.serviceName}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
