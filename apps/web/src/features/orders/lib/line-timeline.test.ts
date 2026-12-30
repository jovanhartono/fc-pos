import { describe, expect, it } from "bun:test";

import { buildLineSteps, buildLineTimeline } from "./line-timeline";
import type { TimelineLine } from "./line-timeline";

const cashier = { name: "Cahya" };
const worker = { name: "Sari" };

const order = {
  created_at: "2026-09-18T02:00:00.000Z",
  createdBy: cashier,
};

const complaint = {
  id: 5,
  created_at: "2026-09-20T03:00:00.000Z",
  reason: "Sole still stained",
  openedBy: cashier,
};

const notOpened = { rework_opened_at: null, rework_opened_by: null };

const log = (
  id: number,
  from_status: string | null,
  to_status: string,
  created_at: string,
  { changedBy = worker, note = null as string | null } = {}
) => ({ id, from_status, to_status, created_at, changedBy, note });

const original = (fields: Partial<TimelineLine>): TimelineLine => ({
  id: 10,
  status: "queued",
  ...notOpened,
  statusLogs: [],
  complaints: [],
  reworkOf: null,
  ...fields,
});

const rework = (fields: Partial<TimelineLine>): TimelineLine =>
  original({
    id: 20,
    rework_opened_at: "2026-09-22T02:00:00.000Z",
    rework_opened_by: cashier,
    reworkOf: complaint,
    ...fields,
  });

const build = (line: TimelineLine) => buildLineTimeline(line, order);
const summary = (line: TimelineLine) =>
  build(line).map((entry) => [entry.label, entry.at, entry.by]);
const currentLabels = (line: TimelineLine) =>
  build(line)
    .filter((entry) => entry.isCurrent)
    .map((entry) => entry.label);

describe("a rework line's timeline", () => {
  it("starts with the round being opened, not Received or a bare Queued", () => {
    expect(
      summary(
        rework({
          status: "processing",
          statusLogs: [
            log(1, null, "queued", "2026-09-22T02:00:00.000Z"),
            log(2, "queued", "processing", "2026-09-22T05:00:00.000Z"),
          ],
        })
      )
    ).toEqual([
      ["Rework Opened", "2026-09-22T02:00:00.000Z", "Cahya"],
      ["Work Started", "2026-09-22T05:00:00.000Z", "Sari"],
    ]);
  });

  it("leaves a round the server could not date undated", () => {
    expect(summary(rework(notOpened))).toEqual([["Rework Opened", null, null]]);
  });

  it("does not call it QC Passed when a refund took it off the QC shelf", () => {
    const last = build(
      rework({
        status: "ready_for_pickup",
        statusLogs: [
          log(3, "waiting_qc", "ready_for_pickup", "2026-09-23T05:00:00.000Z", {
            note: "Original line refunded",
          }),
        ],
      })
    ).at(-1);
    expect([last?.label, last?.note]).toEqual([
      "Ready for Pickup",
      "Original line refunded",
    ]);
  });
});

describe("an original line's timeline", () => {
  it("reads the whole story: received, cleaned, checked, complaint, rework, picked up", () => {
    const entries = build(
      original({
        status: "picked_up",
        statusLogs: [
          log(1, "queued", "processing", "2026-09-18T05:00:00.000Z", {
            note: "Started from queue",
          }),
          log(2, "processing", "waiting_qc", "2026-09-18T08:00:00.000Z"),
          log(3, "waiting_qc", "qc_reject", "2026-09-18T09:00:00.000Z", {
            note: "Stain on toe box",
          }),
          log(4, "waiting_qc", "ready_for_pickup", "2026-09-19T08:00:00.000Z"),
          log(5, "ready_for_pickup", "picked_up", "2026-09-24T09:00:00.000Z", {
            note: "Completed from order pickup desk",
          }),
        ],
        complaints: [
          {
            ...complaint,
            reworkLines: [
              {
                id: 11,
                status: "picked_up",
                rework_opened_at: complaint.created_at,
                rework_opened_by: cashier,
              },
              { id: 20, status: "picked_up", ...notOpened },
            ],
          },
        ],
      })
    );

    expect(entries.map((entry) => [entry.label, entry.by, entry.note])).toEqual(
      [
        ["Received", "Cahya", null],
        ["Work Started", "Sari", null],
        ["Sent to QC", "Sari", null],
        ["QC Rejected", "Sari", "Stain on toe box"],
        ["QC Passed", "Sari", null],
        ["Complaint #5", "Cahya", "Sole still stained"],
        ["Rework 1 Opened", "Cahya", null],
        ["Rework 2 Opened", null, null],
        ["Picked Up", "Sari", null],
      ]
    );
    expect(
      entries.filter((entry) => entry.isBad).map((entry) => entry.label)
    ).toEqual(["QC Rejected", "Complaint #5"]);
  });

  it("leaves the Complaint and its Reworks out on the Complaint page", () => {
    const line = original({
      complaints: [
        {
          ...complaint,
          reworkLines: [{ id: 11, status: "queued", ...notOpened }],
        },
      ],
    });
    expect(buildLineSteps(line, order).map((entry) => entry.label)).toEqual([
      "Received",
    ]);
  });

  it("spells out the reason of a cancel with no note", () => {
    const line = original({
      status: "cancelled",
      statusLogs: [
        log(1, "queued", "cancelled", "2026-09-18T05:00:00.000Z", {
          note: "customer_request",
        }),
      ],
    });
    expect(build(line).at(-1)?.note).toBe("Customer Request");
    expect(
      buildLineTimeline(line, order, { isReasonShown: true }).at(-1)?.note
    ).toBeNull();
  });
});

describe("the row that counts the time so far", () => {
  const passed = log(
    1,
    "waiting_qc",
    "ready_for_pickup",
    "2026-09-19T08:00:00.000Z"
  );

  it("is the status the line is in now", () => {
    expect(currentLabels(original({}))).toEqual(["Received"]);
    expect(currentLabels(rework({}))).toEqual(["Rework Opened"]);
    expect(
      currentLabels(
        original({ status: "ready_for_pickup", statusLogs: [passed] })
      )
    ).toEqual(["QC Passed"]);
  });

  it("is none once the line is finished", () => {
    expect(
      currentLabels(
        original({
          status: "picked_up",
          statusLogs: [
            log(2, "ready_for_pickup", "picked_up", "2026-09-20T08:00:00.000Z"),
          ],
        })
      )
    ).toEqual([]);
  });

  it("is none while its Rework is in the workshop, which counts its own", () => {
    expect(
      currentLabels(
        original({
          status: "ready_for_pickup",
          statusLogs: [passed],
          complaints: [
            {
              ...complaint,
              reworkLines: [{ id: 11, status: "processing", ...notOpened }],
            },
          ],
        })
      )
    ).toEqual([]);
  });
});
