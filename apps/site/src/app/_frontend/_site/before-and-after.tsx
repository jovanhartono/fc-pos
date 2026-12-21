import { createFileRoute } from "@tanstack/react-router";

import { BeforeAndAfterView } from "@/components/comparisons/before-and-after-view";
import { getBeforeAndAfter } from "@/lib/before-and-after";
import { PAGE_CACHE_HEADERS, pageMeta } from "@/lib/page-meta";

const BeforeAndAfterPage = () => {
  const page = Route.useLoaderData();
  return <BeforeAndAfterView {...page} />;
};

export const Route = createFileRoute("/_frontend/_site/before-and-after")({
  component: BeforeAndAfterPage,
  loader: () => getBeforeAndAfter({ data: null }),
  head: ({ loaderData }) => ({
    meta: pageMeta({
      description: loaderData?.intro,
      title: "Before and after · Fresclean",
    }),
  }),
  headers: () => PAGE_CACHE_HEADERS,
});
