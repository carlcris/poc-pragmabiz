import type { QueryClient, QueryKey } from "@tanstack/react-query";
import * as keys from "@/hooks/queryKeys";
import type { ItemQuantityType } from "@/types/item-quantity-composition";
import type { PickList } from "@/types/pick-list";

type StockSource = {
  itemId: string;
  warehouseId: string;
};

type FulfillmentStockCacheScope = {
  sources: readonly StockSource[];
  businessUnitId: string | null;
  quantityType?: ItemQuantityType;
};

export function pickListStockScope(pickList: PickList): FulfillmentStockCacheScope {
  return {
    sources: [
      ...(pickList.pick_list_items ?? []).flatMap((item) => {
        const relation = item.delivery_note_items;
        const line = Array.isArray(relation) ? relation[0] : relation;
        return line ? [{ itemId: item.item_id, warehouseId: line.fulfilling_warehouse_id }] : [];
      }),
      ...(pickList.delivery_note_item_picks ?? []).map((pick) => ({
        itemId: pick.item_id,
        warehouseId: pick.source_warehouse_id,
      })),
    ],
    businessUnitId:
      pickList.delivery_notes?.fulfilling_business_unit_id ?? pickList.business_unit_id,
    quantityType: "available",
  };
}

export function fulfillmentStockQueryMatches({
  sources,
  businessUnitId,
  quantityType,
}: FulfillmentStockCacheScope) {
  const itemIds = new Set<string>();
  const warehouseItems = new Map<string, Set<string>>();
  for (const { itemId, warehouseId } of sources) {
    itemIds.add(itemId);
    const items = warehouseItems.get(warehouseId) ?? new Set<string>();
    items.add(itemId);
    warehouseItems.set(warehouseId, items);
  }
  const matchesBusinessUnit = (value: unknown) => !value || value === businessUnitId;
  const matchesWarehouse = (value: unknown) =>
    !value || (typeof value === "string" && warehouseItems.has(value));
  const matchesItem = (itemId: unknown, warehouseId?: unknown) =>
    typeof itemId === "string" &&
    (typeof warehouseId === "string"
      ? warehouseItems.get(warehouseId)?.has(itemId) === true
      : itemIds.has(itemId));
  const warehouseFilter = (filters: unknown) =>
    filters && typeof filters === "object" && "warehouseId" in filters
      ? filters.warehouseId
      : undefined;

  return (queryKey: QueryKey) => {
    const [family, scope, subresource, view, warehouseId] = queryKey;
    // Workflow changes affect the BU dashboard even when no stock rows are returned.
    if (family === keys.WAREHOUSE_DASHBOARD_QUERY_KEY) {
      return matchesBusinessUnit(
        scope === keys.OPERATIONS_OVERVIEW_QUERY_SEGMENT ? subresource : scope
      );
    }
    if (sources.length === 0) return false;

    switch (family) {
      case keys.ITEM_LOCATIONS_QUERY_KEY:
        if (scope === "warehouse_locations") return matchesItem(queryKey[12], subresource);
        if (subresource === "floor") return matchesItem(scope) && matchesBusinessUnit(view);
        if (!matchesBusinessUnit(subresource)) return false;
        return matchesItem(
          scope,
          view === "tree" || view === "node" || view === "hierarchy" || view === "move-batches"
            ? warehouseId
            : undefined
        );
      case keys.ITEMS_QUERY_KEY:
        if (subresource === keys.ITEM_QUANTITY_COMPOSITION_QUERY_KEY) {
          return (
            matchesBusinessUnit(view) &&
            matchesItem(scope, warehouseFilter(warehouseId)) &&
            (!quantityType ||
              (typeof warehouseId === "object" &&
                warehouseId !== null &&
                "quantityType" in warehouseId &&
                warehouseId.quantityType === quantityType))
          );
        }
        if (scope === "inventory") {
          return matchesBusinessUnit(subresource) && matchesWarehouse(warehouseFilter(view));
        }
        if (scope && typeof scope === "object" && "includeStock" in scope) {
          return scope.includeStock === true && matchesWarehouse(warehouseFilter(scope));
        }
        return (
          matchesItem(scope, warehouseFilter(view)) &&
          (subresource === undefined || subresource === "batches")
        );
      case "warehouse-locations":
        return (
          matchesWarehouse(scope) &&
          (typeof subresource === "number" ||
            subresource === "children" ||
            subresource === "detail" ||
            subresource === "hierarchy")
        );
      case keys.STOCK_ADJUSTMENT_BATCH_LOCATIONS_QUERY_KEY:
        return queryKey[5] !== "new" && matchesItem(scope, subresource);
      case "warehouses":
        return (
          matchesBusinessUnit(scope) &&
          (subresource === "list" || (subresource === "detail" && matchesWarehouse(view)))
        );
      case keys.ITEM_LOCATION_BATCH_REPORT_QUERY_KEY:
        return matchesWarehouse(warehouseFilter(scope));
      case "lookups":
        return (
          scope === "stock-request-batches" && matchesBusinessUnit(subresource) && matchesItem(view)
        );
      default:
        return false;
    }
  };
}

export function invalidateFulfillmentStock(
  queryClient: QueryClient,
  scope: FulfillmentStockCacheScope
) {
  const matches = fulfillmentStockQueryMatches(scope);
  return queryClient.invalidateQueries({ predicate: ({ queryKey }) => matches(queryKey) });
}
