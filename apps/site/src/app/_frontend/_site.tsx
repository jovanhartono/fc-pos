import { createFileRoute, getRouteApi, Outlet } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { NotFoundPage } from "@/components/site/not-found-page";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { SmoothScroll } from "@/components/site/smooth-scroll";

const frontend = getRouteApi("/_frontend");

interface SiteFrameProps {
  children: ReactNode;
}

const SiteFrame = ({ children }: SiteFrameProps) => {
  const { copyright, instagramUrl, menu, whatsappUrl } =
    frontend.useLoaderData();
  return (
    <SmoothScroll>
      <SiteHeader menu={menu} />
      {children}
      <SiteFooter
        copyright={copyright}
        instagramUrl={instagramUrl}
        whatsappUrl={whatsappUrl}
      />
    </SmoothScroll>
  );
};

export const Route = createFileRoute("/_frontend/_site")({
  component: () => (
    <SiteFrame>
      <Outlet />
    </SiteFrame>
  ),
  head: () => ({ meta: [{ title: "Page not found · Fresclean" }] }),
  // Takes the layout's place, so it brings the header and footer itself.
  notFoundComponent: () => (
    <SiteFrame>
      <NotFoundPage />
    </SiteFrame>
  ),
});
