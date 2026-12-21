import { createFileRoute } from "@tanstack/react-router";

import { BeforeAndAfterView } from "@/components/comparisons/before-and-after-view";
import { getBeforeAndAfter } from "@/lib/before-and-after";

const BeforeAndAfterPage = () => {
  const page = Route.useLoaderData();
  return <BeforeAndAfterView {...page} />;
};

export const Route = createFileRoute("/_frontend/_site/before-and-after")({
  component: BeforeAndAfterPage,
  head: () => ({ meta: [{ title: "Before and after · Fresclean" }] }),
  loader: () => getBeforeAndAfter({ data: null }),
});
