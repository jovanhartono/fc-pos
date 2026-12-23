import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { useRef, useState } from "react";

import { HowItWorks } from "@/components/landing/how-it-works";
import { LandingHero } from "@/components/landing/landing-hero";
import { LandingServices } from "@/components/landing/landing-services";
import { LandingWork } from "@/components/landing/landing-work";
import { MembershipTiers } from "@/components/landing/membership-tiers";
import { TrackForm } from "@/components/landing/track-form";
import { SectionHead } from "@/components/site/section-head";
import { NoStores } from "@/components/stores/no-stores";
import { StoreRows } from "@/components/stores/store-rows";
import { useEntrances } from "@/hooks/use-entrances";
import { getLanding } from "@/lib/landing";
import { pageMeta, storePageHeaders } from "@/lib/page-meta";

const frontend = getRouteApi("/_frontend");

type Landing = Awaited<ReturnType<typeof getLanding>>;

interface WorkAndServicesProps {
  beforeAndAfter: Landing["beforeAndAfter"];
  services: Landing["services"];
}

// The loop moves on every few seconds; only these two sections follow it.
const WorkAndServices = ({
  beforeAndAfter,
  services,
}: WorkAndServicesProps) => {
  const [shown, setShown] = useState(0);
  const { comparisons } = beforeAndAfter;
  return (
    <>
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
    </>
  );
};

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
  const sectionsRef = useRef<HTMLDivElement>(null);
  useEntrances(sectionsRef);

  return (
    <main>
      <LandingHero photos={hero.photos} sentence={hero.sentence} />
      <div className="wrap" ref={sectionsRef}>
        <WorkAndServices beforeAndAfter={beforeAndAfter} services={services} />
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
          {places?.length ? (
            <StoreRows boothSentence={boothSentence} places={places} />
          ) : (
            <NoStores isUnreachable={!places} />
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
  headers: ({ loaderData }) => storePageHeaders(loaderData?.places),
});
