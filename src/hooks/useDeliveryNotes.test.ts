import { QueryClient, QueryObserver, type MutationObserverOptions } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type {
  AddDeliveryNoteItemsPayload,
  AdjustDispatchedDeliveryNoteItemPayload,
  CreateDeliveryNotePayload,
  DeliveryNote,
  DispatchDeliveryNotePayload,
  ReceiveDeliveryNotePayload,
  SubmitDeliveryNoteReceivingPayload,
} from "@/types/delivery-note";
import {
  useAcceptDeliveryNoteReceivingException,
  useAcceptDeliveryNoteReceivingOverage,
  useAddDeliveryNoteItems,
  useAdjustDispatchedDeliveryNoteItem,
  useCreateDeliveryNote,
  useDispatchDeliveryNote,
  useReceiveDeliveryNote,
  useSubmitDeliveryNoteReceiving,
  useVoidDeliveryNote,
} from "./useDeliveryNotes";

type VoidInput = { id: string; reason?: string };
type ReceiptInput = {
  id: string;
  data?:
    | ReceiveDeliveryNotePayload
    | SubmitDeliveryNoteReceivingPayload
    | DispatchDeliveryNotePayload;
};
type ReviewInput = { id: string; notes?: string } & ({ exceptionId: string } | { itemId: string });
type MutationInput =
  | VoidInput
  | ReceiptInput
  | ReviewInput
  | CreateDeliveryNotePayload
  | { id: string; data: AddDeliveryNoteItemsPayload }
  | { id: string; itemId: string; data: AdjustDispatchedDeliveryNoteItemPayload };

const state = vi.hoisted(() => ({
  client: null as QueryClient | null,
  createNote: vi.fn(),
  dispatchNote: vi.fn(),
  addItems: vi.fn(),
  adjustItem: vi.fn(),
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
    create: state.createNote,
    dispatch: state.dispatchNote,
    addItems: state.addItems,
    adjustItem: state.adjustItem,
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
  state.createNote.mockReset();
  state.dispatchNote.mockReset();
  state.addItems.mockReset();
  state.adjustItem.mockReset();
  state.receive.mockReset();
  state.submitReceiving.mockReset();
  state.acceptException.mockReset();
  state.acceptOverage.mockReset();
});
afterEach(() => state.client?.clear());

it("refreshes both allocated warehouse sources on one DN and preserves unrelated stock caches", async () => {
  const client = state.client!;
  const before = { available: 72 };
  const after = { available: 0 };
  const active = [
    [
      "items",
      "item-a",
      "quantity-composition",
      "fulfilling",
      { quantityType: "available", warehouseId: "source-a" },
    ],
    ["item-locations", "item-b", "fulfilling", "tree", "source-b", "root", 1],
    ["warehouse-locations", "source-b", "detail", "parent-rack"],
  ];
  const inactive = [
    ["item-locations", "item-a", "fulfilling", "node", "source-a", "bin"],
    ["warehouse-locations", "source-a", "children", "root", 1],
    [
      "items",
      "item-b",
      "quantity-composition",
      "fulfilling",
      { quantityType: "available", warehouseId: "source-b" },
    ],
    ["lookups", "stock-request-batches", "fulfilling", "item-b", "", 1],
  ];
  const unrelated = [
    [
      "items",
      "item-b",
      "quantity-composition",
      "fulfilling",
      { quantityType: "available", warehouseId: "source-a" },
    ],
    [
      "items",
      "item-a",
      "quantity-composition",
      "fulfilling",
      { quantityType: "on_hand", warehouseId: "source-a" },
    ],
    ["item-locations", "item-a", "fulfilling", "tree", "source-c", "root", 1],
    ["warehouse-locations", "source-c", "detail", "parent-rack"],
    ["lookups", "stock-request-batches", "other-unit", "item-b", "", 1],
  ];
  for (const key of [...active, ...inactive, ...unrelated]) client.setQueryData(key, before);
  const observers = active.map((queryKey) => {
    const queryFn = vi.fn().mockResolvedValue(after);
    const observer = new QueryObserver(client, { queryKey, queryFn });
    return { observer, queryFn, stop: observer.subscribe(() => {}) };
  });
  state.createNote.mockResolvedValue({
    data: [
      {
        id: "combined-note",
        fulfilling_business_unit_id: "fulfilling",
        fulfilling_warehouse_id: null,
        delivery_note_items: [
          {
            item_id: "item-a",
            fulfilling_warehouse_id: "source-a",
            picked_source_warehouse_ids: [],
          },
          {
            item_id: "item-b",
            fulfilling_warehouse_id: "source-b",
            picked_source_warehouse_ids: [],
          },
        ],
      },
    ],
  });

  try {
    await useCreateDeliveryNote().mutateAsync({
      items: [
        { srItemId: "request-a", allocatedQty: 1 },
        { srItemId: "request-b", allocatedQty: 1 },
      ],
    });
    for (const { observer, queryFn } of observers) {
      expect(queryFn).toHaveBeenCalledTimes(1);
      expect(observer.getCurrentResult().data).toEqual(after);
    }
    for (const key of inactive) expect(client.getQueryState(key)?.isInvalidated).toBe(true);
    for (const key of unrelated) expect(client.getQueryState(key)?.isInvalidated).toBe(false);
  } finally {
    for (const { stop } of observers) stop();
  }
});

it("refreshes the actual dispatch source without staling another item's warehouse stock", async () => {
  const client = state.client!;
  const active = [
    "items",
    "item-a",
    "quantity-composition",
    "fulfilling",
    { quantityType: "on_hand", warehouseId: "actual-source" },
  ];
  const inactive = [
    ["item-locations", "item-a", "fulfilling", "node", "actual-source", "bin"],
    ["item-locations", "item-a", "fulfilling", "tree", "actual-source", "rack", 1],
    ["warehouse-locations", "actual-source", "detail", "parent-rack"],
    ["item-locations", "item-a", "fulfilling", "node", "planned-source", "bin"],
  ];
  const unrelated = [
    ["item-locations", "item-b", "fulfilling", "node", "actual-source", "bin"],
    [
      "items",
      "item-b",
      "quantity-composition",
      "fulfilling",
      { quantityType: "on_hand", warehouseId: "actual-source" },
    ],
    ["warehouse-locations", "unrelated-source", "detail", "parent-rack"],
  ];
  for (const key of [active, ...inactive, ...unrelated]) client.setQueryData(key, 72);
  const fetchActualStock = vi.fn().mockResolvedValue(0);
  const observer = new QueryObserver(client, { queryKey: active, queryFn: fetchActualStock });
  const stop = observer.subscribe(() => {});
  state.dispatchNote.mockResolvedValue({
    id: "combined-note",
    fulfilling_business_unit_id: "fulfilling",
    fulfilling_warehouse_id: null,
    delivery_note_items: [
      {
        item_id: "item-a",
        fulfilling_warehouse_id: "planned-source",
        picked_source_warehouse_ids: ["actual-source"],
      },
      {
        item_id: "item-b",
        fulfilling_warehouse_id: "second-source",
        picked_source_warehouse_ids: ["second-source"],
      },
    ],
  });

  try {
    await useDispatchDeliveryNote().mutateAsync({ id: "combined-note", data: {} });
    expect(fetchActualStock).toHaveBeenCalledTimes(1);
    expect(observer.getCurrentResult().data).toBe(0);
    for (const key of inactive) expect(client.getQueryState(key)?.isInvalidated).toBe(true);
    for (const key of unrelated) expect(client.getQueryState(key)?.isInvalidated).toBe(false);
  } finally {
    stop();
  }
});

it.each([
  {
    operation: "adding a request line split across warehouses",
    useMutate: () =>
      useAddDeliveryNoteItems().mutateAsync({
        id: "combined-note",
        data: {
          pickerUserIds: ["picker"],
          items: [{ srItemId: "added-request-line", allocatedQty: 2 }],
        },
      }),
    mutate: state.addItems,
    quantityType: "available",
    secondSource: {
      id: "added-second-line",
      sr_item_id: "added-request-line",
      item_id: "affected-item",
      fulfilling_warehouse_id: "source-b",
      picked_source_warehouse_ids: [],
    },
    firstLineActualSources: [] as string[],
  },
  {
    operation: "adjusting a dispatched line picked from another warehouse",
    useMutate: () =>
      useAdjustDispatchedDeliveryNoteItem().mutateAsync({
        id: "combined-note",
        itemId: "affected-line",
        data: { dispatchedQty: 1 },
      }),
    mutate: state.adjustItem,
    quantityType: "on_hand",
    secondSource: null,
    firstLineActualSources: ["source-b"],
  },
])("refreshes both source warehouses when $operation", async (scenario) => {
  const client = state.client!;
  const firstSource = [
    "items",
    "affected-item",
    "quantity-composition",
    "fulfilling",
    { warehouseId: "source-a", quantityType: scenario.quantityType },
  ];
  const secondSource = ["item-locations", "affected-item", "fulfilling", "node", "source-b", "bin"];
  const unrelated = [
    ["item-locations", "other-item", "fulfilling", "node", "source-b", "bin"],
    ["item-locations", "affected-item", "fulfilling", "node", "source-c", "bin"],
  ];
  for (const key of [firstSource, secondSource, ...unrelated]) client.setQueryData(key, 2);
  const fetchQuantity = vi.fn().mockResolvedValue(1);
  const observer = new QueryObserver(client, { queryKey: firstSource, queryFn: fetchQuantity });
  const stop = observer.subscribe(() => {});
  scenario.mutate.mockResolvedValue({
    id: "combined-note",
    fulfilling_business_unit_id: "fulfilling",
    fulfilling_warehouse_id: null,
    delivery_note_items: [
      {
        id: "affected-line",
        sr_item_id: "added-request-line",
        item_id: "affected-item",
        fulfilling_warehouse_id: "source-a",
        picked_source_warehouse_ids: scenario.firstLineActualSources,
      },
      ...(scenario.secondSource ? [scenario.secondSource] : []),
      {
        id: "unrelated-line",
        sr_item_id: "existing-request-line",
        item_id: "other-item",
        fulfilling_warehouse_id: "source-b",
        picked_source_warehouse_ids: [],
      },
    ],
  });

  try {
    await scenario.useMutate();
    await vi.waitFor(() => expect(observer.getCurrentResult().data).toBe(1));
    expect(fetchQuantity).toHaveBeenCalledTimes(1);
    expect(client.getQueryState(secondSource)?.isInvalidated).toBe(true);
    for (const key of unrelated) expect(client.getQueryState(key)?.isInvalidated).toBe(false);
  } finally {
    stop();
  }
});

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
    ["warehouse-locations", "unrelated-warehouse", "children", "root", 1],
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
    delivery_note_items: [
      {
        item_id: "item-a",
        fulfilling_warehouse_id: "actual-warehouse",
        picked_source_warehouse_ids: [],
      },
      {
        item_id: "item-b",
        fulfilling_warehouse_id: "planned-warehouse",
        picked_source_warehouse_ids: [],
      },
    ],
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
      delivery_note_items: [
        {
          item_id: "item",
          requesting_warehouse_id: "line-destination",
          picked_source_warehouse_ids: [],
        },
      ],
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
        { id: "normal-line", item_id: "normal-item", picked_source_warehouse_ids: [] },
        {
          id: "overage-line",
          item_id: "overage-item",
          requesting_warehouse_id: "overage-destination",
          picked_source_warehouse_ids: [],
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
