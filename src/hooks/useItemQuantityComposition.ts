import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ITEMS_QUERY_KEY, ITEM_QUANTITY_COMPOSITION_QUERY_KEY } from "@/hooks/queryKeys";
import { apiClient } from "@/lib/api";
import type {
  ItemQuantityCompositionResponse,
  ItemQuantityType,
} from "@/types/item-quantity-composition";

const PAGE_SIZE = 20;

type ItemQuantityCompositionQuery = {
  itemId: string;
  businessUnitId: string;
  warehouseId: string | undefined;
  quantityType: ItemQuantityType;
  page: number;
};

// The dialog is mounted for one item, business unit, warehouse filter, and metric at a time.
export function useItemQuantityComposition({
  itemId,
  businessUnitId,
  warehouseId,
  quantityType,
  page,
}: ItemQuantityCompositionQuery) {
  return useQuery({
    queryKey: [
      ITEMS_QUERY_KEY,
      itemId,
      ITEM_QUANTITY_COMPOSITION_QUERY_KEY,
      businessUnitId,
      { warehouseId, quantityType, page },
    ],
    queryFn: ({ signal }) =>
      apiClient.get<ItemQuantityCompositionResponse>(`/api/items/${itemId}/quantity-composition`, {
        params: { warehouseId, quantityType, page, limit: PAGE_SIZE },
        signal,
      }),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    retry: false,
  });
}
