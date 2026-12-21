/// <reference types="vite/client" />
import { createFileRoute, Outlet } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";

import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { SmoothScroll } from "@/components/site/smooth-scroll";
import { payloadClient } from "@/lib/payload";

import siteCss from "@/styles/site.css?url";

const getSite = createServerFn({ method: "GET" }).handler(async () => {
  const payload = await payloadClient();
  const site = await payload.findGlobal({ slug: "site", depth: 0 });
  return {
    boothSentence: site.boothSentence,
    copyright: site.copyright,
    findStoreLabel: site.findStoreLabel,
    instagramUrl: site.instagramUrl,
    menu: (site.menu ?? []).map(({ href, label }) => ({ href, label })),
    notOpenYetLabel: site.notOpenYetLabel,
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

const FrontendLayout = () => {
  const site = Route.useLoaderData();
  return (
    <SmoothScroll>
      <SiteHeader menu={site.menu} />
      <Outlet />
      <SiteFooter
        copyright={site.copyright}
        instagramUrl={site.instagramUrl}
        whatsappUrl={site.whatsappUrl}
      />
    </SmoothScroll>
  );
};

export const Route = createFileRoute("/_frontend")({
  component: FrontendLayout,
  // The site's pages share one stylesheet; Payload's admin never loads it.
  head: () => ({
    links: [
      { rel: "stylesheet", href: siteCss },
      {
        rel: "preload",
        href: "/fonts/inter-tight-latin.woff2",
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
    ],
    scripts: [{ children: 'document.documentElement.classList.add("js")' }],
  }),
  loader: () => getSite(),
});
