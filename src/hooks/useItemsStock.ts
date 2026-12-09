import { useQuery } from "@tanstack/react-query";
import type { ItemWithStock } from "@/app/api/items/route";
import { ITEMS_STOCK_QUERY_KEY } from "@/hooks/queryKeys";

export interface ItemsStockFilters {
  search?: string;
  category?: string;
  warehouseId?: string;
  supplierId?: string;
  status?: "all" | "normal" | "low_stock" | "out_of_stock" | "overstock" | "discontinued";
  itemType?: string;
  isActive?: boolean;
  includeStats?: boolean;
  page?: number;
  limit?: number;
}

export interface ItemsStockResponse {
  data: ItemWithStock[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  statistics?: {
    totalAvailableValue: number | null;
    lowStockCount: number;
    outOfStockCount: number;
  };
  capabilities?: {
    canViewTotalAvailableValue: boolean;
  };
}

type UseItemsStockOptions = {
  enabled?: boolean;
};

export function useItemsStock(filters?: ItemsStockFilters, options: UseItemsStockOptions = {}) {
  return useQuery<ItemsStockResponse>({
    queryKey: [ITEMS_STOCK_QUERY_KEY, filters],
    queryFn: async () => {
      const params = new URLSearchParams();

      if (filters?.search) params.append("search", filters.search);
      if (filters?.category) params.append("category", filters.category);
      if (filters?.warehouseId) params.append("warehouseId", filters.warehouseId);
      if (filters?.supplierId) params.append("supplierId", filters.supplierId);
      if (filters?.status && filters.status !== "all") params.append("status", filters.status);
      if (filters?.itemType) params.append("itemType", filters.itemType);
      if (filters?.isActive !== undefined) params.append("isActive", String(filters.isActive));
      if (filters?.includeStats) params.append("includeStats", "true");
      if (filters?.page) params.append("page", filters.page.toString());
      if (filters?.limit) params.append("limit", filters.limit.toString());

      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api";
      const response = await fetch(`${API_BASE_URL}/items?${params.toString()}`, {
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Failed to fetch items");
      }

      return response.json();
    },
    enabled: options.enabled !== false,
    staleTime: 30_000,
  });
}
