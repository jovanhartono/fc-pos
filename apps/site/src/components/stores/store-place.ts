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
  mapEmbedUrl: string;
  name: string;
  number: string;
  whatsappUrl: string;
}

// Postgres hands back 09:00:00; the page shows 09:00.
const toMinuteTime = (time: string) => time.slice(0, 5);

export const toStorePlace = (store: PublicStore, index: number): StorePlace => {
  const kind = store.is_pop_up_booth ? "Drop-off booth" : "Store";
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
    mapEmbedUrl: `https://www.google.com/maps?q=${encodeURIComponent(`Fresclean ${store.name}, ${store.address}`)}&output=embed`,
    name: store.name,
    number: `${String(index + 1).padStart(2, "0")}.`,
    whatsappUrl: `https://wa.me/${store.phone_number.replaceAll(/\D/gu, "")}`,
  };
};
