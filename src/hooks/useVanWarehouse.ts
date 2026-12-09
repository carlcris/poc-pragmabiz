import { useAuthStore } from "@/stores/authStore";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
import { toast } from "sonner";
import { VAN_ITEMS_QUERY_KEY } from "@/hooks/queryKeys";
import type { VanAdjustmentItemsResponse, VanItemsResponse } from "@/types/van-item-options";

interface VanWarehouse {
  id: string;
  code: string;
  name: string;
  isVan: boolean;
}

interface UserVanWarehouseData {
  userId: string;
  fullName: string;
  email: string;
  employeeId: string | null;
  vanWarehouseId: string | null;
  vanWarehouse: VanWarehouse | null;
}

export function useUserVanWarehouse() {
  return useQuery({
    queryKey: ["userVanWarehouse"],
    queryFn: async () => {
      const response = await apiClient.get<{ data: UserVanWarehouseData }>(
        "/api/users/me/van-warehouse"
      );
      return response.data;
    },
  });
}

export function useAssignVanWarehouse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (vanWarehouseId: string | null) => {
      const response = await apiClient.patch("/api/users/me/van-warehouse", {
        van_warehouse_id: vanWarehouseId,
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["userVanWarehouse"] });
      toast.success("Van warehouse assignment updated");
    },
    onError: (error: Error) => {
      toast.error(`Failed to update assignment: ${error.message}`);
    },
  });
}

type VanItemResponses = {
  sale: VanItemsResponse;
  adjustment: VanAdjustmentItemsResponse;
};

function useVanItemCatalog<Purpose extends keyof VanItemResponses>(
  warehouseId: string | null | undefined,
  search: string,
  page: number,
  purpose: Purpose
) {
  return useQuery({
    queryKey: [VAN_ITEMS_QUERY_KEY, warehouseId, purpose, search, page],
    queryFn: ({ signal }) =>
      apiClient.get<VanItemResponses[Purpose]>("/api/van-sales/items", {
        params: {
          warehouseId: warehouseId ?? undefined,
          search: search || undefined,
          page,
          limit: 5,
          purpose,
        },
        signal,
      }),
    enabled: !!warehouseId,
  });
}

export function useVanItems(warehouseId: string | null | undefined, search: string, page: number) {
  return useVanItemCatalog(warehouseId, search, page, "sale");
}

export function useVanAdjustmentItems(
  warehouseId: string | null | undefined,
  search: string,
  page: number
) {
  return useVanItemCatalog(warehouseId, search, page, "adjustment");
}

interface VanSalesStats {
  todaySales: number;
  transactions: number;
  itemsSold: number;
  invoices: unknown[];
}

export function useVanSalesStats() {
  const isLoggingOut = useAuthStore((state) => state.isLoggingOut);
  return useQuery({
    enabled: !isLoggingOut,
    queryKey: ["vanSalesStats"],
    queryFn: async () => {
      try {
        const data = await apiClient.get<VanSalesStats>("/api/van-sales/stats");
        return (
          data || {
            todaySales: 0,
            transactions: 0,
            itemsSold: 0,
            invoices: [],
          }
        );
      } catch {
        // Return default values on error
        return {
          todaySales: 0,
          transactions: 0,
          itemsSold: 0,
          invoices: [],
        };
      }
    },
    refetchInterval: 30000, // Refetch every 30 seconds
  });
}
