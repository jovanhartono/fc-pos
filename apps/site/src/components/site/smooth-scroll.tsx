import { useGSAP } from "@gsap/react";
import { useLocation } from "@tanstack/react-router";
import { gsap } from "gsap";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { ReactNode } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger, ScrollSmoother);

interface SmoothScrollProps {
  children: ReactNode;
}

export const SmoothScroll = ({ children }: SmoothScrollProps) => {
  const { pathname } = useLocation();

  useGSAP(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    // On a phone, reloading half way down put every entrance twice as far down
    // as it is, so the lower sections never appeared. Each load starts at the top.
    history.scrollRestoration = "manual";
    scrollTo(0, 0);
    ScrollSmoother.create({ smooth: 0.5 });
  });

  useGSAP(() => ScrollSmoother.get()?.scrollTo(0), {
    dependencies: [pathname],
  });

  return (
    <div id="smooth-wrapper">
      <div id="smooth-content">{children}</div>
    </div>
  );
};
