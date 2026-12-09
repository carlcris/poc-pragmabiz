import type { QueryClient } from "@tanstack/react-query";
import { checkoutStockQueryMatches } from "@/hooks/checkout-stock-cache";
import type { POSTransactionCheckoutResponse, POSTransactionCreate } from "@/types/pos";

export function invalidatePosCheckout(
  queryClient: QueryClient,
  { data, integrations }: POSTransactionCheckoutResponse,
  { customerId, warehouseId }: POSTransactionCreate,
  businessUnitId?: string
) {
  const matchesStock = checkoutStockQueryMatches({
    itemIds: data.items.map(({ itemId }) => itemId),
    warehouseId,
    businessUnitId,
    stockTransactionId: integrations.stockTransactionId,
    stockChanged: Boolean(integrations.stockTransactionId),
  });
  const includesCustomer = (id: unknown) => !id || id === data.customerId;

  return queryClient.invalidateQueries({
    predicate: ({ queryKey }) => {
      const [family, first] = queryKey;

      // The invoice and customer ledger are affected even for a service-only checkout.
      switch (family) {
        case "pos-transactions":
          return typeof first !== "string" || first === data.id;
        case "invoices":
          if (typeof first === "string") return first === integrations.salesInvoiceId;
          return (
            !first ||
            (typeof first === "object" &&
              (!("customerId" in first) || includesCustomer(first.customerId)) &&
              (!("status" in first) ||
                !first.status ||
                ["all", "paid"].includes(String(first.status))))
          );
        case "customers":
          return typeof first === "string" ? first === data.customerId : !customerId;
        case "analytics":
          // Dashboard widgets aggregate company sales across business units.
          if (first === "dashboard-widgets") return true;
          return first === "overview" || first === "by-time" || first === "by-location";
        case "vanSalesStats":
          return true;
        default:
          return matchesStock(queryKey);
      }
    },
  });
}
