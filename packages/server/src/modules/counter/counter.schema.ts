import { z } from "zod";

import type { ItemNameFields } from "@/modules/orders/order.schema";

export const GETCounterQuerySchema = z.object({
  store_id: z.coerce.number().int().positive(),
});

export const SHELF_PAGE_SIZE = 20;

export const GETPickupShelfQuerySchema = z.object({
  offset: z.coerce.number().int().min(0).optional(),
  store_id: z.coerce.number().int().positive(),
});

export type GetPickupShelfQuery = z.infer<typeof GETPickupShelfQuerySchema>;

export interface CounterEstimate {
  days: number;
}

export interface CounterCategory {
  after_clean: boolean;
  category_id: number;
  estimate: CounterEstimate | null;
  in_progress: number;
  items_waiting: number;
  name: string;
  queued: number;
  waiting_qc: number;
}

export interface CounterShelfOrder {
  customer_name: string;
  customer_phone: string;
  // Ready on the shelf, out of the Items still in the shop.
  items: number;
  items_in_shop: number;
  notified: boolean;
  order_id: number;
  ready_days: number;
}

export interface CounterPickupShelf {
  items: number;
  orders: number;
}

export interface CounterQcReject extends ItemNameFields {
  category: string;
  days: number;
  note: string | null;
  order_id: number;
  order_service_id: number;
}

export interface CounterComplaint extends ItemNameFields {
  category: string;
  complaint_id: number;
  days: number;
  reason: string | null;
}

export type CounterWorkshop = Pick<
  CounterCategory,
  "in_progress" | "queued" | "waiting_qc"
>;

export interface Counter {
  categories: CounterCategory[];
  complaints: CounterComplaint[];
  pickup_shelf: CounterPickupShelf;
  qc_rejects: CounterQcReject[];
  workshop: CounterWorkshop;
}
