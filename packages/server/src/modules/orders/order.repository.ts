import type { InferInsertModel, SQL } from "drizzle-orm";
import { EmptyFilter, sql } from "drizzle-orm";

import { db } from "@/db";
import type { DbExecutor } from "@/db";
import {
  itemsTable,
  orderCountersTable,
  orderStatusEnum,
  ordersProductsTable,
  ordersServicesTable,
  ordersTable,
} from "@/db/schema";
import { BadRequestException } from "@/http-exceptions";
import {
  orderNotifiedSql,
  orderOnShelfSql,
  pickupNoticeOwedSql,
} from "@/modules/orders/order-pickup-notice.repository";
import { deriveOrderRefundStatus } from "@/modules/orders/order-refund-status";
import type { OrderRefundStatus } from "@/modules/orders/order-refund-status";
import { isNumericSearch } from "@/modules/orders/order-search";
import {
  countItemsReady,
  summarizeOrderFulfillment,
} from "@/modules/orders/order-status-machine";
import type {
  NormalizedOrderListQuery,
  OrderListFilters,
} from "@/modules/orders/order.schema";
import { toStoredPhonePrefix } from "@/schema/phone";
import { PICKUP_OVERDUE_HOURS } from "@/schema/turnaround";
import { hasUnpricedLine } from "@/schema/unpriced-line";
import { jakartaDayEnd, jakartaDayStart, jakartaNow } from "@/utils/date";

export type OrderTx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const getItemPrepared = db.query.itemsTable
  .findFirst({
    where: {
      order_id: { eq: sql.placeholder("order_id") },
      id: { eq: sql.placeholder("id") },
    },
    columns: { id: true },
  })
  .prepare("get_item");

export const getItemOrThrow = async (orderId: number, itemId: number) => {
  const item = await getItemPrepared.execute({
    order_id: orderId,
    id: itemId,
  });

  if (!item) {
    throw new BadRequestException("Item not found for this order");
  }

  return item;
};

// Each line's price beside the catalog's tells a blank Repair from a free line.
// Read inside the transaction that books the money.
export const findSettlementLines = (executor: DbExecutor, orderId: number) =>
  executor.query.ordersServicesTable.findMany({
    where: { order_id: orderId },
    columns: {
      complaint_id: true,
      price: true,
      service_id: true,
      status: true,
    },
    with: {
      service: { columns: { price: true } },
    },
  });

export interface OrderListItem {
  code: string;
  created_at: Date;
  created_by: number;
  customer_id: number;
  customer_name: string;
  customer_phone: string;
  delivery_fee: string;
  discount: string;
  fulfillment: ReturnType<typeof summarizeOrderFulfillment>;
  has_complaint: boolean;
  has_unpriced_line: boolean;
  id: number;
  items_ready: number;
  items_total: number;
  notes: string | null;
  notified: boolean;
  paid_amount: string;
  payment_method_id: number | null;
  payment_method_name: string | null;
  payment_status: "paid" | "unpaid";
  refund_status: OrderRefundStatus;
  refunded_amount: string;
  status:
    | "created"
    | "processing"
    | "ready_for_pickup"
    | "completed"
    | "cancelled";
  store_code: string;
  store_id: number;
  store_name: string;
  total: string;
  updated_at: Date;
  updated_by: number;
}

interface FindOrdersResult {
  items: OrderListItem[];
  total: number;
}

// "Not notified" is the Orders still owed a notice, matching the Notify button.
const NOTIFIED_FILTER = {
  yes: { RAW: (t: typeof ordersTable) => orderNotifiedSql(t) },
  no: { RAW: (t: typeof ordersTable) => pickupNoticeOwedSql(t) },
} as const;

// The same split as deriveOrderRefundStatus, so the list never disagrees
// with the badge on the Order it opens. A refund never exceeds what was paid.
const refundConditions = (status: OrderListFilters["refund_status"]) => {
  if (!status) {
    return [];
  }
  if (status === "any") {
    return [{ refunded_amount: { gt: "0" } }];
  }
  const compare = status === "full" ? sql`=` : sql`<`;
  return [
    { refunded_amount: { gt: "0" } },
    {
      RAW: (t: typeof ordersTable) =>
        sql`${t.refunded_amount} ${compare} ${t.paid_amount} - ${t.delivery_fee}`,
    },
  ];
};

const dayRangeConditions = (
  column: "created_at" | "paid_at",
  from?: string,
  to?: string
): Record<string, unknown>[] => [
  ...(from ? [{ [column]: { gte: jakartaDayStart(from) } }] : []),
  ...(to ? [{ [column]: { lte: jakartaDayEnd(to) } }] : []),
];

const buildOrderWhere = (
  filters: OrderListFilters,
  scopedStoreIds?: number[]
) => {
  const conditions: Record<string, unknown>[] = [];

  if (scopedStoreIds !== undefined) {
    if (scopedStoreIds.length === 0) {
      conditions.push({ id: -1 });
    } else {
      conditions.push({ store_id: { in: scopedStoreIds } });
    }
  }

  if (filters.status) {
    conditions.push({ status: filters.status });
  }

  if (filters.payment_status) {
    conditions.push({ payment_status: filters.payment_status });
  }

  // "Unpaid" is the cashier's list of who still owes, and a cancelled Order
  // owes nothing even though it was never paid.
  if (filters.payment_status === "unpaid") {
    conditions.push({ status: { ne: "cancelled" } });
  }

  conditions.push(...refundConditions(filters.refund_status));

  if (filters.overdue) {
    conditions.push(
      { status: "ready_for_pickup" },
      // Aged from when it was ready, not from drop-off. A null ready_at is left
      // out on purpose: an unfinished Order has not kept anyone waiting.
      {
        ready_at: {
          lt: jakartaNow().subtract(PICKUP_OVERDUE_HOURS, "hour").toDate(),
        },
      }
    );
  }

  if (filters.notified) {
    conditions.push(NOTIFIED_FILTER[filters.notified]);
  }

  if (filters.on_shelf) {
    conditions.push({
      RAW: (t: typeof ordersTable) => orderOnShelfSql(t),
    });
  }

  if (filters.store_id) {
    conditions.push({ store_id: filters.store_id });
  }

  if (filters.customer_id) {
    conditions.push({ customer_id: filters.customer_id });
  }

  if (filters.created_by) {
    conditions.push({ created_by: filters.created_by });
  }

  if (filters.payment_method_id) {
    conditions.push({ payment_method_id: filters.payment_method_id });
  }

  conditions.push(
    ...dayRangeConditions("created_at", filters.date_from, filters.date_to),
    ...dayRangeConditions("paid_at", filters.paid_from, filters.paid_to)
  );

  if (filters.search) {
    const search = filters.search.trim();
    const loweredSearchPrefix = `${search.toLowerCase()}%`;
    const searchPrefix = `${search}%`;

    const searchOr: Record<string, unknown>[] = [
      { code: { ilike: searchPrefix } },
      {
        customer: {
          OR: [
            { name: { ilike: loweredSearchPrefix } },
            { phone_number: { like: `${toStoredPhonePrefix(search)}%` } },
          ],
        },
      },
    ];

    if (isNumericSearch(search)) {
      const numericSearch = Number(search);
      searchOr.push(
        { id: numericSearch },
        {
          services: { id: numericSearch },
        }
      );
    }

    conditions.push({ OR: searchOr });
  }

  if (conditions.length === 0) {
    return EmptyFilter;
  }
  if (conditions.length === 1) {
    return conditions[0];
  }
  return { AND: conditions };
};

// Counts through buildOrderWhere itself, since db.$count() cannot take its
// filters and a second copy would drift from the page. The window count runs
// before LIMIT, so one row carries the total.
export const countOrders = async (
  filters: OrderListFilters,
  scopedStoreIds?: number[]
): Promise<number> => {
  const [row] = await db.query.ordersTable.findMany({
    where: buildOrderWhere(filters, scopedStoreIds),
    columns: { id: true },
    extras: { total: sql<number>`(count(*) over ())::int`.as("total") },
    limit: 1,
  });
  return row?.total ?? 0;
};

export const findOrders = async (
  filters: NormalizedOrderListQuery,
  scopedStoreIds?: number[]
): Promise<FindOrdersResult> => {
  const [rows, total] = await Promise.all([
    db.query.ordersTable.findMany({
      columns: {
        id: true,
        code: true,
        status: true,
        payment_status: true,
        paid_amount: true,
        refunded_amount: true,
        discount: true,
        delivery_fee: true,
        total: true,
        notes: true,
        created_at: true,
        updated_at: true,
        customer_id: true,
        store_id: true,
        payment_method_id: true,
        created_by: true,
        updated_by: true,
      },
      extras: {
        notified: (t) => orderNotifiedSql(t).as("notified"),
      },
      with: {
        customer: {
          columns: {
            name: true,
            phone_number: true,
          },
        },
        store: {
          columns: {
            code: true,
            name: true,
          },
        },
        paymentMethod: {
          columns: {
            name: true,
          },
        },
        services: {
          columns: {
            item_id: true,
            pickup_event_id: true,
            price: true,
            status: true,
          },
          with: { complaints: { columns: { id: true } } },
        },
      },
      where: buildOrderWhere(filters, scopedStoreIds),
      orderBy:
        filters.sort_by === "id"
          ? { id: filters.sort_order }
          : {
              [filters.sort_by]: filters.sort_order,
              id: filters.sort_order,
            },
      limit: filters.limit,
      offset: filters.offset,
    }),
    countOrders(filters, scopedStoreIds),
  ]);

  const items: OrderListItem[] = rows.map((row) => ({
    id: row.id,
    code: row.code,
    status: row.status,
    payment_status: row.payment_status,
    refund_status: deriveOrderRefundStatus({
      delivery_fee: row.delivery_fee,
      paid_amount: row.paid_amount,
      refunded_amount: row.refunded_amount,
    }),
    discount: row.discount,
    delivery_fee: row.delivery_fee,
    total: row.total,
    paid_amount: row.paid_amount,
    refunded_amount: row.refunded_amount,
    has_unpriced_line: hasUnpricedLine(row.services),
    has_complaint: row.services.some((line) => line.complaints.length > 0),
    notified: row.notified,
    ...countItemsReady([
      ...Map.groupBy(row.services, (line) => line.item_id).values(),
    ]),
    notes: row.notes,
    created_at: row.created_at,
    updated_at: row.updated_at,
    customer_id: row.customer_id,
    customer_name: row.customer.name,
    customer_phone: row.customer.phone_number,
    store_id: row.store_id,
    store_code: row.store.code,
    store_name: row.store.name,
    payment_method_id: row.payment_method_id,
    payment_method_name: row.paymentMethod?.name ?? null,
    created_by: row.created_by,
    updated_by: row.updated_by,
    fulfillment: summarizeOrderFulfillment(
      row.services.map((line) => line.status)
    ),
  }));

  return {
    items,
    total,
  };
};

type OrderStatus = (typeof orderStatusEnum.enumValues)[number];

// Counted like countOrders above, so each status tab's number matches the page
// it opens.
export const countOrdersByStatus = async (
  filters: OrderListFilters,
  scopedStoreIds?: number[]
): Promise<Record<OrderStatus, number>> => {
  const statuses = orderStatusEnum.enumValues;
  const [row] = await db.query.ordersTable.findMany({
    where: buildOrderWhere({ ...filters, status: undefined }, scopedStoreIds),
    columns: { id: true },
    extras: Object.fromEntries(
      statuses.map((status) => [
        status,
        sql<number>`(count(*) filter (where status = ${status}) over ())::int`.as(
          status
        ),
      ])
    ) as Record<OrderStatus, SQL.Aliased<number>>,
    limit: 1,
  });
  return Object.fromEntries(
    statuses.map((status) => [status, row?.[status] ?? 0])
  ) as Record<OrderStatus, number>;
};

export const reserveNextOrderNumber = async (
  tx: OrderTx,
  storeCode: string,
  dateStr: string
): Promise<number> => {
  const [counter] = await tx
    .insert(orderCountersTable)
    .values({
      store_code: storeCode,
      date_str: dateStr,
      last_number: 1,
    })
    .onConflictDoUpdate({
      target: [orderCountersTable.store_code, orderCountersTable.date_str],
      set: {
        last_number: sql`${orderCountersTable.last_number} + 1`,
      },
    })
    .returning({
      last_number: orderCountersTable.last_number,
    });

  return counter.last_number;
};

export const findOrderByRequestId = (requestId: string, storeId: number) =>
  db.query.ordersTable.findFirst({
    columns: { code: true, discount: true, id: true, total: true },
    where: { request_id: requestId, store_id: storeId },
  });

export const insertOrder = async (
  tx: OrderTx,
  values: InferInsertModel<typeof ordersTable>
): Promise<number> => {
  const [created] = await tx
    .insert(ordersTable)
    .values(values)
    .returning({ id: ordersTable.id });

  return created.id;
};

// Returns item_code with each id so the caller matches lines to Items by code,
// not by row order. A mix-up would put a line on the wrong shoe, and no database
// rule would catch it (ADR-0017).
export const insertItems = async (
  tx: OrderTx,
  values: InferInsertModel<typeof itemsTable>[]
): Promise<{ id: number; item_code: string }[]> => {
  if (values.length === 0) {
    return [];
  }

  return await tx
    .insert(itemsTable)
    .values(values)
    .returning({ id: itemsTable.id, item_code: itemsTable.item_code });
};

export const insertOrderServices = async (
  tx: OrderTx,
  values: InferInsertModel<typeof ordersServicesTable>[]
): Promise<number> => {
  if (values.length === 0) {
    return 0;
  }

  const inserted = await tx
    .insert(ordersServicesTable)
    .values(values)
    .returning({ subtotal: ordersServicesTable.subtotal });

  return inserted.reduce((sum, row) => sum + Number(row.subtotal ?? 0), 0);
};

export const insertOrderProducts = async (
  tx: OrderTx,
  values: InferInsertModel<typeof ordersProductsTable>[]
): Promise<number> => {
  if (values.length === 0) {
    return 0;
  }

  const inserted = await tx
    .insert(ordersProductsTable)
    .values(values)
    .returning({ subtotal: ordersProductsTable.subtotal });

  return inserted.reduce((sum, row) => sum + Number(row.subtotal ?? 0), 0);
};
