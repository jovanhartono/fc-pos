import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "media" ADD COLUMN "variants_small_url" varchar;
  ALTER TABLE "media" ADD COLUMN "variants_small_width" numeric;
  ALTER TABLE "media" ADD COLUMN "variants_small_height" numeric;
  ALTER TABLE "media" ADD COLUMN "variants_small_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "variants_small_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "variants_small_filename" varchar;
  ALTER TABLE "media" ADD COLUMN "variants_small_prefix" varchar;
  ALTER TABLE "media" ADD COLUMN "variants_small__objectkey" varchar;
  ALTER TABLE "media" ADD COLUMN "variants_small__stored" boolean;
  ALTER TABLE "media" ADD COLUMN "variants_large_url" varchar;
  ALTER TABLE "media" ADD COLUMN "variants_large_width" numeric;
  ALTER TABLE "media" ADD COLUMN "variants_large_height" numeric;
  ALTER TABLE "media" ADD COLUMN "variants_large_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "variants_large_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "variants_large_filename" varchar;
  ALTER TABLE "media" ADD COLUMN "variants_large_prefix" varchar;
  ALTER TABLE "media" ADD COLUMN "variants_large__objectkey" varchar;
  ALTER TABLE "media" ADD COLUMN "variants_large__stored" boolean;
  ALTER TABLE "_media_v" ADD COLUMN "version_variants_small_url" varchar;
  ALTER TABLE "_media_v" ADD COLUMN "version_variants_small_width" numeric;
  ALTER TABLE "_media_v" ADD COLUMN "version_variants_small_height" numeric;
  ALTER TABLE "_media_v" ADD COLUMN "version_variants_small_mime_type" varchar;
  ALTER TABLE "_media_v" ADD COLUMN "version_variants_small_filesize" numeric;
  ALTER TABLE "_media_v" ADD COLUMN "version_variants_small_filename" varchar;
  ALTER TABLE "_media_v" ADD COLUMN "version_variants_small_prefix" varchar;
  ALTER TABLE "_media_v" ADD COLUMN "version_variants_small__objectkey" varchar;
  ALTER TABLE "_media_v" ADD COLUMN "version_variants_small__stored" boolean;
  ALTER TABLE "_media_v" ADD COLUMN "version_variants_large_url" varchar;
  ALTER TABLE "_media_v" ADD COLUMN "version_variants_large_width" numeric;
  ALTER TABLE "_media_v" ADD COLUMN "version_variants_large_height" numeric;
  ALTER TABLE "_media_v" ADD COLUMN "version_variants_large_mime_type" varchar;
  ALTER TABLE "_media_v" ADD COLUMN "version_variants_large_filesize" numeric;
  ALTER TABLE "_media_v" ADD COLUMN "version_variants_large_filename" varchar;
  ALTER TABLE "_media_v" ADD COLUMN "version_variants_large_prefix" varchar;
  ALTER TABLE "_media_v" ADD COLUMN "version_variants_large__objectkey" varchar;
  ALTER TABLE "_media_v" ADD COLUMN "version_variants_large__stored" boolean;
  CREATE INDEX "media_variants_small_variants_small_filename_idx" ON "media" USING btree ("variants_small_filename");
  CREATE INDEX "media_variants_large_variants_large_filename_idx" ON "media" USING btree ("variants_large_filename");
  CREATE INDEX "_media_v_version_variants_small_version_variants_small_f_idx" ON "_media_v" USING btree ("version_variants_small_filename");
  CREATE INDEX "_media_v_version_variants_large_version_variants_large_f_idx" ON "_media_v" USING btree ("version_variants_large_filename");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "media_variants_small_variants_small_filename_idx";
  DROP INDEX "media_variants_large_variants_large_filename_idx";
  DROP INDEX "_media_v_version_variants_small_version_variants_small_f_idx";
  DROP INDEX "_media_v_version_variants_large_version_variants_large_f_idx";
  ALTER TABLE "media" DROP COLUMN "variants_small_url";
  ALTER TABLE "media" DROP COLUMN "variants_small_width";
  ALTER TABLE "media" DROP COLUMN "variants_small_height";
  ALTER TABLE "media" DROP COLUMN "variants_small_mime_type";
  ALTER TABLE "media" DROP COLUMN "variants_small_filesize";
  ALTER TABLE "media" DROP COLUMN "variants_small_filename";
  ALTER TABLE "media" DROP COLUMN "variants_small_prefix";
  ALTER TABLE "media" DROP COLUMN "variants_small__objectkey";
  ALTER TABLE "media" DROP COLUMN "variants_small__stored";
  ALTER TABLE "media" DROP COLUMN "variants_large_url";
  ALTER TABLE "media" DROP COLUMN "variants_large_width";
  ALTER TABLE "media" DROP COLUMN "variants_large_height";
  ALTER TABLE "media" DROP COLUMN "variants_large_mime_type";
  ALTER TABLE "media" DROP COLUMN "variants_large_filesize";
  ALTER TABLE "media" DROP COLUMN "variants_large_filename";
  ALTER TABLE "media" DROP COLUMN "variants_large_prefix";
  ALTER TABLE "media" DROP COLUMN "variants_large__objectkey";
  ALTER TABLE "media" DROP COLUMN "variants_large__stored";
  ALTER TABLE "_media_v" DROP COLUMN "version_variants_small_url";
  ALTER TABLE "_media_v" DROP COLUMN "version_variants_small_width";
  ALTER TABLE "_media_v" DROP COLUMN "version_variants_small_height";
  ALTER TABLE "_media_v" DROP COLUMN "version_variants_small_mime_type";
  ALTER TABLE "_media_v" DROP COLUMN "version_variants_small_filesize";
  ALTER TABLE "_media_v" DROP COLUMN "version_variants_small_filename";
  ALTER TABLE "_media_v" DROP COLUMN "version_variants_small_prefix";
  ALTER TABLE "_media_v" DROP COLUMN "version_variants_small__objectkey";
  ALTER TABLE "_media_v" DROP COLUMN "version_variants_small__stored";
  ALTER TABLE "_media_v" DROP COLUMN "version_variants_large_url";
  ALTER TABLE "_media_v" DROP COLUMN "version_variants_large_width";
  ALTER TABLE "_media_v" DROP COLUMN "version_variants_large_height";
  ALTER TABLE "_media_v" DROP COLUMN "version_variants_large_mime_type";
  ALTER TABLE "_media_v" DROP COLUMN "version_variants_large_filesize";
  ALTER TABLE "_media_v" DROP COLUMN "version_variants_large_filename";
  ALTER TABLE "_media_v" DROP COLUMN "version_variants_large_prefix";
  ALTER TABLE "_media_v" DROP COLUMN "version_variants_large__objectkey";
  ALTER TABLE "_media_v" DROP COLUMN "version_variants_large__stored";`)
}
