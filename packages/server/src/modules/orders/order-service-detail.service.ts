import { hasStartPhoto } from "@/modules/orders/order-photo-gate.repository";
import {
  isPickupNoticeOwed,
  toNoticeItems,
} from "@/modules/orders/order-pickup-notice.repository";
import {
  findOrderServiceDetail,
  toLastPickupNotice,
  withReworkOpenings,
} from "@/modules/orders/order-read.repository";
import { countItemsReady } from "@/modules/orders/order-status-machine";
import { buildMediaUrl } from "@/utils/s3";

export const getOrderServiceDetail = async (
  orderId: number,
  serviceId: number
) => {
  const line = await findOrderServiceDetail(orderId, serviceId);

  if (!line) {
    return null;
  }

  const { order, item, ...lineFields } = line;
  const { images: rawImages, ...itemCard } = item;
  const { services: orderLines, pickupNotices, ...orderFields } = order;

  const orderItems = toNoticeItems(orderLines);

  const images = rawImages.map(({ image_path, ...image }) => ({
    ...image,
    image_url: buildMediaUrl(image_path),
  }));
  const opened = { ...lineFields, ...withReworkOpenings(line) };

  return {
    order: {
      ...orderFields,
      ...countItemsReady(orderItems.map((orderItem) => orderItem.services)),
      last_pickup_notice: toLastPickupNotice(pickupNotices),
      pickup_notice_owed: isPickupNoticeOwed(orderItems, pickupNotices),
    },
    line: {
      ...opened,
      has_start_photo: hasStartPhoto(rawImages, opened),
      item: { ...itemCard, images },
    },
  };
};
