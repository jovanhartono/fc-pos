import type { StorePlace } from "@/components/stores/store-place";

const SHARE_LINK_HOST = "maps.app.goo.gl";
const known = new Map<string, string>();

const readListingId = (address: string): string | undefined => {
  const { pathname, searchParams } = new URL(address);
  const cid = searchParams.get("cid");
  if (cid && /^\d+$/u.test(cid)) {
    return cid;
  }
  // A directions link also holds the ID of where the trip starts, so only a
  // place's own address is read.
  const id = pathname.startsWith("/maps/place/")
    ? pathname.match(/!1s(?<id>0x[\da-f]+:0x[\da-f]+)/iu)?.groups?.id
    : searchParams.get("ftid");
  const hex = id?.match(/^0x[\da-f]+:(?<hex>0x[\da-f]+)$/iu)?.groups?.hex;
  return hex && BigInt(hex).toString();
};

const findListingId = async (mapsUrl: string) => {
  const found = known.get(mapsUrl);
  if (found) {
    return found;
  }
  try {
    let address: string | null = mapsUrl;
    // Any other address an admin pastes is read as it is, never opened.
    if (new URL(mapsUrl).hostname === SHARE_LINK_HOST) {
      const response = await fetch(mapsUrl, {
        redirect: "manual",
        signal: AbortSignal.timeout(3000),
      });
      address = response.headers.get("location");
    }
    const id = address ? readListingId(address) : undefined;
    if (id) {
      known.set(mapsUrl, id);
    }
    return id;
  } catch (error) {
    console.error("Google listing could not be read from", mapsUrl, error);
  }
};

// Shows the listing behind the Store's Maps link on its small map. Searching by
// name and address, which stays as the fallback, put two pins on BSD.
export const withListingMap = async (
  place: StorePlace
): Promise<StorePlace> => {
  const id = await findListingId(place.directionsUrl);
  return id
    ? {
        ...place,
        mapEmbedUrl: `https://www.google.com/maps?cid=${id}&output=embed`,
      }
    : place;
};
