import type { GlobalConfig } from "payload";

// The page is gone from the site. This and the Services collection stay so its
// wording and 500 pairs of photos aren't dropped from the database.
export const BeforeAndAfterPage: GlobalConfig = {
  slug: "before-and-after-page",
  access: { read: () => true },
  fields: [
    { name: "title", type: "text", required: true },
    { name: "intro", type: "textarea", required: true },
    { name: "closing", type: "text", required: true },
  ],
};
