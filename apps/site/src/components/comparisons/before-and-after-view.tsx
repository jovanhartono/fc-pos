import { getRouteApi, Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

import type {
  Comparison,
  ServicePick,
} from "@/components/comparisons/comparison";
import { ComparisonTile } from "@/components/comparisons/comparison-tile";
import { LeadComparison } from "@/components/comparisons/lead-comparison";
import { SectionHead } from "@/components/site/section-head";
import { ButtonLink } from "@/components/ui/button-link";
import { useEntrances } from "@/hooks/use-entrances";
import { cn } from "@/lib/cn";

interface BeforeAndAfterViewProps {
  chosenSlug: string | null;
  closing: string;
  comparisons: Comparison[];
  intro: string;
  services: ServicePick[];
  title: string;
}

const frontend = getRouteApi("/_frontend");

const pickClass = (isChosen: boolean) =>
  cn(
    "hover:text-ink flex-none border-b py-0.5 whitespace-nowrap no-underline transition-colors duration-250",
    isChosen ? "border-ink text-ink" : "text-faint border-transparent"
  );

export const BeforeAndAfterView = ({
  chosenSlug,
  closing,
  comparisons,
  intro,
  services,
  title,
}: BeforeAndAfterViewProps) => {
  const { findStoreLabel, whatsappLabel, whatsappUrl } =
    frontend.useLoaderData();
  const mainRef = useRef<HTMLElement>(null);
  const pickerRef = useRef<HTMLElement>(null);
  useEntrances(mainRef);

  // On a phone the chosen Service can sit far along the sideways row.
  useEffect(() => {
    const picker = pickerRef.current;
    const chosen = picker?.querySelector<HTMLElement>("[aria-current=page]");
    if (picker && chosen) {
      picker.scrollLeft =
        chosen.offsetLeft - (picker.clientWidth - chosen.offsetWidth) / 2;
    }
  }, []);
  const [lead, ...rest] = comparisons;
  const total = services.reduce((sum, service) => sum + service.count, 0);

  return (
    <main className="wrap" ref={mainRef}>
      <section aria-labelledby="ba-h" className="desk:pt-[72px] pt-12">
        <SectionHead as="h1" id="ba-h" intro={intro} title={title} />

        {/* On a phone it is one row that scrolls sideways. */}
        <nav
          aria-label="Choose a Service"
          className="border-line desk:mx-0 desk:flex-wrap desk:gap-x-7 desk:gap-y-1.5 desk:overflow-visible desk:px-0 desk:pb-5 -mx-(--pad) flex [scrollbar-width:none] gap-6 overflow-x-auto border-b px-(--pad) pb-4"
          data-enter="children"
          ref={pickerRef}
        >
          <Link
            aria-current={chosenSlug ? undefined : "page"}
            className={pickClass(!chosenSlug)}
            resetScroll={false}
            to="/before-and-after"
          >
            All<span className="ml-[5px] align-[4px] text-[11px]">{total}</span>
          </Link>
          {services.map((service) => (
            <Link
              aria-current={service.slug === chosenSlug ? "page" : undefined}
              className={pickClass(service.slug === chosenSlug)}
              key={service.slug}
              params={{ slug: service.slug }}
              resetScroll={false}
              to="/services/$slug"
            >
              {service.name}
              <span className="ml-[5px] align-[4px] text-[11px]">
                {service.count}
              </span>
            </Link>
          ))}
        </nav>

        {lead ? (
          <>
            <div className="desk:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] desk:gap-x-(--gap) desk:gap-y-8 mt-8 grid items-end gap-7">
              <div data-enter>
                <LeadComparison
                  className="desk:aspect-[16/10] aspect-square"
                  comparisons={[lead]}
                  isFirstScreen
                  shown={0}
                  sizes="(min-width: 861px) 56vw, 100vw"
                  wordClassName="py-1.5 text-[26px] desk:text-[34px]"
                />
              </div>
              <div
                className="border-line desk:mb-[70px] border-t pt-6"
                data-enter
              >
                <p
                  aria-live="polite"
                  className="text-[clamp(30px,3.4vw,44px)] leading-[1.05] font-light tracking-[-0.04em]"
                >
                  {lead.serviceName}
                </p>
                <p className="text-soft mt-2 min-h-lh text-[13px]">
                  {lead.brand}
                </p>
                {lead.sentence && (
                  <p className="text-soft desk:mt-5 desk:max-w-[360px] mt-3 text-[16px]">
                    {lead.sentence}
                  </p>
                )}
              </div>
            </div>

            {rest.length > 0 && (
              <ul className="desk:mt-[120px] desk:grid-cols-3 desk:gap-x-(--gap) desk:gap-y-[72px] mt-[72px] grid grid-cols-2 gap-x-4 gap-y-11">
                {rest.map((comparison) => (
                  <ComparisonTile comparison={comparison} key={comparison.id} />
                ))}
              </ul>
            )}
          </>
        ) : (
          <p className="text-soft pt-8">No photos for this Service yet.</p>
        )}
      </section>

      <section aria-labelledby="end-h" className="pt-(--sec)">
        <div className="border-ink desk:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] desk:pt-10 grid items-end gap-x-(--gap) gap-y-8 border-t pt-7">
          <h2
            className="text-[clamp(32px,4.2vw,56px)] leading-[1.05] font-light tracking-[-0.04em] text-balance"
            data-enter="heading"
            id="end-h"
          >
            {closing}
          </h2>
          <div className="desk:justify-end flex gap-2.5" data-enter="children">
            <ButtonLink
              className="max-desk:flex-1 max-desk:px-2"
              href="/stores"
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
      </section>
    </main>
  );
};
