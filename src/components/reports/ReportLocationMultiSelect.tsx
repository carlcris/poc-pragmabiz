"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { AsyncSearchMultiSelect } from "@/components/shared/AsyncSearchMultiSelect";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useReportLocationOptions } from "@/hooks/useReportLocationOptions";
import {
  REPORT_LOCATION_SEARCH_MAX_LENGTH,
  REPORT_LOCATION_SELECTION_LIMIT,
  type ReportLocationOption,
} from "@/types/report-location-options";

type ReportLocationMultiSelectProps = {
  warehouseId?: string;
  value: ReportLocationOption[];
  onValueChange: (locations: ReportLocationOption[]) => void;
  enabled: boolean;
  disabled: boolean;
};

export function ReportLocationMultiSelect({
  warehouseId,
  value,
  onValueChange,
  enabled,
  disabled,
}: ReportLocationMultiSelectProps) {
  const t = useTranslations("itemLocationBatchReportPage");
  const locations = useTranslations("warehouseLocationSelect");
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const trimmedSearch = search.trim();
  const debouncedSearch = useDebouncedValue(trimmedSearch, 300);
  const isSearchSettling = trimmedSearch !== debouncedSearch;
  const isOpen = open && enabled && !disabled;
  const query = useReportLocationOptions({
    warehouseId,
    search: debouncedSearch,
    enabled: isOpen && !isSearchSettling,
  });

  return (
    <AsyncSearchMultiSelect
      value={value}
      onValueChange={onValueChange}
      getOptionLabel={(option) => ({
        name: option.locationNamePath || option.name || option.code,
        detail:
          !warehouseId && option.warehouseName
            ? `${option.warehouseName} · ${option.code}`
            : option.code,
      })}
      query={query}
      open={isOpen}
      onOpenChange={setOpen}
      disabled={disabled}
      search={search}
      onSearchChange={setSearch}
      isSearchSettling={isSearchSettling}
      searchMaxLength={REPORT_LOCATION_SEARCH_MAX_LENGTH}
      selectionLimit={REPORT_LOCATION_SELECTION_LIMIT}
      labels={{
        field: t("locations"),
        summary: value.length ? t("locationsSelected", { count: value.length }) : t("allLocations"),
        search: locations("searchPlaceholder"),
        loading: locations("loading"),
        empty: locations("empty"),
        error: t("locationOptionsLoadError"),
        retry: t("retryLocationOptions"),
        limit: t("locationSelectionLimit", { count: REPORT_LOCATION_SELECTION_LIMIT }),
        clear: t("clearLocations"),
      }}
    />
  );
}
