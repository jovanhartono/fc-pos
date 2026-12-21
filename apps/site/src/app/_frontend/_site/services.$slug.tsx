import { createFileRoute } from "@tanstack/react-router";

import { BeforeAndAfterView } from "@/components/comparisons/before-and-after-view";
import { getBeforeAndAfter } from "@/lib/before-and-after";
import { PAGE_CACHE_HEADERS, pageMeta } from "@/lib/page-meta";

// The old site's address for a Service, kept so its links and search results land here.
const ServicePage = () => {
  const page = Route.useLoaderData();
  // A new Service is a new page: its photos enter afresh.
  return <BeforeAndAfterView key={page.chosenSlug} {...page} />;
};

export const Route = createFileRoute("/_frontend/_site/services/$slug")({
  component: ServicePage,
  // Before head: head reads the loader's result, so TypeScript must see it first.
  loader: ({ params }) => getBeforeAndAfter({ data: params.slug }),
  head: ({ loaderData }) => ({
    meta: pageMeta({
      description: loaderData?.intro,
      title: loaderData?.chosenName
        ? `${loaderData.chosenName}, before and after · Fresclean`
        : "Before and after · Fresclean",
    }),
  }),
  headers: () => PAGE_CACHE_HEADERS,
});
