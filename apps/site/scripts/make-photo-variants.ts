// Gives every photo uploaded before #258 its 640px and 1280px copies, by saving
// each one again with its own file. Photos that already have them are skipped,
// so a second run changes nothing. An optional count stops after that many.
//   bun scripts/make-photo-variants.ts [count]
import { getPayload } from "payload";

import config from "../src/payload.config";

const payload = await getPayload({ config });
const limit = Number(process.argv[2]) || Number.POSITIVE_INFINITY;
const AT_ONCE = 4;

const { docs } = await payload.find({
  collection: "media",
  depth: 0,
  limit: 0,
  pagination: false,
  where: { "variants.small.url": { exists: false } },
});
const todo = docs.slice(0, limit);
console.log(`${docs.length} photos without variants, doing ${todo.length}`);

let done = 0;
const remake = async (doc: (typeof docs)[number]) => {
  if (!(doc.url && doc.filename && doc.mimeType)) {
    console.log(`skipped ${doc.id}: no stored file`);
    return;
  }
  const response = await fetch(doc.url);
  if (!response.ok) {
    throw new Error(`CDN answered ${response.status} for ${doc.url}`);
  }
  const data = Buffer.from(await response.arrayBuffer());
  await payload.update({
    collection: "media",
    data: {},
    file: {
      data,
      mimetype: doc.mimeType,
      name: doc.filename,
      size: data.length,
    },
    id: doc.id,
    overrideAccess: true,
  });
  done += 1;
  if (done % 25 === 0 || done === todo.length) {
    console.log(`${done} of ${todo.length}`);
  }
};

for (let start = 0; start < todo.length; start += AT_ONCE) {
  await Promise.all(todo.slice(start, start + AT_ONCE).map(remake));
}

const left = await payload.count({
  collection: "media",
  where: { "variants.small.url": { exists: false } },
});
console.log(`${left.totalDocs} photos still without variants`);
process.exit(0);
