import { payloadAdminSplatRoute } from "@payloadcms/tanstack-start/client";
import { createFileRoute, ErrorComponent } from "@tanstack/react-router";

import { loadAdminPageRSC } from "./server.functions";

import payloadStyles from "@payloadcms/ui/css/app.css?url";

const adminRoute = payloadAdminSplatRoute({ load: loadAdminPageRSC });

export const Route = createFileRoute("/_payload/admin/$")({
  ...adminRoute,
  errorComponent: ErrorComponent,
  head: (context) => {
    const adminHead = adminRoute.head(context);
    return {
      ...adminHead,
      links: [...adminHead.links, { rel: "stylesheet", href: payloadStyles }],
    };
  },
});
