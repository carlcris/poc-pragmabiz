import { EXPIRED_BATCHES_REPORT_QUERY_KEY } from "@/hooks/queryKeys";
import {
  useMutation,
  useQuery,
  useQueryClient,
  keepPreviousData,
  type QueryClient,
} from "@tanstack/react-query";
import { salesOrdersApi } from "@/lib/api/sales-orders";
import { invalidateItemQuantityComposition } from "@/hooks/item-quantity-composition-cache";
import type {
  CreateSalesOrderRequest,
  SalesOrder,
  UpdateSalesOrderRequest,
  SalesOrderFilters,
} from "@/types/sales-order";
import type { ItemQuantityType } from "@/types/item-quantity-composition";
import { toast } from "sonner";
import { INVENTORY_RESERVATIONS_QUERY_KEY } from "@/hooks/queryKeys";

const SALES_ORDERS_KEY = "sales-orders";

const invalidateSalesOrderComposition = (
  queryClient: QueryClient,
  order: SalesOrder | undefined,
  quantityType?: ItemQuantityType,
  warehouseId?: string,
  businessUnitId?: string | null
) =>
  invalidateItemQuantityComposition(queryClient, {
    itemIds: order?.lineItems?.map((item) => item.itemId),
    warehouseIds: [warehouseId, order?.fulfillingWarehouseId],
    businessUnitIds: [businessUnitId],
    quantityType,
  });

export function useSalesOrders(filters?: SalesOrderFilters) {
  return useQuery({
    queryKey: [SALES_ORDERS_KEY, filters],
    queryFn: () => salesOrdersApi.getSalesOrders(filters),
    placeholderData: keepPreviousData,
  });
}

export function useSalesOrder(id: string) {
  return useQuery({
    queryKey: [SALES_ORDERS_KEY, id],
    queryFn: () => salesOrdersApi.getSalesOrder(id),
    enabled: !!id,
  });
}

export function useCreateSalesOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateSalesOrderRequest) => salesOrdersApi.createSalesOrder(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [SALES_ORDERS_KEY] });
      queryClient.invalidateQueries({ queryKey: ["quotations"] });
    },
  });
}

export function useUpdateSalesOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateSalesOrderRequest }) =>
      salesOrdersApi.updateSalesOrder(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [SALES_ORDERS_KEY] });
      queryClient.invalidateQueries({ queryKey: ["quotations"] });
    },
  });
}

export function useDeleteSalesOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => salesOrdersApi.deleteSalesOrder(id),
    onSuccess: (_, id) => {
      void invalidateSalesOrderComposition(
        queryClient,
        queryClient.getQueryData([SALES_ORDERS_KEY, id]),
        "available"
      );
      queryClient.invalidateQueries({ queryKey: [SALES_ORDERS_KEY] });
      queryClient.invalidateQueries({ queryKey: ["quotations"] });
      queryClient.invalidateQueries({ queryKey: [INVENTORY_RESERVATIONS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [EXPIRED_BATCHES_REPORT_QUERY_KEY] });
      toast.success("Sales order deleted successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to delete sales order");
    },
  });
}

export function useConfirmOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orderId, warehouseId }: { orderId: string; warehouseId: string }) =>
      salesOrdersApi.confirmOrder(orderId, warehouseId),
    onSuccess: (confirmed, { orderId, warehouseId }) => {
      void invalidateSalesOrderComposition(
        queryClient,
        queryClient.getQueryData([SALES_ORDERS_KEY, orderId]),
        "available",
        warehouseId,
        confirmed.business_unit_id
      );
      queryClient.invalidateQueries({ queryKey: [SALES_ORDERS_KEY] });
      queryClient.invalidateQueries({ queryKey: [INVENTORY_RESERVATIONS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [EXPIRED_BATCHES_REPORT_QUERY_KEY] });
      toast.success("Sales order confirmed successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to confirm sales order");
    },
  });
}

export function useShipOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => salesOrdersApi.shipOrder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [SALES_ORDERS_KEY] });
      toast.success("Sales order marked as shipped");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to ship sales order");
    },
  });
}

export function useDeliverOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => salesOrdersApi.deliverOrder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [SALES_ORDERS_KEY] });
      toast.success("Sales order marked as delivered");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to deliver sales order");
    },
  });
}

export function useCancelOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => salesOrdersApi.cancelOrder(id),
    onSuccess: (_, id) => {
      void invalidateSalesOrderComposition(
        queryClient,
        queryClient.getQueryData([SALES_ORDERS_KEY, id]),
        "available"
      );
      queryClient.invalidateQueries({ queryKey: [SALES_ORDERS_KEY] });
      queryClient.invalidateQueries({ queryKey: ["quotations"] });
      queryClient.invalidateQueries({ queryKey: [INVENTORY_RESERVATIONS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [EXPIRED_BATCHES_REPORT_QUERY_KEY] });
      toast.success("Sales order cancelled");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to cancel sales order");
    },
  });
}

export function useConvertToInvoice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      orderId,
      warehouseId,
      locationId,
    }: {
      orderId: string;
      warehouseId: string;
      locationId?: string;
    }) => salesOrdersApi.convertToInvoice(orderId, warehouseId, locationId),
    onSuccess: (_, { orderId, warehouseId }) => {
      void invalidateSalesOrderComposition(
        queryClient,
        queryClient.getQueryData([SALES_ORDERS_KEY, orderId]),
        undefined,
        warehouseId
      );
      queryClient.invalidateQueries({ queryKey: [SALES_ORDERS_KEY] });
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      queryClient.invalidateQueries({ queryKey: [INVENTORY_RESERVATIONS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [EXPIRED_BATCHES_REPORT_QUERY_KEY] });
      toast.success("Sales order converted to invoice successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to convert sales order to invoice");
    },
  });
}

export function useCreateFrameJobOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (orderId: string) => salesOrdersApi.createFrameJobOrder(orderId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [SALES_ORDERS_KEY] });
      queryClient.invalidateQueries({ queryKey: ["frame-job-orders"] });
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to create job order");
    },
  });
}

export function useSalesOrderPaymentSummary(salesOrderId: string) {
  return useQuery({
    queryKey: [SALES_ORDERS_KEY, salesOrderId, "payment-summary"],
    queryFn: () => salesOrdersApi.getPaymentSummary(salesOrderId),
    enabled: !!salesOrderId,
  });
}
