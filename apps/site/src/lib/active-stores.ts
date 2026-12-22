import type { PublicStore } from "@/components/stores/store-place";

interface GetPublicStoresResponse {
  data: PublicStore[];
}

// Stores change a few times a year. Reusing the list keeps a busy Stores page
// under the POS's 60-a-minute limit, which counts all site visitors as one caller.
const STORES_KEPT_FOR_MS = 5 * 60 * 1000;
let kept: { at: number; stores: PublicStore[] } | undefined;

// null when the POS can't be reached and no list was kept: a page then says so,
// since "No Store is open yet" would be untrue.
export const fetchActiveStores = async (): Promise<PublicStore[] | null> => {
  if (kept && Date.now() - kept.at < STORES_KEPT_FOR_MS) {
    return kept.stores;
  }
  try {
    const response = await fetch(
      `${process.env.POS_API_URL}/api/public/stores`,
      { signal: AbortSignal.timeout(3000) }
    );
    if (!response.ok) {
      throw new Error(`POS answered ${response.status} for Stores`);
    }
    const body = (await response.json()) as GetPublicStoresResponse;
    kept = { at: Date.now(), stores: body.data };
    return body.data;
  } catch (error) {
    console.error("Stores could not be read from the POS", error);
    return kept?.stores ?? null;
  }
};
