import { QueryClient, QueryObserver, type MutationObserverOptions } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type {
  CreatePickListPayload,
  PickList,
  UpdatePickListItemsPayload,
  UpdatePickListStatusPayload,
} from "@/types/pick-list";
import { useCreatePickList, useUpdatePickListItems, useUpdatePickListStatus } from "./usePickLists";

type MutationInput =
  | CreatePickListPayload
  | {
      id: string;
      data: UpdatePickListItemsPayload | UpdatePickListStatusPayload;
    };

const state = vi.hoisted(() => ({
  client: null as QueryClient | null,
  create: vi.fn(),
  updateItems: vi.fn(),
  updateStatus: vi.fn(),
}));

vi.mock("@tanstack/react-query", async (load) => {
  const reactQuery = await load<typeof import("@tanstack/react-query")>();
  return {
    ...reactQuery,
    useQueryClient: () => state.client,
    useMutation: (options: MutationObserverOptions<PickList, Error, MutationInput>) => {
      const observer = new reactQuery.MutationObserver(state.client!, options);
      return { mutateAsync: (input: MutationInput) => observer.mutate(input) };
    },
  };
});
vi.mock("@/lib/api/pick-lists", () => ({
  pickListsApi: {
    create: state.create,
    updateItems: state.updateItems,
    updateStatus: state.updateStatus,
  },
}));
vi.mock("@/hooks/useInventoryRealtimeInvalidation", () => ({
  useInventoryRealtimeInvalidation: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const combinedList = {
  id: "combined-list",
  business_unit_id: "fulfilling",
  delivery_notes: { fulfilling_business_unit_id: "fulfilling", fulfilling_warehouse_id: null },
  pick_list_items: [
    { item_id: "item-a", delivery_note_items: { fulfilling_warehouse_id: "source-a" } },
    { item_id: "item-b", delivery_note_items: [{ fulfilling_warehouse_id: "source-b" }] },
  ],
};
const actualPick = { item_id: "item-a", source_warehouse_id: "actual-source" };

beforeEach(() => {
  state.client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  state.create.mockReset();
  state.updateItems.mockReset();
  state.updateStatus.mockReset();
});
afterEach(() => state.client?.clear());

it.each([
  {
    operation: "queueing",
    status: "pending",
    useMutate: () => useCreatePickList().mutateAsync({ dnId: "note", pickerUserIds: ["picker"] }),
    mutate: state.create,
    picks: [],
  },
  {
    operation: "completing",
    status: "done",
    useMutate: () =>
      useUpdatePickListStatus().mutateAsync({ id: combinedList.id, data: { status: "done" } }),
    mutate: state.updateStatus,
    picks: [actualPick],
  },
  {
    operation: "cancelling",
    status: "cancelled",
    useMutate: () =>
      useUpdatePickListStatus().mutateAsync({ id: combinedList.id, data: { status: "cancelled" } }),
    mutate: state.updateStatus,
    picks: [],
  },
  {
    operation: "updating quantities on",
    status: "in_progress",
    useMutate: () =>
      useUpdatePickListItems().mutateAsync({
        id: combinedList.id,
        data: { items: [{ pickListItemId: "first-pick", pickedQty: 1 }] },
      }),
    mutate: state.updateItems,
    picks: [actualPick],
  },
])(
  "refreshes the relevant stock when $operation a combined pick list",
  async ({ useMutate, mutate, status, picks }) => {
    const client = state.client!;
    const activeKey = ["item-locations", "item-a", "fulfilling", "tree", "source-a", "root", 1];
    const actualKey = ["item-locations", "item-a", "fulfilling", "node", "actual-source", "bin"];
    const inactiveKeys = [
      ["item-locations", "item-b", "fulfilling", "node", "source-b", "bin"],
      ["warehouse-locations", "source-b", "detail", "parent-rack"],
      ["lookups", "stock-request-batches", "fulfilling", "item-b", "", 1],
      ...(picks.length ? [actualKey] : []),
    ];
    const unrelatedKeys = [
      ["item-locations", "item-b", "fulfilling", "node", "source-a", "bin"],
      ["item-locations", "item-b", "fulfilling", "node", "actual-source", "bin"],
      ["warehouse-locations", "unrelated-source", "detail", "parent-rack"],
      ["lookups", "stock-request-batches", "unrelated-unit", "item-b", "", 1],
      ...(!picks.length ? [actualKey] : []),
    ];
    for (const key of [activeKey, ...inactiveKeys, ...unrelatedKeys]) client.setQueryData(key, 2);
    const queryFn = vi.fn().mockResolvedValue(1);
    const observer = new QueryObserver(client, { queryKey: activeKey, queryFn });
    const stop = observer.subscribe(() => {});
    mutate.mockResolvedValue({ ...combinedList, status, delivery_note_item_picks: picks });

    try {
      await useMutate();
      await vi.waitFor(() => expect(observer.getCurrentResult().data).toBe(1));
      expect(queryFn).toHaveBeenCalledTimes(1);
      for (const key of inactiveKeys) expect(client.getQueryState(key)?.isInvalidated).toBe(true);
      for (const key of unrelatedKeys) expect(client.getQueryState(key)?.isInvalidated).toBe(false);
    } finally {
      stop();
    }
  }
);
