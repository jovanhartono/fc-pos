import type { GlobalConfig } from "payload";

// The Stores themselves come live from the POS.
export const StoresPage: GlobalConfig = {
  slug: "stores-page",
  access: { read: () => true },
  fields: [
    { name: "title", type: "text", required: true },
    {
      name: "intro",
      type: "textarea",
      required: true,
      admin: {
        description:
          "Not on the page. Google and shared links show it under the title.",
      },
    },
    // No longer on the page. Hidden, since dropping its column would break the
    // live Stores page until the new version is up.
    { name: "closing", type: "text", required: true, admin: { hidden: true } },
  ],
};
