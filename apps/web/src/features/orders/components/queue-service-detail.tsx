import { isInWorkshop } from "@fresclean/api/rules";
import {
  AlertCircleIcon,
  ArrowRight01Icon,
  CheckmarkCircle02Icon,
  ReloadIcon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { CopyValue } from "@/components/copy-value";
import { EmptyState } from "@/components/empty-state";
import { SectionTitle } from "@/components/section";
import { TextSkeleton } from "@/components/text-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { WhatsappIcon } from "@/components/whatsapp-icon";
import { CustomerLink } from "@/features/customers/components/customer-link";
import { ordersQueries } from "@/features/orders/api";
import type {
  OrderServiceDetail,
  UpdateOrderServiceStatusPayload,
} from "@/features/orders/api";
import { HoldToConfirmButton } from "@/features/orders/components/hold-to-confirm-button";
import { ItemPhotoStrip } from "@/features/orders/components/item-photo-strip";
import { TILE_CLASS } from "@/features/orders/components/order-detail-parts";
import { ReworkOriginCallout } from "@/features/orders/components/rework-origin-callout";
import { StatusTimeline } from "@/features/orders/components/status-timeline";
import { useNotifyCustomer } from "@/features/orders/hooks/use-notify-customer";
import { useUpdateServiceStatusMutation } from "@/features/orders/hooks/use-order-mutations";
import { formatOrderDateTime } from "@/features/orders/lib/format";
import { getFirstPickupAt } from "@/features/orders/lib/line-timeline";
import { orderServiceActions } from "@/features/orders/lib/order-service-actions";
import { formatNoticeTime } from "@/features/orders/lib/pickup-notice";
import { getOrderServiceItemDescriptors } from "@/lib/order-service-item-details";
import {
  formatOrderServiceStatus,
  getOrderServiceStatusBadgeVariant,
} from "@/lib/status";
import { cn } from "@/lib/utils";
import { getCurrentUser } from "@/stores/auth-store";

// The worker taps Done as the shoe goes on the QC shelf; whoever checks it
// taps Pass or Reject.
const QC_ACTION_LABELS: Partial<
  Record<UpdateOrderServiceStatusPayload["status"], string>
> = {
  waiting_qc: "Done",
  ready_for_pickup: "Pass",
  qc_reject: "Reject",
};

const LABEL_CLASS = "text-footnote font-medium text-muted-foreground";

interface BackForReworkNoteProps {
  orderId: number;
  reworkLineId: number;
}

const BackForReworkNote = ({
  orderId,
  reworkLineId,
}: BackForReworkNoteProps) => (
  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border bg-card px-3 py-3 text-body">
    <p className="flex items-center gap-2">
      <HugeiconsIcon
        icon={ReloadIcon}
        aria-hidden="true"
        className="size-4 shrink-0 text-muted-foreground"
        strokeWidth={2}
      />
      Back in for a rework.
    </p>
    <Link
      className="flex w-fit items-center gap-0.5 text-footnote text-link"
      params={{ orderId, serviceId: reworkLineId }}
      to="/queue/$orderId/$serviceId"
    >
      Open Rework
      <HugeiconsIcon
        icon={ArrowRight01Icon}
        aria-hidden="true"
        className="size-3"
      />
    </Link>
  </div>
);

const READY_NOTE_CLASS =
  "rounded-lg border border-success/40 bg-tone-good px-3 py-3 text-foreground text-body";

const ReadyIcon = () => (
  <HugeiconsIcon
    icon={CheckmarkCircle02Icon}
    aria-hidden="true"
    className="mt-0.5 size-4 shrink-0 text-tone-good-foreground"
  />
);

interface ReadyNoteProps {
  order: OrderServiceDetail["order"];
}

const ReadyNote = ({ order }: ReadyNoteProps) => {
  const notifyCustomer = useNotifyCustomer(order.id);
  const lastNotice = order.last_pickup_notice;
  const isOrderReady = order.status === "ready_for_pickup";

  // An express pair is worth a message before the rest of its Order is done.
  if (order.pickup_notice_owed) {
    return (
      <div className={cn("grid gap-3", READY_NOTE_CLASS)}>
        <p className="flex items-start gap-2">
          <ReadyIcon />
          <span>
            <strong>{isOrderReady ? "All Items ready." : "Ready."}</strong>{" "}
            Notify {order.customer.name}.
          </span>
        </p>
        <Button
          className="h-12 w-full"
          icon={<HugeiconsIcon icon={WhatsappIcon} className="size-4" />}
          onClick={() =>
            notifyCustomer({
              customerName: order.customer.name,
              isNotified: false,
            })
          }
          type="button"
          variant="success"
        >
          Notify
        </Button>
      </div>
    );
  }

  return (
    <div className={cn("flex items-start gap-2", READY_NOTE_CLASS)}>
      <ReadyIcon />
      {lastNotice ? (
        <p>
          <strong>Ready.</strong> {order.customer.name} was notified{" "}
          {formatNoticeTime(lastNotice.sent_at)}. Waiting for pickup at the
          counter.
        </p>
      ) : (
        <p>
          <strong>Ready.</strong> Waiting for the cashier to complete pickup at
          the counter.
        </p>
      )}
    </div>
  );
};

const SKELETON_FIELDS = [
  "Order",
  "Store",
  "Customer",
  "Phone",
  "Items ready",
  "Received",
];

export const QueueServiceDetailSkeleton = () => (
  <>
    <div className="mb-5">
      <p className="mt-1 text-title-1 leading-tight">
        <TextSkeleton className="w-64 max-w-full" />
      </p>
      <p className="text-title-1 leading-tight">
        <TextSkeleton className="w-48" />
      </p>
      <p className="mt-1 text-body">
        <TextSkeleton className="w-40" />
      </p>
    </div>

    <div className="grid gap-5">
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-5 w-24 rounded-full" />
        <p className="text-footnote">
          <TextSkeleton className="w-28" />
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-4 border-t pt-5">
        {SKELETON_FIELDS.map((label) => (
          <div key={label} className="grid content-start gap-1">
            <dt className={LABEL_CLASS}>{label}</dt>
            <dd className="text-body">
              <TextSkeleton className="w-24" />
            </dd>
          </div>
        ))}
      </dl>

      <section className="grid gap-2.5 border-t pt-5">
        <div className="flex min-h-7 items-center">
          <SectionTitle title="Photos" />
        </div>
        <div className="flex gap-2">
          <Skeleton className={TILE_CLASS} />
          <Skeleton className={TILE_CLASS} />
        </div>
      </section>

      <section className="border-t pt-5">
        <p className="text-headline">
          <TextSkeleton className="w-28" />
        </p>
      </section>
    </div>
  </>
);

export const QueueServiceDetailMessage = ({
  description,
  title,
  tone,
  onRetry,
}: {
  description: string;
  title: string;
  tone: "error" | "muted";
  onRetry?: () => void;
}) => (
  <EmptyState
    action={
      onRetry ? (
        <Button type="button" variant="outline" onClick={onRetry}>
          Retry
        </Button>
      ) : undefined
    }
    icon={tone === "error" ? AlertCircleIcon : Search01Icon}
  >
    <p
      className={cn(
        "font-medium text-foreground",
        tone === "error" && "text-destructive"
      )}
    >
      {title}
    </p>
    <p>{description}</p>
  </EmptyState>
);

interface QueueServiceDetailProps {
  orderId: number;
  serviceId: number;
}

// oxlint-disable-next-line complexity -- one screen for every state an Item's line can be in on the queue
export const QueueServiceDetail = ({
  orderId,
  serviceId,
}: QueueServiceDetailProps) => {
  const currentUser = getCurrentUser();

  const [statusNote, setStatusNote] = useState("");
  const [isNoteMissing, setIsNoteMissing] = useState(false);
  const statusNoteRef = useRef<HTMLTextAreaElement>(null);

  const {
    data: { order: detail, line: selectedService },
  } = useSuspenseQuery(ordersQueries.orderService(orderId, serviceId));

  const updateStatusMutation = useUpdateServiceStatusMutation(orderId);

  const actions = orderServiceActions(selectedService, currentUser?.id);
  const { moves, start, photoBlocker } = actions;

  const itemDescriptors = getOrderServiceItemDescriptors(selectedService.item);
  let handlerLabel = "Unassigned";
  if (actions.isHeldByMe) {
    handlerLabel = "You";
  } else if (actions.isHeldByOther) {
    handlerLabel = selectedService.handler?.name ?? "Another worker";
  }
  const isReady = selectedService.status === "ready_for_pickup";
  // Turned down at the counter: the Item left the pickup shelf for its Rework.
  const runningRework = selectedService.complaints
    .flatMap((complaint) => complaint.reworkLines)
    .find(isInWorkshop);

  return (
    <>
      <div className="mb-5">
        {/* Service and Item at equal weight: a worker needs both to pick the
				    right shoe off the rack. */}
        {itemDescriptors.length > 0 ? (
          // Separator bound to the descriptor before it, so a wrap on a
          // 390px screen never starts a line with a stray "·".
          <p className="mt-1 text-title-1 leading-tight font-bold tracking-tight text-pretty">
            {itemDescriptors.join(" · ")}
          </p>
        ) : null}
        <h1 className="text-title-1 leading-tight font-bold tracking-tight text-pretty">
          {selectedService.service?.name ?? "Service"}
        </h1>
        <CopyValue
          className="mt-1 text-muted-foreground"
          label="item tag"
          value={selectedService.item.item_code}
        >
          <span className="text-body break-all tabular-nums">
            {selectedService.item.item_code}
          </span>
        </CopyValue>
        {selectedService.notes?.trim() ? (
          <div className="mt-3 rounded-lg border bg-card px-3 py-2.5">
            <p className={LABEL_CLASS}>Note</p>
            <p className="mt-1 text-body leading-relaxed">
              {selectedService.notes.trim()}
            </p>
          </div>
        ) : null}
      </div>

      <div className="grid gap-5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={getOrderServiceStatusBadgeVariant(
                selectedService.status
              )}
            >
              {formatOrderServiceStatus(selectedService.status)}
            </Badge>
            {selectedService.reworkOf !== null && (
              <Badge variant="info">Rework</Badge>
            )}
            {/* A Rework is always Priority, so the badge says nothing there. */}
            {selectedService.reworkOf === null &&
              selectedService.is_priority && (
                <Badge variant="priority">Priority</Badge>
              )}
          </div>
          <p className="text-footnote text-muted-foreground">
            Handler{" "}
            <span className="font-medium text-foreground">{handlerLabel}</span>
          </p>
        </div>

        {selectedService.reworkOf !== null && (
          <ReworkOriginCallout
            firstPickupAt={getFirstPickupAt(
              selectedService.reworkOf,
              selectedService.rework_opened_at
            )}
            reworkOf={selectedService.reworkOf}
          />
        )}

        {isReady && runningRework !== undefined && (
          <BackForReworkNote
            orderId={orderId}
            reworkLineId={runningRework.id}
          />
        )}

        {/* Green, the done tone every other screen uses for ready: the
				    workshop's part is finished, and grey read as a warning. */}
        {isReady && runningRework === undefined && <ReadyNote order={detail} />}

        <dl className="grid grid-cols-2 gap-x-4 gap-y-4 border-t pt-5">
          <div className="grid content-start gap-1">
            <dt className={LABEL_CLASS}>Order</dt>
            <dd>
              <CopyValue label="order code" value={detail.code}>
                <Link
                  to="/orders/$orderId"
                  params={{ orderId: String(orderId) }}
                  className="text-body text-link tabular-nums"
                >
                  {detail.code}
                </Link>
              </CopyValue>
            </dd>
          </div>
          <div className="grid content-start gap-1">
            <dt className={LABEL_CLASS}>Store</dt>
            <dd className="text-body text-foreground">
              {detail.store?.code ?? "-"}
            </dd>
          </div>
          <div className="grid content-start gap-1">
            <dt className={LABEL_CLASS}>Customer</dt>
            <dd className="text-body text-foreground">
              <CustomerLink
                customerId={detail.customer.id}
                name={detail.customer.name}
              />
            </dd>
          </div>
          <div className="grid content-start gap-1">
            <dt className={LABEL_CLASS}>Phone</dt>
            <dd className="text-body text-foreground">
              <CopyValue
                label="phone number"
                value={detail.customer.phone_number}
              >
                <a
                  href={`tel:${detail.customer.phone_number}`}
                  className="text-link tabular-nums"
                >
                  {detail.customer.phone_number}
                </a>
              </CopyValue>
            </dd>
          </div>
          <div className="grid content-start gap-1">
            <dt className={LABEL_CLASS}>Items ready</dt>
            <dd
              className={cn(
                "text-body tabular-nums",
                detail.items_ready === detail.items_total
                  ? "text-tone-good-foreground"
                  : "text-foreground"
              )}
            >
              {detail.items_ready}/{detail.items_total}
            </dd>
          </div>
          <div className="grid content-start gap-1">
            <dt className={LABEL_CLASS}>Received</dt>
            <dd className="text-body text-foreground">
              {formatOrderDateTime(detail.created_at)}
            </dd>
          </div>
        </dl>

        {/* The strip pads itself for an Item card; here it sits on the page. */}
        <section className="grid gap-2.5 border-t pt-5 *:last:px-0 *:last:pb-0">
          <div className="flex min-h-7 items-center gap-2">
            <SectionTitle
              count={selectedService.item.images.length || undefined}
              title="Photos"
            />
            {photoBlocker !== undefined && (
              <Badge variant="warning">Required</Badge>
            )}
          </div>
          <ItemPhotoStrip
            isAdmin={currentUser?.role === "admin"}
            item={selectedService.item}
            orderId={orderId}
            photoBlocker={photoBlocker}
          />
        </section>

        <section className="grid gap-4 border-t pt-5">
          <StatusTimeline line={selectedService} />
          {moves.length > 0 && (
            <Field data-invalid={isNoteMissing}>
              <FieldLabel htmlFor="queue-status-note">Status note</FieldLabel>
              <Textarea
                aria-invalid={isNoteMissing}
                id="queue-status-note"
                placeholder={
                  moves.includes("qc_reject")
                    ? "Reject reason, e.g. stain on toe box"
                    : "Optional status note"
                }
                ref={statusNoteRef}
                value={statusNote}
                onChange={(event) => {
                  setStatusNote(event.target.value);
                  setIsNoteMissing(false);
                }}
              />
              {isNoteMissing ? (
                <FieldError>Write reject reason</FieldError>
              ) : null}
            </Field>
          )}
        </section>
      </div>

      {(start || moves.length > 0) && (
        <div
          className="sticky bottom-0 z-10 page-bleed mt-6 border-t border-border bg-background/95 pt-3 pb-[calc(var(--inset-bottom)+0.75rem)] backdrop-blur md:mx-0 md:px-0 md:pb-3"
          data-bottom-bar
        >
          {start?.blocker ? (
            <div className="mb-2 flex items-center gap-2 rounded-md border border-warning/50 bg-warning/10 px-3 py-2 text-footnote font-medium text-foreground">
              <HugeiconsIcon
                icon={AlertCircleIcon}
                aria-hidden="true"
                className="size-4 shrink-0 text-warning"
              />
              {start.blocker}
            </div>
          ) : null}
          <div className="flex flex-col gap-2 sm:flex-row">
            {start ? (
              <HoldToConfirmButton
                className="h-12 sm:flex-1"
                disabled={start.blocker !== undefined}
                loading={updateStatusMutation.isPending}
                onComplete={() => {
                  updateStatusMutation.mutate(
                    { serviceId, payload: { status: "processing" } },
                    { onSuccess: () => toast.success("Work started") }
                  );
                }}
              >
                Hold to Start Work
              </HoldToConfirmButton>
            ) : null}

            {moves.map((nextStatus) => (
              <Button
                key={nextStatus}
                type="button"
                variant={nextStatus === "qc_reject" ? "secondary" : "default"}
                size="lg"
                className={cn("h-12 sm:flex-1", start && "sm:flex-none")}
                disabled={updateStatusMutation.isPending}
                onClick={() => {
                  // The checker on a phone can't see the note box behind this bar,
                  // so a blank Reject takes them to it.
                  if (nextStatus === "qc_reject" && !statusNote.trim()) {
                    setIsNoteMissing(true);
                    statusNoteRef.current?.scrollIntoView({ block: "center" });
                    statusNoteRef.current?.focus();
                    return;
                  }
                  setIsNoteMissing(false);
                  updateStatusMutation.mutate(
                    {
                      serviceId,
                      payload: {
                        status: nextStatus,
                        note: statusNote.trim() || undefined,
                      },
                    },
                    {
                      onSuccess: () => {
                        toast.success("Status updated");
                        setStatusNote("");
                      },
                    }
                  );
                }}
              >
                {QC_ACTION_LABELS[nextStatus] ??
                  `Set ${formatOrderServiceStatus(nextStatus)}`}
              </Button>
            ))}
          </div>
        </div>
      )}
    </>
  );
};
