import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { useRef } from "react";

import { SectionHead } from "@/components/site/section-head";
import { NoStores } from "@/components/stores/no-stores";
import { StoreFinder } from "@/components/stores/store-finder";
import { toStorePlace } from "@/components/stores/store-place";
import { useEntrances } from "@/hooks/use-entrances";
import { fetchActiveStores } from "@/lib/active-stores.server";
import { withListingMap } from "@/lib/map-listing.server";
import { pageMeta, storePageHeaders } from "@/lib/page-meta";
import { payloadClient } from "@/lib/payload.server";

const getStoresPage = createServerFn({ method: "GET" }).handler(async () => {
  const payload = await payloadClient();
  const [stores, page] = await Promise.all([
    fetchActiveStores(),
    payload.findGlobal({ slug: "stores-page", depth: 0 }),
  ]);
  return {
    intro: page.intro,
    places:
      stores &&
      (await Promise.all(stores.map(toStorePlace).map(withListingMap))),
    title: page.title,
  };
});

const site = getRouteApi("/_frontend");

const StoresPage = () => {
  const { places, title } = Route.useLoaderData();
  const { boothSentence } = site.useLoaderData();
  const mainRef = useRef<HTMLElement>(null);
  useEntrances(mainRef);

  return (
    <main className="wrap" ref={mainRef}>
      <section
        aria-labelledby="stores-h"
        className="pt-[clamp(64px,9vw,128px)]"
      >
        <SectionHead as="h1" id="stores-h" title={title} />
        {places?.length ? (
          <StoreFinder boothSentence={boothSentence} places={places} />
        ) : (
          <NoStores isUnreachable={!places} />
        )}
      </section>
    </main>
  );
};

export const Route = createFileRoute("/_frontend/_site/stores")({
  component: StoresPage,
  loader: () => getStoresPage(),
  head: ({ loaderData }) => ({
    meta: pageMeta({
      description: loaderData?.intro,
      title: "Find a Store · Fresclean",
    }),
  }),
  headers: ({ loaderData }) => storePageHeaders(loaderData?.places),
});
