import type { CollectionConfig } from "payload";

import { photo } from "../fields/photo";

export const Services: CollectionConfig = {
  slug: "services",
  access: { read: () => true },
  admin: { useAsTitle: "name", defaultColumns: ["name", "slug"] },
  orderable: true,
  fields: [
    { name: "name", type: "text", required: true, unique: true },
    { name: "slug", type: "text", required: true, unique: true, index: true },
    { name: "description", type: "textarea" },
    {
      name: "comparisons",
      type: "array",
      labels: { singular: "Comparison", plural: "Comparisons" },
      fields: [
        {
          name: "brand",
          type: "text",
          admin: { description: "Only when the brand is on the Item." },
        },
        { name: "sentence", type: "text" },
        photo("before"),
        photo("after"),
      ],
    },
  ],
};
