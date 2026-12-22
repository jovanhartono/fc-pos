import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";

import { toComparisons } from "@/components/comparisons/comparison";
import { payloadClient } from "@/lib/payload.server";

// "All" shows the first pair of every Service; a Service's own address
// (/services/<slug>, as on the old site) shows every pair it has.
export const getBeforeAndAfter = createServerFn({ method: "GET" })
  .validator((slug: string | null) => slug)
  .handler(async ({ data: slug }) => {
    const payload = await payloadClient();
    const [{ docs }, page] = await Promise.all([
      payload.find({
        collection: "services",
        depth: 1,
        limit: 0,
        pagination: false,
        select: { comparisons: true, name: true, slug: true },
        sort: "_order",
      }),
      payload.findGlobal({ slug: "before-and-after-page", depth: 0 }),
    ]);
    const services = docs.map((service) => ({
      comparisons: toComparisons(service),
      name: service.name,
      slug: service.slug,
    }));
    const chosen = slug
      ? services.find((service) => service.slug === slug)
      : undefined;
    if (slug && !chosen) {
      throw notFound();
    }
    const shown = services.filter((service) => service.comparisons.length > 0);
    return {
      chosenName: chosen?.name ?? null,
      chosenSlug: chosen?.slug ?? null,
      closing: page.closing,
      comparisons: chosen
        ? chosen.comparisons
        : shown.flatMap((service) => service.comparisons.slice(0, 1)),
      intro: page.intro,
      services: shown.map((service) => ({
        count: service.comparisons.length,
        name: service.name,
        slug: service.slug,
      })),
      title: page.title,
    };
  });
