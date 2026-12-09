import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { checkoutStockQueryMatches } from "@/hooks/checkout-stock-cache";
import { apiClient } from "@/lib/api";
import { useBusinessUnitStore } from "@/stores/businessUnitStore";
import type { CreateVanSaleRequest, VanSaleResponse } from "@/types/van-sale";

type VanCheckoutScope = { businessUnitId?: string; employeeId?: string | null };

function invalidateVanSale(
  queryClient: QueryClient,
  { data: { invoiceId, orderId } }: VanSaleResponse,
  { customerId, warehouseId, lineItems }: CreateVanSaleRequest,
  { businessUnitId, employeeId }: VanCheckoutScope = {}
) {
  // The checkout response returns invoice and order identifiers. Item and warehouse
  // scope comes from the accepted sale lines; no stock transaction ID is returned.
  const matchesStock = checkoutStockQueryMatches({
    itemIds: lineItems.map(({ itemId }) => itemId),
    warehouseId,
    businessUnitId,
  });
  const includesEmployee = (id: unknown) => !employeeId || !id || id === employeeId;
  const matchesList = (filters: unknown, status: string) =>
    !filters ||
    (typeof filters === "object" &&
      (!("customerId" in filters) || !filters.customerId || filters.customerId === customerId) &&
      (!("status" in filters) ||
        !filters.status ||
        ["all", status].includes(String(filters.status))));

  return queryClient.invalidateQueries({
    predicate: ({ queryKey }) => {
      const [family, first, second] = queryKey;
      switch (family) {
        case "sales-orders":
          return typeof first === "string" ? first === orderId : matchesList(first, "invoiced");
        case "invoices":
          return typeof first === "string" ? first === invoiceId : matchesList(first, "paid");
        case "customers":
          return first === customerId;
        case "analytics":
          // If the driver has no employee assignment, the database can pick a territory agent.
          if (first === "employee" || first === "commissions" || first === "commission-breakdown") {
            return includesEmployee(second);
          }
          return (
            first === "dashboard-widgets" ||
            first === "overview" ||
            first === "by-time" ||
            first === "by-location" ||
            first === "by-employee"
          );
        case "commission":
          return (
            first === "summary" &&
            (!second ||
              typeof second !== "object" ||
              !("employeeId" in second) ||
              includesEmployee(second.employeeId))
          );
        case "vanSalesStats":
          return true;
        default:
          return matchesStock(queryKey);
      }
    },
  });
}

export function useCreateVanSale(employeeId?: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateVanSaleRequest) =>
      apiClient.post<VanSaleResponse>("/api/van-sales/process-payment", data),
    onMutate: (): VanCheckoutScope => ({
      businessUnitId: useBusinessUnitStore.getState().currentBusinessUnit?.id,
      employeeId,
    }),
    onSuccess: (result, request, scope) => invalidateVanSale(queryClient, result, request, scope),
  });
}
