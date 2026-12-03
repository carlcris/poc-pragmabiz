"use client";

import { useTranslations } from "next-intl";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { LoadListStatus, LoadListStatusSummary } from "@/types/load-list";
import {
  CLOSED_LOAD_LIST_STATUSES,
  LOAD_LIST_STATUS_PRESENTATION,
  OPEN_LOAD_LIST_STATUSES,
} from "./load-list-status-presentation";

export type LoadListStatusFilter = LoadListStatus | "all";

type LoadListStatusSelectProps = {
  value: LoadListStatusFilter;
  onValueChange: (value: LoadListStatusFilter) => void;
  statusSummary?: LoadListStatusSummary;
  /** Statuses the current view cannot show, left out of the options. */
  excludedStatuses?: readonly LoadListStatus[];
};

export function LoadListStatusSelect({
  value,
  onValueChange,
  statusSummary,
  excludedStatuses = [],
}: LoadListStatusSelectProps) {
  const t = useTranslations("loadListsPage");
  const statusGroups = [
    { key: "open", label: t("openStatusGroup"), statuses: OPEN_LOAD_LIST_STATUSES },
    { key: "closed", label: t("closedStatusGroup"), statuses: CLOSED_LOAD_LIST_STATUSES },
  ];

  const renderCount = (count: number | undefined) =>
    count === undefined ? null : (
      <span className="ml-auto pl-3 text-xs tabular-nums text-muted-foreground">{count}</span>
    );

  return (
    <Select value={value} onValueChange={(next) => onValueChange(next as LoadListStatusFilter)}>
      <SelectTrigger aria-label={t("statusFilterLabel")} className="w-full bg-background sm:w-52">
        <SelectValue placeholder={t("allStatuses")} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">
          <span className="flex w-full items-center">
            {t("allStatuses")}
            {renderCount(statusSummary?.total)}
          </span>
        </SelectItem>
        {statusGroups.map((group) => (
          <SelectGroup key={group.key}>
            <SelectLabel>{group.label}</SelectLabel>
            {group.statuses
              .filter((status) => !excludedStatuses.includes(status))
              .map((status) => {
                const presentation = LOAD_LIST_STATUS_PRESENTATION[status];
                return (
                  <SelectItem key={status} value={status}>
                    <span className="flex w-full items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={cn("h-2 w-2 shrink-0 rounded-sm", presentation.markerClassName)}
                      />
                      {t(presentation.labelKey)}
                      {renderCount(statusSummary?.counts[status])}
                    </span>
                  </SelectItem>
                );
              })}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );
}
