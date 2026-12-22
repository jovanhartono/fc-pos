import path from "node:path";

import { postgresAdapter } from "@payloadcms/db-postgres";
import { s3Storage } from "@payloadcms/storage-s3";
import { sharpTransformer } from "@payloadcms/transformer-sharp";
import { buildConfig } from "payload";
import type { UploadTransformer } from "payload";

import { Media } from "./collections/media";
import { Services } from "./collections/services";
import { Users } from "./collections/users";
import { BeforeAndAfterPage } from "./globals/before-and-after-page";
import { Landing } from "./globals/landing";
import { LinksPage } from "./globals/links-page";
import { MemberPage } from "./globals/member-page";
import { Site } from "./globals/site";
import { StoresPage } from "./globals/stores-page";

// A comparison tile needs a 640px photo, not the 2160px original a phone on
// mobile data would otherwise pull twice per tile.
const photoCopies = sharpTransformer({
  collections: {
    media: {
      variants: [
        {
          formatOptions: { format: "webp", options: { quality: 82 } },
          name: "small",
          width: 640,
          withoutEnlargement: true,
        },
        {
          formatOptions: { format: "webp", options: { quality: 82 } },
          name: "large",
          width: 1280,
          withoutEnlargement: true,
        },
      ],
    },
  },
});

// Sharp compresses every WebP original again on its way through, and all the
// old site's photos are WebP. Unless an editor crops it, a photo is kept as uploaded.
const copiesOnly: UploadTransformer = {
  ...photoCopies,
  transformFile: async (args) => {
    const { cropSize, kind } = args.options as {
      cropSize?: unknown;
      kind: string;
    };
    if (kind === "main" && !cropSize && !args.doc._transforms?.crop) {
      return { status: "continue" };
    }
    return (await photoCopies.transformFile?.(args)) ?? { status: "continue" };
  },
};

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(import.meta.dirname),
      importMapFile: path.resolve(
        import.meta.dirname,
        "app/_payload/importMap.js"
      ),
    },
  },
  // /api belongs to the POS, forwarded so pages that sign in later stay on this address.
  routes: { api: "/cms-api" },
  upload: { transformers: [copiesOnly] },
  collections: [Services, Media, Users],
  globals: [
    Site,
    Landing,
    BeforeAndAfterPage,
    StoresPage,
    LinksPage,
    MemberPage,
  ],
  secret: process.env.PAYLOAD_SECRET ?? "",
  typescript: {
    outputFile: path.resolve(import.meta.dirname, "payload-types.ts"),
  },
  db: postgresAdapter({
    // Not DATABASE_URL: Payload's tables must never reach the POS database.
    pool: { connectionString: process.env.PAYLOAD_DATABASE_URL },
    // A laptop's schema push into the shared dev database makes Preview builds skip migrate.
    push: false,
    migrationDir: path.resolve(import.meta.dirname, "migrations"),
  }),
  storage: [
    s3Storage({
      collections: {
        media: {
          // Each environment has its own bucket, so no dev/ or prod/ here; the
          // POS photo sweep only lists <env>/orders/ and never reaches site/.
          prefix: "site/media",
          disablePayloadAccessControl: true,
          generateFileURL: ({ filename, prefix }) =>
            `${process.env.CDN_BASE_URL}/${prefix}/${encodeURIComponent(filename)}`,
        },
      },
      bucket: process.env.S3_BUCKET ?? "",
      config: {
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY_ID ?? "",
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? "",
        },
        endpoint: process.env.S3_ENDPOINT,
        region: process.env.S3_REGION,
      },
    }),
  ],
});
