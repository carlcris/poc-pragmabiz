"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { AsyncSearchMultiSelect } from "@/components/shared/AsyncSearchMultiSelect";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { REPORT_ITEM_SEARCH_MAX_LENGTH, useReportItemOptions } from "@/hooks/useReportItemOptions";
import { REPORT_ITEM_SELECTION_LIMIT, type ReportItemOption } from "@/types/report-item-options";

type ReportItemMultiSelectProps = {
  value: ReportItemOption[];
  onValueChange: (items: ReportItemOption[]) => void;
  enabled: boolean;
  disabled: boolean;
};

export function ReportItemMultiSelect({
  value,
  onValueChange,
  enabled,
  disabled,
}: ReportItemMultiSelectProps) {
  const t = useTranslations("itemLocationBatchReportPage");
  const items = useTranslations("inventoryItemSelect");
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const trimmedSearch = search.trim();
  const debouncedSearch = useDebouncedValue(trimmedSearch, 300);
  const isSearchSettling = trimmedSearch !== debouncedSearch;
  const isOpen = open && enabled && !disabled;
  const query = useReportItemOptions({
    search: debouncedSearch,
    enabled: isOpen && !isSearchSettling,
    pageSize: 5,
  });

  return (
    <AsyncSearchMultiSelect
      value={value}
      onValueChange={onValueChange}
      getOptionLabel={(option) => ({ name: option.name, detail: option.code })}
      query={query}
      open={isOpen}
      onOpenChange={setOpen}
      disabled={disabled}
      search={search}
      onSearchChange={setSearch}
      isSearchSettling={isSearchSettling}
      searchMaxLength={REPORT_ITEM_SEARCH_MAX_LENGTH}
      selectionLimit={REPORT_ITEM_SELECTION_LIMIT}
      labels={{
        field: t("item"),
        summary: value.length ? t("itemsSelected", { count: value.length }) : items("allItems"),
        search: items("searchItems"),
        loading: items("loadingItems"),
        empty: items("noItemsFound"),
        error: items("loadError"),
        retry: t("retryItemOptions"),
        limit: t("itemSelectionLimit", { count: REPORT_ITEM_SELECTION_LIMIT }),
        clear: t("clearItems"),
      }}
    />
  );
}
