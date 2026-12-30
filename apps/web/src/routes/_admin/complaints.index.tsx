import { MessageCircleWarningIcon } from "@hugeicons/core-free-icons";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { z } from "zod";

import { DataTable } from "@/components/data-table";
import type { DataTableColumnDef } from "@/components/data-table-features";
import { DebouncedSearchInput } from "@/components/debounced-search-input";
import { ListPanel } from "@/components/list-panel";
import { RowChevron, RowLabel } from "@/components/message-row";
import { PageHeader } from "@/components/page-header";
import { TablePagination } from "@/components/table-pagination";
import { Badge } from "@/components/ui/badge";
import { complaintsQueries } from "@/features/complaints/api";
import type {
  ComplaintListItem,
  FetchComplaintsQuery,
} from "@/features/complaints/api";
import { getComplaintOutcome } from "@/features/complaints/lib/format";
import { formatListDate, formatListDay } from "@/lib/dayjs";
import { getItemName, getShortItemTag } from "@/lib/order-service-item-details";
import {
  DEFAULT_PAGE_SIZE,
  pageSizeChange,
  pageSizeSearch,
} from "@/lib/page-size";

const complaintsSearchSchema = z.object({
  page: z.coerce.number().int().positive().catch(1),
  limit: pageSizeSearch,
  search: z.string().trim().min(1).max(100).optional().catch(undefined),
});

type ComplaintsSearch = z.infer<typeof complaintsSearchSchema>;

const buildComplaintsListParams = (
  search: ComplaintsSearch
): FetchComplaintsQuery => {
  const pageSize = search.limit ?? DEFAULT_PAGE_SIZE;
  return {
    limit: pageSize,
    offset: (search.page - 1) * pageSize,
    ...(search.search ? { search: search.search } : {}),
  };
};

interface ComplaintOutcomeBadgeProps {
  complaint: ComplaintListItem;
}

const ComplaintOutcomeBadge = ({ complaint }: ComplaintOutcomeBadgeProps) => {
  const outcome = getComplaintOutcome({
    status: complaint.subject_status,
    has_live_rework: complaint.has_live_rework,
  });
  return <Badge variant={outcome.variant}>{outcome.label}</Badge>;
};

const columns: DataTableColumnDef<ComplaintListItem>[] = [
  {
    id: "complaint",
    header: "Complaint",
    meta: { width: { percent: 37, minRem: 12 } },
    cell: ({ row }) => (
      <div className="flex flex-col gap-0.5">
        <Link
          to="/complaints/$complaintId"
          params={{ complaintId: String(row.original.id) }}
          className="font-medium"
        >
          {getItemName(row.original)}
        </Link>
        <span className="text-subhead text-muted-foreground">
          {row.original.service_name ?? "—"}
        </span>
        <span className="text-subhead text-pretty">{row.original.reason}</span>
      </div>
    ),
  },
  {
    accessorKey: "handler_name",
    header: "Cleaned by",
    meta: { width: { percent: 17, minRem: 8 } },
    cell: ({ row }) => row.original.handler_name ?? "—",
  },
  {
    id: "order",
    header: "Order",
    meta: { width: { percent: 21, minRem: 10 } },
    cell: ({ row }) => (
      <div className="flex flex-col gap-0.5">
        <span className="tabular-nums">
          <Link
            to="/orders/$orderId"
            params={{ orderId: String(row.original.order_id) }}
            className="text-link"
          >
            {row.original.order_code}
          </Link>{" "}
          <span className="text-subhead text-muted-foreground">
            {getShortItemTag(row.original)}
          </span>
        </span>
        <span className="text-subhead text-muted-foreground">
          {row.original.customer_name}
        </span>
      </div>
    ),
  },
  {
    id: "outcome",
    header: "Outcome",
    meta: { width: { percent: 12, minRem: 6 } },
    cell: ({ row }) => <ComplaintOutcomeBadge complaint={row.original} />,
  },
  {
    id: "opened",
    header: () => <div className="text-right">Opened</div>,
    meta: { width: { percent: 13, minRem: 7 } },
    cell: ({ row }) => (
      <div className="text-right whitespace-nowrap text-muted-foreground tabular-nums">
        {formatListDate(row.original.created_at)}
      </div>
    ),
  },
];

interface ComplaintCardProps {
  complaint: ComplaintListItem;
}

const ComplaintCard = ({ complaint }: ComplaintCardProps) => (
  <Link
    className="flex items-center gap-2 px-4 py-3 text-subhead focus-ring-inset transition-colors hover:bg-muted/50 focus-visible:bg-muted"
    params={{ complaintId: String(complaint.id) }}
    to="/complaints/$complaintId"
  >
    <span className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1">
      <span className="text-body font-medium wrap-break-word">
        {getItemName(complaint)}
      </span>
      <span className="justify-self-end">
        <ComplaintOutcomeBadge complaint={complaint} />
      </span>
      <span className="wrap-break-word text-muted-foreground tabular-nums">
        {complaint.order_code} · {complaint.customer_name}
      </span>
      <span className="text-right text-muted-foreground tabular-nums">
        {formatListDay(complaint.created_at)}
      </span>
      <span className="col-span-2 text-muted-foreground">
        {complaint.service_name ?? "—"}
      </span>
      {complaint.handler_name !== null && (
        <span className="col-span-2 text-muted-foreground">
          <RowLabel label="Cleaned by">{complaint.handler_name}</RowLabel>
        </span>
      )}
      <span className="col-span-2 text-pretty wrap-break-word">
        {complaint.reason}
      </span>
    </span>
    <RowChevron />
  </Link>
);

const ComplaintsPage = () => {
  const navigate = useNavigate({ from: Route.fullPath });
  const search = Route.useSearch();

  const complaintsQuery = useQuery({
    ...complaintsQueries.list(buildComplaintsListParams(search)),
    placeholderData: keepPreviousData,
  });
  const complaints = complaintsQuery.data?.items ?? [];

  const handleSearchChange = (next: string) => {
    void navigate({
      replace: true,
      search: (prev) => ({
        ...prev,
        page: 1,
        search: next || undefined,
      }),
    });
  };

  return (
    <>
      <PageHeader
        count={complaintsQuery.data?.meta.total}
        countNoun="complaint"
        title="Complaints"
      />
      <ListPanel>
        <DebouncedSearchInput
          id="complaints-search"
          value={search.search ?? ""}
          onDebouncedChange={handleSearchChange}
          placeholder="Search order code or customer"
          ariaLabel="Search complaints"
          className="w-full sm:w-72"
        />
        <DataTable
          emptyIcon={MessageCircleWarningIcon}
          columns={columns}
          data={complaints}
          getRowLink={(complaint) => ({
            to: "/complaints/$complaintId",
            params: { complaintId: String(complaint.id) },
          })}
          isLoading={complaintsQuery.isPending}
          isStale={complaintsQuery.isPlaceholderData}
          filterKey={JSON.stringify(search)}
          noMatch={{
            noun: "Complaints",
            search: search.search,
            onClear: () => handleSearchChange(""),
          }}
          renderCard={(complaint) => <ComplaintCard complaint={complaint} />}
          footer={
            <TablePagination
              meta={complaintsQuery.data?.meta}
              isLoading={complaintsQuery.isPending}
              onPageChange={(page) => {
                void navigate({
                  replace: true,
                  search: (prev) => ({ ...prev, page }),
                });
              }}
              pageSize={search.limit ?? DEFAULT_PAGE_SIZE}
              onPageSizeChange={(limit) => {
                void navigate({
                  replace: true,
                  search: (prev) => ({ ...prev, ...pageSizeChange(limit) }),
                });
              }}
            />
          }
        />
      </ListPanel>
    </>
  );
};

export const Route = createFileRoute("/_admin/complaints/")({
  validateSearch: (search) => complaintsSearchSchema.parse(search),
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps, cause }) => {
    // Typing a search or paging keeps the page up and swaps the rows in place.
    if (cause === "stay") {
      return;
    }
    await context.queryClient.ensureQueryData(
      complaintsQueries.list(buildComplaintsListParams(deps))
    );
  },
  component: ComplaintsPage,
  // Past a second, the page itself draws with skeleton rows.
  pendingComponent: ComplaintsPage,
});
