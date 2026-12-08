import type { GlobalConfig } from "payload";

// The page lists every Service's comparisons; this is only its wording.
export const BeforeAndAfterPage: GlobalConfig = {
  slug: "before-and-after-page",
  access: { read: () => true },
  fields: [
    { name: "title", type: "text", required: true },
    { name: "intro", type: "textarea", required: true },
    { name: "closing", type: "text", required: true },
  ],
};
