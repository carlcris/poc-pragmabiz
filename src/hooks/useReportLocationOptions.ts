import { useInfiniteQuery } from "@tanstack/react-query";
import { REPORT_LOCATION_OPTIONS_QUERY_SCOPE } from "@/hooks/queryKeys";
import { apiClient } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { useBusinessUnitStore } from "@/stores/businessUnitStore";
import type { ReportLocationOptionsResponse } from "@/types/report-location-options";

const LOCATION_OPTIONS_PAGE_SIZE = 5;

type ReportLocationOptionsFilters = {
  warehouseId?: string;
  search: string;
  enabled: boolean;
};

export function useReportLocationOptions({
  warehouseId,
  search,
  enabled,
}: ReportLocationOptionsFilters) {
  const companyId = useAuthStore((state) => state.user?.companyId);
  const userId = useAuthStore((state) => state.user?.id);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isLoggingOut = useAuthStore((state) => state.isLoggingOut);
  const businessUnitId = useBusinessUnitStore((state) => state.currentBusinessUnit?.id);
  const isBusinessUnitLoading = useBusinessUnitStore((state) => state.isLoading);
  const isSwitching = useBusinessUnitStore((state) => state.isSwitching);

  return useInfiniteQuery({
    queryKey: [
      "warehouse-locations",
      warehouseId ?? null,
      REPORT_LOCATION_OPTIONS_QUERY_SCOPE,
      companyId,
      businessUnitId,
      userId,
      search,
    ],
    queryFn: ({ pageParam, signal }) =>
      apiClient.get<ReportLocationOptionsResponse>("/api/reports/location-options", {
        params: {
          warehouseId,
          search: search || undefined,
          page: pageParam,
          limit: LOCATION_OPTIONS_PAGE_SIZE,
        },
        signal,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, _pages, lastPageParam) =>
      lastPage.hasMore ? lastPageParam + 1 : undefined,
    enabled: enabled && isAuthenticated && !isLoggingOut && !isBusinessUnitLoading && !isSwitching,
    staleTime: 5 * 60 * 1000,
  });
}
