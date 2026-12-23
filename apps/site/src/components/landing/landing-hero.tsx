import { useGSAP } from "@gsap/react";
import { getRouteApi } from "@tanstack/react-router";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useRef } from "react";

import type { Photo } from "@/components/comparisons/comparison";
import { ButtonLink } from "@/components/ui/button-link";
import { prefersReducedMotion } from "@/lib/motion";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

interface LandingHeroProps {
  photos: Photo[];
  sentence: string;
}

const frontend = getRouteApi("/_frontend");

export const LandingHero = ({ photos, sentence }: LandingHeroProps) => {
  const { findStoreLabel, whatsappLabel, whatsappUrl } =
    frontend.useLoaderData();
  const heroRef = useRef<HTMLDivElement>(null);

  useGSAP(
    (_context, contextSafe) => {
      const shelf = gsap.utils.toArray<HTMLImageElement>("img");
      const targets = gsap.utils.toArray<HTMLElement>("[data-intro]");
      if (!contextSafe || prefersReducedMotion()) {
        gsap.set(targets, { autoAlpha: 1 });
        return;
      }
      // Scrolling away, the Items lift at slightly different speeds.
      for (const [index, photo] of shelf.entries()) {
        gsap.to(photo, {
          ease: "none",
          scrollTrigger: {
            end: "bottom top",
            scrub: 0.6,
            start: "top top",
            trigger: heroRef.current,
          },
          yPercent: -8 - ((index * 7) % 18),
        });
      }
      // Waits for the fonts and the Items, so no letter shows in a fallback
      // font and no Item pops in late; after 4 seconds it starts anyway.
      let hasStarted = false;
      const start = contextSafe(() => {
        if (hasStarted) {
          return;
        }
        hasStarted = true;
        const { chars } = SplitText.create("h1", { type: "words,chars" });
        gsap
          .timeline({ defaults: { ease: "power2.out" } })
          .fromTo(
            shelf.filter((photo) => photo.checkVisibility()),
            { autoAlpha: 0, y: 20 },
            { autoAlpha: 1, duration: 0.8, stagger: 0.07, y: 0 }
          )
          .addLabel("sentence", "-=0.55")
          .from(
            chars,
            { duration: 0.4, ease: "power1.out", opacity: 0, stagger: 0.015 },
            "sentence"
          )
          .set("h1", { autoAlpha: 1 }, "sentence")
          .fromTo(
            "[data-intro=actions] > *",
            { autoAlpha: 0, y: 12 },
            { autoAlpha: 1, duration: 0.5, stagger: 0.06, y: 0 },
            "-=0.3"
          )
          .set("[data-intro=actions]", { autoAlpha: 1 }, "<");
        gsap.set("[data-intro=shelf]", { autoAlpha: 1 });
        ScrollTrigger.refresh();
      });
      Promise.all([
        document.fonts.ready,
        ...shelf.map((photo) => photo.decode().catch(() => null)),
      ])
        .then(() => start())
        .catch(() => start());
      const latest = setTimeout(start, 4000);
      return () => {
        hasStarted = true;
        clearTimeout(latest);
      };
    },
    { scope: heroRef }
  );

  return (
    <div
      className="wrap desk:min-h-[calc(100svh-76px)] flex min-h-[calc(100svh-60px)] flex-col"
      ref={heroRef}
    >
      <div
        className="desk:grid-cols-5 desk:items-end desk:gap-(--gap) grid min-h-[150px] flex-1 grid-cols-2 content-end gap-x-(--gap)"
        data-intro="shelf"
      >
        {photos.map((photo, index) => (
          <img
            alt={photo.alt}
            className="max-desk:max-h-[21svh] max-desk:nth-5:hidden h-auto max-h-[36svh] w-full object-contain object-bottom drop-shadow-[0_14px_16px_rgb(0_0_0/0.12)] will-change-transform"
            fetchPriority={index < 2 ? "high" : undefined}
            height={photo.height}
            key={photo.url}
            sizes="(min-width: 861px) 20vw, 50vw"
            src={photo.url}
            srcSet={photo.srcSet}
            width={photo.width}
          />
        ))}
      </div>
      <div className="desk:gap-10 desk:pt-8 desk:pb-12 grid flex-1 content-end gap-7 pt-5 pb-8">
        <h1
          className="text-[clamp(40px,7.4vw,108px)] leading-[0.98] font-light tracking-[-0.05em] text-pretty"
          data-intro
        >
          {sentence}
        </h1>
        <div className="flex gap-2.5" data-intro="actions">
          <ButtonLink
            className="max-desk:flex-1 max-desk:px-2"
            href="#stores"
            isSolid
          >
            {findStoreLabel}
          </ButtonLink>
          <ButtonLink
            className="max-desk:flex-1 max-desk:px-2"
            href={whatsappUrl}
          >
            {whatsappLabel}
          </ButtonLink>
        </div>
      </div>
    </div>
  );
};
