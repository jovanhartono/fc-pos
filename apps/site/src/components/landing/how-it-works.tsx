import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef } from "react";

import type { Photo } from "@/components/comparisons/comparison";
import { SectionHead } from "@/components/site/section-head";
import { WHATSAPP_PATH } from "@/components/site/site-footer";
import { prefersReducedMotion } from "@/lib/motion";

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface HowItWorksProps {
  after: Photo | null;
  before: Photo | null;
  message: string;
  steps: { sentence: string; title: string }[];
  tagService: string;
  title: string;
}

const DESK = 861;

// One Item stays in view and goes through the four steps as their text
// scrolls past: tagged, photographed, treated, inspected, then the message.
export const HowItWorks = ({
  after,
  before,
  message,
  steps,
  tagService,
  title,
}: HowItWorksProps) => {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) {
        return;
      }
      const stage =
        sectionRef.current?.querySelector<HTMLElement>("[data-stage]");
      const list = sectionRef.current?.querySelector("ol");
      if (!(stage && list)) {
        return;
      }
      const top = () => (innerWidth >= DESK ? 96 : 0);
      ScrollTrigger.create({
        end: () => `bottom ${top() + stage.offsetHeight}px`,
        endTrigger: list,
        pin: true,
        pinSpacing: false,
        start: () => `top ${top()}px`,
        trigger: stage,
      });
      // One second of timeline per step: the step being read is the one the
      // Item is going through.
      const items = [...list.children];
      const draw = { strokeDashoffset: 1 };
      const drawn = { strokeDashoffset: 0 };
      // Where the Item starts, set up front: a scrubbed timeline leaves
      // anything it hasn't reached as it was, which is the finished Item.
      gsap.set(items, { opacity: 0.16 });
      gsap.set("[data-frame] > *, [data-tag] path, [data-ok] path", draw);
      gsap.set("[data-card], [data-ok], [data-note], [data-edge]", {
        opacity: 0,
      });
      gsap.set("[data-after]", { clipPath: "inset(0 100% 0 0)" });
      const timeline = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          end: "bottom 62%",
          scrub: 0.4,
          start: "top 62%",
          trigger: list,
        },
      });
      for (const [index, item] of items.entries()) {
        timeline.fromTo(
          item,
          { opacity: 0.16 },
          { duration: 0.2, opacity: 1 },
          index
        );
        if (index < items.length - 1) {
          timeline.to(item, { duration: 0.2, opacity: 0.16 }, index + 0.9);
        }
      }
      timeline
        .fromTo("[data-frame] > *", draw, { ...drawn, duration: 0.3 }, 1)
        .fromTo("[data-tag] path", draw, { ...drawn, duration: 0.25 }, 1.1)
        .fromTo(
          "[data-card]",
          { opacity: 0, y: -14 },
          { duration: 0.25, ease: "power2.out", opacity: 1, y: 0 },
          1.3
        )
        // The shutter: the photo brightens for a moment.
        .fromTo(
          "[data-before]",
          { filter: "brightness(1)" },
          { duration: 0.08, filter: "brightness(1.5)", repeat: 1, yoyo: true },
          1.6
        )
        .to("[data-frame]", { duration: 0.15, opacity: 0 }, 1.95)
        .fromTo(
          "[data-after]",
          { clipPath: "inset(0 100% 0 0)" },
          { clipPath: "inset(0 0% 0 0)", duration: 0.5 },
          2.1
        )
        .fromTo(
          "[data-edge]",
          { left: "0%" },
          { duration: 0.5, left: "100%" },
          2.1
        )
        .fromTo(
          "[data-edge]",
          { opacity: 0 },
          {
            duration: 0.05,
            opacity: 1,
            repeat: 1,
            repeatDelay: 0.4,
            yoyo: true,
          },
          2.1
        )
        .fromTo(
          "[data-ok]",
          { opacity: 0, y: 8 },
          { duration: 0.2, opacity: 1, y: 0 },
          2.62
        )
        .fromTo("[data-ok] path", draw, { ...drawn, duration: 0.15 }, 2.7)
        .to("[data-ok], [data-tag]", { duration: 0.15, opacity: 0 }, 3)
        .fromTo(
          "[data-note]",
          { opacity: 0, y: 16 },
          { duration: 0.25, ease: "power2.out", opacity: 1, y: 0 },
          3.05
        )
        .set({}, {}, items.length);
    },
    { scope: sectionRef }
  );

  return (
    <section aria-labelledby="how-h" className="pt-(--sec)" ref={sectionRef}>
      <SectionHead id="how-h" title={title} />
      <div className="desk:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] grid items-start gap-x-(--gap)">
        {before && after && (
          <div
            aria-hidden="true"
            className="border-line desk:h-[min(calc(100vh-192px),48vw)] desk:border-b-0 relative z-2 h-[360px] border-b bg-white"
            data-stage
          >
            <div className="relative mx-auto aspect-square h-full max-w-full">
              {[
                { photo: before, which: { "data-before": true } },
                { photo: after, which: { "data-after": true } },
              ].map(({ photo, which }) => (
                <img
                  alt=""
                  className="max-desk:h-[calc(100%-72px)] absolute inset-0 size-full object-contain"
                  decoding="async"
                  height={photo.height}
                  key={photo.url}
                  loading="lazy"
                  sizes="(min-width: 861px) 50vw, 100vw"
                  src={photo.url}
                  srcSet={photo.srcSet}
                  width={photo.width}
                  {...which}
                />
              ))}
              <span
                className="bg-ink max-desk:top-[8%] max-desk:bottom-[calc(8%+72px)] absolute top-[14%] bottom-[14%] left-0 w-px opacity-0 motion-reduce:hidden"
                data-edge
              />
              <svg
                className="draw max-desk:top-3 max-desk:h-[calc(100%-96px)] max-desk:stroke-[0.32] absolute inset-[9%] h-[82%] w-[82%] stroke-[0.2] motion-reduce:hidden"
                data-frame
                viewBox="0 0 100 100"
              >
                <path d="M0 7V0H7" pathLength={1} />
                <path d="M93 0H100V7" pathLength={1} />
                <path d="M100 93V100H93" pathLength={1} />
                <path d="M7 100H0V93" pathLength={1} />
                <path d="M48 50H52" pathLength={1} />
                <path d="M50 48V52" pathLength={1} />
              </svg>
              <div
                className="max-desk:right-0 max-desk:w-[68px] absolute top-0 -right-[8%] w-[84px] origin-top rotate-5 motion-reduce:hidden"
                data-tag
              >
                <svg
                  className="draw mx-auto block h-[54px] w-9 stroke-[0.5]"
                  viewBox="0 0 40 60"
                >
                  <path d="M22 0C22 24 8 34 20 60" pathLength={1} />
                </svg>
                <div
                  className="border-line relative -mt-2 rounded-[5px] border bg-white px-2.5 pt-[22px] pb-[9px] shadow-[0_18px_30px_-16px_rgb(0_0_0/0.35)]"
                  data-card
                >
                  <i className="border-ink absolute top-[7px] left-1/2 -ml-[3.5px] size-[7px] rounded-full border" />
                  <img
                    alt=""
                    className="block h-auto w-full"
                    height={327}
                    src="/logo.webp"
                    width={1610}
                  />
                  <span className="border-line text-soft mt-2 block border-t pt-1.5 text-center text-[9px] whitespace-nowrap">
                    {tagService}
                  </span>
                </div>
              </div>
              <p
                className="border-ink max-desk:bottom-3.5 max-desk:left-0 absolute bottom-[12%] left-[9%] inline-flex items-center gap-2 rounded-full border bg-white py-[7px] pr-3.5 pl-[11px] text-[12px] tracking-[0.02em] motion-reduce:hidden"
                data-ok
              >
                <svg className="draw size-3.5 stroke-[1.2]" viewBox="0 0 14 14">
                  <path d="M2.5 7.5L5.5 10.5L11.5 3.5" pathLength={1} />
                </svg>
                Inspected
              </p>
              <div
                className="border-line text-soft max-desk:right-auto max-desk:bottom-3.5 max-desk:left-0 max-desk:w-[232px] absolute right-0 bottom-[8%] grid w-[256px] grid-cols-[16px_1fr_auto] items-center gap-x-2 gap-y-1 rounded-2xl border bg-white px-3.5 pt-3 pb-[13px] text-[12px] shadow-[0_24px_48px_-20px_rgb(0_0_0/0.3)]"
                data-note
              >
                <svg
                  className="text-ink size-4"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d={WHATSAPP_PATH} />
                </svg>
                <span>WhatsApp</span>
                <small className="text-faint text-[12px]">now</small>
                <p className="text-ink col-span-full text-[14px]">{message}</p>
              </div>
            </div>
          </div>
        )}
        <ol className="col-start-[-2]">
          {steps.map((step, index) => (
            <li
              className="border-line desk:min-h-[52vh] desk:border-t min-h-[300px] pt-5"
              key={step.title}
            >
              <span className="text-soft mb-5 block text-[13px]">
                {index + 1} of {steps.length}
              </span>
              <h3 className="text-[clamp(30px,3.8vw,52px)] leading-[1.02] font-light tracking-[-0.04em]">
                {step.title}
              </h3>
              <p className="text-soft mt-3.5 max-w-[360px] text-[16px]">
                {step.sentence}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};
