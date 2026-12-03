import {
  LOAD_LIST_STATUSES,
  type LoadListStatus,
  type LoadListStatusSummary,
} from "@/types/load-list";

export type LoadListStatusSummaryRow = {
  load_list_status: string;
  load_list_count: number | string | null;
  late_load_list_count: number | string | null;
};

const isLoadListStatus = (value: string): value is LoadListStatus =>
  (LOAD_LIST_STATUSES as readonly string[]).includes(value);

const toCount = (value: number | string | null) => {
  const parsed = typeof value === "number" ? value : Number.parseInt(value ?? "0", 10);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const emptyLoadListStatusSummary = (asOfDate: string): LoadListStatusSummary => ({
  asOfDate,
  total: 0,
  lateCount: 0,
  counts: Object.fromEntries(LOAD_LIST_STATUSES.map((status) => [status, 0])) as Record<
    LoadListStatus,
    number
  >,
});

export const mapLoadListStatusSummary = (
  rows: readonly LoadListStatusSummaryRow[],
  asOfDate: string
): LoadListStatusSummary =>
  rows.reduce((summary, row) => {
    if (!isLoadListStatus(row.load_list_status)) return summary;
    const count = toCount(row.load_list_count);
    summary.counts[row.load_list_status] += count;
    summary.total += count;
    summary.lateCount += toCount(row.late_load_list_count);
    return summary;
  }, emptyLoadListStatusSummary(asOfDate));
