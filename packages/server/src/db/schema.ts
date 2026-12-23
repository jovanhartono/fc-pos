import { sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import {
  boolean,
  check,
  decimal,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  smallint,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

// The shop never charges a fraction of a rupiah — there is no sen at the
// counter — so every money column below is scale: 0, whole rupiah only.

export const userRoleEnum = pgEnum("user_role", [
  "admin",
  "cashier",
  "worker",
  "courier",
]);
export type UserRole = (typeof userRoleEnum.enumValues)[number];

export const usersTable = pgTable(
  "users",
  {
    avatar_path: varchar("avatar_path", { length: 512 }),
    can_process_pickup: boolean("can_process_pickup").default(false).notNull(),
    created_at: timestamp("created_at").defaultNow().notNull(),
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    is_active: boolean().default(true).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    password: varchar("password", {
      length: 255,
    }).notNull(),
    role: userRoleEnum("role").notNull(),
    updated_at: timestamp("updated_at")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
    username: varchar("username", { length: 255 }).notNull().unique(),
  },
  (table) => [
    check("username_len-check", sql`LENGTH(TRIM(${table.username})) >= 5`),
  ]
);

export const storesTable = pgTable(
  "stores",
  {
    address: varchar("address", { length: 255 }).notNull(),
    area: varchar("area", { length: 64 }),
    closes_at: time("closes_at"),
    code: varchar("code", { length: 3 }).unique().notNull(),
    created_at: timestamp().defaultNow().notNull(),
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    is_active: boolean().default(false).notNull(),
    is_pop_up_booth: boolean("is_pop_up_booth").default(false).notNull(),
    latitude: decimal("latitude", { precision: 11, scale: 8 }).notNull(),
    longitude: decimal("longitude", { precision: 11, scale: 8 }).notNull(),
    maps_embed_url: varchar("maps_embed_url", { length: 2048 }),
    maps_url: varchar("maps_url", { length: 1024 }),
    name: varchar("name", { length: 255 }).notNull(),
    opens_at: time("opens_at"),
    phone_number: varchar("phone_number", { length: 16 }).unique().notNull(),
  },
  (table) => [
    check("code_len_check", sql`LENGTH(TRIM(${table.code})) = 3`),
    // The website shows a Store's hours as one range, so half a range is never saved.
    check(
      "hours_both_or_neither_check",
      sql`(${table.opens_at} IS NULL) = (${table.closes_at} IS NULL)`
    ),
  ]
);

// The POS prints only to devices a cashier registered here, so a Receipt never
// lands on another Store's printer. Saved by Bluetooth name: a browser's device
// id differs on every laptop and phone.
export const storeDevicesTable = pgTable(
  "store_devices",
  {
    created_at: timestamp("created_at").defaultNow().notNull(),
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    label: varchar("label", { length: 64 }),
    name: varchar("name", { length: 64 }).notNull(),
    store_id: integer("store_id")
      .references(() => storesTable.id, { onDelete: "cascade" })
      .notNull(),
  },
  (table) => [
    index("store_devices_store_idx").on(table.store_id),
    uniqueIndex("store_devices_store_name_uidx").on(table.store_id, table.name),
  ]
);

export const customersTable = pgTable(
  "customers",
  {
    address: text("address"),
    created_at: timestamp("created_at").defaultNow().notNull(),
    created_by: integer("created_by")
      .references(() => usersTable.id)
      .notNull(),
    email: varchar("email", { length: 255 }).unique(),
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    name: varchar("name", { length: 255 }).notNull(),
    origin_store_id: integer("origin_store_id")
      .references(() => storesTable.id)
      .notNull(),
    phone_number: varchar("phone_number", { length: 16 }).notNull().unique(),
    updated_at: timestamp("updated_at")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
    updated_by: integer("updated_by")
      .references(() => usersTable.id)
      .notNull(),
  },
  (table) => [
    index("customer_name_idx").on(table.name),
    index("customer_phone_idx").on(table.phone_number),
  ]
);

export const categoriesTable = pgTable("categories", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  is_active: boolean("is_active").notNull().default(false),
  // Repaint, Repair and the like: the work starts once the Item is clean.
  starts_after_cleaning: boolean("starts_after_cleaning")
    .notNull()
    .default(false),
});

export const productsTable = pgTable(
  "products",
  {
    category_id: integer("category_id")
      .references(() => categoriesTable.id)
      .notNull(),
    cogs: decimal("cogs", { precision: 12, scale: 0 }).default("0").notNull(),
    price: decimal("price", { precision: 12, scale: 0 }).default("0").notNull(),
    description: text("description"),
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    is_active: boolean("is_active").default(false).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    sku: varchar("sku", { length: 255 }).unique().notNull(),
    stock: integer("stock").default(0).notNull(),
    uom: varchar("uom", { length: 12 }).default("pcs").notNull(),
  },
  (table) => [
    index("product_name_idx").on(table.name),
    check("stock_non_negative_check", sql`${table.stock} >= 0`),
  ]
);

export const servicesTable = pgTable(
  "services",
  {
    category_id: integer("category_id")
      .references(() => categoriesTable.id)
      .notNull(),
    code: varchar("code", { length: 4 }).unique().notNull(),
    cogs: decimal("cogs", { precision: 12, scale: 0 }).default("0").notNull(),
    // NULL = no list price (Repair, ADR-0018): the number is agreed per Item,
    // never read off this row. 0 stays "deliberately free" (a Rework line,
    // ADR-0013) — the two must never share an encoding.
    price: decimal("price", { precision: 12, scale: 0 }),
    description: text("description"),
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    is_active: boolean("is_active").default(false).notNull(),
    is_priority: boolean("is_priority").default(false).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    created_at: timestamp("created_at").defaultNow().notNull(),
    updated_at: timestamp("updated_at")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("service_name_idx").on(table.name),
    index("service_code_idx").on(table.code),
    index("service_priority_idx").on(table.is_priority),
    check(
      "code_len_check",
      sql`LENGTH(TRIM(${table.code})) >= 1 AND LENGTH(TRIM(${table.code})) <= 4`
    ),
  ]
);

export const paymentGatewayEnum = pgEnum("payment_gateway", [
  "midtrans",
  "doku",
]);

export const paymentMethodsTable = pgTable(
  "payment_methods",
  {
    code: varchar("code", { length: 6 }).notNull().unique(),
    created_at: timestamp("created_at").defaultNow().notNull(),
    // The PaymentMethod a gateway-paid Order gets, so Day close shows that
    // money on its own line.
    gateway: paymentGatewayEnum("gateway"),
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    is_active: boolean("is_active").default(false).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
  },
  (table) => [
    uniqueIndex("payment_methods_gateway_uidx")
      .on(table.gateway)
      .where(sql`${table.gateway} IS NOT NULL`),
  ]
);

export const orderPaymentStatusEnum = pgEnum("order_payment_status", [
  "paid",
  "unpaid",
]);
export const orderStatusEnum = pgEnum("order_status_enum", [
  "created",
  "processing",
  "ready_for_pickup",
  "completed",
  "cancelled",
]);
export const discountSourceEnum = pgEnum("discount_source_enum", [
  "none",
  "manual",
  "campaign",
]);
export const campaignDiscountTypeEnum = pgEnum("campaign_discount_type_enum", [
  "fixed",
  "percentage",
  "buy_n_get_m_free",
]);
export const orderServiceStatusEnum = pgEnum("order_service_status_enum", [
  "queued",
  "processing",
  "waiting_qc",
  "qc_reject",
  "ready_for_pickup",
  "picked_up",
  "refunded",
  "cancelled",
]);
export const refundReasonEnum = pgEnum("refund_reason_enum", [
  "damaged",
  "cannot_process",
  "lost",
  "other",
  "customer_cancelled",
]);
export const cancelReasonEnum = pgEnum("cancel_reason_enum", [
  "customer_request",
  "cannot_process",
  "damaged_intake",
  "duplicate_order",
  "other",
]);
export const campaignRedemptionModeEnum = pgEnum("campaign_redemption_mode", [
  "listed",
  "code",
]);
export type CampaignRedemptionMode =
  (typeof campaignRedemptionModeEnum.enumValues)[number];
export const campaignsTable = pgTable(
  "campaigns",
  {
    code: varchar("code", { length: 32 }).notNull().unique(),
    created_at: timestamp("created_at").defaultNow().notNull(),
    created_by: integer("created_by")
      .references(() => usersTable.id)
      .notNull(),
    discount_type: campaignDiscountTypeEnum("discount_type").notNull(),
    discount_value: decimal("discount_value", { precision: 12, scale: 0 })
      .default("0")
      .notNull(),
    buy_quantity: integer("buy_quantity"),
    free_quantity: integer("free_quantity"),
    ends_at: timestamp("ends_at"),
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    is_active: boolean("is_active").default(true).notNull(),
    max_discount: decimal("max_discount", { precision: 12, scale: 0 }),
    min_order_total: decimal("min_order_total", { precision: 12, scale: 0 })
      .default("0")
      .notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    redeemed_count: integer("redeemed_count").default(0).notNull(),
    redemption_mode: campaignRedemptionModeEnum("redemption_mode")
      .default("listed")
      .notNull(),
    starts_at: timestamp("starts_at"),
    updated_at: timestamp("updated_at")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
    updated_by: integer("updated_by")
      .references(() => usersTable.id)
      .notNull(),
    usage_limit: integer("usage_limit"),
  },
  (table) => [
    index("campaign_code_idx").on(table.code),
    index("campaign_name_idx").on(table.name),
    index("campaign_active_idx").on(table.is_active),
    check(
      "campaign_discount_value_non_negative_check",
      sql`${table.discount_value} >= 0`
    ),
    check(
      "campaign_min_order_total_non_negative_check",
      sql`${table.min_order_total} >= 0`
    ),
    check(
      "campaign_max_discount_non_negative_check",
      sql`${table.max_discount} >= 0`
    ),
    check(
      "campaign_period_valid_check",
      sql`${table.ends_at} IS NULL OR ${table.starts_at} IS NULL OR ${table.ends_at} >= ${table.starts_at}`
    ),
    check(
      "campaign_percentage_discount_limit_check",
      sql`${table.discount_type} != 'percentage' OR (${table.discount_value} >= 0 AND ${table.discount_value} <= 100)`
    ),
    check(
      "campaign_bogo_valid_check",
      sql`${table.discount_type} != 'buy_n_get_m_free'
          OR (
            ${table.buy_quantity} IS NOT NULL
            AND ${table.free_quantity} IS NOT NULL
            AND ${table.buy_quantity} >= 1
            AND ${table.free_quantity} >= 1
          )`
    ),
    check(
      "campaign_redeemed_count_non_negative_check",
      sql`${table.redeemed_count} >= 0`
    ),
    check(
      "campaign_usage_limit_non_negative_check",
      sql`${table.usage_limit} IS NULL OR ${table.usage_limit} >= 1`
    ),
    check(
      "campaign_mode_exclusivity_check",
      sql`${table.redemption_mode} = 'listed' OR ${table.usage_limit} IS NULL`
    ),
  ]
);

export const campaignStoresTable = pgTable(
  "campaign_stores",
  {
    campaign_id: integer("campaign_id")
      .references(() => campaignsTable.id, { onDelete: "cascade" })
      .notNull(),
    created_at: timestamp("created_at").defaultNow().notNull(),
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    store_id: integer("store_id")
      .references(() => storesTable.id, { onDelete: "cascade" })
      .notNull(),
  },
  (table) => [
    index("campaign_stores_campaign_idx").on(table.campaign_id),
    index("campaign_stores_store_idx").on(table.store_id),
    uniqueIndex("campaign_stores_campaign_store_uidx").on(
      table.campaign_id,
      table.store_id
    ),
  ]
);

export const campaignEligibleServicesTable = pgTable(
  "campaign_eligible_services",
  {
    campaign_id: integer("campaign_id")
      .references(() => campaignsTable.id, { onDelete: "cascade" })
      .notNull(),
    created_at: timestamp("created_at").defaultNow().notNull(),
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    service_id: integer("service_id")
      .references(() => servicesTable.id, { onDelete: "cascade" })
      .notNull(),
  },
  (table) => [
    index("campaign_eligible_services_campaign_idx").on(table.campaign_id),
    index("campaign_eligible_services_service_idx").on(table.service_id),
    uniqueIndex("campaign_eligible_services_campaign_service_uidx").on(
      table.campaign_id,
      table.service_id
    ),
  ]
);

// code here is a Voucher code, random and good for whoever holds it. Not
// campaigns.code, which is the admin's label such as "SUMMER24".
export const campaignCodesTable = pgTable(
  "campaign_codes",
  {
    campaign_id: integer("campaign_id")
      .references(() => campaignsTable.id, { onDelete: "cascade" })
      .notNull(),
    code: varchar("code", { length: 32 }).notNull(),
    created_at: timestamp("created_at").defaultNow().notNull(),
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    redeemed_at: timestamp("redeemed_at", { withTimezone: true }),
    redeemed_order_id: integer("redeemed_order_id").references(
      () => ordersTable.id,
      { onDelete: "set null" }
    ),
  },
  (table) => [
    index("campaign_codes_campaign_idx").on(table.campaign_id),
    index("campaign_codes_redeemed_at_idx").on(table.redeemed_at),
    uniqueIndex("campaign_codes_code_uidx").on(table.code),
  ]
);

export const userStoresTable = pgTable(
  "user_stores",
  {
    created_at: timestamp("created_at").defaultNow().notNull(),
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    store_id: integer("store_id")
      .references(() => storesTable.id, { onDelete: "cascade" })
      .notNull(),
    user_id: integer("user_id")
      .references(() => usersTable.id, { onDelete: "cascade" })
      .notNull(),
  },
  (table) => [
    index("user_stores_user_idx").on(table.user_id),
    index("user_stores_store_idx").on(table.store_id),
    uniqueIndex("user_stores_user_store_uidx").on(
      table.user_id,
      table.store_id
    ),
  ]
);

export const shiftsTable = pgTable(
  "shifts",
  {
    // An Auto-closed Shift, closed for the worker with a guessed ten hours.
    auto_closed: boolean("auto_closed").default(false).notNull(),
    clock_in_at: timestamp("clock_in_at").defaultNow().notNull(),
    clock_out_at: timestamp("clock_out_at"),
    created_at: timestamp("created_at").defaultNow().notNull(),
    // Overtime is paid from these times, so a hand-corrected Shift says who did it.
    edited_by: integer("edited_by").references(() => usersTable.id, {
      onDelete: "set null",
    }),
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    store_id: integer("store_id")
      .references(() => storesTable.id, { onDelete: "restrict" })
      .notNull(),
    updated_at: timestamp("updated_at")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
    user_id: integer("user_id")
      .references(() => usersTable.id, { onDelete: "cascade" })
      .notNull(),
  },
  (table) => [
    index("shifts_user_clock_in_idx").on(table.user_id, table.clock_in_at),
    index("shifts_store_clock_in_idx").on(table.store_id, table.clock_in_at),
    uniqueIndex("shifts_user_open_uidx")
      .on(table.user_id)
      .where(sql`${table.clock_out_at} IS NULL`),
    check(
      "shifts_clock_out_after_clock_in_check",
      sql`${table.clock_out_at} IS NULL OR ${table.clock_out_at} >= ${table.clock_in_at}`
    ),
  ]
);

export const ordersTable = pgTable(
  "orders",
  {
    cancelled_at: timestamp("cancelled_at"),
    code: varchar("code", { length: 32 }).notNull().unique(),

    completed_at: timestamp("completed_at"),

    created_at: timestamp("created_at").notNull().defaultNow(),

    // courier who collected items at intake; null = walk-in
    collected_by: integer("collected_by").references(() => usersTable.id),
    // cashier
    created_by: integer("created_by")
      .references(() => usersTable.id)
      .notNull(),
    customer_id: integer("customer_id")
      .references(() => customersTable.id)
      .notNull(),
    dropoff_photo_path: varchar("dropoff_photo_path", { length: 512 }),
    dropoff_photo_uploaded_at: timestamp("dropoff_photo_uploaded_at"),
    dropoff_photo_uploaded_by: integer("dropoff_photo_uploaded_by").references(
      () => usersTable.id
    ),
    discount_source: discountSourceEnum("discount_source")
      .default("none")
      .notNull(),
    discount: decimal("discount", { precision: 12, scale: 0 })
      .default("0")
      .notNull(),
    // Kept out of `total` so Gross sales, Campaigns and Refunds never see it
    // (ADR-0029).
    delivery_fee: decimal("delivery_fee", { precision: 12, scale: 0 })
      .default("0")
      .notNull(),
    id: integer().primaryKey().generatedAlwaysAsIdentity(),

    notes: text("notes"),

    payment_method_id: integer("payment_method_id").references(
      () => paymentMethodsTable.id
    ),
    payment_status: orderPaymentStatusEnum("payment_status")
      .default("unpaid")
      .notNull(),
    paid_amount: decimal("paid_amount", { precision: 12, scale: 0 })
      .default("0")
      .notNull(),
    paid_at: timestamp("paid_at"),
    // who marked this order paid; immutable, set once on the paid transition
    paid_by: integer("paid_by").references(() => usersTable.id),

    // Written in Postgres' own normalised form: drizzle compares defaults as raw
    // text, so the shorter equivalent makes every push report a fake change.
    pickup_code: varchar("pickup_code", { length: 6 })
      .notNull()
      .default(
        sql`lpad((floor((random() * (1000000)::double precision)))::text, 6, '0'::text)`
      ),

    // When the Customer could first collect, so the overdue shelf never counts
    // from drop-off. Null unless the Order is ready now: reopened work clears it
    // and the clock restarts when the Customer is next told to come.
    ready_at: timestamp("ready_at"),

    refunded_amount: decimal("refunded_amount", { precision: 12, scale: 0 })
      .default("0")
      .notNull(),
    // One per cart at the counter: a Create Order tapped again after a lost
    // reply finds the Order already saved instead of charging twice.
    request_id: uuid("request_id"),
    status: orderStatusEnum("status").default("created").notNull(),

    store_id: integer("store_id")
      .references(() => storesTable.id)
      .notNull(),

    // snapshot
    total: decimal("total", { precision: 12, scale: 0 }).default("0").notNull(),
    updated_at: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    updated_by: integer("updated_by")
      .references(() => usersTable.id)
      .notNull(),
  },
  (table) => [
    index("order_store_idx").on(table.store_id),
    index("order_store_created_at_idx").on(table.store_id, table.created_at),
    index("order_customer_idx").on(table.customer_id),
    index("order_payment_status_idx").on(table.payment_status),
    index("order_status_idx").on(table.status),
    index("order_created_at_idx").on(table.created_at),
    index("order_paid_at_idx").on(table.paid_at),
    uniqueIndex("order_code_idx").on(table.code),
    uniqueIndex("order_request_id_idx").on(table.request_id),
    check("total_non_negative_check", sql`${table.total} >= 0`),
    check("paid_amount_non_negative_check", sql`${table.paid_amount} >= 0`),
    check(
      "refunded_amount_non_negative_check",
      sql`${table.refunded_amount} >= 0`
    ),
    check("discount_non_negative_check", sql`${table.discount} >= 0`),
    check("discount_valid_check", sql`(${table.total}) >= ${table.discount}`),
    check("delivery_fee_non_negative_check", sql`${table.delivery_fee} >= 0`),
    check(
      "paid_amount_valid_check",
      sql`${table.paid_amount} <= ${table.total} + ${table.delivery_fee}`
    ),
    check(
      "refunded_amount_valid_check",
      sql`${table.refunded_amount} <= ${table.paid_amount}`
    ),
  ]
);

// needs_review: the gateway took the money but the Order could not be marked
// paid with it (already paid in cash, amount changed), so a person sorts it out.
export const paymentChargeStatusEnum = pgEnum("payment_charge_status", [
  "pending",
  "paid",
  "expired",
  "cancelled",
  "failed",
  "needs_review",
]);

// One Gateway charge per try; each new QRIS is a new row.
export const paymentChargesTable = pgTable(
  "payment_charges",
  {
    amount: decimal("amount", { precision: 12, scale: 0 }).notNull(),
    created_at: timestamp("created_at").defaultNow().notNull(),
    // null = the Customer started it from the Track page.
    created_by: integer("created_by").references(() => usersTable.id),
    // The promo a cashier keyed for a counter QRIS; claimed only once paid.
    discount_request: jsonb("discount_request").$type<{
      campaign_ids: number[];
      discount: number;
      voucher_codes: string[];
    }>(),
    // When the daily job asked the gateway about this QR after it ended.
    end_checked_at: timestamp("end_checked_at"),
    expires_at: timestamp("expires_at").notNull(),
    gateway: paymentGatewayEnum("gateway").notNull(),
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    last_payload: jsonb("last_payload"),
    order_id: integer("order_id")
      .references(() => ordersTable.id)
      .notNull(),
    paid_at: timestamp("paid_at"),
    provider_ref: varchar("provider_ref", { length: 255 }),
    // DOKU's QRIS text, drawn by the phone: an image would be resent on every
    // poll of the Track page.
    qr_content: text("qr_content"),
    qr_image_url: text("qr_image_url"),
    redirect_url: text("redirect_url"),
    reference: varchar("reference", { length: 50 }).notNull().unique(),
    review_reason: text("review_reason"),
    status: paymentChargeStatusEnum("status").default("pending").notNull(),
    updated_at: timestamp("updated_at")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("payment_charges_order_status_idx").on(table.order_id, table.status),
  ]
);

export const orderCountersTable = pgTable(
  "order_counters",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    store_code: varchar("store_code", { length: 10 }).notNull(),
    // e.g. 05102025
    date_str: varchar("date_str", { length: 8 }).notNull(),
    last_number: integer("last_number").notNull().default(0),
  },
  (table) => [
    uniqueIndex("order_counter_store_date_uidx").on(
      table.store_code,
      table.date_str
    ),
  ]
);

export const orderCampaignsTable = pgTable(
  "order_campaigns",
  {
    applied_amount: decimal("applied_amount", { precision: 12, scale: 0 })
      .default("0")
      .notNull(),
    buy_quantity: integer("buy_quantity"),
    campaign_id: integer("campaign_id")
      .references(() => campaignsTable.id, { onDelete: "restrict" })
      .notNull(),
    code_id: integer("code_id").references(() => campaignCodesTable.id, {
      onDelete: "set null",
    }),
    created_at: timestamp("created_at").defaultNow().notNull(),
    discount_type: campaignDiscountTypeEnum("discount_type").notNull(),
    discount_value: decimal("discount_value", { precision: 12, scale: 0 })
      .default("0")
      .notNull(),
    free_quantity: integer("free_quantity"),
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    max_discount: decimal("max_discount", { precision: 12, scale: 0 }),
    order_id: integer("order_id")
      .references(() => ordersTable.id, { onDelete: "cascade" })
      .notNull(),
  },
  (table) => [
    index("order_campaigns_order_idx").on(table.order_id),
    index("order_campaigns_campaign_idx").on(table.campaign_id),
    index("order_campaigns_code_idx").on(table.code_id),
    uniqueIndex("order_campaigns_order_campaign_uidx").on(
      table.order_id,
      table.campaign_id
    ),
    check(
      "order_campaigns_applied_amount_non_negative_check",
      sql`${table.applied_amount} >= 0`
    ),
  ]
);

// The tag and the brand/color/size staff read at the counter belong to the
// Item. Its status comes from its OrderServices and is never stored (ADR-0017).
export const itemsTable = pgTable(
  "items",
  {
    brand: varchar("brand", { length: 255 }),
    color: varchar("color", { length: 255 }),
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    // One tag per Item, so three Services on one shoe share one code (ADR-0017).
    item_code: varchar("item_code", { length: 64 }).notNull(),
    model: varchar("model", { length: 255 }),
    order_id: integer("order_id")
      .references(() => ordersTable.id, { onDelete: "cascade" })
      .notNull(),
    size: varchar("size", { length: 64 }),
  },
  (table) => [
    index("items_order_idx").on(table.order_id),
    uniqueIndex("items_item_code_uidx").on(table.item_code),
    // Target of orders_services' (order_id, item_id) key, which stops a line's
    // own order_id naming a different Order than its Item (ADR-0017).
    uniqueIndex("items_order_id_id_uidx").on(table.order_id, table.id),
  ]
);

export const ordersServicesTable = pgTable(
  "orders_services",
  {
    discount: decimal("discount", { precision: 12, scale: 0 })
      .default("0")
      .notNull(),

    cancel_reason: cancelReasonEnum("cancel_reason"),
    cancel_note: text("cancel_note"),
    // Set only on a Rework line, pointing at the Complaint that spawned it; the
    // complained line itself stays null (ADR-0013).
    complaint_id: integer("complaint_id").references(
      (): AnyPgColumn => complaintsTable.id,
      { onDelete: "set null" }
    ),
    handler_id: integer("handler_id").references(() => usersTable.id),
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    is_priority: boolean("is_priority").default(false).notNull(),
    // The tag and descriptors live on the Item, not here (ADR-0017).
    item_id: integer("item_id")
      .references(() => itemsTable.id, { onDelete: "cascade" })
      .notNull(),
    notes: text("notes"),
    // Kept beside item_id so the Order status rollup reads lines directly (ADR-0017).
    order_id: integer("order_id")
      .references(() => ordersTable.id, { onDelete: "cascade" })
      .notNull(),

    pickup_event_id: integer("pickup_event_id").references(
      () => orderPickupEventsTable.id,
      { onDelete: "set null" }
    ),

    // Copied from the catalog at drop-off. On a Repair, NULL means not inspected
    // yet (ADR-0018), never 0, which is free on purpose (a Rework line, ADR-0013).
    // An Order with a live NULL-priced line cannot be marked paid.
    price: decimal("price", { precision: 12, scale: 0 }),
    cogs_snapshot: decimal("cogs_snapshot", { precision: 12, scale: 0 })
      .default("0")
      .notNull(),

    service_id: integer("service_id").references(() => servicesTable.id, {
      onDelete: "cascade",
    }),

    status: orderServiceStatusEnum("status").default("queued").notNull(),

    subtotal: decimal("subtotal", {
      precision: 12,
      scale: 0,
    }).generatedAlwaysAs(
      (): SQL =>
        sql`${ordersServicesTable.price} - ${ordersServicesTable.discount}`
    ),
  },
  (table) => [
    index("order_services_order_idx").on(table.order_id),
    index("order_services_service_idx").on(table.service_id),
    index("order_services_order_service_idx").on(
      table.order_id,
      table.service_id
    ),
    index("order_services_handler_status_idx").on(
      table.handler_id,
      table.status
    ),
    index("order_services_priority_idx").on(table.is_priority),
    index("order_services_item_idx").on(table.item_id),
    index("order_services_pickup_event_idx").on(table.pickup_event_id),
    index("order_services_complaint_idx").on(table.complaint_id),
    // Without this, a line's copied order_id could name a different Order than its Item.
    foreignKey({
      columns: [table.order_id, table.item_id],
      foreignColumns: [itemsTable.order_id, itemsTable.id],
      name: "order_services_order_item_fk",
    }).onDelete("cascade"),
    check(
      "price_non_negative_check",
      sql`${table.price} IS NULL OR ${table.price} >= 0`
    ),
    check("discount_valid_check", sql`${table.price} >= ${table.discount}`),
    check(
      "order_services_pickup_event_terminal_check",
      sql`${table.pickup_event_id} IS NULL OR ${table.status} IN ('picked_up', 'refunded')`
    ),
    // ADR-0005: reverse direction — a picked_up row must point at a real pickup
    // event, so the picked_up transition can only come from the pickup dialog.
    check(
      "order_services_picked_up_requires_event_check",
      sql`${table.status} != 'picked_up' OR ${table.pickup_event_id} IS NOT NULL`
    ),
  ]
);

// ADR-0013: the complained line is order_service_id and is never changed; its
// Rework lines point back here via orders_services.complaint_id.
export const complaintsTable = pgTable(
  "complaints",
  {
    created_at: timestamp("created_at").defaultNow().notNull(),
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    opened_by: integer("opened_by")
      .references(() => usersTable.id)
      .notNull(),
    order_service_id: integer("order_service_id")
      .references((): AnyPgColumn => ordersServicesTable.id, {
        onDelete: "cascade",
      })
      .notNull(),
    reason: text("reason").notNull(),
  },
  (table) => [
    index("complaints_opened_by_idx").on(table.opened_by),
    // One Complaint per original line, lifetime (ADR-0013 amendment). The
    // outcome is derived from the lines, not stored — so there is no status.
    uniqueIndex("complaints_order_service_uidx").on(table.order_service_id),
  ]
);

export const orderPickupEventsTable = pgTable(
  "order_pickup_events",
  {
    created_at: timestamp("created_at").defaultNow().notNull(),
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    image_path: varchar("image_path", { length: 512 }).notNull(),
    order_id: integer("order_id")
      .references(() => ordersTable.id, { onDelete: "cascade" })
      .notNull(),
    picked_up_at: timestamp("picked_up_at").defaultNow().notNull(),
    picked_up_by: integer("picked_up_by")
      .references(() => usersTable.id)
      .notNull(),
  },
  (table) => [
    index("order_pickup_events_order_idx").on(table.order_id),
    index("order_pickup_events_picked_up_by_idx").on(table.picked_up_by),
    index("order_pickup_events_picked_up_at_idx").on(table.picked_up_at),
  ]
);

export const orderPickupNoticesTable = pgTable(
  "order_pickup_notices",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    order_id: integer("order_id")
      .references(() => ordersTable.id, { onDelete: "cascade" })
      .notNull(),
    sent_at: timestamp("sent_at").defaultNow().notNull(),
    sent_by: integer("sent_by")
      .references(() => usersTable.id)
      .notNull(),
  },
  (table) => [index("order_pickup_notices_order_idx").on(table.order_id)]
);

// The Items a Pickup notice told the Customer about, so an express pair notified
// on day 1 doesn't hide the three pairs that became ready on day 4.
export const orderPickupNoticeItemsTable = pgTable(
  "order_pickup_notice_items",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    item_id: integer("item_id")
      .references(() => itemsTable.id, { onDelete: "cascade" })
      .notNull(),
    notice_id: integer("notice_id")
      .references(() => orderPickupNoticesTable.id, { onDelete: "cascade" })
      .notNull(),
  },
  (table) => [
    index("order_pickup_notice_items_item_idx").on(table.item_id),
    uniqueIndex("order_pickup_notice_items_notice_item_uidx").on(
      table.notice_id,
      table.item_id
    ),
  ]
);

// Item photos, which work cannot start without (ADR-0012, ADR-0019). On the Item,
// not the line: one shoe sold three Services is still one shoe in one condition.
export const itemImagesTable = pgTable(
  "item_images",
  {
    created_at: timestamp("created_at").defaultNow().notNull(),
    deleted_at: timestamp("deleted_at"),
    deleted_by: integer("deleted_by").references(() => usersTable.id),
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    image_path: varchar("image_path", { length: 512 }).notNull(),
    item_id: integer("item_id")
      .references(() => itemsTable.id, { onDelete: "cascade" })
      .notNull(),
    note: text("note"),
    uploaded_by: integer("uploaded_by").references(() => usersTable.id),
    updated_at: timestamp("updated_at")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("item_images_deleted_at_idx").on(table.deleted_at),
    index("item_images_item_idx").on(table.item_id),
  ]
);

export const orderServiceStatusLogsTable = pgTable(
  "order_service_status_logs",
  {
    changed_by: integer("changed_by")
      .references(() => usersTable.id)
      .notNull(),
    created_at: timestamp("created_at").defaultNow().notNull(),
    from_status: orderServiceStatusEnum("from_status"),
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    note: text("note"),
    order_service_id: integer("order_service_id")
      .references(() => ordersServicesTable.id, { onDelete: "cascade" })
      .notNull(),
    to_status: orderServiceStatusEnum("to_status").notNull(),
  },
  (table) => [
    index("order_service_status_logs_service_idx").on(table.order_service_id),
    index("order_service_status_logs_changed_by_idx").on(table.changed_by),
    index("order_service_status_logs_processing_idx")
      .on(table.to_status, table.from_status, table.created_at)
      .where(sql`${table.to_status} = 'processing'`),
    index("order_service_status_logs_qc_idx")
      .on(table.to_status, table.created_at)
      .where(sql`${table.to_status} IN ('waiting_qc', 'qc_reject')`),
  ]
);

export const orderServiceHandlerLogsTable = pgTable(
  "order_service_handler_logs",
  {
    changed_by: integer("changed_by")
      .references(() => usersTable.id)
      .notNull(),
    created_at: timestamp("created_at").defaultNow().notNull(),
    from_handler_id: integer("from_handler_id").references(() => usersTable.id),
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    note: text("note"),
    order_service_id: integer("order_service_id")
      .references(() => ordersServicesTable.id, { onDelete: "cascade" })
      .notNull(),
    to_handler_id: integer("to_handler_id").references(() => usersTable.id),
  },
  (table) => [
    index("order_service_handler_logs_service_idx").on(table.order_service_id),
    index("order_service_handler_logs_changed_by_idx").on(table.changed_by),
  ]
);

// ADR-0018: any staff may set a price, so the check on it is this trail of who
// put which number on which Item, not an approval step.
export const orderServicePriceLogsTable = pgTable(
  "order_service_price_logs",
  {
    changed_by: integer("changed_by")
      .references(() => usersTable.id)
      .notNull(),
    created_at: timestamp("created_at").defaultNow().notNull(),
    // NULL = the line was blank until this row priced it for the first time.
    from_price: decimal("from_price", { precision: 12, scale: 0 }),
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    order_service_id: integer("order_service_id")
      .references(() => ordersServicesTable.id, { onDelete: "cascade" })
      .notNull(),
    to_price: decimal("to_price", { precision: 12, scale: 0 }).notNull(),
  },
  (table) => [
    index("order_service_price_logs_service_idx").on(table.order_service_id),
    index("order_service_price_logs_changed_by_idx").on(table.changed_by),
  ]
);

export const orderRefundsTable = pgTable(
  "order_refunds",
  {
    created_at: timestamp("created_at").defaultNow().notNull(),
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    order_id: integer("order_id")
      .references(() => ordersTable.id, { onDelete: "cascade" })
      .notNull(),
    refunded_by: integer("refunded_by")
      .references(() => usersTable.id)
      .notNull(),
    total_amount: decimal("total_amount", { precision: 12, scale: 0 })
      .default("0")
      .notNull(),
  },
  (table) => [
    index("order_refunds_order_idx").on(table.order_id),
    index("order_refunds_refunded_by_idx").on(table.refunded_by),
    index("order_refunds_created_at_idx").on(table.created_at),
    check(
      "order_refunds_total_amount_non_negative_check",
      sql`${table.total_amount} >= 0`
    ),
  ]
);

export const orderRefundItemsTable = pgTable(
  "order_refund_items",
  {
    amount: decimal("amount", { precision: 12, scale: 0 })
      .default("0")
      .notNull(),
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    note: text("note"),
    order_product_id: integer("order_product_id").references(
      () => ordersProductsTable.id
    ),
    order_refund_id: integer("order_refund_id")
      .references(() => orderRefundsTable.id, { onDelete: "cascade" })
      .notNull(),
    order_service_id: integer("order_service_id").references(
      () => ordersServicesTable.id
    ),
    reason: refundReasonEnum("reason").notNull(),
  },
  (table) => [
    index("order_refund_items_refund_idx").on(table.order_refund_id),
    index("order_refund_items_service_idx").on(table.order_service_id),
    // whole-line product refunds: each product line refunds at most once (ADR-0007)
    uniqueIndex("order_refund_items_product_uidx")
      .on(table.order_product_id)
      .where(sql`${table.order_product_id} IS NOT NULL`),
    check(
      "order_refund_items_amount_non_negative_check",
      sql`${table.amount} >= 0`
    ),
    check(
      "order_refund_items_line_xor_check",
      sql`(${table.order_service_id} IS NULL) != (${table.order_product_id} IS NULL)`
    ),
    check(
      "order_refund_items_other_reason_requires_note_check",
      sql`${table.reason} != 'other' OR (${table.note} IS NOT NULL AND LENGTH(TRIM(${table.note})) > 0)`
    ),
  ]
);

export const ordersProductsTable = pgTable(
  "orders_products",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    discount: decimal("discount", { precision: 12, scale: 0 })
      .default("0")
      .notNull(),
    order_id: integer("order_id").references(() => ordersTable.id, {
      onDelete: "cascade",
    }),

    // snapshot
    price: decimal("price", { precision: 12, scale: 0 }).default("0"),
    cogs_snapshot: decimal("cogs_snapshot", { precision: 12, scale: 0 })
      .default("0")
      .notNull(),
    product_id: integer("product_id").references(() => productsTable.id, {
      onDelete: "cascade",
    }),

    qty: smallint("qty").notNull().default(1),

    // whole-line refund marker (ADR-0007); money lives in order_refund_items
    refunded_at: timestamp("refunded_at"),

    // whole-line cancel marker (unpaid off-ramp, ADR-0008); reason inline
    cancelled_at: timestamp("cancelled_at"),
    cancel_reason: cancelReasonEnum("cancel_reason"),
    cancel_note: text("cancel_note"),

    subtotal: decimal("subtotal", {
      precision: 12,
      scale: 0,
    }).generatedAlwaysAs(
      (): SQL =>
        sql`(${ordersProductsTable.price} * ${ordersProductsTable.qty}) - ${ordersProductsTable.discount}`
    ),
  },
  (table) => [
    index("order_products_order_idx").on(table.order_id),
    index("order_products_product_idx").on(table.product_id),
    index("order_products_order_product_idx").on(
      table.order_id,
      table.product_id
    ),
    check("price_non_negative_check", sql`${table.price} >= 0`),
    check("qty_positive_check", sql`${table.qty} > 0`),
    check(
      "discount_valid_check",
      sql`(${table.price} * ${table.qty}) >= ${table.discount}`
    ),
    // disjoint off-ramps (ADR-0008): a line is cancelled XOR refunded, never both
    check(
      "order_products_cancel_refund_xor_check",
      sql`${table.cancelled_at} IS NULL OR ${table.refunded_at} IS NULL`
    ),
    check(
      "order_products_cancel_reason_required_check",
      sql`${table.cancelled_at} IS NULL OR ${table.cancel_reason} IS NOT NULL`
    ),
    check(
      "order_products_cancel_other_reason_requires_note_check",
      sql`${table.cancel_reason} != 'other' OR (${table.cancel_note} IS NOT NULL AND LENGTH(TRIM(${table.cancel_note})) > 0)`
    ),
  ]
);
