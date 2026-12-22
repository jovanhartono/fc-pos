import {
  payloadParseSearch,
  payloadStringifySearch,
} from "@payloadcms/tanstack-start/shared";
import { createRouter } from "@tanstack/react-router";

import { ErrorMessage } from "@/components/site/error-page";

import { routeTree } from "./routeTree.gen";

export const getRouter = () =>
  createRouter({
    defaultErrorComponent: ErrorMessage,
    parseSearch: payloadParseSearch,
    routeTree,
    scrollRestoration: true,
    stringifySearch: payloadStringifySearch,
  });

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
