import { createUpdateSchema } from "drizzle-orm/zod";
import {
  isValidPhoneNumber,
  parsePhoneNumberFromString,
} from "libphonenumber-js";
import { z } from "zod";

import { storesTable } from "@/db/schema";
import { isActiveSchema } from "@/schema/common";

const hourSchema = z
  .union([z.literal(""), z.null(), z.iso.time({ precision: -1 })], {
    error: "Use a time like 09:00",
  })
  .transform((value) => value || null);

// Google's "Embed a map" gives a whole <iframe> tag. Only its address is kept,
// and only Google's, because the website opens whatever is saved here.
const mapsEmbedSchema = z
  .string()
  .nullable()
  .transform((value) =>
    (value?.match(/src="(?<src>[^"]+)"/u)?.groups?.src ?? value ?? "").trim()
  )
  .pipe(
    z
      .string()
      .max(2048)
      .regex(/^(?:https:\/\/www\.google\.com\/maps\/embed\?pb=[^\s"'<>]+)?$/u, {
        error: "Paste the code from Google's Embed a map",
      })
  )
  .transform((value) => value || null);

interface StoreHours {
  closes_at?: string | null;
  opens_at?: string | null;
}

// The website shows one range per Store, so an admin never saves half of one.
const checkHours = (
  { opens_at: opens, closes_at: closes }: StoreHours,
  ctx: z.core.$RefinementCtx
) => {
  if (opens === undefined && closes === undefined) {
    return;
  }
  if (Boolean(opens) !== Boolean(closes)) {
    ctx.addIssue({
      code: "custom",
      message: "Enter both times, or neither",
      path: [opens ? "closes_at" : "opens_at"],
    });
    return;
  }
  if (opens && closes && closes <= opens) {
    ctx.addIssue({
      code: "custom",
      message: "Closes after it opens",
      path: ["closes_at"],
    });
  }
};

export const POSTStoreSchema = z
  .object({
    code: z.string().trim().min(3, "Minimum 3 characters").max(3),
    name: z.string().trim().min(1, "Store name is required"),
    phone_number: z
      .string()
      .trim()
      .min(1, "Phone number is required")
      .refine(isValidPhoneNumber, { error: "Invalid phone number" })
      .pipe(
        z.transform(
          (value) => parsePhoneNumberFromString(value)?.number ?? value
        )
      ),
    address: z.string().trim().min(1, "Address is required"),
    latitude: z.preprocess(
      (val) => (val === "" ? undefined : Number(val)),
      z
        .number("Latitude is required")
        .min(-90, "Invalid latitude")
        .max(90, "Invalid latitude")
        .transform(String)
    ),
    longitude: z.preprocess(
      (val) => (val === "" ? undefined : Number(val)),
      z
        .number("Longitude is required")
        .min(-180, "Invalid longitude")
        .max(180, "Invalid longitude")
        .transform(String)
    ),
    is_active: isActiveSchema,
    area: z
      .string()
      .trim()
      .max(64)
      .nullable()
      .transform((value) => value || null),
    maps_url: z
      .union([
        z.literal(""),
        z.null(),
        z
          .url({
            error: "Paste the Store's Google Maps link",
            protocol: /^https$/u,
          })
          .max(1024),
      ])
      .transform((value) => value || null),
    // Optional: a POS tab opened before this field existed doesn't send it.
    maps_embed_url: mapsEmbedSchema.optional(),
    is_pop_up_booth: z.boolean(),
    opens_at: hourSchema,
    closes_at: hourSchema,
  })
  .superRefine(checkHours);

// The Store's pin decides who may clock in there, so an admin's typo in an
// edit would lock the whole team out. Same bounds as create.
export const PUTStoreSchema = createUpdateSchema(storesTable)
  .extend({
    latitude: POSTStoreSchema.shape.latitude.optional(),
    longitude: POSTStoreSchema.shape.longitude.optional(),
    area: POSTStoreSchema.shape.area.optional(),
    maps_url: POSTStoreSchema.shape.maps_url.optional(),
    maps_embed_url: mapsEmbedSchema.optional(),
    opens_at: hourSchema.optional(),
    closes_at: hourSchema.optional(),
  })
  .superRefine(checkHours);

export const PATCHStoreSchema = createUpdateSchema(storesTable).pick({
  is_active: true,
});
