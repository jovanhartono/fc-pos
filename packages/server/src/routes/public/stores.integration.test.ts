import { beforeEach, expect, it } from "bun:test";

import "@/test-support/pglite";

import { Hono } from "hono";

import { storesTable } from "@/db/schema";
import { seedShop } from "@/test-support/fixtures";
import { resetDb, testDb } from "@/test-support/pglite";

const { default: publicStoresRoutes } = await import("@/routes/public/stores");

const app = new Hono().route("/stores", publicStoresRoutes);

beforeEach(async () => {
  await resetDb();
  await seedShop();
});

it("lists only Active Stores, without their ids or status", async () => {
  await testDb.insert(storesTable).values({
    address: "Jl. Closed 2",
    code: "CLS",
    is_active: false,
    latitude: "-6.20000000",
    longitude: "106.80000000",
    name: "Fresclean Closed",
    phone_number: "+622187654321",
  });

  const res = await app.request("/stores");

  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({
    data: [
      {
        address: "Jl. Kemang Raya 1",
        area: null,
        closes_at: null,
        code: "KMG",
        is_pop_up_booth: false,
        latitude: "-6.26000000",
        longitude: "106.81000000",
        maps_embed_url: null,
        maps_url: null,
        name: "Fresclean Kemang",
        opens_at: null,
        phone_number: "+622112345678",
      },
    ],
    success: true,
  });
});
