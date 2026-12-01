import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { deliveryNotesApi } from "@/lib/api/delivery-notes";
import {
  DELIVERY_NOTE_ALLOCATION_AVAILABILITY_QUERY_KEY,
  DELIVERY_NOTES_QUERY_KEY,
  EXPIRED_BATCHES_REPORT_QUERY_KEY,
  INVENTORY_REPORT_QUERY_KEY,
  INVENTORY_RESERVATIONS_QUERY_KEY,
  ITEM_LOCATIONS_QUERY_KEY,
  ITEM_LOCATION_BATCH_REPORT_QUERY_KEY,
  ITEM_QUANTITY_COMPOSITION_QUERY_KEY,
  ITEMS_QUERY_KEY,
  ITEMS_STATS_QUERY_KEY,
  ITEMS_STOCK_QUERY_KEY,
  PICK_LISTS_QUERY_KEY,
  REORDER_ALERTS_QUERY_KEY,
  REORDER_STATISTICS_QUERY_KEY,
  REORDER_STOCK_LEVELS_QUERY_KEY,
  REORDER_SUGGESTIONS_QUERY_KEY,
  STOCK_ADJUSTMENT_BATCH_LOCATIONS_QUERY_KEY,
  STOCK_AGING_REPORT_QUERY_KEY,
  STOCK_BALANCES_QUERY_KEY,
  STOCK_LEDGER_QUERY_KEY,
  STOCK_MOVEMENT_REPORT_QUERY_KEY,
  STOCK_REQUESTS_QUERY_KEY,
  STOCK_TRANSACTIONS_QUERY_KEY,
  PRODUCT_MOVEMENT_REPORT_QUERY_KEY,
  WAREHOUSE_DASHBOARD_QUERY_KEY,
} from "@/hooks/queryKeys";
import {
  invalidateItemQuantityComposition,
  itemQuantityCompositionMatches,
} from "@/hooks/item-quantity-composition-cache";
import { useInventoryRealtimeInvalidation } from "@/hooks/useInventoryRealtimeInvalidation";
import { DELIVERY_NOTE_ALLOCATION_AVAILABILITY_MAX_LINES } from "@/constants/delivery-notes";
import type {
  AddDeliveryNoteItemsPayload,
  AdjustDispatchedDeliveryNoteItemPayload,
  CreateDeliveryNotePayload,
  DeliveryNoteListParams,
  DeliveryNote,
  DispatchDeliveryNotePayload,
  MarkDispatchReadyPayload,
  DeliveryNoteFulfillmentMode,
  RecordDeliveryNoteReceivingScanPayload,
  ReceiveDeliveryNotePayload,
  SubmitDeliveryNoteReceivingPayload,
} from "@/types/delivery-note";
import type { ItemQuantityType } from "@/types/item-quantity-composition";

export { DELIVERY_NOTES_QUERY_KEY };

const DELIVERY_NOTE_VOID_QUERY_FAMILIES = new Set([
  DELIVERY_NOTES_QUERY_KEY,
  PICK_LISTS_QUERY_KEY,
  STOCK_REQUESTS_QUERY_KEY,
  INVENTORY_RESERVATIONS_QUERY_KEY,
  WAREHOUSE_DASHBOARD_QUERY_KEY,
  ITEMS_STATS_QUERY_KEY,
  ITEMS_STOCK_QUERY_KEY,
  STOCK_BALANCES_QUERY_KEY,
  REORDER_ALERTS_QUERY_KEY,
  INVENTORY_REPORT_QUERY_KEY,
  ITEM_LOCATION_BATCH_REPORT_QUERY_KEY,
  STOCK_AGING_REPORT_QUERY_KEY,
  EXPIRED_BATCHES_REPORT_QUERY_KEY,
]);

const DELIVERY_NOTE_RECEIVE_QUERY_FAMILIES = new Set([
  DELIVERY_NOTES_QUERY_KEY,
  INVENTORY_RESERVATIONS_QUERY_KEY,
  EXPIRED_BATCHES_REPORT_QUERY_KEY,
  STOCK_TRANSACTIONS_QUERY_KEY,
  STOCK_BALANCES_QUERY_KEY,
]);

const TRANSFER_RECEIVE_QUERY_FAMILIES = new Set([
  STOCK_REQUESTS_QUERY_KEY,
  ITEMS_STATS_QUERY_KEY,
  ITEMS_STOCK_QUERY_KEY,
  REORDER_ALERTS_QUERY_KEY,
  REORDER_STATISTICS_QUERY_KEY,
  REORDER_SUGGESTIONS_QUERY_KEY,
  REORDER_STOCK_LEVELS_QUERY_KEY,
  INVENTORY_REPORT_QUERY_KEY,
  ITEM_LOCATION_BATCH_REPORT_QUERY_KEY,
  STOCK_AGING_REPORT_QUERY_KEY,
  STOCK_MOVEMENT_REPORT_QUERY_KEY,
  PRODUCT_MOVEMENT_REPORT_QUERY_KEY,
  STOCK_LEDGER_QUERY_KEY,
  "stock-valuation-report",
]);

type ReceiptInventoryScope =
  | { kind: "receipt"; fulfillmentMode?: DeliveryNoteFulfillmentMode }
  | { kind: "exception"; exceptionId: string }
  | { kind: "overage"; lineId: string };

const fulfillmentCompositionScope = (
  note: DeliveryNote | null,
  quantityType?: ItemQuantityType,
  lines = note?.delivery_note_items
) => ({
  businessUnitIds: [note?.fulfilling_business_unit_id],
  warehouseIds: [
    note?.fulfilling_warehouse_id,
    ...(lines ?? []).map((line) => line.fulfilling_warehouse_id),
  ],
  itemIds: lines?.map((line) => line.item_id),
  quantityType,
});

function invalidateDeliveryNoteReceipt(
  queryClient: QueryClient,
  note: DeliveryNote | null,
  receipt: ReceiptInventoryScope = { kind: "receipt" }
) {
  const lines = note?.delivery_note_items;
  const reviewedLine =
    receipt.kind === "overage" ? lines?.find((item) => item.id === receipt.lineId) : undefined;
  const reviewedException =
    receipt.kind === "exception"
      ? note?.delivery_note_receiving_exceptions?.find((item) => item.id === receipt.exceptionId)
      : undefined;
  const items = receipt.kind === "receipt" ? lines : reviewedLine ? [reviewedLine] : undefined;
  // Unexpected items are separate receipt records and may be absent from normal delivery lines.
  const itemIds = reviewedException
    ? new Set([reviewedException.item_id])
    : items && new Set(items.map((item) => item.item_id));
  const warehouseIds = new Set(
    [
      note?.requesting_warehouse_id,
      note?.fulfilling_warehouse_id,
      ...(items ?? []).flatMap((item) => [
        item.requesting_warehouse_id,
        item.fulfilling_warehouse_id,
      ]),
    ].filter(Boolean)
  );
  const businessUnitIds = new Set([
    note?.requesting_business_unit_id,
    note?.fulfilling_business_unit_id,
  ]);
  const affectsItem = (scope: unknown) =>
    typeof scope === "string" && (!itemIds || itemIds.has(scope));
  const affectsWarehouse = (scope: unknown) =>
    typeof scope === "string" && (warehouseIds.size === 0 || warehouseIds.has(scope));
  const affectsBusinessUnit = (scope: unknown) =>
    !note || scope == null || (typeof scope === "string" && businessUnitIds.has(scope));
  const matchesWarehouseFilter = (scope: unknown) =>
    !scope ||
    typeof scope !== "object" ||
    !("warehouseId" in scope) ||
    !scope.warehouseId ||
    affectsWarehouse(scope.warehouseId);

  return queryClient.invalidateQueries({
    predicate: ({ queryKey }) => {
      const [family, scope, subresource, filter, warehouseId] = queryKey;
      if (typeof family !== "string") return false;
      if (DELIVERY_NOTE_RECEIVE_QUERY_FAMILIES.has(family)) return true;
      if (
        receipt.kind === "receipt" &&
        receipt.fulfillmentMode === "customer_pickup_from_warehouse"
      )
        return false;

      switch (family) {
        case ITEM_LOCATIONS_QUERY_KEY:
          if (scope === "warehouse_locations") {
            return affectsWarehouse(subresource) && affectsItem(queryKey[12]);
          }
          if (!affectsItem(scope)) return false;
          if (subresource === "floor") return affectsBusinessUnit(filter);
          if (!affectsBusinessUnit(subresource)) return false;
          return filter === "tree" ||
            filter === "node" ||
            filter === "hierarchy" ||
            filter === "move-batches"
            ? affectsWarehouse(warehouseId)
            : true;
        case ITEMS_QUERY_KEY:
          if (subresource === ITEM_QUANTITY_COMPOSITION_QUERY_KEY) {
            return (
              affectsItem(scope) &&
              affectsBusinessUnit(filter) &&
              matchesWarehouseFilter(warehouseId)
            );
          }
          if (scope === "inventory") {
            return affectsBusinessUnit(subresource) && matchesWarehouseFilter(filter);
          }
          if (scope && typeof scope === "object" && "includeStock" in scope) {
            return scope.includeStock === true && matchesWarehouseFilter(scope);
          }
          return (
            affectsItem(scope) &&
            (subresource === undefined ||
              (subresource === "batches" && matchesWarehouseFilter(filter)))
          );
        case "warehouse-locations":
          return (
            affectsWarehouse(scope) &&
            (typeof subresource === "number" ||
              subresource === "children" ||
              subresource === "detail" ||
              subresource === "hierarchy")
          );
        case "warehouses":
          return (
            affectsBusinessUnit(scope) &&
            (subresource === "list" || (subresource === "detail" && affectsWarehouse(filter)))
          );
        case STOCK_ADJUSTMENT_BATCH_LOCATIONS_QUERY_KEY:
          // New codes are checked at warehouse level; existing batch options are item-specific.
          return affectsWarehouse(subresource) && (queryKey[5] === "new" || affectsItem(scope));
        case "lookups":
          return (
            (scope === "stock-request-batches" &&
              affectsBusinessUnit(subresource) &&
              affectsItem(filter)) ||
            (scope === "warehouse_locations" && affectsWarehouse(subresource))
          );
        case WAREHOUSE_DASHBOARD_QUERY_KEY:
          return affectsBusinessUnit(scope === "operations-overview" ? subresource : scope);
        case "purchasing-dashboard":
          return scope === "warehouseCapacity" && matchesWarehouseFilter(subresource);
        default:
          return TRANSFER_RECEIVE_QUERY_FAMILIES.has(family);
      }
    },
  });
}

export function useDeliveryNotes(params?: string | DeliveryNoteListParams) {
  useInventoryRealtimeInvalidation([DELIVERY_NOTES_QUERY_KEY, PICK_LISTS_QUERY_KEY]);

  return useQuery({
    queryKey: [DELIVERY_NOTES_QUERY_KEY, params],
    queryFn: () => deliveryNotesApi.list(params),
  });
}

export function useDeliveryNote(id: string) {
  useInventoryRealtimeInvalidation([DELIVERY_NOTES_QUERY_KEY, PICK_LISTS_QUERY_KEY], !!id);

  return useQuery({
    queryKey: [DELIVERY_NOTES_QUERY_KEY, id],
    queryFn: () => deliveryNotesApi.getById(id),
    enabled: !!id,
  });
}

export function useDeliveryNoteAllocatableItems(id: string, enabled = true) {
  useInventoryRealtimeInvalidation(
    [DELIVERY_NOTES_QUERY_KEY, PICK_LISTS_QUERY_KEY],
    !!id && enabled
  );

  return useQuery({
    queryKey: [DELIVERY_NOTES_QUERY_KEY, id, "allocatable-items"],
    queryFn: () => deliveryNotesApi.getAllocatableItems(id),
    enabled: !!id && enabled,
  });
}

export function useCreateDeliveryNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateDeliveryNotePayload) => deliveryNotesApi.create(data),
    onSuccess: (result) => {
      const matchesNotes = result.data.map((note) =>
        itemQuantityCompositionMatches(fulfillmentCompositionScope(note, "available"))
      );
      void queryClient.invalidateQueries({
        predicate: ({ queryKey }) => matchesNotes.some((matches) => matches(queryKey)),
      });
      queryClient.invalidateQueries({ queryKey: [DELIVERY_NOTES_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [STOCK_REQUESTS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [INVENTORY_RESERVATIONS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [EXPIRED_BATCHES_REPORT_QUERY_KEY] });
    },
    onError: () => {
      queryClient.invalidateQueries({ queryKey: [STOCK_REQUESTS_QUERY_KEY] });
    },
  });
}

export function useDeliveryNoteAllocationAvailability(srItemIds: string[], enabled = true) {
  const normalizedIds = Array.from(new Set(srItemIds)).sort();

  return useQuery({
    queryKey: [
      DELIVERY_NOTES_QUERY_KEY,
      DELIVERY_NOTE_ALLOCATION_AVAILABILITY_QUERY_KEY,
      normalizedIds,
    ],
    queryFn: async () => {
      const chunks = Array.from(
        {
          length: Math.ceil(normalizedIds.length / DELIVERY_NOTE_ALLOCATION_AVAILABILITY_MAX_LINES),
        },
        (_, index) =>
          normalizedIds.slice(
            index * DELIVERY_NOTE_ALLOCATION_AVAILABILITY_MAX_LINES,
            (index + 1) * DELIVERY_NOTE_ALLOCATION_AVAILABILITY_MAX_LINES
          )
      );
      const responses = await Promise.all(
        chunks.map((chunk) => deliveryNotesApi.getAllocationAvailability(chunk))
      );

      return { data: responses.flatMap((response) => response.data) };
    },
    enabled: enabled && normalizedIds.length > 0,
  });
}

export function useConfirmDeliveryNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deliveryNotesApi.confirm(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [DELIVERY_NOTES_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [INVENTORY_RESERVATIONS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [EXPIRED_BATCHES_REPORT_QUERY_KEY] });
    },
  });
}

export function useStartPickingDeliveryNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deliveryNotesApi.startPicking(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [DELIVERY_NOTES_QUERY_KEY] });
    },
  });
}

export function useQueuePickingDeliveryNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deliveryNotesApi.queuePicking(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [DELIVERY_NOTES_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [INVENTORY_RESERVATIONS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [EXPIRED_BATCHES_REPORT_QUERY_KEY] });
    },
  });
}

export function useMarkDispatchReadyDeliveryNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: MarkDispatchReadyPayload }) =>
      deliveryNotesApi.markDispatchReady(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [DELIVERY_NOTES_QUERY_KEY] });
    },
  });
}

export function useDispatchDeliveryNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: DispatchDeliveryNotePayload }) =>
      deliveryNotesApi.dispatch(id, data),
    onSuccess: (note) => {
      void invalidateItemQuantityComposition(queryClient, fulfillmentCompositionScope(note));
      queryClient.invalidateQueries({ queryKey: [DELIVERY_NOTES_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: ["stock-transactions"] });
      queryClient.invalidateQueries({ queryKey: ["stock-balances"] });
      queryClient.invalidateQueries({ queryKey: [EXPIRED_BATCHES_REPORT_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [INVENTORY_RESERVATIONS_QUERY_KEY] });
    },
  });
}

export function useReceiveDeliveryNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
      fulfillmentMode,
    }: {
      id: string;
      data?: ReceiveDeliveryNotePayload;
      fulfillmentMode?: DeliveryNoteFulfillmentMode;
    }) =>
      fulfillmentMode === "customer_pickup_from_warehouse"
        ? deliveryNotesApi.receiveDirectPickup(id, data)
        : deliveryNotesApi.receive(id, data),
    onSuccess: (note, { fulfillmentMode }) =>
      invalidateDeliveryNoteReceipt(queryClient, note, { kind: "receipt", fulfillmentMode }),
  });
}

export function useStartReceivingDeliveryNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, receivingWarehouseId }: { id: string; receivingWarehouseId: string }) =>
      deliveryNotesApi.startReceiving(id, receivingWarehouseId),
    onSuccess: (_data, { id }) => {
      queryClient.invalidateQueries({ queryKey: [DELIVERY_NOTES_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [DELIVERY_NOTES_QUERY_KEY, id] });
    },
  });
}

export function useRecordDeliveryNoteReceivingScan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: RecordDeliveryNoteReceivingScanPayload }) =>
      deliveryNotesApi.recordReceivingScan(id, data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [DELIVERY_NOTES_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [DELIVERY_NOTES_QUERY_KEY, variables.id] });
    },
  });
}

export function useVoidDeliveryNoteReceivingScan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, scanId, reason }: { id: string; scanId: string; reason?: string }) =>
      deliveryNotesApi.voidReceivingScan(id, scanId, reason),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [DELIVERY_NOTES_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [DELIVERY_NOTES_QUERY_KEY, variables.id] });
    },
  });
}

export function useSubmitDeliveryNoteReceiving() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data?: SubmitDeliveryNoteReceivingPayload }) =>
      deliveryNotesApi.submitReceiving(id, data),
    onSuccess: (note) => invalidateDeliveryNoteReceipt(queryClient, note),
  });
}

export function useAcceptDeliveryNoteReceivingException() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      exceptionId,
      notes,
    }: {
      id: string;
      exceptionId: string;
      notes?: string | null;
    }) => deliveryNotesApi.acceptReceivingException(id, exceptionId, { notes }),
    onSuccess: (note, { exceptionId }) =>
      invalidateDeliveryNoteReceipt(queryClient, note, { kind: "exception", exceptionId }),
  });
}

export function useRejectDeliveryNoteReceivingException() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      exceptionId,
      notes,
    }: {
      id: string;
      exceptionId: string;
      notes?: string | null;
    }) => deliveryNotesApi.rejectReceivingException(id, exceptionId, { notes }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [DELIVERY_NOTES_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [DELIVERY_NOTES_QUERY_KEY, variables.id] });
    },
  });
}

export function useAcceptDeliveryNoteReceivingOverage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, itemId, notes }: { id: string; itemId: string; notes?: string | null }) =>
      deliveryNotesApi.acceptReceivingOverage(id, itemId, { notes }),
    onSuccess: (note, { itemId }) =>
      invalidateDeliveryNoteReceipt(queryClient, note, { kind: "overage", lineId: itemId }),
  });
}

export function useRejectDeliveryNoteReceivingOverage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, itemId, notes }: { id: string; itemId: string; notes?: string | null }) =>
      deliveryNotesApi.rejectReceivingOverage(id, itemId, { notes }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [DELIVERY_NOTES_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [DELIVERY_NOTES_QUERY_KEY, variables.id] });
    },
  });
}

export function useVoidDeliveryNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      deliveryNotesApi.void(id, reason),
    onSuccess: (note) => {
      const matchesComposition = itemQuantityCompositionMatches(
        fulfillmentCompositionScope(note, "available")
      );
      const itemIds =
        note?.delivery_note_items && new Set(note.delivery_note_items.map((item) => item.item_id));
      const affectsItem = (scope: unknown) =>
        typeof scope === "string" && (!itemIds || itemIds.has(scope));

      return queryClient.invalidateQueries({
        predicate: ({ queryKey }) => {
          const [family, scope, subresource] = queryKey;
          switch (family) {
            case ITEM_LOCATIONS_QUERY_KEY:
              return (
                scope !== "warehouse_locations" && subresource !== "floor" && affectsItem(scope)
              );
            case ITEMS_QUERY_KEY:
              if (subresource === ITEM_QUANTITY_COMPOSITION_QUERY_KEY)
                return matchesComposition(queryKey);
              if (scope === "inventory")
                return !note || subresource === note.fulfilling_business_unit_id;
              if (scope && typeof scope === "object" && "includeStock" in scope) {
                return scope.includeStock === true;
              }
              return (subresource === undefined || subresource === "batches") && affectsItem(scope);
            case "warehouse-locations":
              // Reserved quantities appear on location details, including ancestors of alternate bins.
              return subresource === "detail";
            case STOCK_ADJUSTMENT_BATCH_LOCATIONS_QUERY_KEY:
              return queryKey[5] === "existing" && affectsItem(scope);
            case "lookups":
              return scope === "stock-request-batches" && affectsItem(queryKey[3]);
            default:
              return typeof family === "string" && DELIVERY_NOTE_VOID_QUERY_FAMILIES.has(family);
          }
        },
      });
    },
  });
}

export function useAdjustDispatchedDeliveryNoteItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      itemId,
      data,
    }: {
      id: string;
      itemId: string;
      data: AdjustDispatchedDeliveryNoteItemPayload;
    }) => deliveryNotesApi.adjustItem(id, itemId, data),
    onSuccess: (note, variables) => {
      const lines = note.delivery_note_items?.filter((line) => line.id === variables.itemId);
      void invalidateItemQuantityComposition(
        queryClient,
        fulfillmentCompositionScope(note, undefined, lines)
      );
      queryClient.invalidateQueries({ queryKey: [DELIVERY_NOTES_QUERY_KEY] });
      queryClient.invalidateQueries({
        queryKey: [DELIVERY_NOTES_QUERY_KEY, variables.id, "allocatable-items"],
      });
      queryClient.invalidateQueries({ queryKey: [PICK_LISTS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: ["stock-transactions"] });
      queryClient.invalidateQueries({ queryKey: ["stock-balances"] });
      queryClient.invalidateQueries({ queryKey: [EXPIRED_BATCHES_REPORT_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [STOCK_REQUESTS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [INVENTORY_RESERVATIONS_QUERY_KEY] });
    },
  });
}

export function useAddDeliveryNoteItems() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: AddDeliveryNoteItemsPayload }) =>
      deliveryNotesApi.addItems(id, data),
    onSuccess: (note, variables) => {
      const addedRequestLines = new Set(variables.data.items.map((line) => line.srItemId));
      const lines = note.delivery_note_items?.filter((line) =>
        addedRequestLines.has(line.sr_item_id)
      );
      void invalidateItemQuantityComposition(
        queryClient,
        fulfillmentCompositionScope(note, "available", lines)
      );
      queryClient.invalidateQueries({ queryKey: [DELIVERY_NOTES_QUERY_KEY] });
      queryClient.invalidateQueries({
        queryKey: [DELIVERY_NOTES_QUERY_KEY, variables.id, "allocatable-items"],
      });
      queryClient.invalidateQueries({ queryKey: [PICK_LISTS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [STOCK_REQUESTS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [INVENTORY_RESERVATIONS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [EXPIRED_BATCHES_REPORT_QUERY_KEY] });
    },
  });
}
