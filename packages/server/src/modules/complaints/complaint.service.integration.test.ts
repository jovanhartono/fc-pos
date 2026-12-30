import { beforeEach, describe, expect, it, mock } from "bun:test";

import "@/test-support/pglite";

import { eq, isNull } from "drizzle-orm";

import {
  campaignEligibleServicesTable,
  campaignsTable,
  complaintsTable,
  itemImagesTable,
  orderServiceStatusLogsTable,
  ordersServicesTable,
} from "@/db/schema";
import { BadRequestException } from "@/http-exceptions";
import { captureRejection } from "@/test-support/capture-rejection";
import { addItemPhoto, seedShop } from "@/test-support/fixtures";
import type { Shop } from "@/test-support/fixtures";
import { resetDb, testDb } from "@/test-support/pglite";

// The cashier shows the Customer the finished pair before handing it over; a
// pair turned down goes back to the workshop and leaves only once re-cleaned.

const STORAGE_ENV_PREFIX = "dev/";

mock.module("@/utils/s3", () => ({
  buildMediaUrl: (path: string | null) =>
    path ? `https://cdn.test/${path}` : null,
  createPresignedUploadUrl: ({ key }: { key: string }) => ({
    expires_in_seconds: 300,
    key,
    upload_url: `https://s3.test/${key}`,
  }),
  optimizeUploadedImage: () => Promise.resolve(),
}));

// Loaded after the swaps above: a static import would bind the shop's real
// database and storage before any mock runs.
const { db } = await import("@/db");
const { addRework, getComplaintDetail, listComplaints, openComplaint } =
  await import("@/modules/complaints/complaint.service");
const { createOrder, getOrderDetailById } =
  await import("@/modules/orders/order.service");
const { createOrderPickupEvent } =
  await import("@/modules/orders/order-pickup.service");
const { getOrderServiceQueue } =
  await import("@/modules/orders/order-queue.service");
const { getOrderServiceDetail } =
  await import("@/modules/orders/order-service-detail.service");
const { updateOrderPayment } =
  await import("@/modules/orders/order-payment.service");
const { cancelOrder, createOrderRefund } =
  await import("@/modules/orders/order-reversal.service");
const { transitionOrderService } =
  await import("@/modules/orders/order-status-machine");

let shop: Shop;

beforeEach(async () => {
  await resetDb();
  shop = await seedShop();
});

const walkToShelf = async (orderId: number, serviceId: number) => {
  for (const to of ["processing", "waiting_qc", "ready_for_pickup"] as const) {
    await transitionOrderService(db, {
      by: shop.cashier.id,
      orderId,
      serviceId,
      to,
    });
  }
};

// One pair in for a deep clean, walked through the workshop to the shelf.
const pairOnTheShelf = async (paymentStatus: "paid" | "unpaid") => {
  const order = await createOrder(shop.admin.id, shop.store, {
    campaign_ids: [],
    customer: { name: "Budi Santoso", phone_number: "+628111222333" },
    discount: 0,
    delivery_fee: 0,
    items: [{ services: [{ id: shop.serviceId }] }],
    payment_method_id: shop.paymentMethodId,
    payment_status: paymentStatus,
    store_id: shop.store.id,
    voucher_codes: [],
  });
  const item = await testDb.query.itemsTable.findFirst({
    where: { order_id: order.id },
  });
  const line = await testDb.query.ordersServicesTable.findFirst({
    where: { order_id: order.id },
  });
  const stored = await testDb.query.ordersTable.findFirst({
    where: { id: order.id },
  });
  if (!(item && line && stored)) {
    throw new Error("Order has no item or service line");
  }
  await addItemPhoto(item.id, shop.cashier.id);
  await walkToShelf(order.id, line.id);

  return {
    itemId: item.id,
    lineId: line.id,
    orderId: order.id,
    pickupCode: stored.pickup_code,
  };
};

const turnDown = (lineId: number, startRework: boolean) =>
  openComplaint({
    user: shop.cashier,
    body: {
      order_service_id: lineId,
      reason: "Sole still stained",
      start_rework: startRework,
    },
  });

const handOver = (pair: {
  itemId: number;
  orderId: number;
  pickupCode: string;
}) =>
  createOrderPickupEvent({
    orderId: pair.orderId,
    body: {
      image_path: `${STORAGE_ENV_PREFIX}orders/${pair.orderId}/pickup/proof.webp`,
      item_ids: [pair.itemId],
      pickup_code: pair.pickupCode,
    },
    user: shop.cashier,
  });

// Dated a second later: the photo check compares to the millisecond, and two
// inserts in one test can share one.
const photographReturnedPair = (itemId: number, after: Date) =>
  testDb.insert(itemImagesTable).values({
    created_at: new Date(after.getTime() + 1000),
    image_path: `dev/orders/items/${itemId}/returned.webp`,
    item_id: itemId,
    uploaded_by: shop.cashier.id,
  });

const readLines = (orderId: number) =>
  testDb.query.ordersServicesTable.findMany({
    where: { order_id: orderId },
    orderBy: { id: "asc" },
  });

describe("a pair turned down at the counter", () => {
  it("goes back for a rework and leaves only with it, both lines picked up", async () => {
    const pair = await pairOnTheShelf("paid");

    const { complaint, rework } = await turnDown(pair.lineId, true);
    if (!rework) {
      throw new Error("Complaint opened without its rework");
    }

    // The rework holds the pair back: you cannot hand back half a shoe.
    const whileReworking = await getOrderDetailById(pair.orderId);
    expect(whileReworking?.items[0].is_collectable).toBe(false);
    const early = await captureRejection(handOver(pair));
    expect(early).toBeInstanceOf(BadRequestException);
    expect((early as Error).message).toContain("Items not ready for pickup");

    // The first visit's photo says nothing about the state it came back in.
    const unphotographed = await captureRejection(
      transitionOrderService(db, {
        by: shop.cashier.id,
        orderId: pair.orderId,
        serviceId: rework.id,
        to: "processing",
      })
    );
    expect((unphotographed as Error).message).toBe(
      "Take a new photo of the item before starting this rework"
    );

    await photographReturnedPair(pair.itemId, complaint.created_at);
    await walkToShelf(pair.orderId, rework.id);

    const event = await handOver(pair);

    const lines = await readLines(pair.orderId);
    expect(lines.map((line) => [line.id, line.status])).toEqual([
      [pair.lineId, "picked_up"],
      [rework.id, "picked_up"],
    ]);
    expect(lines.every((line) => line.pickup_event_id === event.id)).toBe(true);
  });

  it("queues the rework free, ahead of the queue, on the same Item", async () => {
    const pair = await pairOnTheShelf("paid");

    const { complaint, rework } = await turnDown(pair.lineId, true);

    // One object, one tag (ADR-0017): the returning shoes keep their Item.
    expect(rework).toMatchObject({
      complaint_id: complaint.id,
      cogs_snapshot: "0",
      is_priority: true,
      item_id: pair.itemId,
      notes: null,
      order_id: pair.orderId,
      price: "0",
      status: "queued",
    });
  });

  it("records who put the rework on the rack, and when", async () => {
    const pair = await pairOnTheShelf("paid");

    const { complaint, rework } = await turnDown(pair.lineId, true);

    const logs = await testDb.query.orderServiceStatusLogsTable.findMany({
      where: { order_service_id: rework?.id },
    });
    expect(logs).toMatchObject([
      {
        changed_by: shop.cashier.id,
        created_at: complaint.created_at,
        from_status: null,
        note: `Rework for complaint #${complaint.id}`,
        to_status: "queued",
      },
    ]);
  });

  it("links the rework and the turned-down line to each other on every screen", async () => {
    const pair = await pairOnTheShelf("paid");
    const { complaint, rework } = await turnDown(pair.lineId, true);
    if (!rework) {
      throw new Error("Complaint opened without its rework");
    }

    const queueDetail = await getOrderServiceDetail(pair.orderId, rework.id);
    expect(queueDetail?.line).toMatchObject({
      rework_opened_at: complaint.created_at,
      rework_opened_by: { name: "Cahya Cashier" },
    });
    expect(queueDetail?.line.reworkOf).toMatchObject({
      id: complaint.id,
      openedBy: { name: "Cahya Cashier" },
      orderService: { id: pair.lineId },
      reason: "Sole still stained",
      reworkLines: [{ id: rework.id }],
    });
    expect(queueDetail?.order.createdBy.id).toBe(shop.admin.id);

    const detail = await getOrderDetailById(pair.orderId);
    expect(detail?.createdBy.id).toBe(shop.admin.id);
    const original = detail?.items[0].services.find(
      (line) => line.id === pair.lineId
    );
    expect(original?.complaints).toMatchObject([
      {
        id: complaint.id,
        reworkLines: [
          {
            id: rework.id,
            rework_opened_at: complaint.created_at,
            rework_opened_by: { name: "Cahya Cashier" },
          },
        ],
      },
    ]);

    const rack = await getOrderServiceQueue(shop.cashier, {
      store_id: shop.store.id,
    });
    expect(
      rack.items[0].services.map((line) => [
        line.id,
        line.rework_of_line_id,
        line.rework_of_service_name,
        line.rework_round,
      ])
    ).toEqual([
      [pair.lineId, null, null, null],
      [rework.id, pair.lineId, "Deep Clean", 1],
    ]);

    // ADR-0016: the Pickup code stays on the printed Receipt only.
    expect(JSON.stringify([queueDetail, detail])).not.toContain("pickup_code");
  });

  it("still takes payment before the pair leaves, the free rework blocking nothing", async () => {
    const pair = await pairOnTheShelf("unpaid");
    const { rework } = await turnDown(pair.lineId, true);
    if (!rework) {
      throw new Error("Complaint opened without its rework");
    }

    const paid = await updateOrderPayment({
      body: {
        campaign_ids: [],
        discount: 0,
        payment_method_id: shop.paymentMethodId,
        voucher_codes: [],
      },
      orderId: pair.orderId,
      user: shop.cashier,
    });
    expect(paid?.paid_amount).toBe("100000");

    const order = await testDb.query.ordersTable.findFirst({
      where: { id: pair.orderId },
    });
    expect(order?.total).toBe("100000");
  });

  it("keeps a second-pair-free promo whole when one pair is back for a rework", async () => {
    // Two pairs on one Order, one turned down: the free Rework line must not
    // take the Campaign's free slot and leave the Customer paying for both.
    const order = await createOrder(shop.admin.id, shop.store, {
      campaign_ids: [],
      customer: { name: "Budi Santoso", phone_number: "+628111222333" },
      discount: 0,
      delivery_fee: 0,
      items: [
        { services: [{ id: shop.serviceId }] },
        { services: [{ id: shop.serviceId }] },
      ],
      payment_method_id: shop.paymentMethodId,
      payment_status: "unpaid",
      store_id: shop.store.id,
      voucher_codes: [],
    });
    const [line] = await readLines(order.id);
    await addItemPhoto(line.item_id, shop.cashier.id);
    await walkToShelf(order.id, line.id);
    await turnDown(line.id, true);

    const [campaign] = await testDb
      .insert(campaignsTable)
      .values({
        buy_quantity: 1,
        code: "PAIR2FREE",
        created_by: shop.admin.id,
        discount_type: "buy_n_get_m_free",
        free_quantity: 1,
        name: "Second pair free",
        updated_by: shop.admin.id,
      })
      .returning();
    await testDb
      .insert(campaignEligibleServicesTable)
      .values({ campaign_id: campaign.id, service_id: shop.serviceId });

    const paid = await updateOrderPayment({
      body: {
        campaign_ids: [campaign.id],
        discount: 0,
        payment_method_id: shop.paymentMethodId,
        voucher_codes: [],
      },
      orderId: order.id,
      user: shop.cashier,
    });

    expect(paid?.paid_amount).toBe("100000");
  });

  it("refuses the pickup of an unpaid Order even once the rework is done", async () => {
    const pair = await pairOnTheShelf("unpaid");
    const { complaint, rework } = await turnDown(pair.lineId, true);
    if (!rework) {
      throw new Error("Complaint opened without its rework");
    }
    await photographReturnedPair(pair.itemId, complaint.created_at);
    await walkToShelf(pair.orderId, rework.id);

    const error = await captureRejection(handOver(pair));

    expect((error as Error).message).toBe("Order must be paid before pickup");
  });

  it("can still refund the ready line instead, and then takes no further rework", async () => {
    const pair = await pairOnTheShelf("paid");
    const { complaint } = await turnDown(pair.lineId, false);

    const result = await createOrderRefund({
      body: {
        items: [{ order_service_id: pair.lineId, reason: "damaged" }],
      },
      orderId: pair.orderId,
      user: shop.admin,
    });

    expect(result.total_refund_amount).toBe(100_000);
    const [line] = await readLines(pair.orderId);
    expect(line.status).toBe("refunded");

    const error = await captureRejection(
      addRework({ user: shop.cashier, complaintId: complaint.id })
    );
    expect(error).toBeInstanceOf(BadRequestException);
  });
});

const rackFor = () =>
  getOrderServiceQueue(shop.cashier, { store_id: shop.store.id });

describe("the original line cancelled or refunded while its rework is on the rack", () => {
  it("cancels the rework with the original on an unpaid Order", async () => {
    const pair = await pairOnTheShelf("unpaid");
    const { rework } = await turnDown(pair.lineId, true);
    if (!rework) {
      throw new Error("Complaint opened without its rework");
    }

    const cancelled = await cancelOrder({
      body: {
        items: [{ order_service_id: pair.lineId, reason: "customer_request" }],
      },
      orderId: pair.orderId,
      user: shop.cashier,
    });

    expect(cancelled.cancelled_service_ids).toEqual([pair.lineId, rework.id]);
    const [, reworkLine] = await readLines(pair.orderId);
    expect(reworkLine).toMatchObject({
      cancel_note: "Original line cancelled",
      cancel_reason: "other",
      status: "cancelled",
    });
    const logs = await testDb.query.orderServiceStatusLogsTable.findMany({
      where: { order_service_id: rework.id, to_status: "cancelled" },
    });
    expect(logs).toMatchObject([
      {
        changed_by: shop.cashier.id,
        from_status: "queued",
        note: "Original line cancelled",
      },
    ]);
    const rack = await rackFor();
    expect(rack.items).toEqual([]);
    const detail = await getOrderDetailById(pair.orderId);
    expect(detail?.status).toBe("cancelled");
    expect(detail?.items[0].is_collectable).toBe(false);
  });

  it("cancels the rework when the original is refunded on a paid Order, and the pair can go home", async () => {
    const pair = await pairOnTheShelf("paid");
    const { complaint, rework } = await turnDown(pair.lineId, true);
    if (!rework) {
      throw new Error("Complaint opened without its rework");
    }
    await photographReturnedPair(pair.itemId, complaint.created_at);
    await transitionOrderService(db, {
      by: shop.cashier.id,
      orderId: pair.orderId,
      serviceId: rework.id,
      to: "processing",
    });

    await createOrderRefund({
      body: { items: [{ order_service_id: pair.lineId, reason: "damaged" }] },
      orderId: pair.orderId,
      user: shop.admin,
    });

    const lines = await readLines(pair.orderId);
    expect(lines.map((line) => [line.status, line.cancel_note])).toEqual([
      ["refunded", null],
      ["cancelled", "Original line refunded"],
    ]);
    const rack = await rackFor();
    expect(rack.items).toEqual([]);
    const detail = await getOrderDetailById(pair.orderId);
    expect(detail?.items[0].is_collectable).toBe(true);
  });

  it("keeps the rework running as a free re-clean when the refund says so, never-left pair", async () => {
    const pair = await pairOnTheShelf("paid");
    const { rework } = await turnDown(pair.lineId, true);
    if (!rework) {
      throw new Error("Complaint opened without its rework");
    }

    await createOrderRefund({
      body: {
        items: [
          {
            keep_rework: true,
            order_service_id: pair.lineId,
            reason: "damaged",
          },
        ],
      },
      orderId: pair.orderId,
      user: shop.admin,
    });

    const lines = await readLines(pair.orderId);
    expect(lines.map((line) => line.status)).toEqual(["refunded", "queued"]);
    const rack = await rackFor();
    expect(rack.items).toHaveLength(1);
  });

  it("puts the rework of a pair brought back after pickup on the shelf as is, and the next pickup takes it home", async () => {
    const pair = await pairOnTheShelf("paid");
    await handOver(pair);
    const { rework } = await turnDown(pair.lineId, true);
    if (!rework) {
      throw new Error("Complaint opened without its rework");
    }

    await createOrderRefund({
      body: { items: [{ order_service_id: pair.lineId, reason: "damaged" }] },
      orderId: pair.orderId,
      user: shop.admin,
    });

    const [, reworkLine] = await readLines(pair.orderId);
    expect(reworkLine.status).toBe("ready_for_pickup");
    const logs = await testDb.query.orderServiceStatusLogsTable.findMany({
      where: { order_service_id: rework.id, to_status: "ready_for_pickup" },
    });
    expect(logs).toMatchObject([
      {
        changed_by: shop.admin.id,
        from_status: "queued",
        note: "Original line refunded",
      },
    ]);
    const rack = await rackFor();
    expect(rack.items).toEqual([]);
    const detail = await getOrderDetailById(pair.orderId);
    expect(detail?.status).toBe("ready_for_pickup");
    expect(detail?.ready_at).not.toBeNull();
    expect(detail?.items[0].is_collectable).toBe(true);

    const event = await handOver(pair);

    const lines = await readLines(pair.orderId);
    expect(
      lines.map((line) => [line.status, line.pickup_event_id === event.id])
    ).toEqual([
      ["refunded", false],
      ["picked_up", true],
    ]);
  });

  it("leaves a rework already on the shelf alone when the original is refunded", async () => {
    const pair = await pairOnTheShelf("paid");
    await handOver(pair);
    const { complaint, rework } = await turnDown(pair.lineId, true);
    if (!rework) {
      throw new Error("Complaint opened without its rework");
    }
    await photographReturnedPair(pair.itemId, complaint.created_at);
    await walkToShelf(pair.orderId, rework.id);

    await createOrderRefund({
      body: { items: [{ order_service_id: pair.lineId, reason: "damaged" }] },
      orderId: pair.orderId,
      user: shop.admin,
    });

    const [, reworkLine] = await readLines(pair.orderId);
    expect(reworkLine.status).toBe("ready_for_pickup");
    const logs = await testDb.query.orderServiceStatusLogsTable.findMany({
      where: { order_service_id: rework.id },
    });
    expect(logs.map((log) => log.note)).not.toContain("Original line refunded");
  });

  it("keeps the rework of a pair brought back after pickup running when the refund says so, and it goes home once", async () => {
    const pair = await pairOnTheShelf("paid");
    await handOver(pair);
    const { complaint, rework } = await turnDown(pair.lineId, true);
    if (!rework) {
      throw new Error("Complaint opened without its rework");
    }
    await photographReturnedPair(pair.itemId, complaint.created_at);
    await transitionOrderService(db, {
      by: shop.cashier.id,
      orderId: pair.orderId,
      serviceId: rework.id,
      to: "processing",
    });

    await createOrderRefund({
      body: {
        items: [
          {
            keep_rework: true,
            order_service_id: pair.lineId,
            reason: "damaged",
          },
        ],
      },
      orderId: pair.orderId,
      user: shop.admin,
    });

    const [, reworkLine] = await readLines(pair.orderId);
    expect(reworkLine.status).toBe("processing");

    for (const to of ["waiting_qc", "ready_for_pickup"] as const) {
      await transitionOrderService(db, {
        by: shop.cashier.id,
        orderId: pair.orderId,
        serviceId: rework.id,
        to,
      });
    }
    const ready = await getOrderDetailById(pair.orderId);
    expect(ready?.items[0].is_collectable).toBe(true);

    const event = await handOver(pair);

    const lines = await readLines(pair.orderId);
    expect(
      lines.map((line) => [line.status, line.pickup_event_id === event.id])
    ).toEqual([
      ["refunded", false],
      ["picked_up", true],
    ]);
    const home = await getOrderDetailById(pair.orderId);
    expect(home?.items[0].is_collectable).toBe(false);
  });
});

const addRound = (complaintId: number) =>
  addRework({ user: shop.cashier, complaintId });

describe("one rework round at a time", () => {
  it("refuses a second round while the first is in the workshop", async () => {
    const pair = await pairOnTheShelf("paid");
    const { complaint, rework } = await turnDown(pair.lineId, true);
    if (!rework) {
      throw new Error("Complaint opened without its rework");
    }

    const whileQueued = await captureRejection(addRound(complaint.id));
    expect((whileQueued as Error).message).toBe(
      "Finish the current rework before starting another"
    );
    expect(await readLines(pair.orderId)).toHaveLength(2);
  });

  it("takes another round when the customer turns the re-clean down at the counter, all leaving in one pickup", async () => {
    // A paid Order: the ready round can be neither cancelled nor refunded, so
    // it waits on the shelf and goes home with the next one.
    const pair = await pairOnTheShelf("paid");
    const { complaint, rework } = await turnDown(pair.lineId, true);
    if (!rework) {
      throw new Error("Complaint opened without its rework");
    }
    await photographReturnedPair(pair.itemId, complaint.created_at);
    await walkToShelf(pair.orderId, rework.id);

    const second = await addRound(complaint.id);
    const rack = await getOrderServiceQueue(shop.cashier, {
      store_id: shop.store.id,
    });
    expect(
      rack.items[0].services.map((line) => [line.id, line.rework_round])
    ).toEqual([
      [pair.lineId, null],
      [rework.id, 1],
      [second.id, 2],
    ]);

    await photographReturnedPair(pair.itemId, new Date());
    await walkToShelf(pair.orderId, second.id);
    const event = await handOver(pair);

    const lines = await readLines(pair.orderId);
    expect(
      lines.map((line) => [line.id, line.status, line.pickup_event_id])
    ).toEqual([
      [pair.lineId, "picked_up", event.id],
      [rework.id, "picked_up", event.id],
      [second.id, "picked_up", event.id],
    ]);
  });
});

// Deep clean done, the repair on the same pair still queued: the customer
// has not been shown the pair yet.
const halfDonePair = async () => {
  const order = await createOrder(shop.admin.id, shop.store, {
    campaign_ids: [],
    customer: { name: "Budi Santoso", phone_number: "+628111222333" },
    discount: 0,
    delivery_fee: 0,
    items: [
      {
        services: [
          { id: shop.serviceId },
          { id: shop.repairServiceId, price: 50_000 },
        ],
      },
    ],
    payment_method_id: shop.paymentMethodId,
    payment_status: "paid",
    store_id: shop.store.id,
    voucher_codes: [],
  });
  const [clean, repair] = await readLines(order.id);
  await addItemPhoto(clean.item_id, shop.cashier.id);
  await walkToShelf(order.id, clean.id);
  return { clean, orderId: order.id, repair };
};

describe("a pair with another treatment still in the workshop", () => {
  it("takes no complaint on the finished treatment until the whole pair is ready", async () => {
    const { clean, orderId, repair } = await halfDonePair();

    const refused = await captureRejection(turnDown(clean.id, true));
    expect((refused as Error).message).toBe(
      "Complaints can only be opened on items that are ready or picked up"
    );
    expect(await readLines(orderId)).toHaveLength(2);

    await walkToShelf(orderId, repair.id);
    const { rework } = await turnDown(clean.id, true);
    expect(rework?.status).toBe("queued");
  });

  it("starts a round on a ready original while the pair's other treatment is being reworked", async () => {
    const { clean, orderId, repair } = await halfDonePair();
    await walkToShelf(orderId, repair.id);
    const { complaint } = await turnDown(clean.id, false);
    await turnDown(repair.id, true);

    const round = await addRework({
      user: shop.cashier,
      complaintId: complaint.id,
    });
    expect(round.status).toBe("queued");
  });
});

// Puts the complaint, and its first round if it has one, an hour back, so a
// photo can be dated between them and a round started now.
const openedAnHourAgo = async (complaintId: number, reworkId?: number) => {
  const anHourAgo = new Date(Date.now() - 3_600_000);
  await testDb
    .update(complaintsTable)
    .set({ created_at: anHourAgo })
    .where(eq(complaintsTable.id, complaintId));
  if (reworkId) {
    await testDb
      .update(orderServiceStatusLogsTable)
      .set({ created_at: anHourAgo })
      .where(eq(orderServiceStatusLogsTable.order_service_id, reworkId));
  }
  return anHourAgo;
};

const startRound = (orderId: number, serviceId: number) =>
  transitionOrderService(db, {
    by: shop.cashier.id,
    orderId,
    serviceId,
    to: "processing",
  });

describe("the photo that starts a rework round", () => {
  it("does not take the counter photo for a round started after the pair went home", async () => {
    const pair = await pairOnTheShelf("paid");
    const { complaint } = await turnDown(pair.lineId, false);
    const openedAt = await openedAnHourAgo(complaint.id);
    await photographReturnedPair(pair.itemId, openedAt);
    await handOver(pair);

    const rework = await addRework({
      user: shop.cashier,
      complaintId: complaint.id,
    });

    const refused = await captureRejection(startRound(pair.orderId, rework.id));
    expect((refused as Error).message).toBe(
      "Take a new photo of the item before starting this rework"
    );

    await photographReturnedPair(pair.itemId, new Date());
    await startRound(pair.orderId, rework.id);

    const [, line] = await readLines(pair.orderId);
    expect(line.status).toBe("processing");
  });

  it("needs a new photo for a second round, the first round's photo no longer counting", async () => {
    const pair = await pairOnTheShelf("paid");
    const { complaint, rework } = await turnDown(pair.lineId, true);
    if (!rework) {
      throw new Error("Complaint opened without its rework");
    }
    const openedAt = await openedAnHourAgo(complaint.id, rework.id);
    await photographReturnedPair(pair.itemId, openedAt);
    await walkToShelf(pair.orderId, rework.id);
    await handOver(pair);

    const second = await addRework({
      user: shop.cashier,
      complaintId: complaint.id,
    });

    const before = await getOrderServiceDetail(pair.orderId, second.id);
    expect(before?.line.has_start_photo).toBe(false);
    const refused = await captureRejection(startRound(pair.orderId, second.id));
    expect((refused as Error).message).toBe(
      "Take a new photo of the item before starting this rework"
    );

    await photographReturnedPair(pair.itemId, new Date());
    const after = await getOrderServiceDetail(pair.orderId, second.id);
    expect(after?.line.has_start_photo).toBe(true);
    await startRound(pair.orderId, second.id);

    const lines = await readLines(pair.orderId);
    expect(lines.at(-1)?.status).toBe("processing");
  });
});

describe("when a rework round went on the rack", () => {
  it("dates rounds from before that was logged by the complaint for the first, and not at all after", async () => {
    const pair = await pairOnTheShelf("paid");
    const { complaint, rework } = await turnDown(pair.lineId, true);
    if (!rework) {
      throw new Error("Complaint opened without its rework");
    }
    await photographReturnedPair(pair.itemId, complaint.created_at);
    await walkToShelf(pair.orderId, rework.id);
    const second = await addRework({
      user: shop.cashier,
      complaintId: complaint.id,
    });
    await testDb
      .delete(orderServiceStatusLogsTable)
      .where(isNull(orderServiceStatusLogsTable.from_status));

    const detail = await getOrderDetailById(pair.orderId);
    const lines = detail?.items[0].services ?? [];
    expect(lines.map((line) => [line.id, line.rework_opened_at])).toEqual([
      [pair.lineId, null],
      [rework.id, complaint.created_at],
      [second.id, null],
    ]);
    expect(
      lines[0].complaints[0].reworkLines.map((round) => [
        round.id,
        round.rework_opened_at,
        round.rework_opened_by?.name ?? null,
      ])
    ).toEqual([
      [rework.id, complaint.created_at, "Cahya Cashier"],
      [second.id, null, null],
    ]);
  });
});

describe("the Complaints list", () => {
  it("names the Item each Complaint is about", async () => {
    // Two pairs on one Order, both turned down: without the Item the two rows
    // read the same Order code, Service and Customer.
    const order = await createOrder(shop.admin.id, shop.store, {
      campaign_ids: [],
      customer: { name: "Budi Santoso", phone_number: "+628111222333" },
      discount: 0,
      delivery_fee: 0,
      items: [
        {
          brand: "Nike",
          color: "White",
          model: "AF1",
          services: [{ id: shop.serviceId }],
        },
        { brand: "Adidas", services: [{ id: shop.serviceId }] },
      ],
      payment_method_id: shop.paymentMethodId,
      payment_status: "paid",
      store_id: shop.store.id,
      voucher_codes: [],
    });
    const lines = await testDb.query.ordersServicesTable.findMany({
      where: { order_id: order.id },
      orderBy: { id: "asc" },
    });
    for (const line of lines) {
      await addItemPhoto(line.item_id, shop.cashier.id);
      await walkToShelf(order.id, line.id);
      await turnDown(line.id, false);
    }

    const { items } = await listComplaints(shop.admin);
    const [nike, adidas] = await testDb.query.itemsTable.findMany({
      where: { order_id: order.id },
      orderBy: { id: "asc" },
    });
    expect(
      items.map((row) => [
        row.item_code,
        row.item_brand,
        row.item_model,
        row.item_color,
      ])
    ).toEqual([
      [adidas?.item_code, "Adidas", null, null],
      [nike?.item_code, "Nike", "AF1", "White"],
    ]);
  });

  it("names who cleaned the Item, and nobody when it was never claimed", async () => {
    const claimed = await pairOnTheShelf("paid");
    const unclaimed = await pairOnTheShelf("paid");
    await testDb
      .update(ordersServicesTable)
      .set({ handler_id: shop.cashier.id })
      .where(eq(ordersServicesTable.id, claimed.lineId));
    await turnDown(claimed.lineId, false);
    await turnDown(unclaimed.lineId, false);

    const { items } = await listComplaints(shop.admin);
    expect(items.map((row) => row.handler_name)).toEqual([
      null,
      "Cahya Cashier",
    ]);
  });
});

describe("the Complaint page", () => {
  it("carries the photos, who took the Order in, each line's history and no cost", async () => {
    const pair = await pairOnTheShelf("paid");
    const { complaint, rework } = await turnDown(pair.lineId, true);

    const detail = await getComplaintDetail(shop.admin, complaint.id);
    expect(
      detail?.orderService?.statusLogs.map((log) => log.to_status)
    ).toEqual(["processing", "waiting_qc", "ready_for_pickup"]);
    expect(detail?.orderService?.statusLogs.at(-1)).toMatchObject({
      changedBy: { name: "Cahya Cashier" },
      from_status: "waiting_qc",
    });
    expect(detail?.orderService?.order?.createdBy.name).toBe("Ayu Admin");
    expect(detail?.orderService?.item.images).toEqual([
      expect.objectContaining({ image_url: expect.any(String) }),
    ]);
    expect(detail?.reworkLines).toMatchObject([
      {
        id: rework?.id,
        rework_opened_at: expect.any(Date),
        rework_opened_by: { name: "Cahya Cashier" },
        statusLogs: [{ to_status: "queued" }],
      },
    ]);
    const sent = JSON.stringify(detail);
    expect(sent).not.toContain("cogs_snapshot");
    expect(sent).not.toContain("image_path");
  });
});

describe("the complaint's outcome", () => {
  it("does not read Reworked when its only rework was cancelled", async () => {
    const pair = await pairOnTheShelf("unpaid");
    const { rework } = await turnDown(pair.lineId, true);
    if (!rework) {
      throw new Error("Complaint opened without its rework");
    }

    await cancelOrder({
      body: {
        items: [{ order_service_id: rework.id, reason: "customer_request" }],
      },
      orderId: pair.orderId,
      user: shop.cashier,
    });

    const { items } = await listComplaints(shop.admin);
    expect(
      items.map((row) => [row.subject_status, row.has_live_rework])
    ).toEqual([["ready_for_pickup", false]]);
  });
});
