// Like a Next.js page with revalidate: Vercel's edge answers repeat visits
// for 5 minutes, so most of them never reach Payload or the POS.
export const PAGE_CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
};

// A page built while the Stores couldn't be read is never kept, so the list is
// back on the first visit after the POS is.
export const storePageHeaders = (places: unknown[] | null | undefined) =>
  places ? PAGE_CACHE_HEADERS : { "Cache-Control": "no-store" };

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
