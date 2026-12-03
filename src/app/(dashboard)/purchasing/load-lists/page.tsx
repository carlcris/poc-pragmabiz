"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CalendarDays, List, Package, Plus, Search, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  useLoadListSchedule,
  useLoadLists,
  useDeleteLoadList,
  useUpdateLoadListStatus,
} from "@/hooks/useLoadLists";
import { useResourcePermissions } from "@/hooks/usePermissions";
import { RESOURCES } from "@/constants/resources";
import { BusinessUnitSelect } from "@/components/business-units/BusinessUnitSelect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ClientOnly } from "@/components/shared/ClientOnly";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { DataTablePagination } from "@/components/shared/DataTablePagination";
import { EmptyStatePanel } from "@/components/shared/EmptyStatePanel";
import {
  LOAD_LIST_SCHEDULE_GROUP_PAGE_SIZE,
  defaultLoadListScheduleGroupLimits,
} from "@/lib/load-lists/schedule-groups";
import { cn } from "@/lib/utils";
import type { LoadList, LoadListScheduleGroupKey } from "@/types/load-list";
import type { Supplier } from "@/types/supplier";
import { LoadListLoadError } from "./LoadListLoadError";
import { LoadListRowActions } from "./LoadListRowActions";
import { LoadListScheduleView } from "./LoadListScheduleView";
import { LoadListStatusSelect, type LoadListStatusFilter } from "./LoadListStatusSelect";
import { LoadListSupplierFilter } from "./LoadListSupplierFilter";
import { LoadListTable } from "./LoadListTable";
import { OPEN_LOAD_LIST_STATUSES } from "./load-list-status-presentation";

type LoadListDisplayMode = "schedule" | "table";

// The schedule groups open load lists by arrival and leaves cancelled ones to the table.
const SCHEDULE_EXCLUDED_STATUSES = ["cancelled"] as const;

export default function LoadListsPage() {
  const t = useTranslations("loadListsPage");
  const locale = useLocale();
  const router = useRouter();
  const [displayMode, setDisplayMode] = useState<LoadListDisplayMode>("schedule");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [groupLimits, setGroupLimits] = useState(defaultLoadListScheduleGroupLimits);
  const [statusFilter, setStatusFilter] = useState<LoadListStatusFilter>("all");
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [destinationBusinessUnitFilter, setDestinationBusinessUnitFilter] = useState("");
  // Each dialog keeps its load list after closing so the closing animation still names it.
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [llToDelete, setLLToDelete] = useState<LoadList | null>(null);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [llToCancel, setLLToCancel] = useState<LoadList | null>(null);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [llToConfirm, setLLToConfirm] = useState<LoadList | null>(null);

  const deleteMutation = useDeleteLoadList();
  const updateStatusMutation = useUpdateLoadListStatus();
  const {
    canCreate: canCreateLoadLists,
    canEdit: canEditLoadLists,
    canDelete: canDeleteLoadLists,
  } = useResourcePermissions(RESOURCES.LOAD_LISTS);

  const isScheduleMode = displayMode === "schedule";
  const sharedFilters = {
    search,
    status: statusFilter,
    supplierId: selectedSupplier?.id,
    destinationBusinessUnitId: destinationBusinessUnitFilter || undefined,
  };
  const tableQuery = useLoadLists(
    { ...sharedFilters, page, limit: pageSize, includeStatusSummary: true },
    !isScheduleMode
  );
  const scheduleQuery = useLoadListSchedule({ ...sharedFilters, groupLimits }, isScheduleMode);
  const activeQuery = isScheduleMode ? scheduleQuery : tableQuery;
  const statusSummary = activeQuery.data?.statusSummary;
  const canViewTotalAmount = activeQuery.data?.capabilities?.canViewTotalAmount === true;

  // Any filter change starts the table at page 1 and each schedule group at one page.
  const resetPaging = () => {
    setPage(1);
    setGroupLimits(defaultLoadListScheduleGroupLimits());
  };

  const trimmedSearchInput = searchInput.trim();
  useEffect(() => {
    if (trimmedSearchInput === search) return;

    const timeout = window.setTimeout(() => {
      setSearch(trimmedSearchInput);
      setPage(1);
      setGroupLimits(defaultLoadListScheduleGroupLimits());
    }, 400);

    return () => window.clearTimeout(timeout);
  }, [trimmedSearchInput, search]);

  const formatDate = (value: string) =>
    new Intl.DateTimeFormat(locale, { year: "numeric", month: "short", day: "2-digit" }).format(
      new Date(value)
    );

  // Arrival and business dates are calendar dates; UTC keeps them on their day.
  const formatCalendarDate = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      year: "numeric",
      month: "short",
      day: "2-digit",
      timeZone: "UTC",
    }).format(new Date(value));

  const handleDisplayModeChange = (mode: LoadListDisplayMode) => {
    if (mode === displayMode) return;
    if (mode === "schedule" && statusFilter === "cancelled") {
      setStatusFilter("all");
    }
    setDisplayMode(mode);
    resetPaging();
  };

  const handleOpenLL = (ll: LoadList) => router.push(`/purchasing/load-lists/${ll.id}`);
  const handleEditLL = (ll: LoadList) => router.push(`/purchasing/load-lists/${ll.id}/edit`);

  const handleShowMore = (group: LoadListScheduleGroupKey) =>
    setGroupLimits((current) => ({
      ...current,
      [group]: current[group] + LOAD_LIST_SCHEDULE_GROUP_PAGE_SIZE,
    }));

  const confirmDelete = async () => {
    if (!llToDelete) return;

    try {
      await deleteMutation.mutateAsync(llToDelete.id);
      toast.success(t("deleteSuccess"));
      setDeleteDialogOpen(false);
    } catch (err) {
      console.error("Failed to delete load list:", err);
      toast.error(t("deleteError"));
    }
  };

  const confirmCancel = async () => {
    if (!llToCancel) return;

    try {
      await updateStatusMutation.mutateAsync({
        id: llToCancel.id,
        data: { status: "cancelled" },
      });
      toast.success(t("cancelSuccess"));
      setCancelDialogOpen(false);
    } catch (err) {
      console.error("Failed to cancel load list:", err);
      toast.error(t("cancelError"));
    }
  };

  const confirmLoadList = async () => {
    if (!llToConfirm) return;

    try {
      await updateStatusMutation.mutateAsync({
        id: llToConfirm.id,
        data: { status: "confirmed" },
      });
      toast.success(t("confirmSuccess"));
      setConfirmDialogOpen(false);
    } catch (err) {
      console.error("Failed to confirm load list:", err);
      toast.error(t("confirmError"));
    }
  };

  const renderRowActions = (ll: LoadList) => (
    <LoadListRowActions
      loadList={ll}
      canEdit={canEditLoadLists}
      canDelete={canDeleteLoadLists}
      isStatusUpdating={updateStatusMutation.isPending}
      isDeleting={deleteMutation.isPending}
      onEdit={handleEditLL}
      onConfirm={(loadList) => {
        setLLToConfirm(loadList);
        setConfirmDialogOpen(true);
      }}
      onCancel={(loadList) => {
        setLLToCancel(loadList);
        setCancelDialogOpen(true);
      }}
      onDelete={(loadList) => {
        setLLToDelete(loadList);
        setDeleteDialogOpen(true);
      }}
    />
  );

  const openLoadListCount = statusSummary
    ? OPEN_LOAD_LIST_STATUSES.reduce((total, status) => total + statusSummary.counts[status], 0)
    : 0;
  const hasActiveFilters =
    statusFilter !== "all" ||
    Boolean(search) ||
    Boolean(selectedSupplier) ||
    Boolean(destinationBusinessUnitFilter);
  const tableRows = tableQuery.data?.data ?? [];
  const tablePagination = tableQuery.data?.pagination;

  const displayModes = [
    { mode: "schedule" as const, label: t("scheduleView"), icon: CalendarDays },
    { mode: "table" as const, label: t("tableView"), icon: List },
  ];

  return (
    <div className="flex flex-col gap-4 md:h-full">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="whitespace-nowrap text-lg font-semibold tracking-tight sm:text-xl">
            {t("title")}
          </h1>
          <p className="text-xs text-muted-foreground sm:text-sm">{t("subtitle")}</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <div aria-label={t("summaryLabel")} className="min-h-5 text-sm tabular-nums">
            {activeQuery.isLoading ? (
              <Skeleton className="h-5 w-48" />
            ) : statusSummary ? (
              <p className="flex flex-wrap gap-x-2 text-muted-foreground">
                <span>{t("loadListCount", { count: statusSummary.total })}</span>
                <span aria-hidden="true">·</span>
                <span>{t("openLoadListCount", { count: openLoadListCount })}</span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    statusSummary.lateCount > 0
                      ? "font-medium text-red-700 dark:text-red-400"
                      : undefined
                  }
                >
                  {t("lateLoadListCount", { count: statusSummary.lateCount })}
                </span>
              </p>
            ) : null}
          </div>
          {canCreateLoadLists && (
            <Button
              onClick={() => router.push("/purchasing/load-lists/new")}
              className="w-full flex-shrink-0 sm:w-auto"
            >
              <Plus aria-hidden="true" className="mr-2 h-4 w-4" />
              {t("createAction")}
            </Button>
          )}
        </div>
      </div>

      <section
        aria-label={t("listLabel")}
        className="flex flex-col overflow-hidden rounded-lg border bg-card md:min-h-0 md:flex-1"
      >
        <div className="flex shrink-0 flex-col gap-2 border-b p-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div
            role="group"
            aria-label={t("displayModeLabel")}
            className="inline-flex shrink-0 gap-0.5 self-start rounded-md bg-muted p-1"
          >
            {displayModes.map(({ mode, label, icon: Icon }) => (
              <button
                key={mode}
                type="button"
                aria-pressed={displayMode === mode}
                onClick={() => handleDisplayModeChange(mode)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-sm px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  displayMode === mode && "bg-background text-foreground shadow-sm"
                )}
              >
                <Icon aria-hidden="true" className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:min-w-56 sm:flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-3 h-4 w-4 text-muted-foreground"
            />
            <Input
              type="search"
              aria-label={t("searchLabel")}
              placeholder={t("searchPlaceholder")}
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              className="bg-background pl-8"
            />
          </div>
          <ClientOnly fallback={<Skeleton className="h-10 w-full sm:w-52" />}>
            <LoadListStatusSelect
              value={statusFilter}
              onValueChange={(status) => {
                setStatusFilter(status);
                resetPaging();
              }}
              statusSummary={statusSummary}
              excludedStatuses={isScheduleMode ? SCHEDULE_EXCLUDED_STATUSES : undefined}
            />
          </ClientOnly>
          <ClientOnly fallback={<Skeleton className="h-10 w-full sm:w-56" />}>
            <LoadListSupplierFilter
              selectedSupplier={selectedSupplier}
              onSupplierChange={(supplier) => {
                setSelectedSupplier(supplier);
                resetPaging();
              }}
            />
          </ClientOnly>
          <ClientOnly fallback={<Skeleton className="h-10 w-full sm:w-56" />}>
            <div className="flex w-full gap-2 sm:w-56">
              <BusinessUnitSelect
                value={destinationBusinessUnitFilter}
                onValueChange={(value) => {
                  setDestinationBusinessUnitFilter(value);
                  resetPaging();
                }}
                labelVariant="warehouse"
                buttonClassName="h-10"
              />
              {destinationBusinessUnitFilter && (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="shrink-0"
                  aria-label={t("clearDestinationBusinessUnit")}
                  onClick={() => {
                    setDestinationBusinessUnitFilter("");
                    resetPaging();
                  }}
                >
                  <XCircle aria-hidden="true" className="h-4 w-4" />
                </Button>
              )}
            </div>
          </ClientOnly>
        </div>

        <div className="overflow-auto overscroll-contain md:min-h-0 md:flex-1">
          {activeQuery.error ? (
            <LoadListLoadError
              isRetrying={activeQuery.isFetching}
              onRetry={() => void activeQuery.refetch()}
            />
          ) : isScheduleMode ? (
            <LoadListScheduleView
              schedule={scheduleQuery.data}
              isLoading={scheduleQuery.isLoading}
              isRefreshing={scheduleQuery.isPlaceholderData}
              hasActiveFilters={hasActiveFilters}
              canViewTotalAmount={canViewTotalAmount}
              formatCalendarDate={formatCalendarDate}
              formatDate={formatDate}
              onShowMore={handleShowMore}
              onOpen={handleOpenLL}
              renderRowActions={renderRowActions}
            />
          ) : !tableQuery.isLoading && tableRows.length === 0 ? (
            <EmptyStatePanel
              icon={Package}
              title={hasActiveFilters ? t("noMatchingTitle") : t("emptyTitle")}
              description={hasActiveFilters ? t("noMatchingDescription") : t("emptyDescription")}
            />
          ) : (
            <LoadListTable
              loadLists={tableRows}
              isLoading={tableQuery.isLoading}
              asOfDate={statusSummary?.asOfDate}
              canViewTotalAmount={canViewTotalAmount}
              formatDate={formatCalendarDate}
              onOpen={handleOpenLL}
              renderRowActions={renderRowActions}
            />
          )}
        </div>

        {!isScheduleMode && !tableQuery.error && tablePagination && tablePagination.total > 0 && (
          <div className="shrink-0 border-t px-4 py-3">
            <DataTablePagination
              currentPage={page}
              totalPages={tablePagination.totalPages}
              pageSize={pageSize}
              totalItems={tablePagination.total}
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
            />
          </div>
        )}
      </section>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("deleteDescription", { code: llToDelete?.llNumber ?? "" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={deleteMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? t("deleting") : t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("cancelTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("cancelDescription", { code: llToCancel?.llNumber ?? "" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancelBack")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmCancel}
              disabled={updateStatusMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {updateStatusMutation.isPending ? t("cancelling") : t("confirmCancel")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("confirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("confirmDescription", { code: llToConfirm?.llNumber ?? "" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmLoadList} disabled={updateStatusMutation.isPending}>
              {updateStatusMutation.isPending ? t("confirming") : t("confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
