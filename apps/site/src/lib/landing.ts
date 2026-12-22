import { createServerFn } from "@tanstack/react-start";

import { toComparison, toPhoto } from "@/components/comparisons/comparison";
import { toStorePlace } from "@/components/stores/store-place";
import { fetchActiveStores } from "@/lib/active-stores.server";
import { payloadClient } from "@/lib/payload.server";

export const getLanding = createServerFn({ method: "GET" }).handler(
  async () => {
    const payload = await payloadClient();
    const [landing, stores] = await Promise.all([
      payload.findGlobal({ slug: "landing", depth: 1 }),
      fetchActiveStores(),
    ]);
    const { beforeAndAfter, findStore, hero, howItWorks, membership, track } =
      landing;
    const comparisons = (beforeAndAfter.comparisons ?? []).flatMap(
      (comparison, index) =>
        toComparison(comparison, {
          brand: null,
          id: comparison.id ?? String(index),
          serviceName: comparison.service,
        })
    );
    return {
      beforeAndAfter: {
        comparisons,
        intro: beforeAndAfter.intro,
        title: beforeAndAfter.title,
      },
      findStore,
      hero: {
        photos: (hero.photos ?? [])
          .map(toPhoto)
          .filter((photo) => photo !== null),
        sentence: hero.sentence,
      },
      howItWorks: {
        after: toPhoto(howItWorks.after),
        before: toPhoto(howItWorks.before),
        message: howItWorks.message,
        steps: (howItWorks.steps ?? []).map(({ sentence, title }) => ({
          sentence,
          title,
        })),
        tagService: howItWorks.tagService,
        title: howItWorks.title,
      },
      membership,
      places: stores?.map(toStorePlace) ?? null,
      services: {
        groups: (landing.services.groups ?? []).map((group) => ({
          names: (group.services ?? []).map((service) => service.name),
          title: group.title,
        })),
        intro: landing.services.intro,
        linkLabel: landing.services.linkLabel,
        title: landing.services.title,
      },
      // Today's Track page lives on the POS until #259 moves it here.
      track: { ...track, action: `${process.env.POS_API_URL}/track` },
    };
  }
);
