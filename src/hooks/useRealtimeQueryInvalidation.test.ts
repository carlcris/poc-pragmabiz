import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  ITEM_INVENTORY_QUERY_KEY,
  ITEMS_QUERY_KEY,
  NOTIFICATIONS_QUERY_KEY,
  STOCK_IN_TRANSIT_QUERY_KEY,
} from "./queryKeys";
import { useRealtimeDomainInvalidation } from "./useRealtimeDomainInvalidation";

const state = vi.hoisted(() => ({
  client: null as QueryClient | null,
  release: [] as (() => void)[],
  changes: new Map<string, () => void>(),
  channel: vi.fn(),
  removeChannel: vi.fn(),
}));

vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useRef: <T>(current: T) => ({ current }),
  useEffect: (effect: () => void | (() => void)) => {
    const release = effect();
    if (release) state.release.push(release);
  },
}));

vi.mock("@tanstack/react-query", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-query")>()),
  useQueryClient: () => state.client,
}));

vi.mock("@/stores/authStore", () => {
  const auth = { isAuthenticated: true, isLoggingOut: false, isLoading: false, token: "session" };
  return {
    useAuthStore: Object.assign((select: (snapshot: typeof auth) => unknown) => select(auth), {
      getState: () => auth,
    }),
  };
});

vi.mock("@/lib/supabase/client", () => ({
  supabase: { channel: state.channel, removeChannel: state.removeChannel },
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  state.client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, gcTime: Infinity, retry: false } },
  });
  state.channel.mockImplementation(() => ({
    on: (_event: string, { table }: { table: string }, callback: () => void) => {
      state.changes.set(table, callback);
    },
    subscribe: (callback: (status: string) => void) => callback("SUBSCRIBED"),
  }));
});

afterEach(() => {
  state.release
    .splice(0)
    .reverse()
    .forEach((release) => release());
  state.client?.clear();
  state.client = null;
  state.changes.clear();
  vi.clearAllTimers();
  vi.useRealTimers();
});

it.each(["load_lists", "load_list_items"])(
  "refreshes mounted inventory and arrivals on %s changes and leaves unrelated item detail cached",
  async (table) => {
    const client = state.client!;
    const inventory = [...ITEM_INVENTORY_QUERY_KEY, "unit", { page: 1 }];
    const otherInventoryPage = [...ITEM_INVENTORY_QUERY_KEY, "unit", { page: 2 }];
    const arrivals = [STOCK_IN_TRANSIT_QUERY_KEY, "company", "arrivals", "item", 25];
    const transitSummary = [STOCK_IN_TRANSIT_QUERY_KEY, "company", "items", undefined, 25];
    const itemDetail = [ITEMS_QUERY_KEY, "item"];
    for (const queryKey of [inventory, otherInventoryPage, arrivals, transitSummary, itemDetail]) {
      client.setQueryData(queryKey, "before");
    }

    const refetchInventory = vi.fn(async () => "new inventory");
    const refetchArrivals = vi.fn(async () => "new arrivals");
    useRealtimeDomainInvalidation("stockInTransit");
    state.release.push(
      new QueryObserver(client, { queryKey: inventory, queryFn: refetchInventory }).subscribe(
        () => {}
      ),
      new QueryObserver(client, { queryKey: arrivals, queryFn: refetchArrivals }).subscribe(
        () => {}
      )
    );

    const change = state.changes.get(table);
    expect(change).toBeDefined();
    change?.();
    await vi.runOnlyPendingTimersAsync();

    expect(refetchInventory).toHaveBeenCalledTimes(1);
    expect(refetchArrivals).toHaveBeenCalledTimes(1);
    expect(client.getQueryData(inventory)).toBe("new inventory");
    expect(client.getQueryData(arrivals)).toBe("new arrivals");
    expect(client.getQueryState(otherInventoryPage)?.isInvalidated).toBe(true);
    expect(client.getQueryState(transitSummary)?.isInvalidated).toBe(true);
    expect(client.getQueryState(itemDetail)?.isInvalidated).toBe(false);
  }
);

it("still refreshes a mounted query under a string family key", async () => {
  const client = state.client!;
  const notifications = [NOTIFICATIONS_QUERY_KEY, "unread"];
  const refetch = vi.fn(async () => 1);
  client.setQueryData(notifications, 0);
  useRealtimeDomainInvalidation("notifications");
  state.release.push(
    new QueryObserver(client, { queryKey: notifications, queryFn: refetch }).subscribe(() => {})
  );

  const change = state.changes.get("notifications");
  expect(change).toBeDefined();
  change?.();
  await vi.runOnlyPendingTimersAsync();

  expect(refetch).toHaveBeenCalledTimes(1);
  expect(client.getQueryData(notifications)).toBe(1);
});
