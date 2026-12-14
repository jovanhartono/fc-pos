import { inArray, sql } from "drizzle-orm";
import type { AnyColumn, SQL } from "drizzle-orm";

import { db } from "@/db";
import {
  itemsTable,
  orderPickupNoticeItemsTable,
  orderPickupNoticesTable,
  ordersServicesTable,
} from "@/db/schema";
import { deriveItemStatus } from "@/modules/orders/order-status-machine";
import { WORKSHOP_SERVICE_STATUSES } from "@/schema/order-status";
import type { ItemStatusLine } from "@/schema/order-status";

interface NoticeItem {
  id: number;
  services: ItemStatusLine[];
}

interface SentNotice {
  items: readonly { item_id: number }[];
}

// Finished and waiting on the shelf. A pair refunded before it was cleaned is
// Collectable too, but there is nothing ready to tell the Customer about.
export const isItemReadyForNotice = (services: ItemStatusLine[]) =>
  deriveItemStatus(services) === "ready_for_pickup";

// An Item on the shelf that no notice has named yet. A Reworked Item stays
// named, so its second trip to the shelf owes nothing.
export const isPickupNoticeOwed = (
  items: readonly NoticeItem[],
  notices: readonly SentNotice[]
) => {
  const namedItemIds = new Set(
    notices.flatMap((notice) => notice.items.map((i) => i.item_id))
  );
  return items.some(
    (item) => isItemReadyForNotice(item.services) && !namedItemIds.has(item.id)
  );
};

export const isOrderNotified = (
  items: readonly NoticeItem[],
  notices: readonly SentNotice[]
) => notices.length > 0 && !isPickupNoticeOwed(items, notices);

// Lines grouped into Items, for screens that load an Order's lines flat.
export const toNoticeItems = (
  lines: readonly (ItemStatusLine & { item_id: number })[]
): NoticeItem[] =>
  [...Map.groupBy(lines, (line) => line.item_id)].map(([id, services]) => ({
    id,
    services,
  }));

// The SQL twin of isItemReadyForNotice, for lists that can't load every line.
export const itemReadySql = (itemId: SQL) => sql`(
  EXISTS (SELECT 1 FROM ${ordersServicesTable} l WHERE l.item_id = ${itemId} AND l.status = 'ready_for_pickup')
  AND NOT EXISTS (SELECT 1 FROM ${ordersServicesTable} l WHERE l.item_id = ${itemId} AND ${inArray(sql`l.status`, [...WORKSHOP_SERVICE_STATUSES])})
)`;

interface OrderColumns {
  id: AnyColumn;
  status: AnyColumn;
}

// An Order with an Item ready is never created or completed, so its status
// rules out most of the list before any Item is checked.
const mayHaveReadyItem = (order: OrderColumns) =>
  inArray(order.status, ["processing", "ready_for_pickup"]);

// The Counter's Pickup Shelf: an Order with at least one Item ready there.
export const orderOnShelfSql = (order: OrderColumns) => sql`(
  ${mayHaveReadyItem(order)} AND EXISTS (
    SELECT 1 FROM ${itemsTable} i
    WHERE i.order_id = ${order.id} AND ${itemReadySql(sql`i.id`)}
  )
)`;

export const pickupNoticeOwedSql = (order: OrderColumns) => sql`(
  ${mayHaveReadyItem(order)} AND EXISTS (
    SELECT 1 FROM ${itemsTable} i
    WHERE i.order_id = ${order.id}
      AND ${itemReadySql(sql`i.id`)}
      AND NOT EXISTS (SELECT 1 FROM ${orderPickupNoticeItemsTable} ni WHERE ni.item_id = i.id)
  )
)`;

export const orderNotifiedSql = (order: OrderColumns) => sql<boolean>`(
  EXISTS (SELECT 1 FROM ${orderPickupNoticesTable} n WHERE n.order_id = ${order.id})
  AND NOT ${pickupNoticeOwedSql(order)}
)`;

// Counter rows: Items ready on the shelf, and Items still in the shop at all.
export const countShelfItemsSql = (orderId: AnyColumn) => ({
  ready: sql<number>`(SELECT count(*)::int FROM ${itemsTable} i WHERE i.order_id = ${orderId} AND ${itemReadySql(sql`i.id`)})`,
  inShop: sql<number>`(SELECT count(*)::int FROM ${itemsTable} i WHERE i.order_id = ${orderId} AND EXISTS (SELECT 1 FROM ${ordersServicesTable} l WHERE l.item_id = i.id AND ${inArray(sql`l.status`, [...WORKSHOP_SERVICE_STATUSES, "ready_for_pickup"])}))`,
});

export const findOrderItemsForNotice = (orderId: number) =>
  db.query.itemsTable.findMany({
    where: { order_id: orderId },
    columns: { id: true, brand: true, model: true, color: true },
    with: {
      services: {
        columns: { pickup_event_id: true, status: true },
        with: { service: { columns: { name: true } } },
        orderBy: { id: "asc" },
      },
    },
    orderBy: { id: "asc" },
  });

export const findLastPickupNotice = (orderId: number) =>
  db.query.orderPickupNoticesTable.findFirst({
    where: { order_id: orderId },
    columns: { sent_at: true },
    with: { sentBy: { columns: { name: true } } },
    orderBy: { sent_at: "desc", id: "desc" },
  });

export const insertPickupNotice = (values: {
  itemIds: number[];
  orderId: number;
  sentBy: number;
}) =>
  db.transaction(async (tx) => {
    const [notice] = await tx
      .insert(orderPickupNoticesTable)
      .values({ order_id: values.orderId, sent_by: values.sentBy })
      .returning({ id: orderPickupNoticesTable.id });

    await tx.insert(orderPickupNoticeItemsTable).values(
      values.itemIds.map((itemId) => ({
        item_id: itemId,
        notice_id: notice.id,
      }))
    );
  });
