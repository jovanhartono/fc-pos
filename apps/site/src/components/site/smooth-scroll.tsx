import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { ReactNode } from "react";

import { prefersReducedMotion } from "@/lib/motion";

gsap.registerPlugin(useGSAP, ScrollTrigger, ScrollSmoother);

interface SmoothScrollProps {
  children: ReactNode;
}

export const SmoothScroll = ({ children }: SmoothScrollProps) => {
  useGSAP(() => {
    if (prefersReducedMotion()) {
      return;
    }
    // On a phone, reloading half way down put every entrance twice as far down
    // as it is, so the lower sections never appeared. Each load starts at the top.
    history.scrollRestoration = "manual";
    scrollTo(0, 0);
    const smoother = ScrollSmoother.create({ smooth: 0.5 });

    // The menu's Track your Order (/#track) lands on its section, from the
    // landing itself or from another page.
    const sectionOf = (hash: string) =>
      hash
        ? document.querySelector<HTMLElement>(
            `#${CSS.escape(decodeURIComponent(hash.slice(1)))}`
          )
        : null;
    const arrival = sectionOf(location.hash);
    const land = () => {
      ScrollTrigger.refresh();
      smoother.scrollTo(arrival, false, "top 48px");
    };
    if (arrival) {
      if (document.readyState === "complete") {
        requestAnimationFrame(land);
      } else {
        addEventListener("load", land, { once: true });
      }
    }
    const handleClick = (event: MouseEvent) => {
      const link =
        event.target instanceof Element ? event.target.closest("a") : null;
      if (!link || link.pathname !== location.pathname) {
        return;
      }
      const section = sectionOf(link.hash);
      if (section) {
        event.preventDefault();
        smoother.scrollTo(section, true, "top 48px");
      }
    };
    document.addEventListener("click", handleClick);
    return () => {
      removeEventListener("load", land);
      document.removeEventListener("click", handleClick);
    };
  });

  return (
    <div id="smooth-wrapper">
      <div id="smooth-content">{children}</div>
    </div>
  );
};
