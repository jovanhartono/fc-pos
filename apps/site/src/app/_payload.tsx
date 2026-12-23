import { payloadLayoutRoute } from "@payloadcms/tanstack-start/client";
import { createFileRoute, ErrorComponent } from "@tanstack/react-router";

import {
  getLayoutDataFn,
  serverFunctionHandler,
} from "./_payload/server.functions";

import adminFontsCss from "@/styles/admin-fonts.css?url";

export const Route = createFileRoute("/_payload")({
  head: () => ({ links: [{ rel: "stylesheet", href: adminFontsCss }] }),
  ...payloadLayoutRoute({
    load: getLayoutDataFn,
    serverFunction: serverFunctionHandler,
  }),
  // The site's own error page is for Customers; an admin needs the real error.
  errorComponent: ErrorComponent,
});
