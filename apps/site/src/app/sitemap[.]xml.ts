import { createFileRoute } from "@tanstack/react-router";

import { payloadClient } from "@/lib/payload.server";

const PAGES = ["/", "/before-and-after", "/stores", "/links"];

// Lists every page for search engines, each Service at its old-site address.
export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const payload = await payloadClient();
        const { docs } = await payload.find({
          collection: "services",
          depth: 0,
          limit: 0,
          pagination: false,
          select: { slug: true },
        });
        const { origin } = new URL(request.url);
        const urls = [...PAGES, ...docs.map((doc) => `/services/${doc.slug}`)]
          .map((path) => `  <url><loc>${origin}${path}</loc></url>`)
          .join("\n");
        return new Response(
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
          {
            headers: {
              "Cache-Control": "public, s-maxage=3600",
              "Content-Type": "application/xml; charset=utf-8",
            },
          }
        );
      },
    },
  },
});
