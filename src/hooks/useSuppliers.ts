import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { suppliersApi } from "@/lib/api/suppliers";
import { STOCK_IN_TRANSIT_QUERY_PREFIXES } from "@/hooks/queryKeys";
import { useBusinessUnitStore } from "@/stores/businessUnitStore";
import type {
  SupplierFilters,
  CreateSupplierRequest,
  UpdateSupplierRequest,
} from "@/types/supplier";

const SUPPLIERS_QUERY_KEY = "suppliers";
const LOOKUP_MAX_LIMIT = 50;

const normalizeSupplierFilters = (filters?: SupplierFilters): SupplierFilters | undefined => {
  if (!filters) return filters;
  if (!filters.limit || filters.limit <= LOOKUP_MAX_LIMIT) return filters;
  return { ...filters, limit: LOOKUP_MAX_LIMIT };
};

export function useSuppliers(filters?: SupplierFilters) {
  const currentBusinessUnitId = useBusinessUnitStore((state) => state.currentBusinessUnit?.id);
  const { enabled, ...restFilters } = (filters ?? {}) as SupplierFilters & { enabled?: boolean };
  const normalizedFilters = normalizeSupplierFilters(restFilters);
  return useQuery({
    queryKey: [SUPPLIERS_QUERY_KEY, currentBusinessUnitId ?? null, normalizedFilters],
    queryFn: () => suppliersApi.getSuppliers(normalizedFilters),
    enabled: enabled ?? true,
    placeholderData: keepPreviousData,
  });
}

export function useSupplier(id: string) {
  const currentBusinessUnitId = useBusinessUnitStore((state) => state.currentBusinessUnit?.id);
  return useQuery({
    queryKey: [SUPPLIERS_QUERY_KEY, currentBusinessUnitId ?? null, id],
    queryFn: () => suppliersApi.getSupplier(id),
    enabled: !!id,
  });
}

export function useCreateSupplier() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateSupplierRequest) => suppliersApi.createSupplier(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [SUPPLIERS_QUERY_KEY] });
    },
  });
}

export function useUpdateSupplier() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateSupplierRequest }) =>
      suppliersApi.updateSupplier(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [SUPPLIERS_QUERY_KEY] });
    },
  });
}

export function useDeleteSupplier() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => suppliersApi.deleteSupplier(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: [SUPPLIERS_QUERY_KEY] }),
        ...STOCK_IN_TRANSIT_QUERY_PREFIXES.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey })
        ),
      ]);
    },
  });
}
