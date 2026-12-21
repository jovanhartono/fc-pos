import { createServerFn } from "@tanstack/react-start";

import type { Comparison, Photo } from "@/components/comparisons/comparison";
import { toPhoto } from "@/components/comparisons/comparison";
import { toStorePlace } from "@/components/stores/store-place";
import { fetchActiveStoresOrNone } from "@/lib/active-stores";
import { payloadClient } from "@/lib/payload";

const isPhoto = (photo: Photo | null): photo is Photo => photo !== null;

export const getLanding = createServerFn({ method: "GET" }).handler(
  async () => {
    const payload = await payloadClient();
    const [landing, stores] = await Promise.all([
      payload.findGlobal({ slug: "landing", depth: 1 }),
      fetchActiveStoresOrNone(),
    ]);
    const { beforeAndAfter, findStore, hero, howItWorks, membership, track } =
      landing;
    const comparisons = (beforeAndAfter.comparisons ?? []).flatMap(
      (comparison, index): Comparison[] => {
        const before = toPhoto(comparison.before);
        const after = toPhoto(comparison.after);
        if (!(before && after)) {
          return [];
        }
        return [
          {
            after,
            before,
            brand: null,
            id: comparison.id ?? String(index),
            sentence: comparison.sentence,
            serviceName: comparison.service,
          },
        ];
      }
    );
    const howBefore = toPhoto(howItWorks.before);
    const howAfter = toPhoto(howItWorks.after);
    return {
      beforeAndAfter: {
        comparisons,
        intro: beforeAndAfter.intro,
        title: beforeAndAfter.title,
      },
      findStore: { intro: findStore.intro, title: findStore.title },
      hero: {
        photos: (hero.photos ?? []).map(toPhoto).filter(isPhoto),
        sentence: hero.sentence,
      },
      howItWorks: {
        after: howAfter,
        before: howBefore,
        message: howItWorks.message,
        steps: (howItWorks.steps ?? []).map(({ sentence, title }) => ({
          sentence,
          title,
        })),
        tagService: howItWorks.tagService,
        title: howItWorks.title,
      },
      membership: { intro: membership.intro, title: membership.title },
      places: stores.map(toStorePlace),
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
      track: {
        action: `${process.env.POS_API_URL}/track`,
        buttonLabel: track.buttonLabel,
        intro: track.intro,
        orderCodeLabel: track.orderCodeLabel,
        phoneLabel: track.phoneLabel,
        title: track.title,
      },
    };
  }
);
