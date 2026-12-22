import { getPayload } from "payload";

export const payloadClient = async () => {
  const { default: config } = await import("@payload-config");
  return getPayload({ config });
};
