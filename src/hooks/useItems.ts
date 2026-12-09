import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { itemsApi } from "@/lib/api/items";
import {
  ITEMS_QUERY_KEY,
  ITEMS_STATS_QUERY_KEY,
  ITEMS_STOCK_QUERY_KEY,
  ITEM_LOCATIONS_QUERY_KEY,
  EXPIRED_BATCHES_REPORT_QUERY_KEY,
  REORDER_ALERTS_QUERY_KEY,
  REORDER_STATISTICS_QUERY_KEY,
  NOTIFICATIONS_QUERY_KEY,
  VAN_ITEMS_QUERY_KEY,
} from "@/hooks/queryKeys";
import { useRealtimeDomainInvalidation } from "@/hooks/useRealtimeDomainInvalidation";
import { TRANSFORMATION_ADDITIONAL_OUTPUT_ITEMS_QUERY_KEY } from "@/hooks/useTransformationAdditionalOutputItems";
import type {
  Item,
  CreateItemRequest,
  UpdateItemRequest,
  UpdateItemActivationRequest,
  ItemFilters,
  UpsertItemCustomFieldRequest,
  ItemResponse,
} from "@/types/item";
import type { ItemWithStock } from "@/app/api/items/route";

const ITEM_UNIT_OPTIONS_QUERY_KEY = "item-unit-options";
const LOOKUP_MAX_LIMIT = 50;

const invalidateItemCatalog = (queryClient: ReturnType<typeof useQueryClient>) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: [ITEMS_QUERY_KEY] }),
    queryClient.invalidateQueries({ queryKey: [ITEMS_STATS_QUERY_KEY] }),
  ]);

const invalidateInventoryQueries = (queryClient: ReturnType<typeof useQueryClient>) => {
  void invalidateItemCatalog(queryClient);
  void queryClient.invalidateQueries({ queryKey: [EXPIRED_BATCHES_REPORT_QUERY_KEY] });
};

const invalidateItemActivationDependents = (
  queryClient: ReturnType<typeof useQueryClient>,
  itemId: string
) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: [ITEMS_STOCK_QUERY_KEY] }),
    queryClient.invalidateQueries({ queryKey: [REORDER_ALERTS_QUERY_KEY] }),
    queryClient.invalidateQueries({ queryKey: [REORDER_STATISTICS_QUERY_KEY] }),
    queryClient.invalidateQueries({ queryKey: [NOTIFICATIONS_QUERY_KEY] }),
    queryClient.invalidateQueries({ queryKey: [VAN_ITEMS_QUERY_KEY] }),
    queryClient.invalidateQueries({ queryKey: [TRANSFORMATION_ADDITIONAL_OUTPUT_ITEMS_QUERY_KEY] }),
    queryClient.invalidateQueries({
      queryKey: [ITEM_LOCATIONS_QUERY_KEY, itemId],
      predicate: ({ queryKey }) => queryKey[3] === "move-batches",
    }),
  ]);

export interface ItemsFilters extends ItemFilters {
  warehouseId?: string;
  supplierId?: string;
  status?: "all" | "normal" | "low_stock" | "out_of_stock" | "overstock" | "discontinued";
  includeStock?: boolean;
  includeStats?: boolean;
}

export interface ItemsResponse {
  data: Item[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ItemsWithStockResponse {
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
    totalCount: number;
  };
  capabilities?: {
    canViewTotalAvailableValue: boolean;
  };
}

export interface ItemsStatsResponse {
  statistics: {
    totalAvailableValue: number | null;
    lowStockCount: number;
    outOfStockCount: number;
    totalCount: number;
  };
  capabilities?: {
    canViewTotalAvailableValue: boolean;
  };
}

type ItemsQueryOptions = ItemsFilters & {
  enabled?: boolean;
};

type ItemsStatsQueryOptions = Omit<ItemsFilters, "page" | "limit" | "includeStats"> & {
  enabled?: boolean;
};

type ItemBatchOptionsQueryOptions = {
  itemId?: string;
  warehouseId?: string;
  search?: string;
  limit?: number;
  enabled?: boolean;
};

export function useItems(filters?: ItemsQueryOptions) {
  const { enabled, ...restFilters } = filters ?? {};
  const normalizedFilters =
    restFilters.limit && restFilters.limit > LOOKUP_MAX_LIMIT
      ? { ...restFilters, limit: LOOKUP_MAX_LIMIT }
      : restFilters;
  const includeStock = normalizedFilters.includeStock ?? false;
  const includeStats = normalizedFilters.includeStats ?? false;

  useRealtimeDomainInvalidation("stock", {
    enabled: (enabled ?? true) && includeStock,
  });

  return useQuery({
    queryKey: [ITEMS_QUERY_KEY, normalizedFilters],
    enabled: enabled ?? true,
    queryFn: async () => {
      if (includeStock) {
        // Use items API for stock information
        const params = new URLSearchParams();
        if (normalizedFilters.search) params.append("search", normalizedFilters.search);
        if (normalizedFilters.category) params.append("category", normalizedFilters.category);
        if (normalizedFilters.warehouseId)
          params.append("warehouseId", normalizedFilters.warehouseId);
        if (normalizedFilters.supplierId) params.append("supplierId", normalizedFilters.supplierId);
        if (normalizedFilters.status && normalizedFilters.status !== "all")
          params.append("status", normalizedFilters.status);
        if (normalizedFilters.itemType) params.append("itemType", normalizedFilters.itemType);
        if (normalizedFilters.isActive !== undefined) {
          params.append("isActive", String(normalizedFilters.isActive));
        }
        if (includeStats) params.append("includeStats", "true");
        if (normalizedFilters.page) params.append("page", normalizedFilters.page.toString());
        if (normalizedFilters.limit) params.append("limit", normalizedFilters.limit.toString());

        const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api";
        const response = await fetch(`${API_BASE_URL}/items?${params.toString()}`, {
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(errorText || "Failed to fetch items with stock");
        }

        return response.json() as Promise<ItemsWithStockResponse>;
      } else {
        // Use regular items API
        return itemsApi.getItems(normalizedFilters) as Promise<ItemsResponse>;
      }
    },
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

export function useItemsStats(filters?: ItemsStatsQueryOptions) {
  const { enabled, ...restFilters } = filters ?? {};
  const normalizedFilters = restFilters;

  return useQuery({
    queryKey: [ITEMS_STATS_QUERY_KEY, normalizedFilters],
    enabled: enabled ?? true,
    queryFn: async () => {
      const params = new URLSearchParams();
      if (normalizedFilters.search) params.append("search", normalizedFilters.search);
      if (normalizedFilters.category) params.append("category", normalizedFilters.category);
      if (normalizedFilters.warehouseId)
        params.append("warehouseId", normalizedFilters.warehouseId);
      if (normalizedFilters.supplierId) params.append("supplierId", normalizedFilters.supplierId);
      if (normalizedFilters.status && normalizedFilters.status !== "all") {
        params.append("status", normalizedFilters.status);
      }
      if (normalizedFilters.itemType) params.append("itemType", normalizedFilters.itemType);
      params.append("includeStock", "true");
      params.append("includeStats", "true");
      params.append("statsOnly", "true");

      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api";
      const response = await fetch(`${API_BASE_URL}/items?${params.toString()}`, {
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Failed to fetch item statistics");
      }

      return response.json() as Promise<ItemsStatsResponse>;
    },
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });
}

export function useItem(id: string) {
  return useQuery({
    queryKey: [ITEMS_QUERY_KEY, id],
    queryFn: () => itemsApi.getItem(id),
    enabled: !!id,
  });
}

export function useItemBatches(options: ItemBatchOptionsQueryOptions) {
  const { itemId = "", warehouseId = "", search, limit = 5, enabled = true } = options;

  return useQuery({
    queryKey: [ITEMS_QUERY_KEY, itemId, "batches", { warehouseId, search, limit }],
    queryFn: () => itemsApi.getItemBatches(itemId, { warehouseId, search, limit }),
    enabled: enabled && !!itemId && !!warehouseId,
    staleTime: 30_000,
  });
}

export function useCreateItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateItemRequest) => itemsApi.createItem(data),
    onSuccess: () => {
      invalidateInventoryQueries(queryClient);
    },
  });
}

export function useUpdateItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateItemRequest }) =>
      itemsApi.updateItem(id, data),
    onSuccess: (result, variables) => {
      queryClient.setQueryData([ITEMS_QUERY_KEY, variables.id], result);
      invalidateInventoryQueries(queryClient);
      queryClient.invalidateQueries({ queryKey: [ITEM_UNIT_OPTIONS_QUERY_KEY, variables.id] });
      if (variables.data.isActive !== undefined) {
        void invalidateItemActivationDependents(queryClient, variables.id);
      }
    },
  });
}

export function useSetItemActivation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, isActive }: { id: string } & UpdateItemActivationRequest) =>
      itemsApi.setItemActivation(id, { isActive }),
    onSuccess: (_result, { id }) =>
      Promise.all([
        invalidateItemCatalog(queryClient),
        invalidateItemActivationDependents(queryClient, id),
      ]),
  });
}

const updateItemCustomFieldsCache = (
  queryClient: ReturnType<typeof useQueryClient>,
  itemId: string,
  customFields: Record<string, unknown>
) => {
  queryClient.setQueryData<ItemResponse>([ITEMS_QUERY_KEY, itemId], (current) =>
    current
      ? {
          ...current,
          data: {
            ...current.data,
            customFields,
          },
        }
      : current
  );
};

export function useUpsertItemCustomField() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpsertItemCustomFieldRequest }) =>
      itemsApi.upsertItemCustomField(id, data),
    onSuccess: (result, variables) => {
      updateItemCustomFieldsCache(queryClient, variables.id, result.data.customFields);
      invalidateInventoryQueries(queryClient);
      queryClient.invalidateQueries({ queryKey: [ITEMS_QUERY_KEY, variables.id] });
    },
  });
}

export function useDeleteItemCustomField() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, key }: { id: string; key: string }) =>
      itemsApi.deleteItemCustomField(id, key),
    onSuccess: (result, variables) => {
      updateItemCustomFieldsCache(queryClient, variables.id, result.data.customFields);
      invalidateInventoryQueries(queryClient);
      queryClient.invalidateQueries({ queryKey: [ITEMS_QUERY_KEY, variables.id] });
    },
  });
}
