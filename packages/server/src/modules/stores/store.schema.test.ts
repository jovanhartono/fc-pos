import { describe, expect, it } from "bun:test";

import { POSTStoreSchema, PUTStoreSchema } from "@/modules/stores/store.schema";

// What the staff console sends for a Store with nothing filled in for the website.
const baseStore = {
  code: "KMG",
  name: "Kemang",
  phone_number: "+628123456789",
  address: "Jl. Kemang Raya No. 1",
  latitude: "-6.2",
  longitude: "106.8",
  is_active: true,
  area: "",
  maps_url: "",
  maps_embed_url: "",
  is_pop_up_booth: false,
  opens_at: "",
  closes_at: "",
};

const EMBED_URL =
  "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3966.3!2d106.6!3d-6.29!3m3!1m2!1s0x2e69e5c1338b5f83%3A0x9efe88d0496ff6d5!2sFresclean!5e0!3m2!1sen!2sid!4v1";
const EMBED_CODE = `<iframe src="${EMBED_URL}" width="600" height="450" style="border:0;" allowfullscreen="" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>`;

const issueAt = (
  result: ReturnType<typeof POSTStoreSchema.safeParse>,
  key: string
) =>
  result.success
    ? undefined
    : result.error.issues.find((i) => i.path[0] === key)?.message;

describe("POSTStoreSchema — website details", () => {
  it("saves blank website details as empty, not as blank text", () => {
    const result = POSTStoreSchema.parse(baseStore);
    expect(result).toMatchObject({
      area: null,
      maps_url: null,
      maps_embed_url: null,
      opens_at: null,
      closes_at: null,
    });
  });

  // The staff console checks the form with this schema, then sends what came out.
  it("accepts its own output, so a Store with blank details still saves", () => {
    const checkedInBrowser = POSTStoreSchema.parse(baseStore);
    expect(POSTStoreSchema.safeParse(checkedInBrowser).success).toBe(true);
  });

  it("keeps a full set of hours, area and Maps link", () => {
    const result = POSTStoreSchema.parse({
      ...baseStore,
      area: " Jakarta Selatan ",
      maps_url: "https://maps.app.goo.gl/v36TQbQ8x38o5SAi9",
      opens_at: "09:00",
      closes_at: "21:00",
    });
    expect(result).toMatchObject({
      area: "Jakarta Selatan",
      maps_url: "https://maps.app.goo.gl/v36TQbQ8x38o5SAi9",
      opens_at: "09:00",
      closes_at: "21:00",
    });
  });

  it("refuses an opening time with no closing time", () => {
    const result = POSTStoreSchema.safeParse({
      ...baseStore,
      opens_at: "09:00",
    });
    expect(issueAt(result, "closes_at")).toBe("Enter both times, or neither");
  });

  it("refuses a closing time with no opening time", () => {
    const result = POSTStoreSchema.safeParse({
      ...baseStore,
      closes_at: "21:00",
    });
    expect(issueAt(result, "opens_at")).toBe("Enter both times, or neither");
  });

  it("refuses closing before or at opening", () => {
    const result = POSTStoreSchema.safeParse({
      ...baseStore,
      opens_at: "21:00",
      closes_at: "09:00",
    });
    expect(issueAt(result, "closes_at")).toBe("Closes after it opens");
  });

  it("keeps the long link a desktop browser's address bar gives", () => {
    const maps_url = `https://www.google.com/maps/place/Fresclean/@-6.26,106.81,17z/data=${"!3m1".repeat(60)}`;
    expect(maps_url.length).toBeGreaterThan(255);
    expect(POSTStoreSchema.parse({ ...baseStore, maps_url }).maps_url).toBe(
      maps_url
    );
  });

  it("refuses a Maps link that is not https", () => {
    const result = POSTStoreSchema.safeParse({
      ...baseStore,
      maps_url: "http://maps.app.goo.gl/abc",
    });
    expect(issueAt(result, "maps_url")).toBe(
      "Paste the Store's Google Maps link"
    );
  });

  it("keeps only the map address from the code Google gives", () => {
    const checkedInBrowser = POSTStoreSchema.parse({
      ...baseStore,
      maps_embed_url: ` ${EMBED_CODE} `,
    });
    expect(checkedInBrowser.maps_embed_url).toBe(EMBED_URL);
    expect(POSTStoreSchema.parse(checkedInBrowser).maps_embed_url).toBe(
      EMBED_URL
    );
  });

  it.each([
    ["the share link", "https://maps.app.goo.gl/v36TQbQ8x38o5SAi9"],
    ["another site", '<iframe src="https://example.com/maps/embed"></iframe>'],
    ["a half-copied code", EMBED_CODE.slice(EMBED_CODE.indexOf("https"))],
    [
      "a look-alike address",
      "https://www.google.com.example.com/maps/embed?pb=!1",
    ],
  ])("refuses %s as the map", (_, maps_embed_url) => {
    const result = POSTStoreSchema.safeParse({ ...baseStore, maps_embed_url });
    expect(issueAt(result, "maps_embed_url")).toBe(
      "Paste the code from Google's Embed a map"
    );
  });
});

describe("PUTStoreSchema — website details", () => {
  it("leaves hours alone when an edit sends neither", () => {
    expect(PUTStoreSchema.safeParse({ name: "Kemang" }).success).toBe(true);
  });

  it("refuses half a range on edit too", () => {
    const result = PUTStoreSchema.safeParse({ opens_at: "09:00" });
    expect(result.success).toBe(false);
  });
});
