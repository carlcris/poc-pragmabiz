import type { QueryClient, QueryKey } from "@tanstack/react-query";
import { ITEMS_QUERY_KEY, ITEM_QUANTITY_COMPOSITION_QUERY_KEY } from "@/hooks/queryKeys";
import type { ItemQuantityType } from "@/types/item-quantity-composition";

type ScopeIds = readonly (string | null | undefined)[];

type CompositionScope = {
  itemIds?: ScopeIds;
  warehouseIds?: ScopeIds;
  businessUnitIds?: ScopeIds;
  quantityType?: ItemQuantityType;
};

export function itemQuantityCompositionMatches({
  itemIds,
  warehouseIds,
  businessUnitIds,
  quantityType,
}: CompositionScope = {}) {
  const items = new Set(itemIds?.filter(Boolean));
  const warehouses = new Set(warehouseIds?.filter(Boolean));
  const businessUnits = new Set(businessUnitIds?.filter(Boolean));

  return (queryKey: QueryKey) => {
    const [family, itemId, subresource, businessUnitId, filters] = queryKey;
    return (
      family === ITEMS_QUERY_KEY &&
      subresource === ITEM_QUANTITY_COMPOSITION_QUERY_KEY &&
      typeof itemId === "string" &&
      (items.size === 0 || items.has(itemId)) &&
      typeof businessUnitId === "string" &&
      (businessUnits.size === 0 || businessUnits.has(businessUnitId)) &&
      typeof filters === "object" &&
      filters !== null &&
      (!quantityType || ("quantityType" in filters && filters.quantityType === quantityType)) &&
      (warehouses.size === 0 ||
        !("warehouseId" in filters) ||
        !filters.warehouseId ||
        (typeof filters.warehouseId === "string" && warehouses.has(filters.warehouseId)))
    );
  };
}

export function invalidateItemQuantityComposition(
  queryClient: QueryClient,
  scope: CompositionScope
) {
  const matches = itemQuantityCompositionMatches(scope);
  return queryClient.invalidateQueries({ predicate: ({ queryKey }) => matches(queryKey) });
}
