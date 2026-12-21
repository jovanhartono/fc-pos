import { createFileRoute, notFound } from "@tanstack/react-router";

// Any address no page claims gets the site's own 404, header and footer included.
export const Route = createFileRoute("/_frontend/_site/$")({
  loader: () => {
    throw notFound();
  },
});
