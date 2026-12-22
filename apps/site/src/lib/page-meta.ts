// Like a Next.js page with revalidate: Vercel's edge answers repeat visits
// for 5 minutes, so most of them never reach Payload or the POS.
export const PAGE_CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
};

// While the Stores can't be read, a page is kept for 15 seconds: the list is
// back soon after the POS is, and a busy site doesn't keep asking a POS that is down.
export const storePageHeaders = (places: unknown[] | null | undefined) =>
  places
    ? PAGE_CACHE_HEADERS
    : { "Cache-Control": "public, max-age=0, s-maxage=15" };

interface PageMetaInput {
  description?: string;
  title: string;
}

// What a search result or a shared WhatsApp link shows for the page. The
// share photo is the same on every page and is set by the site layout.
export const pageMeta = ({ description, title }: PageMetaInput) => [
  { title },
  { content: title, property: "og:title" },
  ...(description
    ? [
        { content: description, name: "description" },
        { content: description, property: "og:description" },
      ]
    : []),
];
