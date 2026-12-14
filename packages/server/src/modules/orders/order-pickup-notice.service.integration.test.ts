import { beforeEach, describe, expect, it } from "bun:test";

import "@/test-support/pglite";

import { eq, inArray } from "drizzle-orm";

import {
  complaintsTable,
  orderPickupEventsTable,
  orderPickupNoticeItemsTable,
  orderPickupNoticesTable,
  ordersServicesTable,
  ordersTable,
} from "@/db/schema";
import { BadRequestException } from "@/http-exceptions";
import { seedShop } from "@/test-support/fixtures";
import type { Shop } from "@/test-support/fixtures";
import { resetDb, testDb } from "@/test-support/pglite";

// Imported after the swap above, never beside the imports (see order-list).
const { createOrder, getOrderDetailById } =
  await import("@/modules/orders/order.service");
const { findOrders } = await import("@/modules/orders/order.repository");
const { createOrderPickupNotice, getPickupNoticeDraft } =
  await import("@/modules/orders/order-pickup-notice.service");

type Status = (typeof ordersServicesTable.$inferInsert)["status"];

let shop: Shop;

// Rina's Order: one express pair and three standard pairs, one line each.
const dropOff = async (name = "Rina", pairs = 4) => {
  const order = await createOrder(shop.cashier.id, shop.store, {
    campaign_ids: [],
    customer: { name, phone_number: `+62811${name.length}000111` },
    discount: 0,
    delivery_fee: 0,
    items: Array.from({ length: pairs }, (_, index) => ({
      brand: `${name} pair ${index + 1}`,
      services: [{ id: shop.serviceId }],
    })),
    payment_method_id: shop.paymentMethodId,
    payment_status: "unpaid",
    store_id: shop.store.id,
    voucher_codes: [],
  });
  const items = await testDb.query.itemsTable.findMany({
    where: { order_id: order.id },
    with: { services: { columns: { id: true } } },
    orderBy: { id: "asc" },
  });
  return { id: order.id, itemIds: items.map((item) => item.id) };
};

const setItems = async (
  orderId: number,
  itemIds: number[],
  status: Status,
  orderStatus: "processing" | "ready_for_pickup" = "processing"
) => {
  await testDb
    .update(ordersServicesTable)
    .set({ status })
    .where(inArray(ordersServicesTable.item_id, itemIds));
  await testDb
    .update(ordersTable)
    .set({ status: orderStatus })
    .where(eq(ordersTable.id, orderId));
};

const pickUp = async (orderId: number, itemId: number) => {
  const [event] = await testDb
    .insert(orderPickupEventsTable)
    .values({
      image_path: "pickups/express.jpg",
      order_id: orderId,
      picked_up_by: shop.cashier.id,
    })
    .returning();
  await testDb
    .update(ordersServicesTable)
    .set({ pickup_event_id: event.id, status: "picked_up" })
    .where(eq(ordersServicesTable.item_id, itemId));
};

const namedItemsOf = async (orderId: number) => {
  const rows = await testDb
    .select({
      itemId: orderPickupNoticeItemsTable.item_id,
      sentBy: orderPickupNoticesTable.sent_by,
    })
    .from(orderPickupNoticesTable)
    .innerJoin(
      orderPickupNoticeItemsTable,
      eq(orderPickupNoticeItemsTable.notice_id, orderPickupNoticesTable.id)
    )
    .where(eq(orderPickupNoticesTable.order_id, orderId))
    .orderBy(orderPickupNoticesTable.id, orderPickupNoticeItemsTable.item_id);
  return rows;
};

const notifiedOf = (orderId: number) =>
  getOrderDetailById(orderId).then((detail) => detail?.notified);

const listByNotified = (value?: "yes" | "no") =>
  findOrders({
    limit: 10,
    notified: value,
    offset: 0,
    sort_by: "id",
    sort_order: "asc",
  });

const idsListed = (value: "yes" | "no") =>
  listByNotified(value).then((list) => list.items.map((order) => order.id));

beforeEach(async () => {
  await resetDb();
  shop = await seedShop();
});

describe("createOrderPickupNotice", () => {
  it("refuses while nothing is ready", async () => {
    const order = await dropOff();

    await expect(
      createOrderPickupNotice({ orderId: order.id, user: shop.cashier })
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(await namedItemsOf(order.id)).toHaveLength(0);
  });

  it("notifies the express pair while the rest is still in the workshop", async () => {
    const order = await dropOff();
    const [express, ...standard] = order.itemIds;
    await setItems(order.id, [express], "ready_for_pickup");
    await setItems(order.id, standard, "processing");

    expect(await getPickupNoticeDraft(order.id)).toMatchObject({
      items: [{ id: express, services: ["Deep Clean"] }],
      items_in_workshop: 3,
    });

    await createOrderPickupNotice({
      itemIds: [express],
      orderId: order.id,
      user: shop.cashier,
    });

    expect(await namedItemsOf(order.id)).toEqual([
      { itemId: express, sentBy: shop.cashier.id },
    ]);
    expect(await notifiedOf(order.id)).toBe(true);
  });

  it("refuses to name a pair still in the workshop", async () => {
    const order = await dropOff();
    const [express, standard] = order.itemIds;
    await setItems(order.id, [express], "ready_for_pickup");

    await expect(
      createOrderPickupNotice({
        itemIds: [express, standard],
        orderId: order.id,
        user: shop.cashier,
      })
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(await namedItemsOf(order.id)).toHaveLength(0);
  });

  it("still saves when another cashier hands a named pair over while WhatsApp is open", async () => {
    const order = await dropOff("Budi", 2);
    const [first, second] = order.itemIds;
    await setItems(order.id, order.itemIds, "ready_for_pickup");
    await pickUp(order.id, first);

    await createOrderPickupNotice({
      itemIds: [first, second],
      orderId: order.id,
      user: shop.cashier,
    });

    const named = await namedItemsOf(order.id);
    expect(named.map((row) => row.itemId)).toEqual([first, second]);
  });

  it("names every ready pair when the counter's old build sends no list", async () => {
    const order = await dropOff("Budi", 2);
    await setItems(
      order.id,
      order.itemIds,
      "ready_for_pickup",
      "ready_for_pickup"
    );

    await createOrderPickupNotice({ orderId: order.id, user: shop.cashier });

    const named = await namedItemsOf(order.id);
    expect(named.map((row) => row.itemId)).toEqual(order.itemIds);
  });
});

describe("the second notice", () => {
  it("owes a notice once the standard pairs are ready, and leaves out the pair already collected", async () => {
    const order = await dropOff();
    const [express, ...standard] = order.itemIds;
    await setItems(order.id, [express], "ready_for_pickup");
    await setItems(order.id, standard, "processing");
    await createOrderPickupNotice({
      itemIds: [express],
      orderId: order.id,
      user: shop.cashier,
    });

    // Day 2 the express pair goes home; day 4 the rest is done.
    await pickUp(order.id, express);
    await setItems(order.id, standard, "ready_for_pickup", "ready_for_pickup");

    expect(await notifiedOf(order.id)).toBe(false);
    const draft = await getPickupNoticeDraft(order.id);
    expect(draft.items.map((item) => item.id)).toEqual(standard);
    expect(draft.items_in_workshop).toBe(0);

    await createOrderPickupNotice({
      itemIds: standard,
      orderId: order.id,
      user: shop.admin,
    });
    expect(await notifiedOf(order.id)).toBe(true);
    const detail = await getOrderDetailById(order.id);
    expect(detail?.pickup_notices.map((notice) => notice.item_ids)).toEqual([
      standard,
      [express],
    ]);
  });

  it("owes nothing when a notified pair comes back from a Rework", async () => {
    const order = await dropOff("Rina", 1);
    const [pair] = order.itemIds;
    await setItems(order.id, [pair], "ready_for_pickup", "ready_for_pickup");
    await createOrderPickupNotice({ orderId: order.id, user: shop.cashier });
    await pickUp(order.id, pair);
    const [line] = await testDb
      .select({ id: ordersServicesTable.id })
      .from(ordersServicesTable)
      .where(eq(ordersServicesTable.item_id, pair));
    const [complaint] = await testDb
      .insert(complaintsTable)
      .values({
        opened_by: shop.admin.id,
        order_service_id: line.id,
        reason: "Stain",
      })
      .returning();
    await testDb.insert(ordersServicesTable).values({
      complaint_id: complaint.id,
      item_id: pair,
      order_id: order.id,
      price: "0",
      service_id: shop.serviceId,
      status: "ready_for_pickup",
    });

    expect(await notifiedOf(order.id)).toBe(true);
  });

  it("names a pair again when it was never collected", async () => {
    const order = await dropOff("Rina", 2);
    const [express, standard] = order.itemIds;
    await setItems(order.id, [express], "ready_for_pickup");
    await createOrderPickupNotice({
      itemIds: [express],
      orderId: order.id,
      user: shop.cashier,
    });
    await setItems(
      order.id,
      [standard],
      "ready_for_pickup",
      "ready_for_pickup"
    );

    const draft = await getPickupNoticeDraft(order.id);
    expect(draft.items.map((item) => item.id)).toEqual([express, standard]);
  });
});

describe("the notified list filter", () => {
  it("puts an Order owed a notice under Not notified, whether or not one went out before", async () => {
    const never = await dropOff("Budi", 1);
    await setItems(
      never.id,
      never.itemIds,
      "ready_for_pickup",
      "ready_for_pickup"
    );

    const partly = await dropOff("Rina", 2);
    const [express, standard] = partly.itemIds;
    await setItems(partly.id, [express], "ready_for_pickup");
    await createOrderPickupNotice({
      itemIds: [express],
      orderId: partly.id,
      user: shop.cashier,
    });

    // Nothing ready, nothing sent: no notice is owed, so neither list.
    await dropOff("Sari Hadi", 1);

    expect(await idsListed("no")).toEqual([never.id]);
    expect(await idsListed("yes")).toEqual([partly.id]);

    await setItems(
      partly.id,
      [standard],
      "ready_for_pickup",
      "ready_for_pickup"
    );

    expect(await idsListed("no")).toEqual([never.id, partly.id]);
    const all = await listByNotified();
    expect(all.items.map((order) => order.notified)).toEqual([
      false,
      false,
      false,
    ]);
  });
});
