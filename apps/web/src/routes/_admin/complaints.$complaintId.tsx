import { isInWorkshop, isReworkedRound } from "@fresclean/api/rules";
import {
  ArrowLeft02Icon,
  Image02Icon,
  ReloadIcon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { TextSkeleton } from "@/components/text-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { complaintsQueries } from "@/features/complaints/api";
import {
  ComplaintAttempt,
  ComplaintAttemptSkeleton,
} from "@/features/complaints/components/complaint-attempt";
import { useAddReworkMutation } from "@/features/complaints/hooks/use-complaint-mutations";
import { groupPhotosByAttempt } from "@/features/complaints/lib/attempt-photos";
import { getComplaintOutcome } from "@/features/complaints/lib/format";
import { CustomerLink } from "@/features/customers/components/customer-link";
import { PhotoTiles } from "@/features/orders/components/photo-tiles";
import { ReworkRoundLabel } from "@/features/orders/components/rework-round-label";
import { toItemPhoto } from "@/features/orders/utils/photo-tile";
import { CONTENT_FADE } from "@/lib/content-fade";
import { formatListDate } from "@/lib/dayjs";
import {
  getOrderServiceItemDetails,
  getShortItemTag,
} from "@/lib/order-service-item-details";
import { ensureOrNotFound } from "@/lib/server-error";
import { cn } from "@/lib/utils";
import { useDialog } from "@/stores/dialog-store";

const HEADER_CLASS = "mb-3";
const TOP_CLASS = "mb-6 grid gap-3";
const ITEM_ROW_CLASS = "flex items-center gap-4";
const ITEM_TILE_CLASS = "size-20 shrink-0";
const ITEM_LINES_CLASS = "grid min-w-0 gap-0.5 text-body";
const ITEM_NAME_CLASS = "text-headline leading-5 font-medium text-pretty";
const QUOTE_CLASS =
  "text-title-3 leading-snug text-pretty whitespace-pre-wrap wrap-break-word";
const OPENED_CLASS = "flex flex-wrap items-center gap-2 text-subhead";
const ATTEMPTS_CLASS = "divide-y overflow-hidden rounded-lg border bg-card";

// An old or mistyped link; Retry can't bring the Complaint back, so the way
// out is the list.
const ComplaintNotFound = () => (
  <>
    <PageHeader title="Complaint" />
    <EmptyState
      action={
        <Button
          icon={<HugeiconsIcon className="size-4" icon={ArrowLeft02Icon} />}
          nativeButton={false}
          render={<Link search={{ page: 1 }} to="/complaints" />}
          variant="outline"
        >
          Back to Complaints
        </Button>
      }
      icon={Search01Icon}
    >
      Complaint not found.
    </EmptyState>
  </>
);

const ComplaintDetailPage = () => {
  const { complaintId } = Route.useParams();
  const id = Number(complaintId);

  const complaintQuery = useQuery(complaintsQueries.detail(id));

  const reworkMutation = useAddReworkMutation(id);
  const openDialog = useDialog((state) => state.openDialog);
  const closeDialog = useDialog((state) => state.closeDialog);

  const detail = complaintQuery.data;

  if (complaintQuery.isPending) {
    return <ComplaintDetailSkeleton />;
  }

  if (!detail?.orderService?.order) {
    return <ComplaintNotFound />;
  }

  const subject = detail.orderService;
  const { order } = detail.orderService;
  // Refund is the terminal rung (ADR-0013), and a Complaint runs one round at
  // a time.
  const isFinished =
    subject.status === "ready_for_pickup" || subject.status === "picked_up";
  const isReworkRunning = detail.reworkLines.some(isInWorkshop);
  const outcome = getComplaintOutcome({
    status: subject.status,
    has_live_rework: detail.reworkLines.some(isReworkedRound),
  });
  const { item } = subject;
  const tag = getShortItemTag({
    order_code: order.code,
    item_code: item.item_code,
  });
  const serviceName = subject.service?.name ?? "Service";
  const [firstPhotos = [], ...reworkPhotos] = groupPhotosByAttempt(
    item.images,
    detail.reworkLines.map((line) => line.rework_opened_at)
  );
  const latestRework = detail.reworkLines.at(-1);

  return (
    <div className={CONTENT_FADE}>
      <PageHeader
        className={HEADER_CLASS}
        title={`Complaint #${detail.id}`}
        actions={
          isFinished ? (
            <Button
              variant="outline"
              disabled={isReworkRunning || reworkMutation.isPending}
              icon={<HugeiconsIcon icon={ReloadIcon} className="size-4" />}
              onClick={() =>
                openDialog({
                  title: "Start a Rework?",
                  description: `${serviceName} on ${item.item_code} goes back on the rack at no charge.`,
                  footer: () => (
                    <>
                      <Button variant="outline" onClick={closeDialog}>
                        Cancel
                      </Button>
                      <Button
                        onClick={() => {
                          closeDialog();
                          reworkMutation.mutate();
                        }}
                      >
                        Start Rework
                      </Button>
                    </>
                  ),
                })
              }
            >
              Start Rework
            </Button>
          ) : null
        }
      />

      <section className={TOP_CLASS}>
        <div className={ITEM_ROW_CLASS}>
          {item.images.length > 0 ? (
            <PhotoTiles
              images={item.images
                .slice(0, 1)
                .map((photo) => toItemPhoto(photo, item.item_code))}
              tileClassName={ITEM_TILE_CLASS}
              title={`Photo for ${item.item_code}`}
            />
          ) : (
            <span
              className={cn(
                ITEM_TILE_CLASS,
                "grid place-items-center rounded-sm border bg-muted text-muted-foreground"
              )}
            >
              <HugeiconsIcon
                aria-hidden="true"
                className="size-6"
                icon={Image02Icon}
              />
            </span>
          )}
          <div className={ITEM_LINES_CLASS}>
            <h2 className={ITEM_NAME_CLASS}>
              {getOrderServiceItemDetails(item) ?? tag}
            </h2>
            <p className="tabular-nums">
              <Link
                className="text-link font-medium"
                params={{ orderId: String(order.id) }}
                to="/orders/$orderId"
              >
                {order.code}
              </Link>
              <span className="whitespace-nowrap text-muted-foreground">
                {` · ${tag}`}
              </span>
            </p>
            <p>
              <CustomerLink
                className="font-medium"
                customerId={order.customer.id}
                name={order.customer.name}
              />
            </p>
          </div>
        </div>
        <blockquote className={QUOTE_CLASS}>“{detail.reason}”</blockquote>
        <p className={OPENED_CLASS}>
          <Badge variant={outcome.variant}>{outcome.label}</Badge>
          <span className="text-muted-foreground tabular-nums">
            Opened {formatListDate(detail.created_at)}
            {detail.openedBy ? ` by ${detail.openedBy.name}` : null}
          </span>
        </p>
      </section>

      <section aria-label="Service and Reworks" className={ATTEMPTS_CLASS}>
        <ComplaintAttempt
          isLatest={latestRework === undefined}
          itemCode={item.item_code}
          line={{
            ...subject,
            complaints: [detail],
            reworkOf: null,
            rework_opened_at: null,
            rework_opened_by: null,
          }}
          order={order}
          photos={firstPhotos}
          title={serviceName}
        />
        {detail.reworkLines.map((line, index) => (
          <ComplaintAttempt
            isLatest={line === latestRework}
            itemCode={item.item_code}
            key={line.id}
            line={{ ...line, complaints: [], reworkOf: detail }}
            order={order}
            photos={reworkPhotos[index] ?? []}
            title={
              <ReworkRoundLabel round={index + 1} serviceName={serviceName} />
            }
          />
        ))}
      </section>
    </div>
  );
};

// The page's own top and first attempt down to its photos, with the values
// greyed, so each block lands where its shell was.
const ComplaintDetailSkeleton = () => (
  <div aria-hidden>
    <PageHeader className={HEADER_CLASS} title="Complaint" />
    <section className={TOP_CLASS}>
      <div className={ITEM_ROW_CLASS}>
        <Skeleton className={cn(ITEM_TILE_CLASS, "rounded-sm")} />
        <div className={ITEM_LINES_CLASS}>
          <p className={ITEM_NAME_CLASS}>
            <TextSkeleton className="w-48" />
          </p>
          <p>
            <TextSkeleton className="w-36" />
          </p>
          <p>
            <TextSkeleton className="w-28" />
          </p>
        </div>
      </div>
      <p className={QUOTE_CLASS}>
        <TextSkeleton className="w-3/4" />
      </p>
      <p className={OPENED_CLASS}>
        <Skeleton className="h-5 w-18 rounded-full" />
        <TextSkeleton className="w-52" />
      </p>
    </section>
    <section className={ATTEMPTS_CLASS}>
      <ComplaintAttemptSkeleton />
    </section>
  </div>
);

export const Route = createFileRoute("/_admin/complaints/$complaintId")({
  loader: async ({ context, params }) => {
    const id = Number(params.complaintId);

    if (!Number.isInteger(id) || id <= 0) {
      return;
    }

    await ensureOrNotFound(
      context.queryClient.ensureQueryData(complaintsQueries.detail(id))
    );
  },
  component: ComplaintDetailPage,
  notFoundComponent: ComplaintNotFound,
  // Past a second, the page draws its own skeleton, not the generic placeholder.
  pendingComponent: ComplaintDetailPage,
});
