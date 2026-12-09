import { beforeEach, expect, it, vi } from "vitest";
import {
  QueryClient,
  QueryObserver,
  type MutationOptions,
  type UseQueryOptions,
} from "@tanstack/react-query";
import { useInventoryItems } from "./useInventoryItems";
import { useSetItemActivation, useUpdateItem } from "./useItems";
import { moveStockSourceBatchesKey } from "./useMoveStockSourceBatches";
import { TRANSFORMATION_ADDITIONAL_OUTPUT_ITEMS_QUERY_KEY } from "./useTransformationAdditionalOutputItems";
import {
  ITEMS_QUERY_KEY,
  ITEMS_STATS_QUERY_KEY,
  ITEMS_STOCK_QUERY_KEY,
  ITEM_LOCATIONS_QUERY_KEY,
  NOTIFICATIONS_QUERY_KEY,
  REORDER_ALERTS_QUERY_KEY,
  REORDER_STATISTICS_QUERY_KEY,
  STOCK_IN_TRANSIT_QUERY_KEY,
} from "./queryKeys";
import type {
  ItemActivationResponse,
  UpdateItemActivationRequest,
  UpdateItemRequest,
} from "@/types/item";
import type { ItemInventoryResponse } from "@/types/item-inventory";
const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  patch: vi.fn(),
  client: null as QueryClient | null,
  businessUnitId: "unit",
}));
vi.mock("@/lib/api", () => ({ apiClient: { get: mocks.get, patch: mocks.patch } }));
vi.mock("@/hooks/useRealtimeDomainInvalidation", () => ({
  useRealtimeDomainInvalidation: vi.fn(),
}));
vi.mock("@/stores/businessUnitStore", () => ({
  useBusinessUnitStore: (select: (state: { currentBusinessUnit: { id: string } }) => unknown) =>
    select({ currentBusinessUnit: { id: mocks.businessUnitId } }),
}));
vi.mock("@tanstack/react-query", async (original) => ({
  ...(await original<typeof import("@tanstack/react-query")>()),
  useQuery: (options: unknown) => options,
  useQueryClient: () => mocks.client,
  useMutation: (options: unknown) => options,
}));
beforeEach(() => {
  vi.clearAllMocks();
  mocks.businessUnitId = "unit";
});
it("keeps the inventory view inside existing mutation invalidation and retains previous rows", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  mocks.client = client;
  const options = useInventoryItems({
    page: 1,
    limit: 10,
    enabled: true,
  }) as unknown as UseQueryOptions<ItemInventoryResponse>;
  const initial = { data: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 0 } };
  client.setQueryData(options.queryKey!, initial);
  const inactive = ["items", "inventory", "unit", { page: 2, limit: 10 }];
  client.setQueryData(inactive, initial);
  client.setQueryData(["unrelated"], "keep");
  mocks.get.mockResolvedValue(initial);
  const observer = new QueryObserver(client, options);
  const unsubscribe = observer.subscribe(() => {});
  const mutation = useUpdateItem() as unknown as {
    onSuccess: (result: unknown, variables: { id: string; data: UpdateItemRequest }) => void;
  };
  mutation.onSuccess({ data: { id: "item" } }, { id: "item", data: { name: "Updated" } });
  await vi.waitFor(() => expect(mocks.get).toHaveBeenCalledTimes(1));
  expect(mocks.get).toHaveBeenCalledWith("/api/items?view=inventory&page=1&limit=10");
  expect(client.getQueryState(inactive)?.isInvalidated).toBe(true);
  expect(client.getQueryState(["unrelated"])?.isInvalidated).toBe(false);
  unsubscribe();
  client.clear();
});

it.each([true, false])(
  "refreshes only item status consumers after setting isActive to %s",
  async (isActive) => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: Infinity } },
    });
    mocks.client = client;
    const options = useInventoryItems({
      page: 1,
      limit: 10,
      enabled: true,
    }) as unknown as UseQueryOptions<ItemInventoryResponse>;
    const row = {
      id: "item",
      code: "ITEM",
      supplierCode: null,
      name: "Item",
      category: "Glass",
      baseUnitCode: "PCS",
      onHand: 20,
      allocated: 3,
      available: 17,
      inventoryPreviewUnit: null,
      putawayQty: 0,
      inTransitCompanyQty: 2,
      reorderPoint: 0,
    };
    const initial: ItemInventoryResponse = {
      data: [{ ...row, status: isActive ? "discontinued" : "normal" }],
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
    };
    const refreshed: ItemInventoryResponse = {
      ...initial,
      data: [{ ...row, status: isActive ? "normal" : "discontinued" }],
    };
    client.setQueryData(options.queryKey, initial);

    const moveSource = {
      itemId: row.id,
      businessUnitId: "unit",
      warehouseId: "warehouse",
      locationId: "bin",
    };
    const affectedKeys = [
      [ITEMS_QUERY_KEY, row.id],
      [ITEMS_QUERY_KEY, { isActive: true }],
      [ITEMS_QUERY_KEY, "inventory", "unit", { page: 1, limit: 10, status: "discontinued" }],
      [ITEMS_STATS_QUERY_KEY, { includeStock: true }],
      [ITEMS_STOCK_QUERY_KEY, {}],
      [REORDER_ALERTS_QUERY_KEY, {}],
      [REORDER_STATISTICS_QUERY_KEY],
      [NOTIFICATIONS_QUERY_KEY, { unreadOnly: true }],
      [TRANSFORMATION_ADDITIONAL_OUTPUT_ITEMS_QUERY_KEY, { limit: 5 }],
      [...moveStockSourceBatchesKey(moveSource), 1],
      [...moveStockSourceBatchesKey(moveSource), "availability", "exclude", []],
    ];
    const unaffectedKeys = [
      ["warehouses"],
      [STOCK_IN_TRANSIT_QUERY_KEY, "unit"],
      [ITEM_LOCATIONS_QUERY_KEY, row.id, "unit", "warehouses", 1],
      [...moveStockSourceBatchesKey({ ...moveSource, itemId: "different-item" }), 1],
    ];
    for (const key of [...affectedKeys, ...unaffectedKeys]) client.setQueryData(key, []);

    mocks.patch.mockResolvedValue({ data: { id: row.id, isActive } });
    mocks.get.mockResolvedValue(refreshed);
    const observer = new QueryObserver(client, options);
    const unsubscribe = observer.subscribe(() => {});
    const mutationOptions = useSetItemActivation() as unknown as MutationOptions<
      ItemActivationResponse,
      Error,
      { id: string } & UpdateItemActivationRequest
    >;

    try {
      await client
        .getMutationCache()
        .build(client, mutationOptions)
        .execute({ id: row.id, isActive });

      expect(mocks.patch).toHaveBeenCalledExactlyOnceWith(`/api/items/${row.id}`, { isActive });
      expect(mocks.get).toHaveBeenCalledExactlyOnceWith(
        "/api/items?view=inventory&page=1&limit=10"
      );
      expect(observer.getCurrentResult().data).toEqual(refreshed);
      for (const key of affectedKeys) expect(client.getQueryState(key)?.isInvalidated).toBe(true);
      for (const key of unaffectedKeys)
        expect(client.getQueryState(key)?.isInvalidated).toBe(false);
    } finally {
      unsubscribe();
      client.clear();
    }
  }
);

it("retains rows for pagination but clears quantities from the prior warehouse or business unit", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const useInventoryOptions = (page: number, warehouseId?: string) =>
    useInventoryItems({
      page,
      warehouseId,
      limit: 10,
      enabled: true,
    }) as unknown as UseQueryOptions<ItemInventoryResponse>;
  const first = useInventoryOptions(1);
  const oldData: ItemInventoryResponse = {
    data: [
      {
        id: "item",
        code: "ITEM",
        baseUnitCode: "PCS",
        supplierCode: null,
        name: "Item",
        category: "Glass",
        onHand: 2042,
        allocated: 344,
        available: 1698,
        inventoryPreviewUnit: null,
        putawayQty: 0,
        inTransitCompanyQty: 2,
        reorderPoint: 0,
        status: "normal",
      },
    ],
    pagination: { page: 1, limit: 10, total: 20, totalPages: 2 },
  };
  client.setQueryData(first.queryKey, oldData);
  const observer = new QueryObserver(client, first);
  const unsubscribe = observer.subscribe(() => {});
  let resolvePage!: (data: ItemInventoryResponse) => void;
  mocks.get.mockImplementationOnce(
    () =>
      new Promise<ItemInventoryResponse>((resolve) => {
        resolvePage = resolve;
      })
  );
  observer.setOptions(useInventoryOptions(2));
  expect(observer.getCurrentResult().data).toBe(oldData);
  expect(observer.getCurrentResult().isPlaceholderData).toBe(true);
  resolvePage(oldData);
  await vi.waitFor(() => expect(observer.getCurrentResult().isFetching).toBe(false));

  let resolveWarehouse!: (data: ItemInventoryResponse) => void;
  mocks.get.mockImplementationOnce(
    () =>
      new Promise<ItemInventoryResponse>((resolve) => {
        resolveWarehouse = resolve;
      })
  );
  observer.setOptions(useInventoryOptions(1, "warehouse"));
  expect(observer.getCurrentResult().data).toBeUndefined();
  const warehouseData = { ...oldData, data: [{ ...oldData.data[0], onHand: 50, available: 40 }] };
  resolveWarehouse(warehouseData);
  await vi.waitFor(() => expect(observer.getCurrentResult().data).toEqual(warehouseData));

  mocks.businessUnitId = "other-unit";
  let resolveUnit!: (data: ItemInventoryResponse) => void;
  mocks.get.mockImplementationOnce(
    () =>
      new Promise<ItemInventoryResponse>((resolve) => {
        resolveUnit = resolve;
      })
  );
  observer.setOptions(useInventoryOptions(1, "warehouse"));
  expect(observer.getCurrentResult().data).toBeUndefined();
  expect(observer.getCurrentResult().isLoading).toBe(true);
  const newData = {
    ...oldData,
    data: [{ ...oldData.data[0], onHand: 1001, allocated: 0, available: 1001 }],
  };
  resolveUnit(newData);
  await vi.waitFor(() => expect(observer.getCurrentResult().data).toEqual(newData));
  unsubscribe();
  client.clear();
});
