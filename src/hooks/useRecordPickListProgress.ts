import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
import type { PickList } from "@/types/pick-list";
import * as keys from "@/hooks/queryKeys";
import { fulfillmentStockQueryMatches, pickListStockScope } from "@/hooks/fulfillment-stock-cache";

const affectedPrefixes = new Set<string>([
  keys.PICK_LISTS_QUERY_KEY,
  keys.DELIVERY_NOTES_QUERY_KEY,
  keys.INVENTORY_RESERVATIONS_QUERY_KEY,
  keys.ITEMS_STOCK_QUERY_KEY,
  keys.STOCK_BALANCES_QUERY_KEY,
  keys.INVENTORY_REPORT_QUERY_KEY,
  keys.STOCK_AGING_REPORT_QUERY_KEY,
  keys.EXPIRED_BATCHES_REPORT_QUERY_KEY,
]);

export type RecordPickListProgress = {
  pickListItemId: string;
  operationId: string;
  pickedQty: number;
  batchLocationSku: string;
  isMismatchWarningAcknowledged: boolean;
  mismatchReason: string | null;
};

export function useRecordPickListProgress(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (payload: RecordPickListProgress) =>
      apiClient.post<PickList>(`/api/pick-lists/${id}/record-pick`, payload),
    onSuccess: async (updated) => {
      const detailKey = [keys.PICK_LISTS_QUERY_KEY, id];
      const previous = client.getQueryData<PickList>(detailKey);
      const scope = pickListStockScope(updated);
      const matchesStock = fulfillmentStockQueryMatches({
        ...scope,
        sources: [...scope.sources, ...(previous ? pickListStockScope(previous).sources : [])],
      });
      client.setQueryData(detailKey, updated);
      await client.invalidateQueries({
        predicate: ({ queryKey }) =>
          (typeof queryKey[0] === "string" && affectedPrefixes.has(queryKey[0])) ||
          matchesStock(queryKey),
      });
    },
  });
}
