import { keepPreviousData, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { posApi } from "@/lib/api/pos";
import { invalidatePosCheckout } from "@/hooks/pos-checkout-cache";
import { useBusinessUnitStore } from "@/stores/businessUnitStore";
import type { POSTransactionCreate } from "@/types/pos";
import type { ApiQueryParams } from "@/types/api";
import { toast } from "sonner";

type PosMutationMessages = {
  success: string;
  error: string;
};

export function usePOSTransactions(params?: ApiQueryParams) {
  return useQuery({
    queryKey: ["pos-transactions", params],
    queryFn: () => posApi.getTransactions(params),
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

export function usePOSTransaction(id: string) {
  return useQuery({
    queryKey: ["pos-transactions", id],
    queryFn: () => posApi.getTransaction(id),
    enabled: !!id,
    staleTime: 60 * 1000,
  });
}

export function useCreatePOSTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: POSTransactionCreate) => posApi.createTransaction(data),
    onMutate: () => useBusinessUnitStore.getState().currentBusinessUnit?.id,
    onSuccess: (result, request, businessUnitId) =>
      invalidatePosCheckout(queryClient, result, request, businessUnitId),
  });
}

export function useVoidPOSTransaction(messages?: PosMutationMessages) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => posApi.voidTransaction(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pos-transactions"] });
      toast.success(messages?.success || "Transaction voided successfully");
    },
    onError: (error: Error) => {
      toast.error(messages?.error || `Failed to void transaction: ${error.message}`);
    },
  });
}
