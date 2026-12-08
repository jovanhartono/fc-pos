import type { GlobalConfig } from "payload";

// Shared by every page, so a new WhatsApp number is typed once. The Tier rows
// are wording until the POS can serve Tiers (ADR-0031 puts the amounts there).
export const Site: GlobalConfig = {
  slug: "site",
  access: { read: () => true },
  fields: [
    {
      name: "menu",
      type: "array",
      fields: [
        { name: "label", type: "text", required: true },
        { name: "href", label: "Link", type: "text", required: true },
      ],
    },
    {
      name: "findStoreLabel",
      label: "Find a Store button",
      type: "text",
      required: true,
    },
    {
      name: "whatsappLabel",
      label: "WhatsApp button",
      type: "text",
      required: true,
    },
    {
      name: "whatsappUrl",
      label: "Customer Care WhatsApp link",
      type: "text",
      required: true,
    },
    {
      name: "instagramUrl",
      label: "Instagram link",
      type: "text",
      required: true,
    },
    { name: "copyright", type: "text", required: true },
    { name: "notOpenYetLabel", type: "text", required: true },
    {
      name: "boothSentence",
      type: "text",
      required: true,
      admin: { description: "Shown with drop-off booths." },
    },
    {
      name: "tiers",
      type: "array",
      minRows: 3,
      maxRows: 3,
      fields: [
        { name: "name", type: "text", required: true },
        {
          name: "reachedAt",
          label: "Tier reached",
          type: "text",
          required: true,
        },
        {
          name: "pointsPercent",
          label: "Points on Services (%)",
          type: "number",
          required: true,
        },
        { name: "birthdayReward", type: "text", required: true },
      ],
    },
  ],
};
