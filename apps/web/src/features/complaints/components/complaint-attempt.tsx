import type { ReactNode } from "react";

import { ROW_TITLE, RowChevron } from "@/components/message-row";
import { TextSkeleton } from "@/components/text-skeleton";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { ComplaintDetail } from "@/features/complaints/api";
import { TILE_CLASS } from "@/features/orders/components/order-detail-parts";
import { PhotoTiles } from "@/features/orders/components/photo-tiles";
import { TimelineList } from "@/features/orders/components/status-timeline";
import { buildLineSteps, isQcPass } from "@/features/orders/lib/line-timeline";
import type {
  TimelineLine,
  TimelineOrder,
} from "@/features/orders/lib/line-timeline";
import { toItemPhoto } from "@/features/orders/utils/photo-tile";
import { formatListDate } from "@/lib/dayjs";
import {
  formatOrderServiceStatus,
  getOrderServiceStatusBadgeVariant,
} from "@/lib/status";
import { cn } from "@/lib/utils";

type ComplaintSubject = NonNullable<ComplaintDetail["orderService"]>;
type ComplaintPhoto = ComplaintSubject["item"]["images"][number];

const ROW_CLASS = "flex items-center gap-2 px-4 py-3";
const BODY_CLASS = "grid gap-4 px-4 pt-1 pb-4";

interface AttemptSummaryProps {
  badge: ReactNode;
  date: ReactNode;
  people: ReactNode;
  title: ReactNode;
}

const AttemptSummary = ({
  badge,
  date,
  people,
  title,
}: AttemptSummaryProps) => (
  <>
    <span className="grid min-w-0 flex-1 gap-0.5">
      <span className="flex items-center justify-between gap-3">
        <span className={cn(ROW_TITLE, "font-medium")}>{title}</span>
        {badge}
      </span>
      <span className="flex items-start justify-between gap-3 text-subhead">
        <span className="min-w-0">{people}</span>
        <span className="shrink-0 text-muted-foreground tabular-nums">
          {date}
        </span>
      </span>
    </span>
    <span className="group-open:rotate-90">
      <RowChevron />
    </span>
  </>
);

interface ComplaintAttemptProps {
  isLatest: boolean;
  itemCode: string;
  line: TimelineLine &
    Pick<ComplaintSubject, "handler" | "status" | "statusLogs">;
  order: TimelineOrder;
  photos: ComplaintPhoto[];
  title: ReactNode;
}

// One go at the Item, the first clean or a Rework. The latest starts open: it
// is the one the Customer is asking about.
export const ComplaintAttempt = ({
  isLatest,
  itemCode,
  line,
  order,
  photos,
  title,
}: ComplaintAttemptProps) => {
  const passedBy = line.statusLogs.findLast(isQcPass)?.changedBy?.name;
  const lastMove = line.statusLogs.at(-1);

  return (
    <details className="group" open={isLatest}>
      <summary
        className={cn(
          ROW_CLASS,
          "cursor-pointer list-none focus-ring-inset transition-colors hover:bg-muted/40 [&::-webkit-details-marker]:hidden"
        )}
      >
        <AttemptSummary
          badge={
            <Badge variant={getOrderServiceStatusBadgeVariant(line.status)}>
              {formatOrderServiceStatus(line.status)}
            </Badge>
          }
          date={lastMove ? formatListDate(lastMove.created_at) : null}
          people={
            <>
              {line.handler?.name ?? "Unassigned"}
              {passedBy !== undefined && (
                <span className="text-muted-foreground">
                  {` · passed by ${passedBy}`}
                </span>
              )}
            </>
          }
          title={title}
        />
      </summary>
      <div className={BODY_CLASS}>
        {photos.length > 0 ? (
          <div className="flex items-center gap-2">
            <PhotoTiles
              images={photos.map((photo) => toItemPhoto(photo, itemCode))}
              title={`Photos for ${itemCode}`}
            />
          </div>
        ) : (
          <p className="text-footnote text-muted-foreground">No photos yet</p>
        )}
        <TimelineList entries={buildLineSteps(line, order)} />
      </div>
    </details>
  );
};

export const ComplaintAttemptSkeleton = () => (
  <div>
    <div className={ROW_CLASS}>
      <AttemptSummary
        badge={<Skeleton className="h-5 w-20 rounded-full" />}
        date={<TextSkeleton className="w-20" />}
        people={<TextSkeleton className="w-40" />}
        title={<TextSkeleton className="w-36" />}
      />
    </div>
    <div className={BODY_CLASS}>
      <Skeleton className={cn(TILE_CLASS, "rounded-sm")} />
    </div>
  </div>
);
