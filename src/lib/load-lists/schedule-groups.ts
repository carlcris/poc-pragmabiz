import {
  LOAD_LIST_SCHEDULE_GROUPS,
  type LoadListScheduleGroupKey,
  type LoadListScheduleGroupLimits,
  type LoadListStatus,
} from "@/types/load-list";

export const LOAD_LIST_SCHEDULE_GROUP_PAGE_SIZE = 10;
export const LOAD_LIST_SCHEDULE_GROUP_MAX_LIMIT = 100;

/** Query parameter that carries each schedule group's row limit. */
export const LOAD_LIST_SCHEDULE_LIMIT_PARAMS: Record<LoadListScheduleGroupKey, string> = {
  past_eta: "pastEtaLimit",
  unscheduled: "unscheduledLimit",
  upcoming: "upcomingLimit",
  arrived: "arrivedLimit",
};

/** Statuses that are still on their way to the destination warehouse. */
export const LOAD_LIST_PRE_ARRIVAL_STATUSES = [
  "draft",
  "confirmed",
  "in_transit",
] as const satisfies readonly LoadListStatus[];

/** Statuses whose shipment has reached the destination warehouse. */
export const LOAD_LIST_ARRIVED_STATUSES = [
  "arrived",
  "receiving",
  "pending_approval",
  "received",
] as const satisfies readonly LoadListStatus[];

export const defaultLoadListScheduleGroupLimits = (): LoadListScheduleGroupLimits =>
  Object.fromEntries(
    LOAD_LIST_SCHEDULE_GROUPS.map((group) => [group, LOAD_LIST_SCHEDULE_GROUP_PAGE_SIZE])
  ) as LoadListScheduleGroupLimits;

const parseGroupLimit = (value: string | null) => {
  const parsed = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(parsed) || parsed < 1) return LOAD_LIST_SCHEDULE_GROUP_PAGE_SIZE;
  return Math.min(parsed, LOAD_LIST_SCHEDULE_GROUP_MAX_LIMIT);
};

export const parseLoadListScheduleGroupLimits = (
  searchParams: URLSearchParams
): LoadListScheduleGroupLimits =>
  Object.fromEntries(
    LOAD_LIST_SCHEDULE_GROUPS.map((group) => [
      group,
      parseGroupLimit(searchParams.get(LOAD_LIST_SCHEDULE_LIMIT_PARAMS[group])),
    ])
  ) as LoadListScheduleGroupLimits;

/** In transit with an ETA before the business date; matches the status summary's late count. */
export const isLoadListPastEta = (
  loadList: { status: LoadListStatus; estimatedArrivalDate?: string | null },
  asOfDate: string
) => {
  const estimatedArrivalDate = loadList.estimatedArrivalDate;
  return (
    loadList.status === "in_transit" &&
    typeof estimatedArrivalDate === "string" &&
    estimatedArrivalDate !== "" &&
    estimatedArrivalDate < asOfDate
  );
};
