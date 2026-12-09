import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
  type QueryClient,
} from "@tanstack/react-query";
import { purchaseOrdersApi } from "@/lib/api/purchase-orders";
import type {
  PurchaseOrderFilters,
  CreatePurchaseOrderRequest,
  UpdatePurchaseOrderRequest,
} from "@/types/purchase-order";

const PURCHASE_ORDERS_QUERY_KEY = "purchaseOrders";

const invalidateSavedDraftPurchaseOrder = (queryClient: QueryClient, orderId: string) =>
  queryClient.invalidateQueries({
    queryKey: [PURCHASE_ORDERS_QUERY_KEY],
    predicate: ({ queryKey: [, scope] }) => {
      if (typeof scope === "string") return scope === orderId;
      return (
        !scope ||
        (typeof scope === "object" &&
          (!("status" in scope) ||
            !scope.status ||
            scope.status === "draft" ||
            scope.status === "all"))
      );
    },
  });

export function usePurchaseOrders(filters?: PurchaseOrderFilters) {
  return useQuery({
    queryKey: [PURCHASE_ORDERS_QUERY_KEY, filters],
    queryFn: () => purchaseOrdersApi.getPurchaseOrders(filters),
    placeholderData: keepPreviousData,
  });
}

export function usePurchaseOrder(id: string) {
  return useQuery({
    queryKey: [PURCHASE_ORDERS_QUERY_KEY, id],
    queryFn: () => purchaseOrdersApi.getPurchaseOrder(id),
    enabled: !!id,
  });
}

export function useCreatePurchaseOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreatePurchaseOrderRequest) => purchaseOrdersApi.createPurchaseOrder(data),
    onSuccess: ({ id }) => invalidateSavedDraftPurchaseOrder(queryClient, id),
  });
}

export function useUpdatePurchaseOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdatePurchaseOrderRequest }) =>
      purchaseOrdersApi.updatePurchaseOrder(id, data),
    onSuccess: ({ id }) => invalidateSavedDraftPurchaseOrder(queryClient, id),
  });
}

export function useDeletePurchaseOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => purchaseOrdersApi.deletePurchaseOrder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [PURCHASE_ORDERS_QUERY_KEY] });
    },
  });
}

export function useSubmitPurchaseOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => purchaseOrdersApi.submitPurchaseOrder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [PURCHASE_ORDERS_QUERY_KEY] });
    },
  });
}

export function useApprovePurchaseOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => purchaseOrdersApi.approvePurchaseOrder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [PURCHASE_ORDERS_QUERY_KEY] });
    },
  });
}

export function useCancelPurchaseOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => purchaseOrdersApi.cancelPurchaseOrder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [PURCHASE_ORDERS_QUERY_KEY] });
    },
  });
}

export function useCompletePurchaseOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => purchaseOrdersApi.completePurchaseOrder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [PURCHASE_ORDERS_QUERY_KEY] });
    },
  });
}
