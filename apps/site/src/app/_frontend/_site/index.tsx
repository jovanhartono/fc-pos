import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getPayload } from "payload";

const getHome = createServerFn({ method: "GET" }).handler(async () => {
  const { default: config } = await import("@payload-config");
  const payload = await getPayload({ config });
  const { hero } = await payload.findGlobal({
    slug: "landing",
    depth: 1,
    select: { hero: true },
  });
  const photo = typeof hero?.photos?.[0] === "object" ? hero.photos[0] : null;
  return {
    headline: hero?.sentence ?? "",
    photo: photo?.url ? { alt: photo.alt, url: photo.url } : null,
  };
});

const HomePage = () => {
  const { headline, photo } = Route.useLoaderData();
  return (
    <main>
      <h1>{headline || "Fresclean"}</h1>
      {photo && <img alt={photo.alt} src={photo.url} width={480} />}
      <p>
        <a href="/stores">Find a Store</a>
      </p>
    </main>
  );
};

export const Route = createFileRoute("/_frontend/_site/")({
  component: HomePage,
  head: () => ({ meta: [{ title: "Fresclean" }] }),
  loader: () => getHome(),
});
