import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { useRef } from "react";

import { ClosingHelp } from "@/components/site/closing-help";
import { PageHead } from "@/components/site/page-head";
import { StoreFinder } from "@/components/stores/store-finder";
import { toStorePlace } from "@/components/stores/store-place";
import { useEntrances } from "@/hooks/use-entrances";
import {
  fetchActiveStores,
  STORE_PAGE_CACHE_HEADERS,
} from "@/lib/active-stores";
import { pageMeta } from "@/lib/page-meta";
import { payloadClient } from "@/lib/payload";

const getStoresPage = createServerFn({ method: "GET" }).handler(async () => {
  const payload = await payloadClient();
  const [stores, page] = await Promise.all([
    fetchActiveStores(),
    payload.findGlobal({ slug: "stores-page", depth: 0 }),
  ]);
  return {
    closing: page.closing,
    intro: page.intro,
    places: stores.map(toStorePlace),
    title: page.title,
  };
});

const site = getRouteApi("/_frontend");

const StoresPage = () => {
  const { closing, intro, places, title } = Route.useLoaderData();
  const { boothSentence, whatsappLabel, whatsappUrl } = site.useLoaderData();
  const mainRef = useRef<HTMLElement>(null);
  useEntrances(mainRef);

  return (
    <main className="wrap" ref={mainRef}>
      <section
        aria-labelledby="stores-h"
        className="pt-[clamp(64px,9vw,128px)]"
      >
        <PageHead id="stores-h" intro={intro} title={title} />
        {places.length > 0 ? (
          <StoreFinder boothSentence={boothSentence} places={places} />
        ) : (
          <p className="border-ink text-soft border-t pt-6">
            No Store is open yet.
          </p>
        )}
      </section>
      <ClosingHelp
        buttonLabel={whatsappLabel}
        href={whatsappUrl}
        sentence={closing}
      />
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
  headers: () => STORE_PAGE_CACHE_HEADERS,
});
