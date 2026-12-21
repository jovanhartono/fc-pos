import { getRouteApi } from "@tanstack/react-router";

import { ButtonLink } from "@/components/ui/button-link";

const frontend = getRouteApi("/_frontend");

// An old link or a mistyped address: send the Customer on to what they most
// likely came for.
export const NotFoundPage = () => {
  const { findStoreLabel } = frontend.useLoaderData();
  return (
    <main className="wrap">
      <section
        aria-labelledby="missing-h"
        className="grid min-h-[60svh] content-center gap-6 py-(--sec)"
      >
        <h1
          className="text-[clamp(44px,7vw,96px)] leading-none font-light tracking-[-0.045em]"
          id="missing-h"
        >
          Page not found
        </h1>
        <p className="text-soft max-w-[380px]">
          The address may be mistyped, or the page may have moved.
        </p>
        <div className="flex gap-2.5">
          <ButtonLink
            className="max-desk:flex-1 max-desk:px-2"
            href="/stores"
            isSolid
          >
            {findStoreLabel}
          </ButtonLink>
          <ButtonLink className="max-desk:flex-1 max-desk:px-2" href="/">
            Home Page
          </ButtonLink>
        </div>
      </section>
    </main>
  );
};
