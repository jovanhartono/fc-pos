import { orderNetTotal } from "@fresclean/api/rules";
import { HugeiconsIcon } from "@hugeicons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import { toast } from "sonner";

import { TextSkeleton } from "@/components/text-skeleton";
import { Button } from "@/components/ui/button";
import { WhatsappIcon } from "@/components/whatsapp-icon";
import { createOrderPickupNotice, ordersQueries } from "@/features/orders/api";
import type { OrderReceipt, PickupNoticeDraft } from "@/features/orders/api";
import {
  buildPickupNoticeMessage,
  formatNoticeTime,
  noticeItemName,
  whatsappUrl,
} from "@/features/orders/lib/pickup-notice";
import { buildTrackingUrl } from "@/features/orders/lib/tracking-link";
import {
  isOnlinePaymentReady,
  paymentMethodsQueries,
} from "@/features/payment-methods/api";
import { onOrderMoved } from "@/lib/cache-events";
import { useDialog } from "@/stores/dialog-store";

interface NotifyCustomerTarget {
  customerName: string;
  isNotified: boolean;
}

interface NoticeItemsProps {
  orderId: number;
}

// The Items this message names, so staff see what "ready" covers before sending.
const NoticeItems = ({ orderId }: NoticeItemsProps) => {
  const draftQuery = useQuery(ordersQueries.pickupNoticeDraft(orderId));

  if (draftQuery.isError) {
    return (
      <p className="text-destructive">Could not load the Items. Try again.</p>
    );
  }
  if (!draftQuery.data) {
    return (
      <div className="grid gap-1 border-t py-2">
        <TextSkeleton className="w-40 text-body" />
      </div>
    );
  }
  const { items, last_notice: lastNotice } = draftQuery.data;
  return (
    <div className="grid gap-3">
      {lastNotice && (
        <p className="text-subhead text-muted-foreground">
          Notified {formatNoticeTime(lastNotice.sent_at)} by{" "}
          {lastNotice.sent_by_name}.
        </p>
      )}
      {items.length === 0 ? (
        <p className="text-muted-foreground">Nothing ready for pickup.</p>
      ) : (
        <ul className="divide-y border-t">
          {items.map((item) => (
            <li className="grid py-2" key={item.id}>
              <span className="text-body wrap-break-word">
                {noticeItemName(item) || "Item"}
              </span>
              <span className="text-subhead text-muted-foreground">
                {item.services.join(", ")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

interface NotifyCustomerFooterProps {
  label: string;
  onConfirm: (
    receipt: OrderReceipt,
    draft: PickupNoticeDraft,
    canPayOnline: boolean
  ) => void;
  orderId: number;
}

const NotifyCustomerFooter = ({
  label,
  onConfirm,
  orderId,
}: NotifyCustomerFooterProps) => {
  const closeDialog = useDialog((s) => s.closeDialog);
  // The Pickup code only comes with the receipt read (ADR-0016), and WhatsApp
  // has to open inside the tap, so the code is fetched while the dialog is up.
  const receiptQuery = useQuery(ordersQueries.receipt(orderId));
  const draftQuery = useQuery(ordersQueries.pickupNoticeDraft(orderId));
  // A failed read falls back to the bank-transfer text rather than blocking.
  const gatewayQuery = useQuery(paymentMethodsQueries.gateway());
  const isGatewayLoading = gatewayQuery.isPending;
  const confirmedRef = useRef(false);
  const hasItems = (draftQuery.data?.items.length ?? 0) > 0;

  return (
    <>
      <Button onClick={closeDialog} type="button" variant="outline">
        Cancel
      </Button>
      {receiptQuery.isError || draftQuery.isError ? (
        <Button
          loading={receiptQuery.isFetching || draftQuery.isFetching}
          onClick={() => {
            void receiptQuery.refetch();
            void draftQuery.refetch();
          }}
          type="button"
          variant="success"
        >
          Try Again
        </Button>
      ) : (
        <Button
          disabled={!receiptQuery.data || !hasItems || isGatewayLoading}
          icon={<HugeiconsIcon icon={WhatsappIcon} className="size-4" />}
          loading={
            receiptQuery.isPending || draftQuery.isPending || isGatewayLoading
          }
          onClick={() => {
            if (
              confirmedRef.current ||
              !receiptQuery.data ||
              !draftQuery.data
            ) {
              return;
            }
            confirmedRef.current = true;
            onConfirm(
              receiptQuery.data,
              draftQuery.data,
              isOnlinePaymentReady(gatewayQuery.data)
            );
          }}
          type="button"
          variant="success"
        >
          {label}
        </Button>
      )}
    </>
  );
};

interface SavedNotice {
  customerName: string;
  itemIds: number[];
}

export const useNotifyCustomer = (orderId: number) => {
  const queryClient = useQueryClient();
  const openDialog = useDialog((s) => s.openDialog);
  const closeDialog = useDialog((s) => s.closeDialog);

  const mutation = useMutation({
    mutationFn: ({ itemIds }: SavedNotice) =>
      createOrderPickupNotice(orderId, itemIds),
    onSuccess: async (_data, { customerName }) => {
      toast.success(`${customerName} notified`);
      await onOrderMoved(queryClient);
    },
    // WhatsApp already opened, so retrying only saves the record; tapping
    // Notify again would send the Customer a second message.
    onError: (_error, notice) => {
      toast.error("Sent on WhatsApp, but couldn't mark it notified.", {
        action: {
          label: "Save Again",
          onClick: () => mutation.mutate(notice),
        },
        duration: Number.POSITIVE_INFINITY,
      });
    },
  });

  const handleConfirm = (
    receipt: OrderReceipt,
    draft: PickupNoticeDraft,
    canPayOnline: boolean
  ) => {
    const message = buildPickupNoticeMessage({
      customerName: receipt.customer.name,
      items: draft.items,
      itemsInWorkshop: draft.items_in_workshop,
      orderCode: receipt.code,
      pickupCode: receipt.pickup_code,
      // What the Customer owes, matching the Total on their printed Receipt.
      total: orderNetTotal(receipt),
      isPaid: receipt.payment_status === "paid",
      trackingUrl: buildTrackingUrl(
        receipt.code,
        receipt.customer.phone_number
      ),
      canPayOnline,
    });
    // iOS only lets a tap open a new tab before anything is awaited.
    window.open(whatsappUrl(receipt.customer.phone_number, message), "_blank");
    closeDialog();
    mutation.mutate({
      customerName: receipt.customer.name,
      itemIds: draft.items.map((item) => item.id),
    });
  };

  return ({ customerName, isNotified }: NotifyCustomerTarget) => {
    const label = isNotified ? "Notify Again" : "Notify";
    openDialog({
      title: isNotified
        ? `Notify ${customerName} again?`
        : `Notify ${customerName}?`,
      content: () => <NoticeItems orderId={orderId} />,
      footer: () => (
        <NotifyCustomerFooter
          label={label}
          onConfirm={handleConfirm}
          orderId={orderId}
        />
      ),
    });
  };
};
