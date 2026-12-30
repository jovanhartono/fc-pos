import { complaintOutcome } from "@fresclean/api/rules";
import type { ComplaintOutcome as ComplaintOutcomeKey } from "@fresclean/api/rules";

import type { BadgeVariant } from "@/lib/status";

interface ComplaintOutcome {
  label: string;
  variant: BadgeVariant;
}

export const COMPLAINT_OUTCOMES = {
  refunded: { label: "Refunded", variant: "danger" },
  cancelled: { label: "Cancelled", variant: "danger" },
  reworked: { label: "Reworked", variant: "success" },
  pending: { label: "Pending", variant: "warning" },
} satisfies Record<ComplaintOutcomeKey, ComplaintOutcome>;

export const getComplaintOutcome = (
  lines: Parameters<typeof complaintOutcome>[0]
): ComplaintOutcome => COMPLAINT_OUTCOMES[complaintOutcome(lines)];
