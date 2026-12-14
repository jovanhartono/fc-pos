import { z } from "zod";

import { orderPaymentStatusEnum, orderStatusEnum } from "@/db/schema";
import { dateStringSchema } from "@/schema/common";
import { normalizePagination } from "@/utils/pagination";

export interface ItemNameFields {
  item_brand: string | null;
  item_code: string;
  item_color: string | null;
  item_model: string | null;
  item_size: string | null;
}

export const DEFAULT_PAGE_SIZE = 25;
export const MAX_PAGE_SIZE = 100;

export const GETOrdersQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).optional(),
    offset: z.coerce.number().int().min(0).optional(),

    search: z.string().trim().min(1).max(100).optional(),
    status: z.enum(orderStatusEnum.enumValues).optional(),
    payment_status: z.enum(orderPaymentStatusEnum.enumValues).optional(),
    refund_status: z.enum(["any", "partial", "full"]).optional(),

    // Not a status of its own: ready_for_pickup aged past the shelf window.
    overdue: z.stringbool().optional(),
    notified: z.enum(["yes", "no"]).optional(),
    // Partly ready Orders too, which status=ready_for_pickup leaves out.
    on_shelf: z.stringbool().optional(),

    customer_id: z.coerce.number().int().positive().optional(),
    store_id: z.coerce.number().int().positive().optional(),
    created_by: z.coerce.number().int().positive().optional(),
    payment_method_id: z.coerce.number().int().positive().optional(),

    date_from: dateStringSchema("date_from").optional(),
    date_to: dateStringSchema("date_to").optional(),
    paid_from: dateStringSchema("paid_from").optional(),
    paid_to: dateStringSchema("paid_to").optional(),

    sort_by: z.enum(["created_at", "code", "id", "total"]).default("id"),
    sort_order: z.enum(["asc", "desc"]).default("desc"),
  })
  .refine(
    (query) =>
      !(query.date_from && query.date_to) || query.date_from <= query.date_to,
    {
      error: "date_from must be less than or equal to date_to",
      path: ["date_from"],
    }
  )
  .refine(
    (query) =>
      !(query.paid_from && query.paid_to) || query.paid_from <= query.paid_to,
    {
      error: "paid_from must be less than or equal to paid_to",
      path: ["paid_from"],
    }
  )
  // overdue with any other status would return an empty list, which would read
  // as "nothing on the shelf is late" when the shelf was never checked.
  .refine(
    (query) =>
      !(query.overdue && query.status) || query.status === "ready_for_pickup",
    {
      error: "overdue only applies to status=ready_for_pickup",
      path: ["overdue"],
    }
  )
  .optional();

export type GetOrdersQuery = z.infer<typeof GETOrdersQuerySchema>;
type ParsedOrdersQuery = NonNullable<GetOrdersQuery>;

export interface NormalizedOrderListQuery {
  created_by?: number;
  customer_id?: number;
  date_from?: string;
  date_to?: string;
  limit: number;
  notified?: ParsedOrdersQuery["notified"];
  offset: number;
  on_shelf?: boolean;
  overdue?: boolean;
  paid_from?: string;
  paid_to?: string;
  payment_method_id?: number;
  payment_status?: ParsedOrdersQuery["payment_status"];
  refund_status?: ParsedOrdersQuery["refund_status"];
  search?: string;
  sort_by: ParsedOrdersQuery["sort_by"];
  sort_order: ParsedOrdersQuery["sort_order"];
  status?: ParsedOrdersQuery["status"];
  store_id?: number;
}

export type OrderListFilters = Omit<
  NormalizedOrderListQuery,
  "limit" | "offset" | "sort_by" | "sort_order"
>;

export const normalizeOrderListQuery = (
  query?: GetOrdersQuery
): NormalizedOrderListQuery => {
  const pagination = normalizePagination(query, {
    defaultPageSize: DEFAULT_PAGE_SIZE,
    maxPageSize: MAX_PAGE_SIZE,
  });

  return {
    limit: pagination.limit,
    offset: pagination.offset,
    search: query?.search,
    status: query?.status,
    payment_status: query?.payment_status,
    refund_status: query?.refund_status,
    overdue: query?.overdue,
    notified: query?.notified,
    on_shelf: query?.on_shelf,
    customer_id: query?.customer_id,
    store_id: query?.store_id,
    created_by: query?.created_by,
    payment_method_id: query?.payment_method_id,
    date_from: query?.date_from,
    date_to: query?.date_to,
    paid_from: query?.paid_from,
    paid_to: query?.paid_to,
    sort_by: query?.sort_by ?? "id",
    sort_order: query?.sort_order ?? "desc",
  };
};
