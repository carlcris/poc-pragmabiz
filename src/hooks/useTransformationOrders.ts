import { EXPIRED_BATCHES_REPORT_QUERY_KEY } from "@/hooks/queryKeys";
import { useQuery, useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { transformationOrdersApi } from "@/lib/api/transformation-orders";
import { transformationOrderIdSchema } from "@/lib/validations/transformation-order";
import { invalidateItemQuantityComposition } from "@/hooks/item-quantity-composition-cache";
import type {
  TransformationOrderFilters,
  ScopedTransformationOrderApi,
  TransformationOrderDetailApi,
  CreateTransformationOrderRequest,
  UpdateTransformationOrderRequest,
  ExecuteTransformationOrderRequest,
} from "@/types/transformation-order";
import { INVENTORY_RESERVATIONS_QUERY_KEY } from "@/hooks/queryKeys";

export const TRANSFORMATION_ORDERS_QUERY_KEY = "transformation-orders";

export function invalidateTransformationQuantityComposition(
  queryClient: QueryClient,
  order: ScopedTransformationOrderApi | undefined,
  operation: "reserve" | "execute"
) {
  const lines = [
    ...(order?.inputs ?? []),
    ...(operation === "execute" ? (order?.outputs ?? []) : []),
  ];
  return invalidateItemQuantityComposition(queryClient, {
    itemIds: lines.map((line) => line.item_id),
    warehouseIds: [order?.source_warehouse_id, ...lines.map((line) => line.warehouse_id)],
    businessUnitIds: [order?.business_unit_id],
    quantityType: operation === "reserve" ? "available" : undefined,
  });
}

type InsufficientItem = {
  itemName: string;
  available: number;
  required: number;
};

type ErrorWithResponseData = {
  response?: {
    data?: {
      insufficientItems?: InsufficientItem[];
    };
  };
};

const getErrorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

const getInsufficientItems = (error: unknown): InsufficientItem[] | null => {
  if (!error || typeof error !== "object") return null;
  const errorWithResponse = error as ErrorWithResponseData;
  return errorWithResponse.response?.data?.insufficientItems ?? null;
};

/**
 * Hook to fetch list of transformation orders
 */
export function useTransformationOrders(params?: TransformationOrderFilters) {
  return useQuery({
    queryKey: [TRANSFORMATION_ORDERS_QUERY_KEY, params],
    queryFn: () => transformationOrdersApi.list(params),
  });
}

/**
 * Hook to fetch single transformation order
 */
export function useTransformationOrder(id: string) {
  const isValidOrderId = transformationOrderIdSchema.safeParse(id).success;

  return useQuery({
    queryKey: [TRANSFORMATION_ORDERS_QUERY_KEY, id],
    queryFn: () => transformationOrdersApi.getById(id),
    enabled: isValidOrderId,
  });
}

/**
 * Hook to create transformation order from template
 */
export function useCreateTransformationOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateTransformationOrderRequest) => transformationOrdersApi.create(data),
    onSuccess: (response) => {
      void invalidateTransformationQuantityComposition(queryClient, response.data, "reserve");
      queryClient.invalidateQueries({ queryKey: [TRANSFORMATION_ORDERS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: ["transformation-templates"] });
      queryClient.invalidateQueries({ queryKey: [INVENTORY_RESERVATIONS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [EXPIRED_BATCHES_REPORT_QUERY_KEY] });
    },
  });
}

/**
 * Hook to update transformation order
 * Note: Only allowed in DRAFT status
 */
export function useUpdateTransformationOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateTransformationOrderRequest }) =>
      transformationOrdersApi.update(id, data),
    onSuccess: (response, variables) => {
      const cached = queryClient.getQueryData<{ data: TransformationOrderDetailApi }>([
        TRANSFORMATION_ORDERS_QUERY_KEY,
        variables.id,
      ]);
      // Updating a draft resizes its existing input commitments in the same warehouse.
      void invalidateTransformationQuantityComposition(
        queryClient,
        cached?.data ?? response.data,
        "reserve"
      );
      queryClient.invalidateQueries({ queryKey: [TRANSFORMATION_ORDERS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [TRANSFORMATION_ORDERS_QUERY_KEY, variables.id] });
      queryClient.invalidateQueries({ queryKey: [INVENTORY_RESERVATIONS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [EXPIRED_BATCHES_REPORT_QUERY_KEY] });
      toast.success("Transformation order updated successfully");
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Failed to update transformation order"));
    },
  });
}

/**
 * Hook to delete transformation order
 * Note: Only allowed in DRAFT status
 */
export function useDeleteTransformationOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => transformationOrdersApi.delete(id),
    onSuccess: (_, id) => {
      const order = queryClient.getQueryData<{ data: TransformationOrderDetailApi }>([
        TRANSFORMATION_ORDERS_QUERY_KEY,
        id,
      ]);
      void invalidateTransformationQuantityComposition(queryClient, order?.data, "reserve");
      queryClient.invalidateQueries({ queryKey: [TRANSFORMATION_ORDERS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [INVENTORY_RESERVATIONS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [EXPIRED_BATCHES_REPORT_QUERY_KEY] });
      toast.success("Transformation order deleted successfully");
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Failed to delete transformation order"));
    },
  });
}

/**
 * Hook to release transformation order (DRAFT → RELEASED)
 * Validates template and stock availability
 */
export function useReleaseTransformationOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => transformationOrdersApi.release(id),
    onSuccess: (response, id) => {
      void invalidateTransformationQuantityComposition(queryClient, response.data, "reserve");
      queryClient.invalidateQueries({ queryKey: [TRANSFORMATION_ORDERS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [TRANSFORMATION_ORDERS_QUERY_KEY, id] });
      queryClient.invalidateQueries({ queryKey: [INVENTORY_RESERVATIONS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [EXPIRED_BATCHES_REPORT_QUERY_KEY] });
      toast.success(response.message || "Order released successfully");
    },
    onError: (error: unknown) => {
      // Check if error has insufficientItems
      const insufficientItems = getInsufficientItems(error);
      if (insufficientItems) {
        const items = insufficientItems
          .map((item) => `${item.itemName}: ${item.available}/${item.required}`)
          .join(", ");
        toast.error(`Insufficient stock: ${items}`);
      } else {
        toast.error(getErrorMessage(error, "Failed to release transformation order"));
      }
    },
  });
}

/**
 * Hook to execute transformation (RELEASED → EXECUTING → COMPLETED)
 * Consumes inputs, produces outputs, records lineage
 * This is the main transformation operation
 */
export function useExecuteTransformationOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: ExecuteTransformationOrderRequest }) =>
      transformationOrdersApi.execute(id, data),
    onSuccess: (response, variables) => {
      void invalidateTransformationQuantityComposition(queryClient, response.data, "execute");
      // Invalidate all related queries
      queryClient.invalidateQueries({ queryKey: [TRANSFORMATION_ORDERS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [TRANSFORMATION_ORDERS_QUERY_KEY, variables.id] });
      queryClient.invalidateQueries({ queryKey: ["stock-transactions"] });
      queryClient.invalidateQueries({ queryKey: ["stock-balances"] });
      queryClient.invalidateQueries({ queryKey: [EXPIRED_BATCHES_REPORT_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: ["item-warehouse"] });
      queryClient.invalidateQueries({ queryKey: [INVENTORY_RESERVATIONS_QUERY_KEY] });
      toast.success(response.message || "Transformation executed successfully");
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Failed to execute transformation"));
    },
  });
}
