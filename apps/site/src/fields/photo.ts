import type { UploadField } from "payload";

// Checked on save instead of `required`, which would make the column NOT NULL:
// the admin could then never delete a photo a page or an old version still uses.
export const photo = (name: string): UploadField => ({
  name,
  type: "upload",
  relationTo: "media",
  validate: (value: unknown) => (value ? true : "Choose a photo."),
});
