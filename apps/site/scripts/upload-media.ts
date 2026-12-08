import type { Payload } from "payload";

interface UploadMediaInput {
  alt: string;
  filename: string;
  mimetype: string;
  read: () => Promise<Buffer>;
}

// Found by file name first, so running a script again uploads nothing twice.
export const uploadMedia = async (
  payload: Payload,
  { alt, filename, mimetype, read }: UploadMediaInput
) => {
  const found = await payload.find({
    collection: "media",
    depth: 0,
    limit: 1,
    where: { filename: { equals: filename } },
  });
  if (found.docs[0]) {
    return found.docs[0].id;
  }
  const data = await read();
  const created = await payload.create({
    collection: "media",
    data: { alt },
    file: { data, mimetype, name: filename, size: data.length },
    overrideAccess: true,
  });
  return created.id;
};
