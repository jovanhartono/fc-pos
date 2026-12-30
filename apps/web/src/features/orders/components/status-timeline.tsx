import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Link } from "@tanstack/react-router";

import { SectionTitle } from "@/components/section";
import { buildLineTimeline } from "@/features/orders/lib/line-timeline";
import type {
  TimelineEntry,
  TimelineLine,
  TimelineOrder,
} from "@/features/orders/lib/line-timeline";
import { useLeaveSheetLink } from "@/hooks/use-leave-sheet-link";
import { useMinuteClock } from "@/hooks/use-minute-clock";
import { formatListDate, formatShiftLength } from "@/lib/dayjs";
import { cn } from "@/lib/utils";

const minutesSince = (at: string, now: number) =>
  (now - new Date(at).getTime()) / 60_000;

const dotColour = (entry: TimelineEntry) => {
  if (entry.isBad) {
    return "before:bg-destructive";
  }
  return entry.isCurrent
    ? "before:bg-primary"
    : "before:bg-muted-foreground/40";
};

interface ComplaintLabelProps {
  complaintId: number;
  label: string;
}

const ComplaintLabel = ({ complaintId, label }: ComplaintLabelProps) => {
  const leaveSheet = useLeaveSheetLink();
  return (
    <Link
      className="inline-flex items-center gap-0.5 justify-self-start font-medium text-destructive"
      onClick={leaveSheet}
      params={{ complaintId: String(complaintId) }}
      preload={false}
      to="/complaints/$complaintId"
    >
      {label}
      <HugeiconsIcon
        icon={ArrowRight01Icon}
        aria-hidden="true"
        className="size-3"
      />
    </Link>
  );
};

interface TimeSoFarProps {
  since: string;
}

const TimeSoFar = ({ since }: TimeSoFarProps) => {
  const now = useMinuteClock();
  return `${formatShiftLength(minutesSince(since, now))} so far`;
};

interface TimelineRowProps {
  entry: TimelineEntry;
}

const TimelineRow = ({ entry }: TimelineRowProps) => {
  const soFar =
    entry.isCurrent && entry.at !== null ? (
      <TimeSoFar since={entry.at} />
    ) : null;

  return (
    <li
      className={cn(
        // The dot, then the rail down to the next one.
        "relative grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 pb-3.5 pl-5.5 text-subhead last:pb-0",
        "before:absolute before:top-1.25 before:left-0.5 before:size-2 before:rounded-full",
        "not-last:after:absolute not-last:after:top-4.25 not-last:after:-bottom-px not-last:after:left-[5.5px] not-last:after:w-px not-last:after:bg-border",
        dotColour(entry)
      )}
    >
      {entry.complaintId === undefined ? (
        <span className="font-medium">{entry.label}</span>
      ) : (
        <ComplaintLabel complaintId={entry.complaintId} label={entry.label} />
      )}
      <span className="text-right text-muted-foreground tabular-nums">
        {entry.at ? formatListDate(entry.at) : null}
      </span>
      {(entry.by !== null || soFar !== null) && (
        <>
          <span className="text-muted-foreground">{entry.by}</span>
          <span className="text-right text-muted-foreground tabular-nums">
            {soFar}
          </span>
        </>
      )}
      {Boolean(entry.note) && (
        <span className="col-span-2 wrap-break-word whitespace-pre-wrap">
          {entry.note}
        </span>
      )}
    </li>
  );
};

interface TimelineListProps {
  entries: TimelineEntry[];
}

export const TimelineList = ({ entries }: TimelineListProps) => (
  <ol>
    {entries.map((entry) => (
      <TimelineRow entry={entry} key={entry.key} />
    ))}
  </ol>
);

interface StatusTimelineProps {
  line: TimelineLine;
  order: TimelineOrder;
  isReasonShown?: boolean;
}

export const StatusTimeline = ({
  line,
  order,
  isReasonShown = false,
}: StatusTimelineProps) => (
  <div className="grid gap-3">
    <SectionTitle title="Timeline" />
    <TimelineList entries={buildLineTimeline(line, order, { isReasonShown })} />
  </div>
);
