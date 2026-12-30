import {
  and,
  asc,
  desc,
  eq,
  exists,
  gt,
  inArray,
  isNull,
  lte,
  sql,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { db } from "@/db";
import {
  complaintsTable,
  itemsTable,
  orderServiceStatusLogsTable,
  ordersServicesTable,
  ordersTable,
  servicesTable,
  storesTable,
  usersTable,
} from "@/db/schema";
import { hasLiveRework } from "@/modules/complaints/complaint.repository";
import { itemNameColumns } from "@/modules/orders/order-read.repository";
import { storeScope, timeWindow } from "@/modules/reports/money-basis";
import type { RangeArgs } from "@/modules/reports/money-basis";
import { jakartaBucketExpr } from "@/modules/reports/report-range.util";
import { listServicesProcessed } from "@/modules/reports/services-processed";
import { WORKSHOP_SERVICE_STATUSES } from "@/schema/order-status";
import { ORIGINAL_REFUNDED_NOTE } from "@/schema/status-note";

const qcLog = alias(orderServiceStatusLogsTable, "qc_log");
const cleanLog = alias(orderServiceStatusLogsTable, "clean_log");
const sentBackLog = alias(orderServiceStatusLogsTable, "sent_back_log");
const nextLog = alias(orderServiceStatusLogsTable, "next_log");
const cleaner = alias(usersTable, "cleaner");
const checker = alias(usersTable, "checker");

type StatusLog = ReturnType<
  typeof alias<typeof orderServiceStatusLogsTable, string>
>;

// A pair sent back and redone by someone else was cleaned, the second time,
// by that someone else: the check judges whoever last started work before it.
export const cleanerOfRound = (check: StatusLog) =>
  db
    .select({ id: cleanLog.changed_by })
    .from(cleanLog)
    .where(
      and(
        eq(cleanLog.order_service_id, check.order_service_id),
        eq(cleanLog.to_status, "processing"),
        lte(cleanLog.created_at, check.created_at)
      )
    )
    .orderBy(desc(cleanLog.created_at), desc(cleanLog.id))
    .limit(1);

// Services processed in the stretch, Rework lines left out: a free re-clean
// for a Complaint is not first-time work and would count the same mistake twice.
export const listQualityCohort = async ({ range, storeId }: RangeArgs) => {
  const processed = listServicesProcessed({ range, storeId }).as("processed");

  return await db
    .select({
      order_service_id: ordersServicesTable.id,
      service_id: ordersServicesTable.service_id,
      service_name: servicesTable.name,
      status: ordersServicesTable.status,
      ...itemNameColumns,
      complaint_id: complaintsTable.id,
      complaint_reason: complaintsTable.reason,
      complained_at: complaintsTable.created_at,
      sent_back: sql<boolean>`${exists(
        db
          .select({ id: sentBackLog.id })
          .from(sentBackLog)
          .where(
            and(
              eq(sentBackLog.order_service_id, ordersServicesTable.id),
              eq(sentBackLog.to_status, "qc_reject")
            )
          )
      )}`,
      has_live_rework: hasLiveRework,
    })
    .from(processed)
    .innerJoin(
      ordersServicesTable,
      eq(processed.order_service_id, ordersServicesTable.id)
    )
    .innerJoin(itemsTable, eq(ordersServicesTable.item_id, itemsTable.id))
    .leftJoin(
      servicesTable,
      eq(ordersServicesTable.service_id, servicesTable.id)
    )
    .leftJoin(
      complaintsTable,
      eq(complaintsTable.order_service_id, ordersServicesTable.id)
    )
    .where(isNull(ordersServicesTable.complaint_id));
};

// One check is an inspector passing or sending back an Item. The caller joins
// the log through to the Order, which carries the Store. An admin's refund that
// stops a Rework on the QC shelf makes it ready too, but nobody checked it.
export const qualityCheckInRange = (
  log: StatusLog,
  { range, storeId }: RangeArgs
) =>
  and(
    eq(log.from_status, "waiting_qc"),
    inArray(log.to_status, ["ready_for_pickup", "qc_reject"]),
    sql`${log.note} IS DISTINCT FROM ${ORIGINAL_REFUNDED_NOTE}`,
    ...timeWindow(log.created_at, range),
    storeScope(ordersTable.store_id, storeId)
  );

export const listQualityChecksByChecker = async (args: RangeArgs) => {
  const passed = eq(qcLog.to_status, "ready_for_pickup");
  const checks = db
    .select({
      checker_id: qcLog.changed_by,
      day: jakartaBucketExpr(qcLog.created_at, "day").as("day"),
      passed: sql<boolean>`${passed}`.as("passed"),
      cleaner_id: sql<
        number | null
      >`CASE WHEN ${passed} THEN ${cleanerOfRound(qcLog)} END`.as("cleaner_id"),
      has_complaint: sql<boolean>`${exists(
        db
          .select({ id: complaintsTable.id })
          .from(complaintsTable)
          .where(eq(complaintsTable.order_service_id, qcLog.order_service_id))
      )}`.as("has_complaint"),
    })
    .from(qcLog)
    .innerJoin(
      ordersServicesTable,
      eq(qcLog.order_service_id, ordersServicesTable.id)
    )
    .innerJoin(ordersTable, eq(ordersServicesTable.order_id, ordersTable.id))
    .where(qualityCheckInRange(qcLog, args))
    .as("checks");

  return await db
    .select({
      user_id: checks.checker_id,
      user_name: checker.name,
      avatar_path: checker.avatar_path,
      checks: sql<number>`COUNT(*)::int`,
      days_checked: sql<number>`COUNT(DISTINCT ${checks.day})::int`,
      passes: sql<number>`(COUNT(*) FILTER (WHERE ${checks.passed}))::int`,
      self_checks: sql<number>`(COUNT(*) FILTER (WHERE ${checks.passed} AND ${checks.cleaner_id} = ${checks.checker_id}))::int`,
      complaints_after: sql<number>`(COUNT(*) FILTER (WHERE ${checks.passed} AND ${checks.has_complaint}))::int`,
    })
    .from(checks)
    .innerJoin(checker, eq(checks.checker_id, checker.id))
    .groupBy(checks.checker_id, checker.name, checker.avatar_path)
    .orderBy(desc(sql`COUNT(*)`), asc(checker.name));
};

// Every landing on the QC shelf, a redo after a QC reject included: each one
// needs a check. A Rework a refund took off the shelf unchecked is left out, or
// the pile would show it waiting forever.
export const listQcArrivalsByDay = ({ range, storeId }: RangeArgs) => {
  const day = jakartaBucketExpr(qcLog.created_at, "day");
  const nextNote = db
    .select({ note: nextLog.note })
    .from(nextLog)
    .where(
      and(
        eq(nextLog.order_service_id, qcLog.order_service_id),
        gt(nextLog.id, qcLog.id)
      )
    )
    .orderBy(asc(nextLog.id))
    .limit(1);
  return db
    .select({ day, arrived: sql<number>`COUNT(*)::int` })
    .from(qcLog)
    .innerJoin(
      ordersServicesTable,
      eq(qcLog.order_service_id, ordersServicesTable.id)
    )
    .innerJoin(ordersTable, eq(ordersServicesTable.order_id, ordersTable.id))
    .where(
      and(
        eq(qcLog.to_status, "waiting_qc"),
        sql`(${nextNote}) IS DISTINCT FROM ${ORIGINAL_REFUNDED_NOTE}`,
        ...timeWindow(qcLog.created_at, range),
        storeScope(ordersTable.store_id, storeId)
      )
    )
    .groupBy(day);
};

export const listQualityChecksByCheckerDay = (args: RangeArgs) => {
  const day = jakartaBucketExpr(qcLog.created_at, "day");
  return db
    .select({
      user_id: qcLog.changed_by,
      day,
      passes: sql<number>`(COUNT(*) FILTER (WHERE ${qcLog.to_status} = 'ready_for_pickup'))::int`,
      rejects: sql<number>`(COUNT(*) FILTER (WHERE ${qcLog.to_status} = 'qc_reject'))::int`,
    })
    .from(qcLog)
    .innerJoin(
      ordersServicesTable,
      eq(qcLog.order_service_id, ordersServicesTable.id)
    )
    .innerJoin(ordersTable, eq(ordersServicesTable.order_id, ordersTable.id))
    .where(qualityCheckInRange(qcLog, args))
    .groupBy(qcLog.changed_by, day);
};

// Items on the QC shelf now, by the Counter's isWaitingQcOnly: Stores check an
// Item once, after its last Service, so a cleaned Item due a Whitening isn't there.
export const findWaitingQcNow = async (storeId: number | undefined) => {
  const shelf = db
    .select({
      landed_at: sql<Date | null>`MAX(${qcLog.created_at})`.as("landed_at"),
    })
    .from(ordersServicesTable)
    .innerJoin(ordersTable, eq(ordersServicesTable.order_id, ordersTable.id))
    .leftJoin(
      qcLog,
      and(
        eq(qcLog.order_service_id, ordersServicesTable.id),
        eq(qcLog.to_status, "waiting_qc")
      )
    )
    .where(
      and(
        inArray(ordersServicesTable.status, [...WORKSHOP_SERVICE_STATUSES]),
        storeScope(ordersTable.store_id, storeId)
      )
    )
    .groupBy(ordersServicesTable.item_id)
    .having(sql`bool_and(${ordersServicesTable.status} = 'waiting_qc')`)
    .as("shelf");

  const [row] = await db
    .select({
      count: sql<number>`COUNT(*)::int`,
      oldest_at: sql<Date | null>`MIN(${shelf.landed_at})`.mapWith(
        qcLog.created_at
      ),
    })
    .from(shelf);
  return { count: row?.count ?? 0, oldest_at: row?.oldest_at ?? null };
};

// A QC reject always passes through qc_reject, never straight back to
// processing. The caller joins the log through to the Order.
interface QcRejectArgs extends RangeArgs {
  checkerId?: number;
}

export const qcRejectInRange = (
  log: StatusLog,
  { range, storeId, checkerId }: QcRejectArgs
) =>
  and(
    eq(log.to_status, "qc_reject"),
    ...timeWindow(log.created_at, range),
    storeScope(ordersTable.store_id, storeId),
    checkerId === undefined ? undefined : eq(log.changed_by, checkerId)
  );

export const countQcRejectsByService = (args: RangeArgs) =>
  db
    .select({
      service_id: ordersServicesTable.service_id,
      service_name: servicesTable.name,
      rejects: sql<number>`COUNT(*)::int`,
    })
    .from(qcLog)
    .innerJoin(
      ordersServicesTable,
      eq(qcLog.order_service_id, ordersServicesTable.id)
    )
    .innerJoin(ordersTable, eq(ordersServicesTable.order_id, ordersTable.id))
    .leftJoin(
      servicesTable,
      eq(ordersServicesTable.service_id, servicesTable.id)
    )
    .where(qcRejectInRange(qcLog, args))
    .groupBy(ordersServicesTable.service_id, servicesTable.name);

export const countQcRejects = async (args: QcRejectArgs) => {
  const [row] = await db
    .select({ total: sql<number>`COUNT(*)::int` })
    .from(qcLog)
    .innerJoin(
      ordersServicesTable,
      eq(qcLog.order_service_id, ordersServicesTable.id)
    )
    .innerJoin(ordersTable, eq(ordersServicesTable.order_id, ordersTable.id))
    .where(qcRejectInRange(qcLog, args));

  return row?.total ?? 0;
};

export const listQcRejects = ({
  limit,
  offset,
  ...args
}: QcRejectArgs & { limit: number; offset: number }) =>
  db
    .select({
      id: qcLog.id,
      rejected_at: qcLog.created_at,
      order_id: ordersTable.id,
      order_code: ordersTable.code,
      order_service_id: ordersServicesTable.id,
      ...itemNameColumns,
      service_id: servicesTable.id,
      service_name: servicesTable.name,
      store_code: storesTable.code,
      store_name: storesTable.name,
      cleaned_by_name: sql<string | null>`(${db
        .select({ name: cleaner.name })
        .from(cleaner)
        .where(eq(cleaner.id, sql`(${cleanerOfRound(qcLog)})`))})`,
      rejected_by_name: checker.name,
      reason: qcLog.note,
    })
    .from(qcLog)
    .innerJoin(
      ordersServicesTable,
      eq(qcLog.order_service_id, ordersServicesTable.id)
    )
    .innerJoin(ordersTable, eq(ordersServicesTable.order_id, ordersTable.id))
    .innerJoin(storesTable, eq(ordersTable.store_id, storesTable.id))
    .innerJoin(itemsTable, eq(ordersServicesTable.item_id, itemsTable.id))
    .leftJoin(
      servicesTable,
      eq(ordersServicesTable.service_id, servicesTable.id)
    )
    .innerJoin(checker, eq(qcLog.changed_by, checker.id))
    .where(qcRejectInRange(qcLog, args))
    .orderBy(desc(qcLog.created_at), desc(qcLog.id))
    .limit(limit)
    .offset(offset);
