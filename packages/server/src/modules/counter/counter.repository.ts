import { and, asc, desc, eq, inArray, not, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  categoriesTable,
  complaintsTable,
  customersTable,
  itemsTable,
  orderServiceStatusLogsTable,
  ordersServicesTable,
  ordersTable,
  servicesTable,
} from "@/db/schema";
import { hasLiveRework } from "@/modules/complaints/complaint.repository";
import {
  countShelfItemsSql,
  itemReadySql,
  orderNotifiedSql,
  orderOnShelfSql,
} from "@/modules/orders/order-pickup-notice.repository";
import { itemNameColumns } from "@/modules/orders/order-read.repository";
import { WORKSHOP_SERVICE_STATUSES } from "@/schema/order-status";
import type { NormalizedPagination } from "@/utils/pagination";

export const listWaitingLines = (storeId: number) =>
  db
    .select({
      category_id: categoriesTable.id,
      category_name: categoriesTable.name,
      ...itemNameColumns,
      item_id: ordersServicesTable.item_id,
      line_id: ordersServicesTable.id,
      order_id: ordersTable.id,
      starts_after_cleaning: categoriesTable.starts_after_cleaning,
      status: ordersServicesTable.status,
    })
    .from(ordersServicesTable)
    .innerJoin(ordersTable, eq(ordersServicesTable.order_id, ordersTable.id))
    .innerJoin(itemsTable, eq(ordersServicesTable.item_id, itemsTable.id))
    .innerJoin(
      servicesTable,
      eq(ordersServicesTable.service_id, servicesTable.id)
    )
    .innerJoin(
      categoriesTable,
      eq(servicesTable.category_id, categoriesTable.id)
    )
    .where(
      and(
        eq(ordersTable.store_id, storeId),
        inArray(ordersServicesTable.status, [...WORKSHOP_SERVICE_STATUSES])
      )
    );

// The latest QC reject on each line: when, and the note the checker left.
export const listLatestQcRejects = (lineIds: number[]) =>
  db
    .selectDistinctOn([orderServiceStatusLogsTable.order_service_id], {
      created_at: orderServiceStatusLogsTable.created_at,
      line_id: orderServiceStatusLogsTable.order_service_id,
      note: orderServiceStatusLogsTable.note,
    })
    .from(orderServiceStatusLogsTable)
    .where(
      and(
        inArray(orderServiceStatusLogsTable.order_service_id, lineIds),
        eq(orderServiceStatusLogsTable.to_status, "qc_reject")
      )
    )
    .orderBy(
      orderServiceStatusLogsTable.order_service_id,
      desc(orderServiceStatusLogsTable.created_at)
    );

// A Complaint is undecided while its line is still live and no Rework round
// that was not cancelled exists (ADR-0013 amendment).
export const listUndecidedComplaints = (storeId: number) =>
  db
    .select({
      category_name: categoriesTable.name,
      complaint_id: complaintsTable.id,
      created_at: complaintsTable.created_at,
      ...itemNameColumns,
      reason: complaintsTable.reason,
    })
    .from(complaintsTable)
    .innerJoin(
      ordersServicesTable,
      eq(complaintsTable.order_service_id, ordersServicesTable.id)
    )
    .innerJoin(ordersTable, eq(ordersServicesTable.order_id, ordersTable.id))
    .innerJoin(itemsTable, eq(ordersServicesTable.item_id, itemsTable.id))
    .innerJoin(
      servicesTable,
      eq(ordersServicesTable.service_id, servicesTable.id)
    )
    .innerJoin(
      categoriesTable,
      eq(servicesTable.category_id, categoriesTable.id)
    )
    .where(
      and(
        eq(ordersTable.store_id, storeId),
        sql`${ordersServicesTable.status} NOT IN ('refunded', 'cancelled')`,
        not(hasLiveRework)
      )
    )
    .orderBy(asc(complaintsTable.created_at));

// Partly ready Orders too: an express pair waits on the shelf while the rest of
// its Order is still being cleaned.
const onShelfAt = (storeId: number) =>
  and(eq(ordersTable.store_id, storeId), orderOnShelfSql(ordersTable));

const shelfItems = countShelfItemsSql(ordersTable.id);

// "Ready N days" counts from the last Item to reach the shelf. A partly ready
// Order has no ready_at yet, so it reads its newest ready Item's time.
const readySince =
  sql<Date>`CASE WHEN ${ordersTable.status} = 'ready_for_pickup' THEN ${ordersTable.ready_at} ELSE (
  SELECT max(g.created_at) FROM ${orderServiceStatusLogsTable} g
  JOIN ${ordersServicesTable} ready_line ON ready_line.id = g.order_service_id
  WHERE ready_line.order_id = ${ordersTable.id} AND ready_line.status = 'ready_for_pickup'
    AND g.to_status = 'ready_for_pickup' AND ${itemReadySql(sql`ready_line.item_id`)}
) END`.mapWith(ordersTable.ready_at);

export const sumPickupShelf = (storeId: number) =>
  db
    .select({
      items: sql<number>`COALESCE(SUM(${shelfItems.ready}), 0)::int`,
      orders: sql<number>`COUNT(*)::int`,
    })
    .from(ordersTable)
    .where(onShelfAt(storeId))
    .then((rows) => rows[0] ?? { items: 0, orders: 0 });

export const listPickupShelf = (storeId: number, page: NormalizedPagination) =>
  db
    .select({
      customer_name: customersTable.name,
      customer_phone: customersTable.phone_number,
      items: shelfItems.ready,
      items_in_shop: shelfItems.inShop,
      notified: orderNotifiedSql(ordersTable),
      order_id: ordersTable.id,
      ready_at: readySince,
    })
    .from(ordersTable)
    .innerJoin(customersTable, eq(ordersTable.customer_id, customersTable.id))
    .where(onShelfAt(storeId))
    .orderBy(sql`${readySince} DESC NULLS LAST`, desc(ordersTable.id))
    .limit(page.limit)
    .offset(page.offset);
