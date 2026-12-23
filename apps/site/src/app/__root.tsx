import { withPayloadRoot } from "@payloadcms/tanstack-start/client";
import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { NotFoundPage } from "@/components/site/not-found-page";

interface RootShellProps {
  children: ReactNode;
}

const RootShell = ({ children }: RootShellProps) => (
  <html lang="en" suppressHydrationWarning>
    <head>
      <meta charSet="utf-8" />
      <meta content="width=device-width, initial-scale=1" name="viewport" />
      <HeadContent />
    </head>
    <body>
      {children}
      <Scripts />
    </body>
  </html>
);

export const Route = createRootRoute({
  notFoundComponent: NotFoundPage,
  shellComponent: withPayloadRoot(RootShell),
});
