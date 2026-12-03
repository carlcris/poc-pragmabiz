import type { LoadListStatus } from "@/types/load-list";

type LoadListStatusPresentation = {
  labelKey: string;
  textClassName: string;
  markerClassName: string;
};

export const LOAD_LIST_STATUS_PRESENTATION: Record<LoadListStatus, LoadListStatusPresentation> = {
  draft: {
    labelKey: "draft",
    textClassName: "text-zinc-600 dark:text-zinc-400",
    markerClassName: "bg-zinc-500",
  },
  confirmed: {
    labelKey: "confirmed",
    textClassName: "text-blue-700 dark:text-blue-400",
    markerClassName: "bg-blue-600",
  },
  in_transit: {
    labelKey: "inTransit",
    textClassName: "text-purple-700 dark:text-purple-400",
    markerClassName: "bg-purple-600",
  },
  arrived: {
    labelKey: "arrived",
    textClassName: "text-indigo-700 dark:text-indigo-400",
    markerClassName: "bg-indigo-600",
  },
  receiving: {
    labelKey: "receiving",
    textClassName: "text-amber-700 dark:text-amber-400",
    markerClassName: "bg-amber-600",
  },
  pending_approval: {
    labelKey: "pendingApproval",
    textClassName: "text-yellow-700 dark:text-yellow-400",
    markerClassName: "bg-yellow-600",
  },
  received: {
    labelKey: "received",
    textClassName: "text-green-700 dark:text-green-400",
    markerClassName: "bg-green-600",
  },
  cancelled: {
    labelKey: "cancelled",
    textClassName: "text-red-700 dark:text-red-400",
    markerClassName: "bg-red-600",
  },
};

export const OPEN_LOAD_LIST_STATUSES = [
  "draft",
  "confirmed",
  "in_transit",
  "arrived",
  "receiving",
  "pending_approval",
] as const satisfies readonly LoadListStatus[];

export const CLOSED_LOAD_LIST_STATUSES = [
  "received",
  "cancelled",
] as const satisfies readonly LoadListStatus[];
