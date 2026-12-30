import {
  isInWorkshop,
  ORDER_TERMINAL_SERVICE_STATUSES,
  ORIGINAL_REFUNDED_NOTE,
  PICKUP_DESK_NOTE,
  QUEUE_START_NOTE,
} from "@fresclean/api/rules";

import {
  CANCEL_REASONS,
  formatCancelReason,
  formatOrderServiceStatus,
} from "@/lib/status";

interface Person {
  name: string;
}

interface StatusLog {
  id: number;
  changedBy: Person | null;
  created_at: string;
  from_status: string | null;
  note: string | null;
  to_status: string;
}

// The server works out when each round went on the rack, and who put it there.
interface ReworkOpening {
  rework_opened_at: string | null;
  rework_opened_by: Person | null;
}

interface ComplaintRef {
  id: number;
  created_at: string;
  reason: string;
  openedBy: Person | null;
}

export interface TimelineLine extends ReworkOpening {
  id: number;
  status: string;
  statusLogs: StatusLog[];
  complaints: (ComplaintRef & {
    reworkLines: (ReworkOpening & { id: number; status: string })[];
  })[];
  reworkOf: Pick<ComplaintRef, "created_at"> | null;
}

export interface TimelineOrder {
  created_at: string;
  createdBy: Person;
}

export interface TimelineEntry {
  key: string;
  label: string;
  at: string | null;
  by: string | null;
  note: string | null;
  sortAt: string;
  isBad?: boolean;
  // The status the line is in now, so its row counts the time so far.
  isCurrent?: boolean;
  complaintId?: number;
}

const HIDDEN_NOTES = new Set<string>([PICKUP_DESK_NOTE, QUEUE_START_NOTE]);
const REASON_STATUSES = new Set(["refunded", "cancelled"]);

// Stopping a Rework because its original was refunded also moves it to Ready,
// but nobody checked it.
export const isQcPass = (log: StatusLog): boolean =>
  log.from_status === "waiting_qc" &&
  log.to_status === "ready_for_pickup" &&
  log.note !== ORIGINAL_REFUNDED_NOTE;

const moveLabel = (log: StatusLog): string => {
  if (isQcPass(log)) {
    return "QC Passed";
  }
  if (log.to_status === "processing") {
    return "Work Started";
  }
  if (log.to_status === "waiting_qc") {
    return "Sent to QC";
  }
  return formatOrderServiceStatus(log.to_status);
};

// A cancel with no note of its own is logged with the bare reason code.
const moveNote = ({ note }: StatusLog): string | null => {
  if (note === null || HIDDEN_NOTES.has(note)) {
    return null;
  }
  const reason = CANCEL_REASONS.find((code) => code === note);
  return reason ? formatCancelReason(reason) : note;
};

const isStillOpen = (line: TimelineLine): boolean =>
  !ORDER_TERMINAL_SERVICE_STATUSES.some((status) => status === line.status) &&
  !line.complaints.some((complaint) =>
    complaint.reworkLines.some(isInWorkshop)
  );

const openingEntry = (
  line: TimelineLine,
  order: TimelineOrder
): TimelineEntry =>
  line.reworkOf
    ? {
        key: "rework-opened",
        label: "Rework Opened",
        at: line.rework_opened_at,
        by: line.rework_opened_by?.name ?? null,
        note: null,
        sortAt: line.rework_opened_at ?? line.reworkOf.created_at,
      }
    : {
        key: "received",
        label: "Received",
        at: order.created_at,
        by: order.createdBy.name,
        note: null,
        sortAt: order.created_at,
      };

const moveEntry = (log: StatusLog, isReasonShown: boolean): TimelineEntry => ({
  key: `log-${log.id}`,
  label: moveLabel(log),
  at: log.created_at,
  by: log.changedBy?.name ?? null,
  note:
    isReasonShown && REASON_STATUSES.has(log.to_status) ? null : moveNote(log),
  sortAt: log.created_at,
  isBad: log.to_status === "qc_reject" || REASON_STATUSES.has(log.to_status),
});

const complaintEntries = (
  complaint: TimelineLine["complaints"][number]
): TimelineEntry[] => [
  {
    key: `complaint-${complaint.id}`,
    label: `Complaint #${complaint.id}`,
    at: complaint.created_at,
    by: complaint.openedBy?.name ?? null,
    note: complaint.reason,
    sortAt: complaint.created_at,
    isBad: true,
    complaintId: complaint.id,
  },
  ...complaint.reworkLines.map((rework, index) => ({
    key: `rework-${rework.id}`,
    label: `Rework ${index + 1} Opened`,
    at: rework.rework_opened_at,
    by: rework.rework_opened_by?.name ?? null,
    note: null,
    sortAt: rework.rework_opened_at ?? complaint.created_at,
  })),
];

// The line's own moves, without its Complaint: all the Complaint page needs,
// since each Rework has its own row there.
export const buildLineSteps = (
  line: TimelineLine,
  order: TimelineOrder,
  // The line sheet prints why a line was cancelled or refunded in a box above.
  { isReasonShown = false } = {}
): TimelineEntry[] => {
  // The opening row already says how the line came to be queued.
  const moves = line.statusLogs.filter((log) => log.from_status !== null);
  const steps = [
    openingEntry(line, order),
    ...moves.map((log) => moveEntry(log, isReasonShown)),
  ];
  const lastStep = steps.at(-1);
  // Lines from before every move was logged can't say since when.
  if (
    lastStep &&
    isStillOpen(line) &&
    (moves.at(-1)?.to_status ?? "queued") === line.status
  ) {
    lastStep.isCurrent = true;
  }

  return steps;
};

export const buildLineTimeline = (
  line: TimelineLine,
  order: TimelineOrder,
  options?: Parameters<typeof buildLineSteps>[2]
): TimelineEntry[] =>
  // Stable, so an undated round stays right after the complaint it follows.
  [
    ...buildLineSteps(line, order, options),
    ...line.complaints.flatMap(complaintEntries),
  ].toSorted(
    (a, b) => new Date(a.sortAt).getTime() - new Date(b.sortAt).getTime()
  );
