import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { useRef } from "react";

import { SiteFooter } from "@/components/site/site-footer";
import { toStorePlace } from "@/components/stores/store-place";
import type { StorePlace } from "@/components/stores/store-place";
import { ButtonLink } from "@/components/ui/button-link";
import { TextLink } from "@/components/ui/text-link";
import { useEntrances } from "@/hooks/use-entrances";
import { fetchActiveStores } from "@/lib/active-stores";
import { cn } from "@/lib/cn";
import { pageMeta, storePageHeaders } from "@/lib/page-meta";
import { payloadClient } from "@/lib/payload";

const getLinksPage = createServerFn({ method: "GET" }).handler(async () => {
  const payload = await payloadClient();
  const [stores, page] = await Promise.all([
    fetchActiveStores(),
    payload.findGlobal({ slug: "links-page", depth: 0 }),
  ]);
  return {
    customerCareNote: page.customerCareNote,
    headline: page.headline,
    hoursLine: page.hoursLine,
    moreLinks: (page.moreLinks ?? []).map(({ href, label, notOpenYet }) => ({
      href,
      isNotOpenYet: Boolean(notOpenYet),
      label,
    })),
    moreTitle: page.moreTitle,
    places: stores?.map(toStorePlace) ?? null,
    storesTitle: page.storesTitle,
  };
});

const frontend = getRouteApi("/_frontend");

// One narrow column, the same on a phone and a desktop.
const COLUMN = "max-w-[calc(520px+var(--pad)*2)]";

interface PlaceGroupProps {
  note?: string;
  places: StorePlace[];
  title: string;
}

const PlaceGroup = ({ note, places, title }: PlaceGroupProps) => (
  <div className="desk:mt-12 mt-9">
    <h3 className="text-soft pb-2.5 text-[13px]" data-enter>
      {title}
    </h3>
    <ul>
      {places.map((place) => (
        <li
          className="border-line grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-6 gap-y-1.5 border-t pt-[18px] pb-3.5 last:border-b max-[520px]:grid-cols-1 max-[520px]:gap-0 max-[520px]:pt-4 max-[520px]:pb-1"
          data-enter
          key={place.code}
        >
          <div>
            <h4 className="text-[30px] leading-[1.05] font-light tracking-[-0.04em] max-[520px]:text-[28px]">
              {place.name}
            </h4>
            <span className="text-soft mt-1.5 block text-[13px]">
              {place.label}
            </span>
          </div>
          <p className="flex gap-[22px] max-[520px]:mt-1 max-[520px]:grid max-[520px]:grid-cols-2 max-[520px]:gap-0">
            <TextLink
              aria-label={`WhatsApp ${place.name}`}
              className="inline-flex min-h-11 items-center"
              href={place.whatsappUrl}
              rel="noopener"
            >
              WhatsApp
            </TextLink>
            <TextLink
              aria-label={`Directions to ${place.name}`}
              className="inline-flex min-h-11 items-center"
              href={place.directionsUrl}
              rel="noopener"
            >
              Directions
            </TextLink>
          </p>
        </li>
      ))}
    </ul>
    {note && (
      <p className="text-soft mt-3.5 text-[13px] text-pretty" data-enter>
        {note}
      </p>
    )}
  </div>
);

const LinksPage = () => {
  const {
    customerCareNote,
    headline,
    hoursLine,
    moreLinks,
    moreTitle,
    places,
    storesTitle,
  } = Route.useLoaderData();
  const {
    boothSentence,
    copyright,
    instagramUrl,
    notOpenYetLabel,
    whatsappLabel,
    whatsappUrl,
  } = frontend.useLoaderData();
  const pageRef = useRef<HTMLDivElement>(null);
  useEntrances(pageRef, { isFirstScreenOnly: true });

  const stores = (places ?? []).filter((place) => !place.isBooth);
  const booths = (places ?? []).filter((place) => place.isBooth);

  return (
    <>
      <div className={cn("wrap", COLUMN)} ref={pageRef}>
        <header className="desk:h-[76px] flex h-[60px] items-center justify-between">
          <a className="flex min-h-11 items-center" data-enter href="/">
            <img
              alt="Fresclean, Shoes & Bags Expert"
              className="desk:h-6 h-5 w-auto"
              height={327}
              src="/logo.webp"
              width={1610}
            />
          </a>
        </header>

        <main>
          <section aria-labelledby="intro-h" className="desk:pt-[72px] pt-10">
            <h1
              className="desk:text-[34px] text-[30px] leading-[1.08] font-light tracking-[-0.04em] text-pretty"
              data-enter
              id="intro-h"
            >
              {headline}
            </h1>
            <div className="desk:mt-9 mt-7" data-enter>
              <ButtonLink
                className="h-[52px] w-full"
                href={whatsappUrl}
                isSolid
                rel="noopener"
              >
                {whatsappLabel}
              </ButtonLink>
              <p className="text-soft mt-3 text-[13px]">{customerCareNote}</p>
            </div>
          </section>

          {places && places.length > 0 && (
            <section
              aria-labelledby="stores-h"
              className="desk:pt-24 pt-[72px]"
            >
              <div data-enter>
                <h2
                  className="desk:text-[40px] text-[34px] leading-none font-light tracking-[-0.045em]"
                  id="stores-h"
                >
                  {storesTitle}
                </h2>
                <p className="text-soft mt-3 text-balance">{hoursLine}</p>
              </div>
              {stores.length > 0 && (
                <PlaceGroup places={stores} title="Stores" />
              )}
              {booths.length > 0 && (
                <PlaceGroup
                  note={boothSentence}
                  places={booths}
                  title="Drop-off booths"
                />
              )}
            </section>
          )}

          {moreLinks.length > 0 && (
            <section aria-labelledby="more-h" className="desk:pt-24 pt-[72px]">
              <h2
                className="desk:text-[40px] text-[34px] leading-none font-light tracking-[-0.045em]"
                data-enter
                id="more-h"
              >
                {moreTitle}
              </h2>
              <ul className="border-line mt-8 border-t">
                {moreLinks.map((link) => (
                  <li
                    className="border-line border-b"
                    data-enter
                    key={link.href}
                  >
                    <a
                      className="group flex min-h-14 items-center gap-3 text-[22px] leading-[1.2] font-light tracking-[-0.025em] no-underline"
                      href={link.href}
                      rel="noopener"
                    >
                      {link.label}
                      {link.isNotOpenYet && (
                        <span className="border-line text-soft inline-block rounded-full border px-3 py-[5px] text-[12px] tracking-normal">
                          {notOpenYetLabel}
                        </span>
                      )}
                      <svg
                        aria-hidden="true"
                        className="ease-settle ml-auto size-4 flex-none transition-transform duration-300 group-hover:translate-x-1"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 16 16"
                      >
                        <path d="M1 8h13M9 3l5 5-5 5" />
                      </svg>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </main>
      </div>
      <SiteFooter
        className={COLUMN}
        copyright={copyright}
        instagramUrl={instagramUrl}
        whatsappUrl={whatsappUrl}
      />
    </>
  );
};

export const Route = createFileRoute("/_frontend/links")({
  component: LinksPage,
  loader: () => getLinksPage(),
  head: ({ loaderData }) => ({
    meta: pageMeta({
      description: loaderData?.headline,
      title: "Links · Fresclean",
    }),
  }),
  headers: ({ loaderData }) => storePageHeaders(loaderData?.places),
});
