/// <reference types="vite/client" />
import interTight from "@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2?url";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";

import { ErrorPage } from "@/components/site/error-page";
import { payloadClient } from "@/lib/payload.server";

import siteCss from "@/styles/site.css?url";

const getSite = createServerFn({ method: "GET" }).handler(async () => {
  const payload = await payloadClient();
  const [site, { hero }] = await Promise.all([
    payload.findGlobal({ slug: "site", depth: 0 }),
    payload.findGlobal({ slug: "landing", depth: 1, select: { hero: true } }),
  ]);
  const sharePhoto = hero.photos?.[0];
  return {
    boothSentence: site.boothSentence,
    copyright: site.copyright,
    findStoreLabel: site.findStoreLabel,
    instagramUrl: site.instagramUrl,
    menu: (site.menu ?? []).map(({ href, label }) => ({ href, label })),
    notOpenYetLabel: site.notOpenYetLabel,
    shareImageUrl:
      typeof sharePhoto === "object"
        ? (sharePhoto.variants?.large?.url ?? sharePhoto.url ?? null)
        : null,
    tiers: (site.tiers ?? []).map(
      ({ birthdayReward, name, pointsPercent, reachedAt }) => ({
        birthdayReward,
        name,
        pointsPercent,
        reachedAt,
      })
    ),
    whatsappLabel: site.whatsappLabel,
    whatsappUrl: site.whatsappUrl,
  };
});

export const Route = createFileRoute("/_frontend")({
  component: Outlet,
  errorComponent: ErrorPage,
  loader: () => getSite(),
  // Choosing one Service after another reuses the menu and footer.
  staleTime: 5 * 60 * 1000,
  // The site's pages share one stylesheet; Payload's admin never loads it.
  head: ({ loaderData }) => ({
    meta: [
      { content: "Fresclean", property: "og:site_name" },
      { content: "website", property: "og:type" },
      { content: "summary_large_image", name: "twitter:card" },
      ...(loaderData?.shareImageUrl
        ? [{ content: loaderData.shareImageUrl, property: "og:image" }]
        : []),
    ],
    links: [
      { rel: "stylesheet", href: siteCss },
      {
        rel: "preload",
        href: interTight,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
    ],
    scripts: [{ children: 'document.documentElement.classList.add("js")' }],
  }),
});
