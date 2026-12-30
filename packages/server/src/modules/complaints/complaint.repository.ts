import { and, desc, eq, exists, ilike, inArray, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { db } from "@/db";
import type { DbExecutor } from "@/db";
import {
  complaintsTable,
  customersTable,
  itemsTable,
  ordersServicesTable,
  ordersTable,
  servicesTable,
  usersTable,
} from "@/db/schema";
import { REWORKED_ROUND_STATUSES } from "@/modules/complaints/complaint.schema";
import type { NormalizedComplaintListQuery } from "@/modules/complaints/complaint.schema";
import {
  itemNameColumns,
  orderRefColumns,
  userRefColumns,
} from "@/modules/orders/order-read.repository";

type ComplaintInsert = typeof complaintsTable.$inferInsert;

const reworkLine = alias(ordersServicesTable, "rework_line");

// The Complaints page, the Counter and the reports all call a Complaint
// reworked by this one test, so they never disagree about the same Item.
export const hasLiveRework = sql<boolean>`${exists(
  db
    .select({ id: reworkLine.id })
    .from(reworkLine)
    .where(
      and(
        eq(reworkLine.complaint_id, complaintsTable.id),
        inArray(reworkLine.status, REWORKED_ROUND_STATUSES)
      )
    )
)}`;

export const insertComplaint = async (
  executor: DbExecutor,
  values: ComplaintInsert
) => {
  const [created] = await executor
    .insert(complaintsTable)
    .values(values)
    .returning();
  return created;
};

// One complaint per original line, lifetime (ADR-0013 amendment).
export const findComplaintForService = (
  executor: DbExecutor,
  serviceId: number
) =>
  executor.query.complaintsTable.findFirst({
    where: { order_service_id: serviceId },
  });

export const findComplaintById = (id: number) =>
  db.query.complaintsTable.findFirst({
    where: { id },
  });

export const findComplaintSubjectService = (serviceId: number) =>
  db.query.ordersServicesTable.findFirst({
    where: { id: serviceId },
    with: { order: { columns: orderRefColumns } },
  });

// Another cashier may hand over, cancel or refund this Item meanwhile. The Order
// is held first, as a refund holds it, so the two queue up instead of deadlocking.
export const lockOrderServiceState = async (
  executor: DbExecutor,
  { orderId, serviceId }: { orderId: number; serviceId: number }
) => {
  await executor
    .select({ id: ordersTable.id })
    .from(ordersTable)
    .where(eq(ordersTable.id, orderId))
    .for("key share");

  const [locked] = await executor
    .select({
      complaint_id: ordersServicesTable.complaint_id,
      status: ordersServicesTable.status,
    })
    .from(ordersServicesTable)
    .where(eq(ordersServicesTable.id, serviceId))
    .for("update");
  return locked;
};

// Every OrderService on the Item, Rework lines included.
export const findItemLines = (executor: DbExecutor, itemId: number) =>
  executor.query.ordersServicesTable.findMany({
    where: { item_id: itemId },
    columns: { complaint_id: true, status: true },
  });

const lineHistory = {
  handler: { columns: userRefColumns },
  statusLogs: {
    columns: {
      id: true,
      created_at: true,
      from_status: true,
      to_status: true,
      note: true,
    },
    orderBy: { id: "asc" },
    with: { changedBy: { columns: userRefColumns } },
  },
} as const;

export const findComplaintDetailById = (id: number) =>
  db.query.complaintsTable.findFirst({
    where: { id },
    with: {
      orderService: {
        columns: { id: true, status: true },
        with: {
          ...lineHistory,
          service: { columns: { id: true, name: true } },
          // The Item code and descriptors live on the Item, which Rework lines
          // share, so this covers them too (ADR-0017).
          item: {
            columns: {
              id: true,
              item_code: true,
              brand: true,
              color: true,
              model: true,
              size: true,
            },
            with: {
              images: {
                columns: {
                  id: true,
                  created_at: true,
                  image_path: true,
                  note: true,
                },
                where: { deleted_at: { isNull: true } },
                orderBy: { id: "asc" },
              },
            },
          },
          order: {
            columns: { ...orderRefColumns, created_at: true },
            with: {
              createdBy: { columns: userRefColumns },
              customer: { columns: { id: true, name: true } },
            },
          },
        },
      },
      reworkLines: {
        columns: {
          id: true,
          status: true,
        },
        with: lineHistory,
        orderBy: { id: "asc" },
      },
      openedBy: { columns: { id: true, name: true } },
    },
  });

const buildComplaintListFilters = (
  normalized: NormalizedComplaintListQuery,
  scopedStoreIds?: number[]
) => {
  const { search } = normalized;
  return and(
    normalized.store_id
      ? eq(ordersTable.store_id, normalized.store_id)
      : undefined,
    scopedStoreIds ? inArray(ordersTable.store_id, scopedStoreIds) : undefined,
    search
      ? or(
          ilike(ordersTable.code, `%${search}%`),
          ilike(customersTable.name, `%${search}%`),
          ilike(customersTable.phone_number, `%${search}%`)
        )
      : undefined
  );
};

export const findComplaints = async (
  normalized: NormalizedComplaintListQuery,
  scopedStoreIds?: number[]
) => {
  const filters = buildComplaintListFilters(normalized, scopedStoreIds);

  const [items, [counted]] = await Promise.all([
    db
      .select({
        id: complaintsTable.id,
        reason: complaintsTable.reason,
        created_at: complaintsTable.created_at,
        // Outcome is derived from the lines (ADR-0013 amendment): the subject
        // line's status plus its reworks.
        subject_status: ordersServicesTable.status,
        has_live_rework: hasLiveRework,
        order_id: ordersTable.id,
        order_code: ordersTable.code,
        customer_name: customersTable.name,
        service_name: servicesTable.name,
        ...itemNameColumns,
        handler_name: usersTable.name,
      })
      .from(complaintsTable)
      .innerJoin(
        ordersServicesTable,
        eq(complaintsTable.order_service_id, ordersServicesTable.id)
      )
      .innerJoin(ordersTable, eq(ordersServicesTable.order_id, ordersTable.id))
      .innerJoin(customersTable, eq(ordersTable.customer_id, customersTable.id))
      .innerJoin(itemsTable, eq(ordersServicesTable.item_id, itemsTable.id))
      .leftJoin(
        servicesTable,
        eq(ordersServicesTable.service_id, servicesTable.id)
      )
      .leftJoin(usersTable, eq(ordersServicesTable.handler_id, usersTable.id))
      .where(filters)
      .orderBy(desc(complaintsTable.id))
      .limit(normalized.limit)
      .offset(normalized.offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(complaintsTable)
      .innerJoin(
        ordersServicesTable,
        eq(complaintsTable.order_service_id, ordersServicesTable.id)
      )
      .innerJoin(ordersTable, eq(ordersServicesTable.order_id, ordersTable.id))
      .innerJoin(customersTable, eq(ordersTable.customer_id, customersTable.id))
      .where(filters),
  ]);

  return { items, total: counted?.count ?? 0 };
};
