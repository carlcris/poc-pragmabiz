"use client";

import { useRef, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Pencil, Search } from "lucide-react";
import {
  ItemCategoryMobileList,
  ItemCategoryMobileListSkeleton,
  type ItemCategoryListRow,
} from "@/components/item-categories/ItemCategoryMobileList";
import { ItemCategoryExpirationSheet } from "@/components/item-categories/ItemCategoryExpirationSheet";
import { DataTablePagination } from "@/components/shared/DataTablePagination";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusText } from "@/components/shared/StatusText";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RESOURCES } from "@/constants/resources";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useItemCategoriesPage } from "@/hooks/useItemCategories";
import { usePermissions } from "@/hooks/usePermissions";
import { splitCategoryExpirationDuration } from "@/lib/item-category-expiration-duration";
import { cn } from "@/lib/utils";
import type {
  ItemCategoryExpirationFilter,
  ItemCategoryWithExpiration,
} from "@/types/item-category";

const DEFAULT_PAGE_SIZE = 10;
// The categories API caps a page at 50 rows.
const PAGE_SIZE_OPTIONS = [10, 20, 50];
type ExpirationFilterOption = "all" | ItemCategoryExpirationFilter;

export default function ItemCategoriesPage() {
  const t = useTranslations("itemCategoriesPage");
  const common = useTranslations("common");
  const format = useFormatter();
  const [search, setSearch] = useState("");
  const [expirationFilter, setExpirationFilter] = useState<ExpirationFilterOption>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [editingCategory, setEditingCategory] = useState<ItemCategoryWithExpiration | null>(null);
  // The button that opened the sheet gets focus back once the sheet has closed.
  const editTrigger = useRef<HTMLElement | null>(null);
  const {
    canView,
    canEdit,
    permissions,
    isLoading: isPermissionLoading,
    error: permissionError,
  } = usePermissions();
  const isCheckingPermissions = isPermissionLoading || (!permissions && !permissionError);
  const canViewCategories = canView(RESOURCES.ITEM_CATEGORIES);
  const canEditCategories = canViewCategories && canEdit(RESOURCES.ITEM_CATEGORIES);
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const categories = useItemCategoriesPage(
    {
      page,
      limit: pageSize,
      search: debouncedSearch,
      expiration: expirationFilter === "all" ? null : expirationFilter,
    },
    canViewCategories
  );
  const pageData = categories.data;
  const lastPage = Math.max(1, pageData?.pagination.totalPages ?? 1);
  const isPageOutOfRange = pageData !== undefined && pageData.pagination.page > lastPage;

  // A category leaving the current filter can remove this page after the list refreshes.
  if (
    canViewCategories &&
    isPageOutOfRange &&
    pageData.pagination.page === page &&
    categories.isSuccess &&
    !categories.isPlaceholderData &&
    categories.fetchStatus === "idle"
  ) {
    setPage(lastPage);
  }

  // Ignore the empty invalid page while the corrected page is being fetched.
  const response = isPageOutOfRange ? undefined : pageData;
  const isInitialLoading =
    isCheckingPermissions ||
    (canViewCategories && !response && (categories.isPending || isPageOutOfRange));
  // Previous rows stay on screen while a new search, filter or page loads.
  const isRefreshing =
    canViewCategories && (categories.isPlaceholderData || search.trim() !== debouncedSearch);
  const isDenied = !isCheckingPermissions && !canViewCategories;
  const counts = pageData?.expirationCounts;

  function formatShelfLife({
    expirationDuration: count,
    expirationUnit,
  }: ItemCategoryWithExpiration) {
    if (count === null || expirationUnit === null) return t("notSet");
    if (expirationUnit === "days") return t("durationDays", { count });
    const { years, months } = splitCategoryExpirationDuration(count, expirationUnit);
    if (years && months) return t("durationYearsAndMonths", { years, months });
    return years ? t("durationYears", { count: years }) : t("durationMonths", { count: months });
  }

  function openEditor(category: ItemCategoryWithExpiration, trigger: HTMLElement | null) {
    editTrigger.current = trigger;
    setEditingCategory(category);
  }

  function closeEditor() {
    setEditingCategory(null);
    editTrigger.current?.focus();
    editTrigger.current = null;
  }

  const rows: ItemCategoryListRow[] = (response?.data ?? []).map((category) => ({
    category,
    shelfLife: formatShelfLife(category),
    hasExpiration: category.expirationUnit !== null,
    lastUpdated: format.dateTime(new Date(category.updatedAt), { dateStyle: "medium" }),
  }));

  const filterLabel = (label: string, count: number | undefined) =>
    count === undefined ? label : t("filterWithCount", { label, count });
  const filterOptions: { value: ExpirationFilterOption; label: string }[] = [
    { value: "all", label: filterLabel(t("filterAll"), counts && counts.set + counts.notSet) },
    { value: "set", label: filterLabel(t("filterSet"), counts?.set) },
    { value: "not_set", label: filterLabel(t("filterNotSet"), counts?.notSet) },
  ];

  let content;
  if (isDenied) {
    content = (
      <Alert variant="destructive">
        <AlertDescription>{permissionError ? t("loadError") : t("viewForbidden")}</AlertDescription>
      </Alert>
    );
  } else if (categories.isError && !response) {
    content = (
      <Alert variant="destructive">
        <AlertDescription>{t("loadError")}</AlertDescription>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="mt-2"
          disabled={categories.isFetching}
          onClick={() => void categories.refetch()}
        >
          {t("retry")}
        </Button>
      </Alert>
    );
  } else {
    const isEmpty = !isInitialLoading && rows.length === 0;
    content = (
      <div
        aria-busy={isInitialLoading || isRefreshing}
        className={cn("transition-opacity", isRefreshing && "opacity-60")}
      >
        <div className="md:hidden">
          {isInitialLoading ? (
            <ItemCategoryMobileListSkeleton rows={4} />
          ) : isEmpty ? (
            <p className="border-y py-10 text-center text-sm text-muted-foreground">{t("empty")}</p>
          ) : (
            <ItemCategoryMobileList
              rows={rows}
              canEdit={canEditCategories}
              onEdit={openEditor}
            />
          )}
        </div>
        <div className="hidden rounded-md border bg-background md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">{t("category")}</TableHead>
                <TableHead scope="col">{common("description")}</TableHead>
                <TableHead scope="col">{t("shelfLife")}</TableHead>
                <TableHead scope="col">{common("status")}</TableHead>
                <TableHead scope="col">{t("lastUpdated")}</TableHead>
                {canEditCategories && (
                  <TableHead scope="col" className="w-28 text-right">
                    {common("actions")}
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isInitialLoading ? (
                Array.from({ length: pageSize }, (_, index) => (
                  <TableRow key={index} aria-hidden>
                    <TableCell>
                      <Skeleton className="h-5 w-36 max-w-full" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-5 w-48 max-w-full" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-5 w-24 max-w-full" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-5 w-14 max-w-full" />
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <Skeleton className="h-5 w-24 max-w-full" />
                        <Skeleton className="h-3 w-20 max-w-full" />
                      </div>
                    </TableCell>
                    {canEditCategories && (
                      <TableCell>
                        <Skeleton className="ml-auto h-8 w-16" />
                      </TableCell>
                    )}
                  </TableRow>
                ))
              ) : isEmpty ? (
                <TableRow>
                  <TableCell
                    colSpan={canEditCategories ? 6 : 5}
                    className="h-36 text-center text-muted-foreground"
                  >
                    {t("empty")}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map(({ category, shelfLife, hasExpiration, lastUpdated }) => (
                  <TableRow
                    key={category.id}
                    className={cn(editingCategory?.id === category.id && "bg-muted/60")}
                  >
                    <TableCell>
                      <div className="flex flex-col gap-0.5">
                        <span className="break-words font-medium">{category.name}</span>
                        <span className="text-xs tracking-wide text-muted-foreground">
                          {category.code}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="max-w-xs">
                      {category.description ? (
                        <span className="line-clamp-2 break-words" title={category.description}>
                          {category.description}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell
                      className={cn("whitespace-nowrap", !hasExpiration && "text-muted-foreground")}
                    >
                      {shelfLife}
                    </TableCell>
                    <TableCell>
                      {category.isActive ? (
                        <StatusText tone="green">{common("active")}</StatusText>
                      ) : (
                        <StatusText>{common("inactive")}</StatusText>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-0.5">
                        <span className="whitespace-nowrap tabular-nums">{lastUpdated}</span>
                        {category.updatedByName ? (
                          <span className="break-words text-xs text-muted-foreground">
                            {category.updatedByName}
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                    {canEditCategories && (
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={(event) => openEditor(category, event.currentTarget)}
                          aria-label={t("editExpirationFor", { name: category.name })}
                        >
                          <Pencil className="h-4 w-4" aria-hidden />
                          {common("edit")}
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={t("title")} subtitle={t("description")} />
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative w-full sm:max-w-xs">
          <Search
            aria-hidden
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            aria-label={t("searchCategories")}
            placeholder={t("searchCategories")}
            className="pl-9 max-md:h-11"
            maxLength={100}
            value={search}
            disabled={!canViewCategories}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </div>
        <SegmentedControl
          aria-label={t("filterByExpiration")}
          value={expirationFilter}
          options={filterOptions.map((option) => ({ ...option, disabled: !canViewCategories }))}
          optionClassName="max-md:min-h-11"
          className="self-start sm:self-auto"
          onChange={(value) => {
            setExpirationFilter(value);
            setPage(1);
          }}
        />
      </div>

      {content}

      {canViewCategories && response && response.pagination.totalPages > 0 && (
        <DataTablePagination
          currentPage={response.pagination.page}
          totalPages={response.pagination.totalPages}
          totalItems={response.pagination.total}
          pageSize={response.pagination.limit}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          onPageChange={setPage}
          onPageSizeChange={(nextPageSize) => {
            setPageSize(nextPageSize);
            setPage(1);
          }}
        />
      )}
      {canEditCategories && editingCategory && (
        <ItemCategoryExpirationSheet
          key={editingCategory.id}
          category={editingCategory}
          onClose={closeEditor}
        />
      )}
    </div>
  );
}
