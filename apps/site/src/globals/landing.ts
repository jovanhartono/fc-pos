import type { GlobalConfig } from "payload";

import { photo } from "../fields/photo";

export const Landing: GlobalConfig = {
  slug: "landing",
  access: { read: () => true },
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          name: "hero",
          fields: [
            {
              name: "photos",
              type: "upload",
              relationTo: "media",
              hasMany: true,
              maxRows: 5,
              required: true,
            },
            { name: "sentence", type: "textarea", required: true },
          ],
        },
        {
          name: "beforeAndAfter",
          label: "Before and after",
          fields: [
            { name: "title", type: "text", required: true },
            { name: "intro", type: "textarea", required: true },
            {
              name: "comparisons",
              type: "array",
              fields: [
                {
                  name: "service",
                  type: "text",
                  required: true,
                  admin: {
                    description:
                      "A Service list entry with the same name opens this comparison.",
                  },
                },
                { name: "sentence", type: "text", required: true },
                photo("before"),
                photo("after"),
              ],
            },
          ],
        },
        {
          name: "services",
          fields: [
            { name: "title", type: "text", required: true },
            {
              name: "intro",
              type: "text",
              required: true,
              admin: { description: "Text before the WhatsApp link." },
            },
            { name: "linkLabel", type: "text", required: true },
            {
              name: "groups",
              type: "array",
              fields: [
                { name: "title", type: "text", required: true },
                {
                  name: "services",
                  type: "array",
                  fields: [{ name: "name", type: "text", required: true }],
                },
              ],
            },
          ],
        },
        {
          name: "howItWorks",
          label: "How it works",
          fields: [
            { name: "title", type: "text", required: true },
            {
              name: "steps",
              type: "array",
              minRows: 4,
              maxRows: 4,
              fields: [
                { name: "title", type: "text", required: true },
                { name: "sentence", type: "textarea", required: true },
              ],
            },
            photo("before"),
            photo("after"),
            {
              name: "tagService",
              label: "Service on the tag",
              type: "text",
              required: true,
            },
            {
              name: "message",
              label: "WhatsApp message",
              type: "text",
              required: true,
            },
          ],
        },
        {
          name: "findStore",
          label: "Find a Store",
          fields: [
            { name: "title", type: "text", required: true },
            { name: "intro", type: "text", required: true },
          ],
        },
        {
          name: "membership",
          fields: [
            { name: "title", type: "text", required: true },
            { name: "intro", type: "textarea", required: true },
          ],
        },
        {
          name: "track",
          label: "Track your Order",
          fields: [
            { name: "title", type: "text", required: true },
            { name: "intro", type: "text", required: true },
            { name: "orderCodeLabel", type: "text", required: true },
            { name: "phoneLabel", type: "text", required: true },
            { name: "buttonLabel", type: "text", required: true },
          ],
        },
      ],
    },
  ],
};
