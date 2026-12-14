import { BadRequestException } from "@/http-exceptions";
import {
  findLastPickupNotice,
  findOrderItemsForNotice,
  insertPickupNotice,
  isItemReadyForNotice,
} from "@/modules/orders/order-pickup-notice.repository";
import { deriveItemStatus } from "@/modules/orders/order-status-machine";
import { assertCanSendPickupNotice } from "@/modules/permissions/permissions";
import type { JWTPayload } from "@/types";

// What the next notice says: the Items ready on the shelf, and how many are
// still in the workshop so the Customer knows the rest is coming.
export const getPickupNoticeDraft = async (orderId: number) => {
  const [items, lastNotice] = await Promise.all([
    findOrderItemsForNotice(orderId),
    findLastPickupNotice(orderId),
  ]);

  return {
    last_notice: lastNotice
      ? { sent_at: lastNotice.sent_at, sent_by_name: lastNotice.sentBy.name }
      : null,
    items: items
      .filter((item) => isItemReadyForNotice(item.services))
      .map((item) => ({
        brand: item.brand,
        color: item.color,
        id: item.id,
        model: item.model,
        services: item.services
          .filter((line) => line.status === "ready_for_pickup")
          .flatMap((line) => (line.service ? [line.service.name] : [])),
      })),
    items_in_workshop: items.filter((item) => {
      const status = deriveItemStatus(item.services);
      return status === "queued" || status === "processing";
    }).length,
  };
};

export const createOrderPickupNotice = async ({
  itemIds,
  orderId,
  user,
}: {
  // Left out by a counter still on the build from before partial notices.
  itemIds?: number[];
  orderId: number;
  user: JWTPayload;
}) => {
  assertCanSendPickupNotice(user);

  const items = await findOrderItemsForNotice(orderId);
  const readyIds = new Set(
    items
      .filter((item) => isItemReadyForNotice(item.services))
      .map((item) => item.id)
  );
  // WhatsApp has already sent the message when this is saved, so a pair another
  // cashier handed over in the meantime must not make Save Again fail forever.
  const sentIds = new Set(
    items
      .filter((item) =>
        ["ready_for_pickup", "picked_up"].includes(
          deriveItemStatus(item.services)
        )
      )
      .map((item) => item.id)
  );
  const named = itemIds ? [...new Set(itemIds)] : [...readyIds];

  if (named.length === 0 || named.some((id) => !sentIds.has(id))) {
    throw new BadRequestException(
      "A pickup notice can only name Items ready for pickup"
    );
  }

  await insertPickupNotice({ itemIds: named, orderId, sentBy: user.id });
};
