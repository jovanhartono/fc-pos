import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, useState } from "react";

import { NearestButton } from "@/components/stores/nearest-button";
import { StoreFacts } from "@/components/stores/store-facts";
import { nearestFirst } from "@/components/stores/store-place";
import type { StorePlace } from "@/components/stores/store-place";
import { ButtonLink } from "@/components/ui/button-link";
import { cn } from "@/lib/cn";
import type { Coordinates } from "@/lib/distance";
import { prefersReducedMotion } from "@/lib/motion";

gsap.registerPlugin(useGSAP, ScrollTrigger);

type Show = "all" | "store" | "booth";

const SHOWS: { label: string; value: Show }[] = [
  { label: "All", value: "all" },
  { label: "Stores", value: "store" },
  { label: "Drop-off booths", value: "booth" },
];

interface StoreFinderProps {
  boothSentence: string;
  places: StorePlace[];
}

const isShown = (place: StorePlace, show: Show) =>
  show === "all" || (show === "booth") === place.isBooth;

interface MapFrameProps {
  className: string;
  isReady: boolean;
  place: StorePlace;
}

// A Store whose map isn't pasted yet shows none, rather than a guess.
const MapFrame = ({ className, isReady, place }: MapFrameProps) =>
  place.mapEmbedUrl && (
    <div className={cn("bg-wash relative aspect-[16/10]", className)}>
      {isReady && (
        <iframe
          className="absolute inset-0 size-full border-0 contrast-105 grayscale"
          key={place.code}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          src={place.mapEmbedUrl}
          title={`Map of ${place.name}`}
        />
      )}
    </div>
  );

export const StoreFinder = ({
  boothSentence,
  places: placesInOrder,
}: StoreFinderProps) => {
  const finderRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const phoneListRef = useRef<HTMLDivElement>(null);
  const panelTextRef = useRef<HTMLDivElement>(null);
  const [visitor, setVisitor] = useState<Coordinates>();
  const [show, setShow] = useState<Show>("all");
  // A location can take seconds to arrive; by then the filter may have changed.
  const latestShow = useRef(show);
  const [chosenCode, setChosenCode] = useState<string>();
  const [openCode, setOpenCode] = useState<string>();
  const [openedCodes, setOpenedCodes] = useState<string[]>([]);
  // Google's map comes up blank if it starts while the page is still loading.
  const [isMapReady, setIsMapReady] = useState(false);

  useEffect(() => {
    if (document.readyState === "complete") {
      setIsMapReady(true);
      return;
    }
    const ready = () => setIsMapReady(true);
    addEventListener("load", ready, { once: true });
    return () => removeEventListener("load", ready);
  }, []);

  // The panel stays in view while the rows scroll past, and lets go when the last row does.
  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add("(min-width: 861px)", () => {
        const panel = panelRef.current;
        const list = listRef.current;
        if (!(panel && list)) {
          return;
        }
        ScrollTrigger.create({
          end: () => `+=${Math.max(1, list.offsetHeight - panel.offsetHeight)}`,
          pin: panel,
          pinSpacing: false,
          start: "top 40px",
          trigger: panel,
        });
      });
    },
    { scope: finderRef }
  );

  const { contextSafe } = useGSAP({ scope: finderRef });
  const fadeIn = contextSafe((targets: (HTMLElement | null)[]) => {
    if (prefersReducedMotion()) {
      return;
    }
    gsap.fromTo(
      targets,
      { opacity: 0 },
      { duration: 0.3, ease: "power1.out", opacity: 1, overwrite: true }
    );
  });

  const places = visitor ? nearestFirst(placesInOrder, visitor) : placesInOrder;
  const shownPlaces = places.filter((place) => isShown(place, show));
  const chosen =
    shownPlaces.find((place) => place.code === chosenCode) ?? shownPlaces[0];
  // The panel is a map shorter for a Store without one, which moves the point
  // where it lets go.
  const hasMap = Boolean(chosen?.mapEmbedUrl);
  useEffect(() => {
    ScrollTrigger.refresh();
  }, [hasMap]);
  const hasBothKinds =
    places.some((place) => place.isBooth) &&
    places.some((place) => !place.isBooth);

  const choose = (code: string) => {
    if (code === chosen?.code) {
      return;
    }
    setChosenCode(code);
    fadeIn([panelTextRef.current]);
  };

  const handleFound = (found: Coordinates) => {
    const nearest = nearestFirst(placesInOrder, found).find((place) =>
      isShown(place, latestShow.current)
    );
    setVisitor(found);
    setChosenCode(nearest?.code);
    setOpenCode(nearest?.code);
    fadeIn([listRef.current, phoneListRef.current, panelTextRef.current]);
  };

  const handleShow = (next: Show) => {
    setShow(next);
    latestShow.current = next;
    requestAnimationFrame(() => ScrollTrigger.refresh());
  };

  return (
    <div
      className="desk:grid desk:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] desk:items-start desk:gap-x-[calc(var(--gap)*1.5)]"
      ref={finderRef}
    >
      <div className="desk:mb-5 desk:flex desk:justify-between desk:gap-x-6 mb-3">
        {hasBothKinds && (
          <div
            aria-label="Show"
            className="desk:shrink-0 flex flex-wrap gap-x-6"
            data-enter="children"
            role="group"
          >
            {SHOWS.map(({ label, value }) => (
              <button
                aria-pressed={show === value}
                className="group text-faint hover:text-ink aria-pressed:text-ink inline-flex min-h-11 items-center transition-colors duration-250"
                key={value}
                onClick={() => handleShow(value)}
                type="button"
              >
                <span className="group-aria-pressed:border-ink border-b border-transparent py-0.5 transition-colors duration-250">
                  {label}
                </span>
              </button>
            ))}
          </div>
        )}
        {placesInOrder.length > 1 && (
          <div data-enter>
            <NearestButton onFound={handleFound} />
          </div>
        )}
      </div>

      <ol
        className="border-ink desk:col-start-1 max-desk:hidden border-t"
        data-enter="children"
        ref={listRef}
      >
        {shownPlaces.map((place) => (
          <li className="border-ink border-b" key={place.code}>
            <h2>
              <button
                aria-pressed={place.code === chosen?.code}
                className="group text-quiet hover:text-ink aria-pressed:text-ink grid w-full grid-cols-[clamp(36px,5vw,72px)_minmax(0,1fr)_auto] items-baseline gap-3 pt-6 pb-[26px] text-left transition-colors duration-300"
                onClick={() => choose(place.code)}
                type="button"
              >
                <span className="font-serif text-[18px] leading-none font-light italic">
                  {place.number}
                </span>
                <span className="text-[clamp(36px,4.2vw,58px)] leading-[1.02] font-light tracking-[-0.045em]">
                  {place.name}
                </span>
                <span className="text-quiet group-hover:text-ink group-aria-pressed:text-soft text-right text-[13px] transition-colors duration-300">
                  {place.label}
                </span>
              </button>
            </h2>
          </li>
        ))}
      </ol>

      {chosen && (
        <aside
          aria-label="Chosen Store"
          className="max-desk:hidden"
          ref={panelRef}
        >
          <div data-enter>
            <div ref={panelTextRef}>
              <span className="text-soft block text-[13px]">
                {chosen.label}
              </span>
              <p
                aria-live="polite"
                className="mt-1.5 text-[clamp(36px,3.4vw,48px)] leading-[1.02] font-light tracking-[-0.045em]"
              >
                {chosen.name}
              </p>
              <StoreFacts boothSentence={boothSentence} place={chosen} />
            </div>
            <MapFrame className="mt-6" isReady={isMapReady} place={chosen} />
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <ButtonLink href={chosen.directionsUrl} isSolid>
                Directions
              </ButtonLink>
              <ButtonLink href={chosen.whatsappUrl}>
                Chat on WhatsApp
              </ButtonLink>
            </div>
          </div>
        </aside>
      )}

      <div
        className="border-ink desk:hidden border-t"
        data-enter="children"
        ref={phoneListRef}
      >
        {shownPlaces.map((place) => (
          <details
            className="group grow-open border-ink border-b"
            key={place.code}
            name="stores"
            onToggle={(event) => {
              if (!event.currentTarget.open) {
                setOpenCode((code) => (code === place.code ? undefined : code));
                return;
              }
              setOpenCode(place.code);
              if (!openedCodes.includes(place.code)) {
                setOpenedCodes([...openedCodes, place.code]);
              }
            }}
            open={place.code === openCode}
          >
            <summary className="grid cursor-pointer grid-cols-[34px_minmax(0,1fr)_16px] items-baseline gap-x-2.5 gap-y-1 pt-[18px] pb-5 [-webkit-tap-highlight-color:transparent]">
              <span className="font-serif text-[17px] leading-none font-light italic">
                {place.number}
              </span>
              <h2 className="text-[36px] leading-[1.02] font-light tracking-[-0.045em] wrap-anywhere">
                {place.name}
              </h2>
              <span
                aria-hidden="true"
                className="before:bg-ink after:bg-ink relative col-start-3 row-start-1 size-[13px] self-center before:absolute before:top-1.5 before:left-0 before:h-px before:w-[13px] before:transition-transform before:duration-300 after:absolute after:top-1.5 after:left-0 after:h-px after:w-[13px] after:rotate-90 after:transition-transform after:duration-300 group-open:after:rotate-0"
              />
              <span className="text-soft col-start-2 text-[13px]">
                {place.label}
              </span>
            </summary>
            <div className="pb-7 pl-11">
              <StoreFacts boothSentence={boothSentence} isPhone place={place} />
              <div className="mt-5 grid gap-2">
                <ButtonLink
                  className="w-full"
                  href={place.directionsUrl}
                  isSolid
                >
                  Directions
                </ButtonLink>
                <ButtonLink className="w-full" href={place.whatsappUrl}>
                  Chat on WhatsApp
                </ButtonLink>
              </div>
              <MapFrame
                className="mt-4"
                isReady={openedCodes.includes(place.code)}
                place={place}
              />
            </div>
          </details>
        ))}
      </div>
    </div>
  );
};
