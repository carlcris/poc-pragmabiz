import type { UseQueryOptions } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";
import { useVanAdjustmentItems, useVanItems } from "./useVanWarehouse";
import { VAN_ITEMS_QUERY_KEY } from "./queryKeys";

const mocks = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@/lib/api", () => ({ apiClient: { get: mocks.get } }));
vi.mock("@/stores/authStore", () => ({ useAuthStore: vi.fn() }));
vi.mock("@tanstack/react-query", async (original) => ({
  ...(await original<typeof import("@tanstack/react-query")>()),
  useQuery: (options: unknown) => options,
}));

it("requests separately cached bounded sales and adjustment catalogs", async () => {
  const sale = useVanItems("van", "glass", 2) as unknown as UseQueryOptions;
  const adjustment = useVanAdjustmentItems("van", "glass", 2) as unknown as UseQueryOptions;
  const signal = new AbortController().signal;
  expect(sale.queryKey).toEqual([VAN_ITEMS_QUERY_KEY, "van", "sale", "glass", 2]);
  expect(adjustment.queryKey).toEqual([VAN_ITEMS_QUERY_KEY, "van", "adjustment", "glass", 2]);

  await (sale.queryFn as (context: { signal: AbortSignal }) => Promise<unknown>)({ signal });
  await (adjustment.queryFn as (context: { signal: AbortSignal }) => Promise<unknown>)({ signal });

  expect(mocks.get).toHaveBeenNthCalledWith(1, "/api/van-sales/items", {
    params: { warehouseId: "van", purpose: "sale", search: "glass", page: 2, limit: 5 },
    signal,
  });
  expect(mocks.get).toHaveBeenNthCalledWith(2, "/api/van-sales/items", {
    params: { warehouseId: "van", purpose: "adjustment", search: "glass", page: 2, limit: 5 },
    signal,
  });
});
