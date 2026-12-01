import { QueryClient, QueryObserver, type MutationObserverOptions } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type {
  DeliveryNote,
  ReceiveDeliveryNotePayload,
  SubmitDeliveryNoteReceivingPayload,
} from "@/types/delivery-note";
import {
  useAcceptDeliveryNoteReceivingException,
  useAcceptDeliveryNoteReceivingOverage,
  useReceiveDeliveryNote,
  useSubmitDeliveryNoteReceiving,
  useVoidDeliveryNote,
} from "./useDeliveryNotes";

type VoidInput = { id: string; reason?: string };
type ReceiptInput = {
  id: string;
  data?: ReceiveDeliveryNotePayload | SubmitDeliveryNoteReceivingPayload;
};
type ReviewInput = { id: string; notes?: string } & ({ exceptionId: string } | { itemId: string });
type MutationInput = VoidInput | ReceiptInput | ReviewInput;

const state = vi.hoisted(() => ({
  client: null as QueryClient | null,
  voidNote: vi.fn(),
  receive: vi.fn(),
  submitReceiving: vi.fn(),
  acceptException: vi.fn(),
  acceptOverage: vi.fn(),
}));

vi.mock("@tanstack/react-query", async (load) => {
  const reactQuery = await load<typeof import("@tanstack/react-query")>();
  return {
    ...reactQuery,
    useQueryClient: () => state.client,
    useMutation: (options: MutationObserverOptions<DeliveryNote, Error, MutationInput>) => {
      const observer = new reactQuery.MutationObserver(state.client!, options);
      return { mutateAsync: (input: MutationInput) => observer.mutate(input) };
    },
  };
});
vi.mock("@/lib/api/delivery-notes", () => ({
  deliveryNotesApi: {
    void: state.voidNote,
    receive: state.receive,
    submitReceiving: state.submitReceiving,
    acceptReceivingException: state.acceptException,
    acceptReceivingOverage: state.acceptOverage,
  },
}));
vi.mock("@/hooks/useInventoryRealtimeInvalidation", () => ({
  useInventoryRealtimeInvalidation: vi.fn(),
}));

beforeEach(() => {
  state.client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  state.voidNote.mockReset();
  state.receive.mockReset();
  state.submitReceiving.mockReset();
  state.acceptException.mockReset();
  state.acceptOverage.mockReset();
});
afterEach(() => state.client?.clear());

it("refreshes reserved and available stock after voiding a delivery note", async () => {
  const client = state.client!;
  const before = { qtyOnHand: 10, qtyReserved: 4, qtyAvailable: 6 };
  const after = { qtyOnHand: 10, qtyReserved: 0, qtyAvailable: 10 };
  const active = [
    ["items", "item-a", "quantity-composition", "bu", { quantityType: "available", page: 1 }],
    ["item-locations", "item-a", "bu", "warehouses", 1],
    ["item-locations", "item-a", "bu", "tree", "planned-warehouse", "root", 1],
    ["item-locations", "item-a", "bu", "node", "actual-warehouse", "actual-bin"],
    ["item-locations", "item-a", "bu", "actual-bin", 1],
    ["warehouse-locations", "actual-warehouse", "detail", "parent-rack"],
  ];
  const inactive = [
    ["items", "item-b", "quantity-composition", "bu", { quantityType: "available", page: 2 }],
    ["item-locations", "item-b", "bu", "node", "planned-warehouse", "planned-bin"],
    ["item-locations", "item-a", "bu", "search", "rack", 2],
    ["items", "item-a"],
    ["items", "inventory", "bu", {}],
    ["lookups", "stock-request-batches", "bu", "item-b", "", 1],
    ["inventory-reservations", "bu"],
    ["delivery-notes", "note"],
    ["pick-lists", "linked-list"],
    ["stock-requests", "linked-request"],
    ["warehouse-dashboard", "operations-overview", "bu"],
    ["item-location-batch-report", {}],
    [
      "stock-adjustment-batch-locations",
      "item-a",
      "actual-warehouse",
      "actual-bin",
      "",
      "existing",
    ],
  ];
  const unrelated = [
    ["items", "item-a", "quantity-composition", "bu", { quantityType: "on_hand", page: 1 }],
    ["items", "item-a", "quantity-composition", "other-bu", { quantityType: "available", page: 1 }],
    ["item-locations", "other-item", "bu", "node", "actual-warehouse", "actual-bin"],
    ["items", "item-a", "packages"],
    ["items", "inventory", "other-bu", {}],
    ["items", { includeStock: false }],
    ["lookups", "stock-request-batches", "bu", "other-item", "", 1],
    ["warehouse-locations", "actual-warehouse", "copy-preview", "rack"],
    ["warehouse-locations", "actual-warehouse", "children", "root", 1],
    ["suppliers"],
  ];
  for (const key of [...active, ...inactive, ...unrelated]) client.setQueryData(key, before);
  const observations = active.map((queryKey) => {
    const queryFn = vi.fn().mockResolvedValue(after);
    const observer = new QueryObserver(client, { queryKey, queryFn });
    return { observer, queryFn, stop: observer.subscribe(() => {}) };
  });
  state.voidNote.mockResolvedValue({
    id: "note",
    status: "voided",
    fulfilling_business_unit_id: "bu",
    delivery_note_items: [{ item_id: "item-a" }, { item_id: "item-b" }],
  });

  try {
    await useVoidDeliveryNote().mutateAsync({ id: "note", reason: "Cancelled" });
    expect(state.voidNote).toHaveBeenCalledExactlyOnceWith("note", "Cancelled");
    for (const { observer, queryFn } of observations) {
      expect(queryFn).toHaveBeenCalledTimes(1);
      expect(observer.getCurrentResult().data).toEqual(after);
    }
    for (const key of inactive) expect(client.getQueryState(key)?.isInvalidated).toBe(true);
    for (const key of unrelated) expect(client.getQueryState(key)?.isInvalidated).toBe(false);
  } finally {
    for (const { stop } of observations) stop();
  }
});

it("keeps location caches fresh when the void is rejected", async () => {
  const client = state.client!;
  const key = ["item-locations", "item-a", "bu", "warehouses", 1];
  client.setQueryData(key, { qtyReserved: 4 });
  state.voidNote.mockRejectedValue(new Error("The delivery note could not be voided"));

  await expect(useVoidDeliveryNote().mutateAsync({ id: "note" })).rejects.toThrow(
    "The delivery note could not be voided"
  );
  expect(client.getQueryState(key)?.isInvalidated).toBe(false);
  expect(client.getQueryData(key)).toEqual({ qtyReserved: 4 });
});

it.each([
  { surface: "desktop", useReceipt: useReceiveDeliveryNote, submit: state.receive },
  { surface: "tablet", useReceipt: useSubmitDeliveryNoteReceiving, submit: state.submitReceiving },
])(
  "refreshes $surface receiving batches and ancestor stock without invalidating other items or warehouses",
  async ({ useReceipt, submit }) => {
    const client = state.client!;
    const before = { qtyOnHand: 0, expirationDate: null };
    const after = { qtyOnHand: 10, expirationDate: "2027-11-27" };
    const active = [
      [
        "items",
        "item",
        "quantity-composition",
        "destination-bu",
        { quantityType: "on_hand", warehouseId: "destination", page: 1 },
      ],
      ["item-locations", "item", "destination-bu", "dest-bin", 1],
      ["item-locations", "item", "destination-bu", "tree", "destination", "root", 1],
      ["warehouse-locations", "destination", "detail", "parent-rack"],
      ["warehouse-locations", "line-destination", 1, 10, null, "", null],
      ["warehouse-dashboard", "operations-overview", "destination-bu", 14, "Asia/Manila", "user"],
      ["expired-batches-report", "destination-bu", {}],
    ];
    const inactive = [
      [
        "items",
        "item",
        "quantity-composition",
        "destination-bu",
        { quantityType: "available", warehouseId: "line-destination", page: 2 },
      ],
      ["item-locations", "item", "destination-bu", "warehouses", 2],
      ["item-locations", "item", "destination-bu", "node", "destination", "dest-bin"],
      ["item-locations", "item", "destination-bu", "hierarchy", "destination"],
      ["warehouse-locations", "source", "children", "root", 1],
      ["warehouse-locations", "destination", "children", "parent-rack", 1],
      ["warehouse-locations", "line-destination", "hierarchy", "destination-bu"],
      ["items", "item", "batches", { warehouseId: "destination" }],
      ["items", "inventory", "destination-bu", {}],
      ["stock-adjustment-batch-locations", "item", "destination", "bin", "", "existing"],
      ["lookups", "stock-request-batches", "destination-bu", "item", "", 1],
      ["item-location-batch-report", {}],
    ];
    const unrelated = [
      [
        "items",
        "item",
        "quantity-composition",
        "destination-bu",
        { quantityType: "available", warehouseId: "unrelated-warehouse", page: 1 },
      ],
      [
        "items",
        "unrelated-item",
        "quantity-composition",
        "destination-bu",
        { quantityType: "on_hand", page: 1 },
      ],
      ["item-locations", "unrelated-item", "destination-bu", "warehouses", 1],
      ["item-locations", "item", "destination-bu", "node", "unrelated-warehouse", "bin"],
      ["warehouse-locations", "unrelated-warehouse", "children", "root", 1],
      ["warehouse-locations", "destination", "copy-preview", "rack"],
      ["items", "item", "packages"],
      ["items", { includeStock: false }],
      ["items", "inventory", "unrelated-bu", {}],
      ["warehouse-dashboard", "operations-overview", "unrelated-bu", 14, "Asia/Manila", "user"],
      ["suppliers"],
    ];
    for (const key of [...active, ...inactive, ...unrelated]) client.setQueryData(key, before);

    const observers = active.map((queryKey) => {
      const queryFn = vi.fn().mockResolvedValue(after);
      const observer = new QueryObserver(client, { queryKey, queryFn });
      return { observer, queryFn, stop: observer.subscribe(() => {}) };
    });
    submit.mockResolvedValue({
      id: "note",
      status: "received",
      requesting_business_unit_id: "destination-bu",
      fulfilling_business_unit_id: "source-bu",
      requesting_warehouse_id: "destination",
      fulfilling_warehouse_id: "source",
      delivery_note_items: [{ item_id: "item", requesting_warehouse_id: "line-destination" }],
    });

    try {
      await useReceipt().mutateAsync({ id: "note" });
      expect(submit).toHaveBeenCalledExactlyOnceWith("note", undefined);
      for (const { observer, queryFn } of observers) {
        expect(queryFn).toHaveBeenCalledTimes(1);
        expect(observer.getCurrentResult().data).toEqual(after);
      }
      for (const key of inactive) expect(client.getQueryState(key)?.isInvalidated).toBe(true);
      for (const key of unrelated) expect(client.getQueryState(key)?.isInvalidated).toBe(false);
    } finally {
      for (const { stop } of observers) stop();
    }
  }
);

it.each([
  { kind: "exception", reviewedItem: "unexpected-item", warehouse: "destination" },
  { kind: "overage", reviewedItem: "overage-item", warehouse: "overage-destination" },
])(
  "refreshes the $kind item and its destination without invalidating other receipt lines",
  async ({ kind, reviewedItem, warehouse }) => {
    const client = state.client!;
    const before = { qtyOnHand: 0, expirationDate: null };
    const after = { qtyOnHand: 2, expirationDate: "2027-11-27" };
    const batchPage = ["item-locations", reviewedItem, "destination-bu", "bin", 1];
    const inactive = [
      ["items", reviewedItem, "batches", { warehouseId: warehouse }],
      ["warehouse-locations", warehouse, "detail", "parent-rack"],
      ["warehouse-locations", warehouse, "children", "root", 1],
      ["expired-batches-report", "destination-bu", {}],
    ];
    const unrelated = [
      ["item-locations", "normal-item", "destination-bu", "warehouses", 1],
      ["items", "other-unexpected-item", "batches", { warehouseId: warehouse }],
      ["warehouse-locations", "unrelated-warehouse", "detail", "bin"],
    ];
    for (const key of [batchPage, ...inactive, ...unrelated]) client.setQueryData(key, before);
    const fetchPage = vi.fn().mockResolvedValue(after);
    const observer = new QueryObserver(client, { queryKey: batchPage, queryFn: fetchPage });
    const stop = observer.subscribe(() => {});
    const note = {
      id: "note",
      status: "received",
      requesting_business_unit_id: "destination-bu",
      fulfilling_business_unit_id: "source-bu",
      requesting_warehouse_id: "destination",
      fulfilling_warehouse_id: "source",
      delivery_note_items: [
        { id: "normal-line", item_id: "normal-item" },
        {
          id: "overage-line",
          item_id: "overage-item",
          requesting_warehouse_id: "overage-destination",
        },
      ],
      delivery_note_receiving_exceptions: [
        { id: "other-exception", item_id: "other-unexpected-item", status: "pending_review" },
        { id: "reviewed-exception", item_id: "unexpected-item", status: "accepted" },
      ],
    };

    try {
      if (kind === "exception") {
        state.acceptException.mockResolvedValue(note);
        await useAcceptDeliveryNoteReceivingException().mutateAsync({
          id: "note",
          exceptionId: "reviewed-exception",
        });
      } else {
        state.acceptOverage.mockResolvedValue(note);
        await useAcceptDeliveryNoteReceivingOverage().mutateAsync({
          id: "note",
          itemId: "overage-line",
        });
      }
      expect(fetchPage).toHaveBeenCalledTimes(1);
      expect(observer.getCurrentResult().data).toEqual(after);
      for (const key of inactive) expect(client.getQueryState(key)?.isInvalidated).toBe(true);
      for (const key of unrelated) expect(client.getQueryState(key)?.isInvalidated).toBe(false);
    } finally {
      stop();
    }
  }
);
