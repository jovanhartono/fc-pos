import { getRouteApi } from "@tanstack/react-router";
import { useState } from "react";

import { SectionHead } from "@/components/site/section-head";
import { cn } from "@/lib/cn";

interface MembershipTiersProps {
  intro: string;
  title: string;
}

const frontend = getRouteApi("/_frontend");

const RINGS = Array.from({ length: 16 }, (_, index) => 24 + index * 24);

const Engraving = () => (
  <svg
    aria-hidden="true"
    className="engraving"
    preserveAspectRatio="xMidYMid slice"
    viewBox="0 0 400 252"
  >
    {["hi", "lo"].map((tone) => (
      <g
        className={tone}
        key={tone}
        transform={tone === "hi" ? "translate(0 .8)" : undefined}
      >
        {RINGS.map((radius) => (
          <circle cx="448" cy="116" key={radius} r={radius} />
        ))}
      </g>
    ))}
  </svg>
);

// The Tier a visitor points at or taps lights up and brings its card forward.
// Membership is not open yet: this only shows what each Tier will give.
export const MembershipTiers = ({ intro, title }: MembershipTiersProps) => {
  const { notOpenYetLabel, tiers } = frontend.useLoaderData();
  const [active, setActive] = useState(0);
  const [isOverRows, setIsOverRows] = useState(false);

  return (
    <section
      aria-labelledby="mem-h"
      className="scroll-mt-[calc(var(--sec)/-2)] pt-(--sec)"
      id="members"
    >
      <SectionHead
        above={
          <span
            className="border-line text-soft mb-5 inline-block rounded-full border px-3 py-[5px] text-[12px]"
            data-enter
          >
            {notOpenYetLabel}
          </span>
        }
        id="mem-h"
        intro={intro}
        title={title}
      />
      <div
        className="relative"
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") {
            setIsOverRows(true);
          }
        }}
        onPointerLeave={() => setIsOverRows(false)}
        // The card floats level with the mouse and drifts up to 20px sideways.
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          const { style } = event.currentTarget;
          style.setProperty(
            "--cx",
            String(((event.clientX - box.left) / box.width - 0.5) * 40)
          );
          style.setProperty("--cy", String(event.clientY - box.top));
        }}
      >
        <div
          aria-hidden="true"
          className="float:pointer-events-none float:absolute float:z-5 float:left-[calc(33%+var(--cx,0)*1px)] float:top-[calc(var(--cy,0)*1px)] float:w-[clamp(200px,22vw,280px)] float:-translate-y-1/2 float:transition-[left,top] ease-settle still:mb-8 still:w-[min(78%,340px)] relative aspect-[1.586] duration-350"
        >
          {tiers.map((tier, index) => (
            <div
              className={cn(
                "member-card -rotate-4 transition-opacity duration-250 motion-reduce:transition-none",
                index !== active && "opacity-0",
                index === active && !isOverRows && "float:opacity-0"
              )}
              data-tier={tier.name.toLowerCase()}
              key={tier.name}
            >
              <Engraving />
              <img alt="" height={327} src="/logo.webp" width={1610} />
              <span className="text-[2.4cqw] tracking-[0.2em] uppercase opacity-62">
                Member
              </span>
              <strong className="row-start-3 self-end text-[3.5cqw] leading-none font-medium tracking-[0.26em] uppercase">
                {tier.name}
              </strong>
              <span className="col-start-2 row-start-3 self-end text-[2.4cqw] tracking-[0.2em] uppercase opacity-62">
                {tier.pointsPercent}% Points
              </span>
            </div>
          ))}
        </div>
        <div data-enter="children">
          {tiers.map((tier, index) => {
            const isActive = index === active;
            const tone = cn(
              "transition-colors duration-400 motion-reduce:transition-none",
              !isActive && "text-quiet"
            );
            return (
              <div
                className="border-ink desk:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] desk:gap-(--gap) desk:pt-[26px] desk:pb-[30px] grid items-end border-t pt-4 pb-[18px] last:border-b"
                key={tier.name}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") {
                    setActive(index);
                  }
                }}
              >
                <h3>
                  <button
                    aria-pressed={isActive}
                    className={cn(
                      "desk:text-[clamp(56px,8vw,112px)] w-full text-left text-[48px] leading-none font-light tracking-[-0.045em]",
                      tone
                    )}
                    onClick={() => setActive(index)}
                    type="button"
                  >
                    {tier.name}
                  </button>
                </h3>
                <dl className="desk:mt-0 desk:mb-2.5 desk:grid-cols-3 desk:gap-x-(--gap) desk:gap-y-2 mt-2.5 grid">
                  {[
                    { label: "Tier reached", value: tier.reachedAt },
                    {
                      label: "Points on Services",
                      value: `${tier.pointsPercent}% back`,
                    },
                    { label: "Birthday reward", value: tier.birthdayReward },
                  ].map(({ label, value }) => (
                    <div
                      className="max-desk:flex max-desk:justify-between max-desk:gap-4 max-desk:py-1"
                      key={label}
                    >
                      <dt
                        className={cn(
                          "text-[13px]",
                          isActive && "text-soft",
                          tone
                        )}
                      >
                        {label}
                      </dt>
                      <dd className={tone}>{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
