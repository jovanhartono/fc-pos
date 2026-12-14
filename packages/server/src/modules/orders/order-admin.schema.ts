import { z } from "zod";

import {
  cancelReasonEnum,
  orderServiceStatusEnum,
  refundReasonEnum,
} from "@/db/schema";
import { MAX_PAGE_SIZE } from "@/modules/orders/order.schema";
import {
  campaignIdsSchema,
  currencySchema,
  dateStringSchema,
  photoContentTypeSchema,
  voucherCodesSchema,
} from "@/schema/common";
import { QUEUE_CATEGORY_MODES } from "@/schema/queue";
import { normalizePagination } from "@/utils/pagination";
import { zodValidator } from "@/utils/zod-validator-wrapper";

export const orderServiceParamSchema = zodValidator(
  "param",
  z.object({
    id: z.coerce.number().int().positive(),
    serviceId: z.coerce.number().int().positive(),
  })
);

export const orderItemParamSchema = zodValidator(
  "param",
  z.object({
    id: z.coerce.number().int().positive(),
    itemId: z.coerce.number().int().positive(),
  })
);

export const orderItemPhotoParamSchema = zodValidator(
  "param",
  z.object({
    id: z.coerce.number().int().positive(),
    itemId: z.coerce.number().int().positive(),
    photoId: z.coerce.number().int().positive(),
  })
);

export const POSTItemPhotoPresignSchema = z.object({
  content_type: photoContentTypeSchema,
});

export const POSTOrderDropoffPhotoPresignSchema = z.object({
  content_type: photoContentTypeSchema,
});

export const POSTOrderPickupEventPresignSchema = z.object({
  content_type: photoContentTypeSchema,
});

// The photo viewer already knows which kind of photo and which row, so the server
// never has to guess from a link.
export const POSTPhotoDownloadUrlSchema = z.object({
  kind: z.enum(["item", "dropoff", "pickup"]),
  id: z.number().int().positive(),
});

export const POSTItemPhotoSchema = z.object({
  image_path: z.string().trim().min(1).max(512),
  note: z.string().trim().max(1000).optional(),
});

export const PUTOrderDropoffPhotoSchema = z.object({
  image_path: z.string().trim().min(1).max(512),
});

export const POSTOrderPickupEventSchema = z.object({
  image_path: z.string().trim().min(1).max(512),
  pickup_code: z.string().regex(/^\d{6}$/u, "Pickup code must be 6 digits"),
  // Items, not lines (ADR-0017): the counter hands back a whole shoe, never half
  // of one.
  item_ids: z.array(z.coerce.number().int().positive()).min(1),
});

export const POSTOrderPickupNoticeSchema = z.object({
  // The Items the WhatsApp message named, so the record matches what the
  // Customer read.
  item_ids: z.array(z.coerce.number().int().positive()).min(1).optional(),
});

export const PATCHOrderServiceStatusSchema = z
  .object({
    cancel_note: z.string().trim().max(1000).optional(),
    cancel_reason: z.enum(cancelReasonEnum.enumValues).optional(),
    note: z.string().trim().optional(),
    status: z.enum(orderServiceStatusEnum.enumValues),
  })
  .superRefine((value, ctx) => {
    // The Quality report lists every QC reject with its reason, so the owner
    // can see what keeps going wrong; a blank one tells them nothing.
    if (value.status === "qc_reject" && !value.note) {
      ctx.addIssue({
        code: "custom",
        message: "Write reject reason",
        path: ["note"],
      });
      return;
    }
    if (value.status !== "cancelled") {
      return;
    }
    if (!value.cancel_reason) {
      ctx.addIssue({
        code: "custom",
        message: "Cancel reason is required when cancelling a service",
        path: ["cancel_reason"],
      });
      return;
    }
    if (value.cancel_reason === "other" && !value.cancel_note?.trim()) {
      ctx.addIssue({
        code: "custom",
        message: "Add a note when the reason is Other",
        path: ["cancel_note"],
      });
    }
  });

export const PATCHOrderServiceHandlerSchema = z.object({
  handler_id: z.coerce.number().int().positive().nullable(),
  note: z.string().trim().optional(),
});

// ADR-0018: promos are still accepted at payment for an Order that had an
// Unpriced line at drop-off. One already settled refuses a second claim.
export const PATCHOrderPaymentSchema = z.object({
  payment_method_id: z.coerce.number().int().positive(),
  campaign_ids: campaignIdsSchema,
  voucher_codes: voucherCodesSchema,
  discount: currencySchema("Discount").default(0),
});

// ADR-0018: an Unpriced line's price once agreed with the Customer, or a typo
// fixed while the Order is unpaid.
export const PATCHOrderServicePriceSchema = z.object({
  price: currencySchema("Price"),
});

export const PATCHOrderCourierSchema = z.object({
  collected_by: z.coerce.number().int().positive().nullable(),
});

export const PATCHOrderDeliveryFeeSchema = z.object({
  delivery_fee: currencySchema("Delivery fee"),
});

export const POSTOrderCancelSchema = z.object({
  items: z
    .array(
      z
        .object({
          note: z.string().trim().max(1000).optional(),
          // Plain z.number, not z.coerce: coerce would turn the web's typed input
          // into `unknown` and silently drop its compile-time check.
          order_product_id: z.number().int().positive().nullish(),
          order_service_id: z.number().int().positive().nullish(),
          reason: z.enum(cancelReasonEnum.enumValues),
        })
        .superRefine((value, ctx) => {
          const hasService = value.order_service_id != null;
          const hasProduct = value.order_product_id != null;
          if (hasService === hasProduct) {
            ctx.addIssue({
              code: "custom",
              message:
                "Provide exactly one of order_service_id or order_product_id",
              path: ["order_service_id"],
            });
          }
          if (value.reason === "other" && !value.note?.trim()) {
            ctx.addIssue({
              code: "custom",
              message: "Add a note when the reason is Other",
              path: ["note"],
            });
          }
        })
    )
    .min(1),
});

export const POSTOrderRefundSchema = z.object({
  items: z
    .array(
      z
        .object({
          // ADR-0013 (2026-10-06): a Rework still in the workshop stops unless
          // the admin keeps it running as a free re-clean.
          keep_rework: z.boolean().optional(),
          note: z.string().trim().optional(),
          // Plain z.number for the same reason as the cancel schema above.
          order_product_id: z.number().int().positive().nullish(),
          order_service_id: z.number().int().positive().nullish(),
          reason: z.enum(refundReasonEnum.enumValues),
        })
        .superRefine((value, ctx) => {
          const hasService = value.order_service_id != null;
          const hasProduct = value.order_product_id != null;
          if (hasService === hasProduct) {
            ctx.addIssue({
              code: "custom",
              message:
                "Provide exactly one of order_service_id or order_product_id",
              path: ["order_service_id"],
            });
          }
          if (value.reason === "other" && !value.note?.trim()) {
            ctx.addIssue({
              code: "custom",
              message: "Add a note when the reason is Other",
              path: ["note"],
            });
          }
        })
    )
    .min(1),
});

export const GETOrderLookupQuerySchema = z.object({
  q: z.string().trim().min(1).max(64),
});

export const GETMyOrderServicesQuerySchema = z.object({
  store_id: z.coerce.number().int().positive().optional(),
  include_terminal: z.stringbool().optional().default(false),
});

// Without a mode the picked Category means "only", so a bare category_id
// never silently reads as its opposite.
const queueCategoryFilterSchema = {
  category_id: z.coerce.number().int().positive().optional(),
  category_mode: z.enum(QUEUE_CATEGORY_MODES).optional(),
};

export const GETOrderServiceQueueQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).optional(),
    offset: z.coerce.number().int().min(0).optional(),
    store_id: z.coerce.number().int().positive().optional(),
    search: z.string().trim().min(1).max(100).optional(),
    status: z.enum(orderServiceStatusEnum.enumValues).optional(),
    date_from: dateStringSchema("date_from").optional(),
    date_to: dateStringSchema("date_to").optional(),
    ...queueCategoryFilterSchema,
  })
  .refine(
    (query) =>
      !(query.date_from && query.date_to) || query.date_from <= query.date_to,
    {
      error: "date_from must be less than or equal to date_to",
      path: ["date_from"],
    }
  );

export const GETOrderServiceQueueCountsQuerySchema = z
  .object({
    store_id: z.coerce.number().int().positive().optional(),
    ...queueCategoryFilterSchema,
  })
  .optional();

export type GetMyOrderServicesQuery = z.infer<
  typeof GETMyOrderServicesQuerySchema
>;
export type GetOrderServiceQueueCountsQuery = z.infer<
  typeof GETOrderServiceQueueCountsQuerySchema
>;
export type GetOrderServiceQueueQuery = z.infer<
  typeof GETOrderServiceQueueQuerySchema
>;
export type PatchOrderServiceStatusInput = z.infer<
  typeof PATCHOrderServiceStatusSchema
>;
export type PostItemPhotoInput = z.infer<typeof POSTItemPhotoSchema>;
export type PostPhotoDownloadUrlInput = z.infer<
  typeof POSTPhotoDownloadUrlSchema
>;
export type PostItemPhotoPresignInput = z.infer<
  typeof POSTItemPhotoPresignSchema
>;
export type PostOrderDropoffPhotoPresignInput = z.infer<
  typeof POSTOrderDropoffPhotoPresignSchema
>;
export type PostOrderCancelInput = z.infer<typeof POSTOrderCancelSchema>;
export type PostOrderRefundInput = z.infer<typeof POSTOrderRefundSchema>;
export type PatchOrderServiceHandlerInput = z.infer<
  typeof PATCHOrderServiceHandlerSchema
>;
export type PatchOrderPaymentInput = z.infer<typeof PATCHOrderPaymentSchema>;
export type PatchOrderServicePriceInput = z.infer<
  typeof PATCHOrderServicePriceSchema
>;
export type PutOrderDropoffPhotoInput = z.infer<
  typeof PUTOrderDropoffPhotoSchema
>;
export type PostOrderPickupEventPresignInput = z.infer<
  typeof POSTOrderPickupEventPresignSchema
>;
export type PostOrderPickupEventInput = z.infer<
  typeof POSTOrderPickupEventSchema
>;

export const normalizeOrderServiceQueueQuery = (
  query?: GetOrderServiceQueueQuery
) => {
  const pagination = normalizePagination(query, {
    maxPageSize: MAX_PAGE_SIZE,
  });

  return {
    limit: pagination.limit,
    offset: pagination.offset,
    store_id: query?.store_id,
    search: query?.search,
    status: query?.status,
    date_from: query?.date_from,
    date_to: query?.date_to,
    category_id: query?.category_id,
    category_mode: query?.category_mode,
  };
};
