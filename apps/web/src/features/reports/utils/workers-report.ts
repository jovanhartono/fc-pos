import type {
  PersonLiveRow,
  PersonRangeRow,
  PersonRow,
  WorkerDetailReport,
  WorkerLiveRow,
  WorkerProductivityReport,
  WorkerRangeRow,
  WorkerRow,
} from "@/features/reports/api";
import { escapeCsv } from "@/features/reports/utils/csv";
import {
  fixedPercentFormatter,
  numberFormatter,
  pluralCount,
} from "@/features/reports/utils/format";
import dayjs, { formatShiftLength } from "@/lib/dayjs";

type MatrixCell = WorkerProductivityReport["services_matrix"]["cells"][number];
type DetailBucket = WorkerDetailReport["buckets"][number];
type DetailService = WorkerDetailReport["services"][number];
type Live = WorkerRow["live"];

// The owner will set these lines in Settings (GitHub issue #159); until then a
// QC reject or Complaint chip is coloured from this one block.
export const WORKER_TONES = {
  // Under this many checks one reject swings the rate by 5 points or more.
  minChecksForQcRate: 20,
  qcGoodBelow: 0.08,
  qcBadFrom: 0.12,
  complaintBadFrom: 0.02,
} as const;

export type Tone = "neutral" | "good" | "warn" | "bad";

export const qcTone = (rejects: number, checks: number): Tone => {
  if (checks < WORKER_TONES.minChecksForQcRate) {
    return "neutral";
  }
  const rate = rejects / checks;
  if (rate < WORKER_TONES.qcGoodBelow) {
    return "good";
  }
  return rate < WORKER_TONES.qcBadFrom ? "warn" : "bad";
};

export const complaintTone = (complaints: number, finished: number): Tone => {
  if (complaints === 0) {
    return "neutral";
  }
  return complaints / finished >= WORKER_TONES.complaintBadFrom
    ? "bad"
    : "warn";
};

export const outOf = (part: number, whole: number) =>
  `${numberFormatter.format(part)}/${numberFormatter.format(whole)}`;

// The rate shows only once there are enough checks for it to mean something.
export const qcText = (rejects: number, checks: number) =>
  checks >= WORKER_TONES.minChecksForQcRate
    ? `${numberFormatter.format(rejects)} · ${fixedPercentFormatter.format(rejects / checks)}`
    : numberFormatter.format(rejects);

export interface WorkerTotals {
  people: number;
  services: number;
  perDayWorked: number | null;
  qcRejects: number;
  qcChecks: number;
  complaints: number;
  complaintCohort: number;
}

// A row there only for what someone is doing today has nothing in the range.
export const hasRangeWork = (
  row: Pick<WorkerRangeRow, "days_worked" | "qc_checks" | "services_processed">
) => row.days_worked > 0 || row.services_processed > 0 || row.qc_checks > 0;

// Only Services started by someone with a day worked count towards the rate.
export const totalsOf = (rows: WorkerRangeRow[]): WorkerTotals => {
  const totals: WorkerTotals = {
    people: rows.filter(hasRangeWork).length,
    services: 0,
    perDayWorked: null,
    qcRejects: 0,
    qcChecks: 0,
    complaints: 0,
    complaintCohort: 0,
  };
  let staffedServices = 0;
  let daysWorked = 0;
  for (const row of rows) {
    totals.services += row.services_processed;
    totals.qcRejects += row.qc_rejects;
    totals.qcChecks += row.qc_checks;
    totals.complaints += row.complaints;
    totals.complaintCohort += row.complaint_cohort;
    if (row.days_worked > 0) {
      staffedServices += row.services_processed;
      daysWorked += row.days_worked;
    }
  }
  totals.perDayWorked = daysWorked > 0 ? staffedServices / daysWorked : null;
  return totals;
};

interface StoreGroup<T> {
  store_id: number;
  store_name: string;
  rows: T[];
  totals: WorkerTotals;
}

// Busiest Store first, so the owner opens the one that matters most.
export const groupByStore = <T extends WorkerRangeRow>(
  rows: T[]
): StoreGroup<T>[] => {
  const byStore = new Map<number, T[]>();
  for (const row of rows) {
    byStore.set(row.store_id, [...(byStore.get(row.store_id) ?? []), row]);
  }
  return [...byStore.values()]
    .map((storeRows) => ({
      store_id: storeRows[0].store_id,
      store_name: storeRows[0].store_name,
      rows: storeRows,
      totals: totalsOf(storeRows),
    }))
    .toSorted((a, b) => b.totals.services - a.totals.services);
};

export const workerKey = (userId: number, storeId: number) =>
  `${userId}:${storeId}`;

const OFF_THE_FLOOR: Live = {
  clock_in_at: null,
  clock_out_at: null,
  in_hand: 0,
  last_move_at: null,
  services_today: 0,
  clocked_in_today: false,
};

const NOTHING_IN_RANGE = {
  services_processed: 0,
  days_worked: 0,
  per_day_worked: null,
  qc_checks: 0,
  qc_rejects: 0,
  complaints: 0,
  complaint_cohort: 0,
};

// The owner looking at last week still sees who is on the floor now, so
// someone busy today with nothing in the range gets a row of their own.
export const withLive = (
  rangeRows: WorkerRangeRow[],
  liveRows: WorkerLiveRow[] = []
): WorkerRow[] => {
  const liveByKey = new Map(
    liveRows.map((row) => [workerKey(row.user_id, row.store_id), row])
  );
  const rows: WorkerRow[] = rangeRows.map((row) => {
    const key = workerKey(row.user_id, row.store_id);
    const live = liveByKey.get(key)?.live ?? OFF_THE_FLOOR;
    liveByKey.delete(key);
    return { ...row, live };
  });
  for (const row of liveByKey.values()) {
    rows.push({ ...row, ...NOTHING_IN_RANGE });
  }
  return rows.toSorted(
    (a, b) =>
      a.store_name.localeCompare(b.store_name) ||
      b.services_processed - a.services_processed ||
      a.user_name.localeCompare(b.user_name)
  );
};

export type WorkersView = "worker" | "store";

// The server picks who shows under a Store; this only adds what they are doing
// now. With All stores someone busy only today still gets a row, as By Store.
export const withLivePeople = (
  people: PersonRangeRow[],
  livePeople: PersonLiveRow[] | undefined,
  isAllStores: boolean
): PersonRow[] => {
  const liveById = new Map((livePeople ?? []).map((row) => [row.user_id, row]));
  const rows: PersonRow[] = people.map((person) => ({
    ...person,
    live: liveById.get(person.user_id)?.live ?? OFF_THE_FLOOR,
  }));
  if (!isAllStores) {
    return rows;
  }
  const inRange = new Set(people.map((person) => person.user_id));
  for (const row of liveById.values()) {
    if (!inRange.has(row.user_id)) {
      rows.push({
        ...row,
        ...NOTHING_IN_RANGE,
        stores: [],
        clock_in_store_ids: [],
      });
    }
  }
  return rows.toSorted(
    (a, b) =>
      b.services_processed - a.services_processed ||
      a.user_name.localeCompare(b.user_name)
  );
};

// How long since a last move: "5m", "1h", "5h 55m", "9d 3h".
export const durationText = (minutes: number) => {
  if (minutes < 60) {
    return `${minutes}m`;
  }
  if (minutes >= 24 * 60) {
    const hoursLeft = Math.floor((minutes % (24 * 60)) / 60);
    const days = `${Math.floor(minutes / (24 * 60))}d`;
    return hoursLeft === 0 ? days : `${days} ${hoursLeft}h`;
  }
  const rest = minutes % 60;
  const hours = `${Math.floor(minutes / 60)}h`;
  return rest === 0 ? hours : `${hours} ${rest}m`;
};

const minutesSince = (value: string, now: number) =>
  Math.max(0, dayjs(now).diff(dayjs(value), "minute"));

export const sinceText = (value: string | null, now: number) =>
  value ? durationText(minutesSince(value, now)) : "—";

// The server sends the open Shift, or else the last one clocked in today.
export const openShiftSince = (live: Live) =>
  live.clock_out_at === null ? live.clock_in_at : null;

// Moved Items or finished Services today with no Shift today at any Store.
export const isMissingClockIn = (live: Live) =>
  !live.clocked_in_today &&
  (live.services_today > 0 || live.last_move_at !== null);

// The owner will set these in Settings (GitHub issue #159), like WORKER_TONES.
export const NEEDS_A_LOOK = {
  // On shift this long with nothing reaching QC today.
  idleShiftMinutes: 120,
  // More Items in hand than one person can be working on.
  maxInHand: 20,
} as const;

export interface Flag {
  key: string;
  row: WorkerRow;
  storeIds: number[];
  // Plain text either side of the part shown in red.
  before: string;
  problem: string;
  after: string;
}

const inHandText = (live: Live) =>
  `${numberFormatter.format(live.in_hand)} in hand`;

// Clocking in and sitting idle are about the person, so someone on shift at
// GRH who cleans BSD booth Items is judged on their whole day, not per Store.
const personFlags = (own: WorkerRow[], live: Live, now: number): Flag[] => {
  const [row] = own;
  const key = `${row.user_id}`;
  const storeIds = own.map((r) => r.store_id);
  const openSince = openShiftSince(live);
  const shiftMinutes = openSince ? minutesSince(openSince, now) : 0;
  const flags: Flag[] = [];
  if (isMissingClockIn(live)) {
    flags.push({
      key: `${key}:clock-in`,
      row,
      storeIds,
      before: `${pluralCount(live.services_today, "Service")} today, ${inHandText(live)} — `,
      problem: "not clocked in",
      after: "",
    });
  }
  // A person doing QC checks all morning finishes no Services but still moves Items.
  if (
    live.services_today === 0 &&
    shiftMinutes > NEEDS_A_LOOK.idleShiftMinutes &&
    (live.last_move_at === null ||
      minutesSince(live.last_move_at, now) > NEEDS_A_LOOK.idleShiftMinutes)
  ) {
    flags.push({
      key: `${key}:idle`,
      row,
      storeIds,
      before: `on shift ${formatShiftLength(shiftMinutes)}, `,
      problem: `${pluralCount(0, "Service")} today`,
      after: "",
    });
  }
  return flags;
};

// Items in hand stay per Store: the owner goes to that Store's shelf.
const inHandFlag = (row: WorkerRow): Flag[] =>
  row.live.in_hand > NEEDS_A_LOOK.maxInHand
    ? [
        {
          key: `${workerKey(row.user_id, row.store_id)}:in-hand`,
          row,
          storeIds: [row.store_id],
          before: "",
          problem: inHandText(row.live),
          after: `, ${numberFormatter.format(row.live.services_today)} reached QC today`,
        },
      ]
    : [];

// `livePeople` is each person across every Store; without it a row's own day
// stands in.
export const needsALook = (
  rows: WorkerRow[],
  now: number,
  livePeople: PersonLiveRow[] = []
): Flag[] => {
  const personLive = new Map(livePeople.map((p) => [p.user_id, p.live]));
  const byPerson = new Map<number, WorkerRow[]>();
  for (const row of rows) {
    byPerson.set(row.user_id, [...(byPerson.get(row.user_id) ?? []), row]);
  }
  return [...byPerson.values()].flatMap((own) => [
    ...personFlags(own, personLive.get(own[0].user_id) ?? own[0].live, now),
    ...own.flatMap(inHandFlag),
  ]);
};

const cellKey = (userId: number, storeId: number, serviceId: number) =>
  `${workerKey(userId, storeId)}:${serviceId}`;

export const buildCountIndex = (cells: MatrixCell[]) => {
  const counts = new Map<string, number>();
  const rowTotals = new Map<string, number>();
  for (const cell of cells) {
    counts.set(
      cellKey(cell.user_id, cell.store_id, cell.service_id),
      cell.count
    );
    const key = workerKey(cell.user_id, cell.store_id);
    rowTotals.set(key, (rowTotals.get(key) ?? 0) + cell.count);
  }
  return {
    count: (userId: number, storeId: number, serviceId: number) =>
      counts.get(cellKey(userId, storeId, serviceId)) ?? 0,
    rowTotal: (userId: number, storeId: number) =>
      rowTotals.get(workerKey(userId, storeId)) ?? 0,
  };
};

export const avgPerDay = (count: number, daysWorked: number) =>
  daysWorked > 0 ? Number((count / daysWorked).toFixed(1)) : null;

export const TOP_SERVICES_IN_CHART = 4;

// The biggest few Services get a colour; the rest share one grey slice.
export const splitTopServices = (
  services: DetailService[],
  limit = TOP_SERVICES_IN_CHART
) => {
  const sorted = services.toSorted(
    (a, b) => b.count - a.count || a.service_name.localeCompare(b.service_name)
  );
  return { top: sorted.slice(0, limit), rest: sorted.slice(limit) };
};

interface ChartRow {
  label: string;
  total: number;
  storeAverage: number | null;
  // Count per top Service by position, then the grey rest.
  slices: number[];
  other: number;
  rest: DetailBucket["services"];
}

// Days the worker was off leave the chart.
export const buildChartRows = (
  buckets: DetailBucket[],
  topIds: number[]
): ChartRow[] =>
  buckets.flatMap((bucket) => {
    if (bucket.total === null) {
      return [];
    }
    const counts = new Map(bucket.services.map((s) => [s.service_id, s.count]));
    const slices = topIds.map((id) => counts.get(id) ?? 0);
    return {
      label: bucket.label,
      total: bucket.total,
      storeAverage: bucket.store_average,
      slices,
      other: bucket.total - slices.reduce((sum, n) => sum + n, 0),
      rest: bucket.services.filter((s) => !topIds.includes(s.service_id)),
    };
  });

interface ByWorkerCsv {
  people: PersonRangeRow[];
  storeCodes: Map<number, string>;
}

const storeRowLines = (workers: WorkerRangeRow[]) => [
  "Workers,Store,Worker,Role,Days worked,Services,Per day worked,QC rejects,QC checks,Complaints,Complaint cohort",
  ...workers.map((w) =>
    [
      "Workers",
      escapeCsv(w.store_name),
      escapeCsv(w.user_name),
      w.role,
      w.days_worked,
      w.services_processed,
      escapeCsv(w.per_day_worked),
      w.qc_rejects,
      w.qc_checks,
      w.complaints,
      w.complaint_cohort,
    ].join(",")
  ),
];

const personRowLines = ({ people, storeCodes }: ByWorkerCsv) => [
  "Workers,Worker,Role,Days worked,Services,Per day worked,QC rejects,QC checks,Complaints,Complaint cohort,Services by Store",
  ...people.map((p) =>
    [
      "Workers",
      escapeCsv(p.user_name),
      p.role,
      p.days_worked,
      p.services_processed,
      escapeCsv(
        p.per_day_worked === null ? null : Number(p.per_day_worked.toFixed(2))
      ),
      p.qc_rejects,
      p.qc_checks,
      p.complaints,
      p.complaint_cohort,
      escapeCsv(
        p.stores
          .map(
            (part) => `${storeCodes.get(part.store_id) ?? "?"} ${part.services}`
          )
          .join(" · ")
      ),
    ].join(",")
  ),
];

// By Worker exports the people on screen; Services by Worker stays per Store.
export const buildWorkersCsv = (
  data: WorkerProductivityReport,
  byWorker?: ByWorkerCsv
) => {
  const lines = byWorker
    ? personRowLines(byWorker)
    : storeRowLines(data.workers);

  // The person rows above add up every Store; say so when this part doesn't.
  const section =
    byWorker && data.store_id !== null
      ? escapeCsv(
          `Services by worker on ${byWorker.storeCodes.get(data.store_id) ?? "this Store's"} Orders`
        )
      : "Services by worker";
  const { count } = buildCountIndex(data.services_matrix.cells);
  lines.push("", `${section},Store,Worker,Service,Count,Avg/day`);
  for (const w of data.workers) {
    for (const service of data.services_matrix.services) {
      const n = count(w.user_id, w.store_id, service.service_id);
      if (n > 0) {
        lines.push(
          `${section},${escapeCsv(w.store_name)},${escapeCsv(w.user_name)},${escapeCsv(service.service_name)},${n},${escapeCsv(avgPerDay(n, w.days_worked))}`
        );
      }
    }
  }
  return lines.join("\n");
};
