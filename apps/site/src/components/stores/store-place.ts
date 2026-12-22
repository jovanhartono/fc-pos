import { distanceKm, formatDistance } from "@/lib/distance";
import type { Coordinates } from "@/lib/distance";

export interface PublicStore {
  address: string;
  area: string | null;
  closes_at: string | null;
  code: string;
  is_pop_up_booth: boolean;
  latitude: string;
  longitude: string;
  maps_url: string | null;
  name: string;
  opens_at: string | null;
  phone_number: string;
}

export interface StorePlace {
  address: string;
  code: string;
  directionsUrl: string;
  hours: { closes: string; opens: string } | null;
  isBooth: boolean;
  label: string;
  latitude: number;
  longitude: number;
  mapEmbedUrl: string;
  name: string;
  number: string;
  whatsappUrl: string;
}

// Postgres hands back 09:00:00; the page shows 09:00.
const toMinuteTime = (time: string) => time.slice(0, 5);

// The POS calls it "Fresclean Booth PIK" for the Receipt; on Fresclean's own
// site, under a "Drop-off booth" label, it is "PIK".
const toShortName = (name: string) =>
  name.replace(/^Fresclean\s+(?:Booth\s+)?/iu, "");

const toRowNumber = (index: number) => `${String(index + 1).padStart(2, "0")}.`;

export const toStorePlace = (store: PublicStore, index: number): StorePlace => {
  const kind = store.is_pop_up_booth ? "Drop-off booth" : "Store";
  const name = toShortName(store.name);
  return {
    address: store.address,
    code: store.code,
    // A Store whose Maps link isn't pasted yet still gets a pin at its coordinates.
    directionsUrl:
      store.maps_url ??
      `https://www.google.com/maps/search/?api=1&query=${store.latitude},${store.longitude}`,
    hours:
      store.opens_at && store.closes_at
        ? {
            closes: toMinuteTime(store.closes_at),
            opens: toMinuteTime(store.opens_at),
          }
        : null,
    isBooth: store.is_pop_up_booth,
    label: store.area ? `${kind} · ${store.area}` : kind,
    latitude: Number(store.latitude),
    longitude: Number(store.longitude),
    mapEmbedUrl: `https://www.google.com/maps?q=${encodeURIComponent(`Fresclean ${name}, ${store.address}`)}&output=embed`,
    name,
    number: toRowNumber(index),
    whatsappUrl: `https://wa.me/${store.phone_number.replaceAll(/\D/gu, "")}`,
  };
};

export const nearestFirst = (
  places: StorePlace[],
  visitor: Coordinates
): StorePlace[] =>
  places
    .map((place) => ({ km: distanceKm(visitor, place), place }))
    .toSorted((a, b) => a.km - b.km)
    .map(({ km, place }, index) => ({
      ...place,
      label: `${place.label} · ${formatDistance(km)}`,
      number: toRowNumber(index),
    }));
