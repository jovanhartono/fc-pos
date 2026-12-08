import type { GlobalConfig } from "payload";

// The Stores themselves come live from the POS.
export const StoresPage: GlobalConfig = {
  slug: "stores-page",
  access: { read: () => true },
  fields: [
    { name: "title", type: "text", required: true },
    { name: "intro", type: "textarea", required: true },
    { name: "closing", type: "text", required: true },
  ],
};
