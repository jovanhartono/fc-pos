import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { useRef, useState } from "react";

import { HowItWorks } from "@/components/landing/how-it-works";
import { LandingHero } from "@/components/landing/landing-hero";
import { LandingServices } from "@/components/landing/landing-services";
import { LandingWork } from "@/components/landing/landing-work";
import { MembershipTiers } from "@/components/landing/membership-tiers";
import { TrackForm } from "@/components/landing/track-form";
import { SectionHead } from "@/components/site/section-head";
import { StoreRows } from "@/components/stores/store-rows";
import { useEntrances } from "@/hooks/use-entrances";
import { STORE_PAGE_CACHE_HEADERS } from "@/lib/active-stores";
import { getLanding } from "@/lib/landing";
import { pageMeta } from "@/lib/page-meta";

const frontend = getRouteApi("/_frontend");

const HomePage = () => {
  const {
    beforeAndAfter,
    findStore,
    hero,
    howItWorks,
    membership,
    places,
    services,
    track,
  } = Route.useLoaderData();
  const { boothSentence } = frontend.useLoaderData();
  const [shown, setShown] = useState(0);
  const sectionsRef = useRef<HTMLDivElement>(null);
  useEntrances(sectionsRef);
  const { comparisons } = beforeAndAfter;

  return (
    <main>
      <LandingHero photos={hero.photos} sentence={hero.sentence} />
      <div className="wrap" ref={sectionsRef}>
        <LandingWork
          comparisons={comparisons}
          intro={beforeAndAfter.intro}
          onPick={setShown}
          shown={shown}
          title={beforeAndAfter.title}
        />
        <LandingServices
          groups={services.groups}
          intro={services.intro}
          linkLabel={services.linkLabel}
          onShow={(name) =>
            setShown(comparisons.findIndex((item) => item.serviceName === name))
          }
          shownNames={comparisons.map((item) => item.serviceName)}
          title={services.title}
        />
        <HowItWorks {...howItWorks} />
        <section
          aria-labelledby="stores-h"
          className="scroll-mt-[calc(var(--sec)/-2)] pt-(--sec)"
          id="stores"
        >
          <SectionHead
            id="stores-h"
            intro={findStore.intro}
            title={findStore.title}
          />
          {places.length > 0 ? (
            <StoreRows boothSentence={boothSentence} places={places} />
          ) : (
            <p className="border-ink text-soft border-t pt-6">
              No Store is open yet.
            </p>
          )}
        </section>
        <MembershipTiers intro={membership.intro} title={membership.title} />
        <TrackForm {...track} />
      </div>
    </main>
  );
};

export const Route = createFileRoute("/_frontend/_site/")({
  component: HomePage,
  loader: () => getLanding(),
  head: ({ loaderData }) => ({
    meta: pageMeta({
      description: loaderData?.hero.sentence,
      title: "Fresclean · Shoes & Bags Expert",
    }),
  }),
  headers: () => STORE_PAGE_CACHE_HEADERS,
});
