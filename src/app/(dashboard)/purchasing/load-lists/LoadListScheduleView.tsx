"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Package } from "lucide-react";
import { EmptyStatePanel } from "@/components/shared/EmptyStatePanel";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { summarizeLoadListArrival } from "@/lib/load-lists/arrival-summary";
import { LOAD_LIST_SCHEDULE_GROUP_MAX_LIMIT } from "@/lib/load-lists/schedule-groups";
import { cn } from "@/lib/utils";
import {
  LOAD_LIST_SCHEDULE_GROUPS,
  type LoadList,
  type LoadListScheduleGroupKey,
  type LoadListScheduleResponse,
} from "@/types/load-list";
import { LoadListArrivalNote } from "./LoadListArrivalNote";
import { LoadListStatusText } from "./LoadListStatusText";
import { formatLoadListContainerSeal, formatLoadListCurrency } from "./load-list-display";

const GROUP_LABEL_KEYS: Record<LoadListScheduleGroupKey, { title: string; hint: string }> = {
  past_eta: { title: "pastEtaGroup", hint: "pastEtaGroupHint" },
  unscheduled: { title: "unscheduledGroup", hint: "unscheduledGroupHint" },
  upcoming: { title: "upcomingGroup", hint: "upcomingGroupHint" },
  arrived: { title: "arrivedGroup", hint: "arrivedGroupHint" },
};

type LoadListScheduleViewProps = {
  schedule?: LoadListScheduleResponse;
  isLoading: boolean;
  isRefreshing: boolean;
  hasActiveFilters: boolean;
  canViewTotalAmount: boolean;
  formatCalendarDate: (value: string) => string;
  formatDate: (value: string) => string;
  onShowMore: (group: LoadListScheduleGroupKey) => void;
  onOpen: (loadList: LoadList) => void;
  renderRowActions: (loadList: LoadList) => ReactNode;
};

const scheduleDateOf = (group: LoadListScheduleGroupKey, loadList: LoadList) =>
  group === "arrived"
    ? (loadList.actualArrivalDate ?? loadList.estimatedArrivalDate)
    : loadList.estimatedArrivalDate;

export function LoadListScheduleView({
  schedule,
  isLoading,
  isRefreshing,
  hasActiveFilters,
  canViewTotalAmount,
  formatCalendarDate,
  formatDate,
  onShowMore,
  onOpen,
  renderRowActions,
}: LoadListScheduleViewProps) {
  const t = useTranslations("loadListsPage");
  const locale = useLocale();
  const weekdayFormatter = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  const dayFormatter = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "2-digit",
    timeZone: "UTC",
  });

  if (isLoading || !schedule) {
    return (
      <div aria-busy="true">
        {Array.from({ length: 3 }, (_, groupIndex) => (
          <div key={groupIndex} className={cn(groupIndex > 0 && "border-t")}>
            <div className="px-4 pb-2 pt-4">
              <Skeleton className="h-4 w-32" />
            </div>
            {Array.from({ length: 2 }, (_, rowIndex) => (
              <div key={rowIndex} className="flex border-t">
                <div className="w-24 shrink-0 border-r px-4 py-3">
                  <Skeleton className="h-8 w-12" />
                </div>
                <div className="flex flex-1 items-center gap-5 px-4 py-3">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-4 w-56" />
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }

  const visibleGroups = LOAD_LIST_SCHEDULE_GROUPS.filter(
    (group) => schedule.groups[group].total > 0
  );

  if (visibleGroups.length === 0) {
    return (
      <EmptyStatePanel
        icon={Package}
        title={hasActiveFilters ? t("noMatchingTitle") : t("emptyTitle")}
        description={hasActiveFilters ? t("noMatchingDescription") : t("emptyDescription")}
      />
    );
  }

  const asOfDate = schedule.statusSummary.asOfDate;

  return (
    <div
      aria-busy={isRefreshing}
      className={cn("transition-opacity", isRefreshing && "opacity-60")}
    >
      {visibleGroups.map((group, groupIndex) => {
        const { data: loadLists, total, limit } = schedule.groups[group];
        const labels = GROUP_LABEL_KEYS[group];
        const headingId = `load-list-schedule-${group}`;
        const canShowMore = loadLists.length < total && limit < LOAD_LIST_SCHEDULE_GROUP_MAX_LIMIT;

        return (
          <section
            key={group}
            aria-labelledby={headingId}
            className={cn(groupIndex > 0 && "border-t")}
          >
            <div
              className={cn(
                "flex flex-wrap items-baseline gap-x-3 gap-y-1 px-4 pb-2 pt-4",
                group === "past_eta" && "bg-red-50/70 dark:bg-red-950/20"
              )}
            >
              <h2
                id={headingId}
                className={cn(
                  "text-sm font-semibold",
                  group === "past_eta"
                    ? "text-red-700 dark:text-red-400"
                    : "text-violet-700 dark:text-violet-300"
                )}
              >
                {t(labels.title)}
              </h2>
              <span className="text-xs tabular-nums text-muted-foreground">{total}</span>
              <span className="text-xs text-muted-foreground">
                {t(labels.hint, { date: formatCalendarDate(asOfDate) })}
              </span>
            </div>
            <ul>
              {loadLists.map((loadList) => {
                const scheduleDate = scheduleDateOf(group, loadList);
                const arrival = summarizeLoadListArrival(loadList, asOfDate);
                return (
                  // The LL number link is the keyboard path; the row click mirrors the table.
                  <li
                    key={loadList.id}
                    className="flex cursor-pointer border-t hover:bg-muted/40"
                    onClick={() => onOpen(loadList)}
                  >
                    <div className="w-24 shrink-0 border-r px-4 py-3 text-xs tabular-nums text-muted-foreground">
                      {scheduleDate ? (
                        <>
                          {weekdayFormatter.format(new Date(scheduleDate))}
                          <span className="block text-sm font-semibold text-foreground">
                            {dayFormatter.format(new Date(scheduleDate))}
                          </span>
                        </>
                      ) : (
                        <span className="block pt-2">{t("noEta")}</span>
                      )}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-5 gap-y-1 px-4 py-3 text-sm">
                      <Link
                        href={`/purchasing/load-lists/${loadList.id}`}
                        className="min-w-28 font-semibold hover:underline"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {loadList.llNumber}
                      </Link>
                      <LoadListStatusText status={loadList.status} className="min-w-24" />
                      <span className="min-w-0 flex-1 basis-64">
                        <span className="font-medium">{loadList.supplier?.name}</span>
                        <span className="text-muted-foreground">
                          {" · "}
                          {formatLoadListContainerSeal(loadList, t("noContainer"))}
                          {loadList.batchNumber &&
                            ` · ${t("batchValue", { value: loadList.batchNumber })}`}
                        </span>
                      </span>
                      {canViewTotalAmount && (
                        <span className="font-medium tabular-nums sm:min-w-24 sm:text-right">
                          {formatLoadListCurrency(
                            loadList.totalAmount ?? 0,
                            loadList.currency ?? "PHP",
                            locale
                          )}
                        </span>
                      )}
                      <LoadListArrivalNote
                        arrival={arrival}
                        unscheduledNote={t("createdOn", { date: formatDate(loadList.createdAt) })}
                        className="min-w-32 tabular-nums"
                      />
                      <div className="ml-auto" onClick={(event) => event.stopPropagation()}>
                        {renderRowActions(loadList)}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            {loadLists.length < total && (
              <div className="flex flex-wrap items-center gap-3 border-t px-4 py-2 text-xs text-muted-foreground">
                <span className="tabular-nums">
                  {t("groupShownCount", { shown: loadLists.length, total })}
                </span>
                {canShowMore && (
                  <Button
                    type="button"
                    variant="link"
                    size="sm"
                    className="h-auto p-0"
                    disabled={isRefreshing}
                    onClick={() => onShowMore(group)}
                  >
                    {t("showMore")}
                  </Button>
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
