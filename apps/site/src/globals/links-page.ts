import type { GlobalConfig } from "payload";

export const LinksPage: GlobalConfig = {
  slug: "links-page",
  access: { read: () => true },
  fields: [
    { name: "headline", type: "textarea", required: true },
    {
      name: "customerCareNote",
      type: "text",
      required: true,
      admin: { description: "The line under the WhatsApp button." },
    },
    { name: "storesTitle", type: "text", required: true },
    { name: "hoursLine", type: "text", required: true },
    { name: "moreTitle", type: "text", required: true },
    {
      name: "moreLinks",
      type: "array",
      fields: [
        { name: "label", type: "text", required: true },
        { name: "href", label: "Link", type: "text", required: true },
        { name: "notOpenYet", type: "checkbox", defaultValue: false },
      ],
    },
  ],
};
