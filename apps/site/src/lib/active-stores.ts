import type { PublicStore } from "@/components/stores/store-place";

interface GetPublicStoresResponse {
  data: PublicStore[];
}

// Stores change a few times a year. Reusing the list keeps a busy Stores page
// under the POS's 60-a-minute limit, which counts all site visitors as one caller.
const STORES_KEPT_FOR_MS = 5 * 60 * 1000;
let kept: { at: number; stores: PublicStore[] } | undefined;

export const fetchActiveStores = async () => {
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
    // While the POS is down, the last list it gave is still right.
    if (kept) {
      return kept.stores;
    }
    throw error;
  }
};

// The landing and Links pages still show everything else while the POS is down.
export const fetchActiveStoresOrNone = () =>
  fetchActiveStores().catch(() => [] as PublicStore[]);
