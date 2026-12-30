import { Link } from "@tanstack/react-router";

import { RowChevron } from "@/components/message-row";
import { useLeaveSheetLink } from "@/hooks/use-leave-sheet-link";

interface ReworkOriginCalloutProps {
  reworkOf: {
    id: number;
    reason: string;
    orderService: { handler: { name: string } | null };
  };
}

// What the worker needs before redoing it: what the Customer said is wrong, and
// who to ask about the first clean.
export const ReworkOriginCallout = ({ reworkOf }: ReworkOriginCalloutProps) => {
  const leaveSheet = useLeaveSheetLink();
  return (
    <Link
      className="flex items-center gap-2 rounded-lg border bg-card p-3 text-body transition-colors hover:bg-muted/40 focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50 focus-visible:outline-none"
      onClick={leaveSheet}
      params={{ complaintId: String(reworkOf.id) }}
      // A worker scrolling past the box has not asked for the Complaint.
      preload={false}
      to="/complaints/$complaintId"
    >
      <span className="grid min-w-0 flex-1 gap-1">
        <span className="text-destructive">Complaint #{reworkOf.id}</span>
        <span className="wrap-break-word whitespace-pre-wrap">
          {reworkOf.reason}
        </span>
        {reworkOf.orderService.handler !== null && (
          <span className="text-subhead text-muted-foreground">
            First cleaned by {reworkOf.orderService.handler.name}
          </span>
        )}
      </span>
      <RowChevron />
    </Link>
  );
};
