import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import type { RefObject } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

const ENTER_AT = "top 86%";

const isOnScreen = (target: HTMLElement) =>
  target.getBoundingClientRect().top < innerHeight;

interface EntranceOptions {
  // The link page rises only on its first screen; the rest is simply there.
  isFirstScreenOnly?: boolean;
}

// Each `data-enter` element plays once as it scrolls in: "heading" lifts its
// words out of masks, "children" rises item by item, anything else rises whole.
export const useEntrances = (
  scope: RefObject<HTMLElement | null>,
  { isFirstScreenOnly = false }: EntranceOptions = {}
) => {
  useGSAP(
    () => {
      const targets = gsap.utils.toArray<HTMLElement>("[data-enter]");
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(targets, { autoAlpha: 1 });
        return;
      }
      if (isFirstScreenOnly) {
        gsap.set(
          targets.filter((target) => !isOnScreen(target)),
          { autoAlpha: 1 }
        );
        gsap.fromTo(
          targets.filter(isOnScreen),
          { autoAlpha: 0, y: 14 },
          {
            autoAlpha: 1,
            clearProps: "transform",
            duration: 0.7,
            ease: "power2.out",
            stagger: 0.06,
            y: 0,
          }
        );
        return;
      }
      for (const target of targets) {
        const scrollTrigger = { trigger: target, start: ENTER_AT, once: true };
        const kind = target.dataset.enter;
        if (kind === "heading") {
          gsap.set(target, { autoAlpha: 1 });
          const { words } = SplitText.create(target, {
            type: "words",
            mask: "words",
          });
          gsap.from(words, {
            yPercent: 115,
            duration: 0.8,
            ease: "power2.out",
            stagger: 0.05,
            scrollTrigger,
          });
          continue;
        }
        const items = kind === "children" ? target.children : target;
        if (kind === "children") {
          gsap.set(target, { autoAlpha: 1 });
        }
        gsap.fromTo(
          items,
          { autoAlpha: 0, y: 14 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.7,
            ease: "power2.out",
            stagger: 0.06,
            scrollTrigger,
          }
        );
      }
      // Rows measured before the web font arrived sit at the wrong heights.
      document.fonts.ready
        .then(() => ScrollTrigger.refresh())
        .catch(() => null);
    },
    { scope }
  );
};
