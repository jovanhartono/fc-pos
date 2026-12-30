import { describe, expect, it } from "bun:test";

import { getComplaintOutcome } from "./format";

describe("getComplaintOutcome", () => {
  it("reads Cancelled when the cashier cancelled the turned-down line", () => {
    expect(
      getComplaintOutcome({ status: "cancelled", has_live_rework: false }).label
    ).toBe("Cancelled");
  });

  it("keeps Refunded ahead of any rework", () => {
    expect(
      getComplaintOutcome({ status: "refunded", has_live_rework: true }).label
    ).toBe("Refunded");
  });

  it("reads Reworked once a round is on the rack, at the counter or after pickup", () => {
    expect(
      getComplaintOutcome({ status: "ready_for_pickup", has_live_rework: true })
        .label
    ).toBe("Reworked");
    expect(
      getComplaintOutcome({ status: "picked_up", has_live_rework: true }).label
    ).toBe("Reworked");
  });

  it("stays Pending while nothing has been decided", () => {
    expect(
      getComplaintOutcome({
        status: "ready_for_pickup",
        has_live_rework: false,
      }).label
    ).toBe("Pending");
  });
});
