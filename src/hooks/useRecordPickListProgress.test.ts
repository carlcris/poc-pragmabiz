import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import type { PickList } from "@/types/pick-list";
import { useRecordPickListProgress } from "./useRecordPickListProgress";

const state = vi.hoisted(() => ({
  client: null as QueryClient | null,
  onSuccess: undefined as ((updated: PickList) => Promise<void>) | undefined,
}));
vi.mock("@tanstack/react-query", async (load) => ({
  ...(await load<typeof import("@tanstack/react-query")>()),
  useQueryClient: () => state.client,
  useMutation: (options: { onSuccess: typeof state.onSuccess }) => {
    state.onSuccess = options.onSuccess;
    return {};
  },
}));
afterEach(() => state.client?.clear());
it("refreshes active picking and reservation views, stales both location caches, and leaves unrelated data alone", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  state.client = client;
  const activeKeys = [
    ["pick-lists", "list"],
    ["delivery-notes", "dn"],
    ["inventory-reservations", "bu"],
    ["warehouse-dashboard", "operations-overview", "bu"],
    ["item-locations", "item", "bu", "tree", "source-a", "rack", 1],
    ["warehouse-locations", "source-a", "detail", "parent-rack"],
    ["warehouse-locations", "source-b", "detail", "parent-rack"],
  ];
  const observations = activeKeys.map((queryKey) => {
    client.setQueryData(queryKey, "before");
    const queryFn = vi.fn().mockResolvedValue("after");
    const observer = new QueryObserver(client, { queryKey, queryFn });
    return { observer, queryFn, unsubscribe: observer.subscribe(() => {}) };
  });
  const inactiveKeys = [
    ["warehouse-locations", "source-b", "children", "root", 1],
    ["warehouse-locations", "previous-source", "detail", "parent-rack"],
    ["item-location-batch-report"],
    ["lookups", "stock-request-batches", "bu", "item", "", 1],
    ["expired-batches-report"],
  ];
  inactiveKeys.forEach((key) => client.setQueryData(key, "cached"));
  const unrelatedKeys = [
    ["suppliers"],
    ["warehouse-locations", "unrelated", "detail", "parent-rack"],
    ["item-locations", "other-item", "bu", "tree", "source-a", "rack", 1],
  ];
  unrelatedKeys.forEach((key) => client.setQueryData(key, "unchanged"));
  client.setQueryData(["pick-lists", "list-id"], {
    id: "list-id",
    business_unit_id: "bu",
    delivery_note_item_picks: [{ item_id: "item", source_warehouse_id: "previous-source" }],
  });
  useRecordPickListProgress("list-id");
  await state.onSuccess!({
    id: "list-id",
    business_unit_id: "bu",
    pick_list_items: [
      { item_id: "item", delivery_note_items: { fulfilling_warehouse_id: "source-a" } },
      { item_id: "item", delivery_note_items: { fulfilling_warehouse_id: "source-b" } },
    ],
  } as PickList);
  observations.forEach(({ observer, queryFn, unsubscribe }) => {
    expect(queryFn).toHaveBeenCalledTimes(1);
    expect(observer.getCurrentResult().data).toBe("after");
    unsubscribe();
  });
  inactiveKeys.forEach((key) => expect(client.getQueryState(key)?.isInvalidated).toBe(true));
  unrelatedKeys.forEach((key) => expect(client.getQueryState(key)?.isInvalidated).toBe(false));
});
