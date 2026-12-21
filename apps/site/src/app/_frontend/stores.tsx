import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { useRef } from "react";

import { ClosingHelp } from "@/components/site/closing-help";
import { PageHead } from "@/components/site/page-head";
import { StoreFinder } from "@/components/stores/store-finder";
import { toStorePlace } from "@/components/stores/store-place";
import type { PublicStore } from "@/components/stores/store-place";
import { useEntrances } from "@/hooks/use-entrances";
import { payloadClient } from "@/lib/payload";

interface GetPublicStoresResponse {
  data: PublicStore[];
}

// Stores change a few times a year. Reusing the list keeps a busy Stores page
// under the POS's 60-a-minute limit, which counts all site visitors as one caller.
const STORES_KEPT_FOR_MS = 5 * 60 * 1000;
let kept: { at: number; stores: PublicStore[] } | undefined;

const fetchActiveStores = async () => {
  if (kept && Date.now() - kept.at < STORES_KEPT_FOR_MS) {
    return kept.stores;
  }
  const response = await fetch(`${process.env.POS_API_URL}/api/public/stores`);
  if (!response.ok) {
    throw new Error(`POS answered ${response.status} for Stores`);
  }
  const body = (await response.json()) as GetPublicStoresResponse;
  kept = { at: Date.now(), stores: body.data };
  return body.data;
};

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

export const Route = createFileRoute("/_frontend/stores")({
  component: StoresPage,
  head: () => ({ meta: [{ title: "Find a Store · Fresclean" }] }),
  // Like a Next.js page with revalidate: Vercel's edge answers repeat visits
  // for 5 minutes, so most of them never reach the POS.
  headers: () => ({
    "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
  }),
  loader: () => getStoresPage(),
});
