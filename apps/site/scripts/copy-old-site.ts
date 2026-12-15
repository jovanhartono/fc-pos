// One-time copy of the old website's Services and their before-and-after
// photos. The old database is read in a read-only transaction, and a Service
// already copied is skipped, so the script can be run again after a failure.
//   OLD_DATABASE_URL=… bun scripts/copy-old-site.ts
import { SQL } from "bun";
import { getPayload } from "payload";

import config from "../src/payload.config";
import { uploadMedia } from "./upload-media";

// Public, so photos download without the old site's token.
const OLD_BLOB_URL = "https://w31aho93iebkam0r.public.blob.vercel-storage.com";

// Typed wrong on the old site; the new pages print the brand beside each photo.
const BRAND_SPELLING: Record<string, string> = {
  "christian loubotin": "Christian Louboutin",
  "dior.": "dior",
  feragamo: "Ferragamo",
  loubotin: "Louboutin",
  "marhen j": "Marhen.J",
  "nike airmax": "Nike Air Max",
  "off white": "Off-White",
};

interface OldService {
  description: string | null;
  id: number;
  name: string;
  slug: string;
}

interface OldComparison {
  afterId: number | null;
  beforeId: number | null;
  brand: string | null;
  serviceId: number;
}

interface OldMedia {
  filename: string;
  id: number;
  mimeType: string;
}

// Without it, Bun would connect to whatever database the .env names.
if (!process.env.OLD_DATABASE_URL) {
  throw new Error("Set OLD_DATABASE_URL to the old site's database");
}
const oldDb = new SQL(process.env.OLD_DATABASE_URL);
const old = await oldDb.begin("read only", async (tx) => ({
  comparisons: (await tx`
    SELECT _parent_id AS "serviceId", brand, before_id AS "beforeId", after_id AS "afterId"
    FROM service_gallery ORDER BY _parent_id, _order`) as OldComparison[],
  media: (await tx`
    SELECT id, filename, mime_type AS "mimeType" FROM media`) as OldMedia[],
  // The old site's order: on equal numbers, the newer Service comes first.
  services: (await tx`
    SELECT id, name, slug, description FROM service
    ORDER BY "order" ASC NULLS LAST, created_at DESC`) as OldService[],
}));
await oldDb.close();

const payload = await getPayload({ config });
const mediaById = new Map(old.media.map((media) => [media.id, media]));

const copyPhoto = (mediaId: number, alt: string) => {
  const media = mediaById.get(mediaId);
  if (!media) {
    throw new Error(`Old media ${mediaId} is missing`);
  }
  return uploadMedia(payload, {
    alt,
    filename: media.filename,
    mimetype: media.mimeType,
    read: async () => {
      const url = `${OLD_BLOB_URL}/${encodeURIComponent(media.filename)}`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Blob answered ${response.status} for ${url}`);
      }
      return Buffer.from(await response.arrayBuffer());
    },
  });
};

// A comparison missing a photo can't be shown, so it isn't copied.
const copyable = (service: OldService) =>
  old.comparisons.filter(
    (row): row is OldComparison & { afterId: number; beforeId: number } =>
      row.serviceId === service.id && Boolean(row.beforeId && row.afterId)
  );

for (const service of old.services) {
  const existing = await payload.find({
    collection: "services",
    depth: 0,
    limit: 1,
    where: { slug: { equals: service.slug } },
  });
  if (existing.docs[0]) {
    console.log(`${service.name}: already copied`);
    continue;
  }

  const comparisons = [];
  for (const row of copyable(service)) {
    const typed = row.brand?.trim();
    const brand = typed
      ? (BRAND_SPELLING[typed.toLowerCase()] ?? typed)
      : undefined;
    const item = brand ? `${brand}, ${service.name}` : service.name;
    const [before, after] = await Promise.all([
      copyPhoto(row.beforeId, `${item}, before`),
      copyPhoto(row.afterId, `${item}, after`),
    ]);
    comparisons.push({ after, before, brand });
  }

  await payload.create({
    collection: "services",
    data: {
      comparisons,
      description: service.description,
      name: service.name.trim(),
      slug: service.slug,
    },
    overrideAccess: true,
  });
  console.log(`${service.name}: ${comparisons.length} comparisons`);
}

const copied = await payload.find({
  collection: "services",
  depth: 0,
  pagination: false,
  sort: "_order",
});
const expected = old.services.map(
  (service) => `${service.slug} ${copyable(service).length}`
);
const actual = copied.docs.map(
  (service) => `${service.slug} ${service.comparisons?.length ?? 0}`
);
console.log(
  expected.join(",") === actual.join(",")
    ? `Check: all ${expected.length} Services match the old site, in order`
    : `Check: differs from the old site\n  old:  ${expected.join(", ")}\n  here: ${actual.join(", ")}`
);

process.exit(0);
