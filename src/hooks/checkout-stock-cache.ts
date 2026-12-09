import type { QueryKey } from "@tanstack/react-query";
import { itemQuantityCompositionMatches } from "@/hooks/item-quantity-composition-cache";
import * as keys from "@/hooks/queryKeys";

type CheckoutStockScope = {
  itemIds: readonly string[];
  warehouseId?: string;
  businessUnitId?: string;
  stockTransactionId?: string;
  stockChanged?: boolean;
};

export function checkoutStockQueryMatches({
  itemIds,
  warehouseId,
  businessUnitId,
  stockTransactionId,
  stockChanged = true,
}: CheckoutStockScope) {
  const stockItemIds = new Set(itemIds);
  const matchesComposition = itemQuantityCompositionMatches({
    itemIds: [...stockItemIds],
    warehouseIds: [warehouseId],
    businessUnitIds: [businessUnitId],
  });
  const includesWarehouse = (id: unknown) => !warehouseId || !id || id === warehouseId;
  const includesBusinessUnit = (id: unknown) => !businessUnitId || !id || id === businessUnitId;
  const includesItem = (id: unknown) => !id || (typeof id === "string" && stockItemIds.has(id));
  const includesStock = (filters: unknown) => {
    if (!filters || typeof filters !== "object") return true;
    if ("warehouseId" in filters && !includesWarehouse(filters.warehouseId)) return false;
    if ("itemId" in filters && !includesItem(filters.itemId)) return false;
    if ("itemIds" in filters && Array.isArray(filters.itemIds) && filters.itemIds.length > 0) {
      return filters.itemIds.some(includesItem);
    }
    return true;
  };

  return (queryKey: QueryKey) => {
    const [family, first, second, third, fourth] = queryKey;
    // Product movement includes sales of service items even when stock did not change.
    if (family === keys.PRODUCT_MOVEMENT_REPORT_QUERY_KEY) return includesStock(first);
    if (!stockChanged) return false;

    switch (family) {
      case keys.ITEMS_QUERY_KEY:
        if (first === keys.ITEM_INVENTORY_QUERY_KEY[1]) {
          return includesBusinessUnit(second) && includesStock(third);
        }
        if (typeof first !== "string") {
          return (
            !!first &&
            typeof first === "object" &&
            "includeStock" in first &&
            first.includeStock === true &&
            includesStock(first)
          );
        }
        if (second === keys.ITEM_QUANTITY_COMPOSITION_QUERY_KEY)
          return matchesComposition(queryKey);
        if (!includesItem(first)) return false;
        return second === undefined || (second === "batches" && includesStock(third));
      case keys.ITEM_LOCATIONS_QUERY_KEY:
        if (!includesItem(first)) return false;
        if (second === "floor") return includesBusinessUnit(third);
        return (
          includesBusinessUnit(second) &&
          (!["tree", "node", "hierarchy", "move-batches"].includes(String(third)) ||
            includesWarehouse(fourth))
        );
      case "warehouse-locations":
        return (
          includesWarehouse(first) &&
          second !== keys.REPORT_LOCATION_OPTIONS_QUERY_SCOPE &&
          second !== "batch-preview" &&
          second !== "copy-preview"
        );
      case keys.VAN_ITEMS_QUERY_KEY:
      case "vanInventory":
      case "van-inventory":
        return includesWarehouse(first);
      case keys.STOCK_ADJUSTMENT_BATCH_LOCATIONS_QUERY_KEY:
        return includesItem(first) && includesWarehouse(second) && queryKey[5] !== "new";
      case keys.STOCK_TRANSACTIONS_QUERY_KEY:
        return queryKey.length === 2
          ? Boolean(stockTransactionId) && first === stockTransactionId
          : includesBusinessUnit(first) && includesStock(second);
      case "stock-transaction":
        return Boolean(stockTransactionId) && first === stockTransactionId;
      case keys.WAREHOUSE_DASHBOARD_QUERY_KEY:
        return includesBusinessUnit(
          first === keys.OPERATIONS_OVERVIEW_QUERY_SEGMENT ? second : first
        );
      case keys.EXPIRED_BATCHES_REPORT_QUERY_KEY:
        return includesBusinessUnit(first) && includesStock(second);
      case keys.STOCK_BALANCES_QUERY_KEY:
      case keys.STOCK_LEDGER_QUERY_KEY:
      case keys.STOCK_AGING_REPORT_QUERY_KEY:
      case keys.STOCK_MOVEMENT_REPORT_QUERY_KEY:
      case keys.INVENTORY_REPORT_QUERY_KEY:
      case keys.ITEM_LOCATION_BATCH_REPORT_QUERY_KEY:
      case keys.ITEMS_STATS_QUERY_KEY:
      case keys.ITEMS_STOCK_QUERY_KEY:
      case keys.REORDER_ALERTS_QUERY_KEY:
      case keys.REORDER_STOCK_LEVELS_QUERY_KEY:
      case "stock-valuation-report":
        return includesStock(first);
      case keys.REORDER_STATISTICS_QUERY_KEY:
      case keys.NOTIFICATIONS_QUERY_KEY:
        return true;
      case keys.DELIVERY_NOTES_QUERY_KEY:
        return (
          first === keys.DELIVERY_NOTE_ALLOCATION_AVAILABILITY_QUERY_KEY ||
          second === "allocatable-items"
        );
      case "lookups":
        return (
          first === "stock-request-batches" && includesBusinessUnit(second) && includesItem(third)
        );
      case "purchasing-dashboard":
        return first === "warehouseCapacity"
          ? includesStock(second)
          : typeof first === "object" && includesStock(first);
      default:
        return false;
    }
  };
}
