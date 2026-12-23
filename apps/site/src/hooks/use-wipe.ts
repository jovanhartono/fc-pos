import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { useRef } from "react";
import type { RefObject } from "react";

import { prefersReducedMotion } from "@/lib/motion";

gsap.registerPlugin(useGSAP);

// Puts the middle of the soft edge under the pointer.
export const wipeFromPointer = (element: HTMLElement, clientX: number) => {
  const box = element.getBoundingClientRect();
  return Math.min(
    1,
    Math.max(0, ((clientX - box.left) / box.width + 0.12) / 1.24)
  );
};

// Moves a comparison between before (0) and after (1) by writing --p and
// data-state straight onto the element, so a drag never re-renders React.
export const useWipe = (
  ref: RefObject<HTMLElement | null>,
  start: number,
  onPaint?: (p: number) => void
) => {
  const state = useRef({ p: start });
  const { contextSafe } = useGSAP({ scope: ref });

  const paint = () => {
    const element = ref.current;
    if (!element) {
      return;
    }
    const { p } = state.current;
    element.style.setProperty("--p", String(p));
    element.dataset.state = p > 0.5 ? "after" : "before";
    onPaint?.(p);
  };

  const go = contextSafe((to: number, duration = 0.5) => {
    const p = Math.min(1, Math.max(0, to));
    if (prefersReducedMotion()) {
      state.current.p = p;
      paint();
      return;
    }
    ref.current?.classList.add("pass-moving");
    gsap.to(state.current, {
      duration,
      ease: "power3.out",
      onComplete: () => ref.current?.classList.remove("pass-moving"),
      onUpdate: paint,
      overwrite: true,
      p,
    });
  });

  return { go, paint, state };
};
