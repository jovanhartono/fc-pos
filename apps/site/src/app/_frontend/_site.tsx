import { createFileRoute, getRouteApi, Outlet } from "@tanstack/react-router";

import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { SmoothScroll } from "@/components/site/smooth-scroll";

const frontend = getRouteApi("/_frontend");

const SiteFrame = () => {
  const { copyright, instagramUrl, menu, whatsappUrl } =
    frontend.useLoaderData();
  return (
    <SmoothScroll>
      <SiteHeader menu={menu} />
      <Outlet />
      <SiteFooter
        copyright={copyright}
        instagramUrl={instagramUrl}
        whatsappUrl={whatsappUrl}
      />
    </SmoothScroll>
  );
};

export const Route = createFileRoute("/_frontend/_site")({
  component: SiteFrame,
});
