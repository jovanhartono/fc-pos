import { useGSAP } from "@gsap/react";
import { getRouteApi } from "@tanstack/react-router";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef } from "react";

import { SectionHead } from "@/components/site/section-head";
import { TextLink } from "@/components/ui/text-link";
import { prefersReducedMotion } from "@/lib/motion";

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface LandingServicesProps {
  groups: { names: string[]; title: string }[];
  intro: string;
  linkLabel: string;
  // A Service with an Item on show opens it in the comparison above.
  onShow: (serviceName: string) => void;
  shownNames: string[];
  title: string;
}

const frontend = getRouteApi("/_frontend");

export const LandingServices = ({
  groups,
  intro,
  linkLabel,
  onShow,
  shownNames,
  title,
}: LandingServicesProps) => {
  const { whatsappUrl } = frontend.useLoaderData();
  const sectionRef = useRef<HTMLElement>(null);

  // Each name goes from faint to full as its group passes up the screen.
  useGSAP(
    () => {
      if (prefersReducedMotion()) {
        return;
      }
      for (const group of gsap.utils.toArray<HTMLElement>("[data-group]")) {
        const names = group.querySelectorAll("li");
        // Set up front: a scrubbed stagger leaves names it hasn't reached at full.
        gsap.set(names, { opacity: 0.16 });
        gsap.fromTo(
          names,
          { opacity: 0.16 },
          {
            ease: "none",
            opacity: 1,
            scrollTrigger: {
              end: "bottom 58%",
              scrub: 0.5,
              start: "top 82%",
              trigger: group,
            },
            stagger: 0.5,
          }
        );
      }
    },
    { scope: sectionRef }
  );

  return (
    <section
      aria-labelledby="svc-h"
      className="scroll-mt-[calc(var(--sec)/-2)] pt-(--sec)"
      id="services"
      ref={sectionRef}
    >
      <SectionHead
        id="svc-h"
        intro={
          <>
            {intro} <TextLink href={whatsappUrl}>{linkLabel}</TextLink>.
          </>
        }
        title={title}
      />
      <div>
        {groups.map((group) => (
          <div
            className="border-line desk:grid-cols-[minmax(0,2fr)_minmax(0,10fr)] desk:pt-9 desk:pb-11 grid gap-x-(--gap) gap-y-3 border-t pt-6 pb-8 last:border-b"
            data-group
            key={group.title}
          >
            <h3 className="text-soft desk:pt-3 text-[13px]" data-enter>
              {group.title}
            </h3>
            <ul className="text-[clamp(26px,3.5vw,46px)] leading-[1.22] font-light tracking-[-0.035em] text-balance">
              {group.names.map((name) => (
                <li
                  className="[&:not(:last-child)]:after:text-faint inline [&:not(:last-child)]:after:content-[',_']"
                  key={name}
                >
                  {shownNames.includes(name) ? (
                    <a
                      className="no-underline"
                      href="#work"
                      onClick={() => onShow(name)}
                    >
                      {name}
                    </a>
                  ) : (
                    name
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
};
