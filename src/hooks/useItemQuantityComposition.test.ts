import { QueryClient, QueryObserver, type UseQueryOptions } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import type { ItemQuantityCompositionResponse } from "@/types/item-quantity-composition";
import type { SalesOrderConfirmation } from "@/lib/api/sales-orders";
import { useConfirmOrder } from "./useSalesOrders";
import { useItemQuantityComposition } from "./useItemQuantityComposition";

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  client: null as QueryClient | null,
}));
vi.mock("@/lib/api", () => ({ apiClient: { get: mocks.get } }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@tanstack/react-query", async (original) => ({
  ...(await original<typeof import("@tanstack/react-query")>()),
  useQuery: (options: unknown) => options,
  useQueryClient: () => mocks.client,
  useMutation: (options: unknown) => options,
}));

const currentScope = {
  itemId: "moulding",
  businessUnitId: "bu",
  warehouseId: "warehouse-a",
  quantityType: "available",
  page: 1,
} as const;
const useCompositionOptions = (
  overrides: Partial<Parameters<typeof useItemQuantityComposition>[0]> = {}
) =>
  useItemQuantityComposition({
    ...currentScope,
    ...overrides,
  }) as unknown as UseQueryOptions<ItemQuantityCompositionResponse>;

const emptySummary = {
  totalQuantity: 0,
  onHandQuantity: 0,
  reservedQuantity: 0,
  pendingPutawayQuantity: 0,
  unitCode: "STICK",
};

const response: ItemQuantityCompositionResponse = {
  data: [],
  summary: { ...emptySummary, totalQuantity: 0 },
  pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
};

afterEach(() => {
  mocks.client?.clear();
  mocks.get.mockReset();
});

it("loads one requested page in the chosen warehouse and keeps the API total", async () => {
  const client = new QueryClient();
  mocks.client = client;
  const pageTwo = {
    ...response,
    pagination: { ...response.pagination, page: 2 },
    summary: { ...emptySummary, totalQuantity: 155 },
  };
  mocks.get.mockResolvedValueOnce(pageTwo);
  const options = useCompositionOptions({ page: 2 });
  await expect(client.fetchQuery(options)).resolves.toBe(pageTwo);
  expect(mocks.get).toHaveBeenCalledWith("/api/items/moulding/quantity-composition", {
    params: { warehouseId: "warehouse-a", quantityType: "available", page: 2, limit: 20 },
    signal: expect.any(AbortSignal),
  });
  expect(options.queryKey).not.toEqual(
    useCompositionOptions({ businessUnitId: "other-bu" }).queryKey
  );
});

it("refreshes only the available composition affected by a sales order reservation", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  });
  mocks.client = client;
  const active = { ...useCompositionOptions(), staleTime: Infinity };
  const inactive = useCompositionOptions({ warehouseId: undefined, page: 2 }).queryKey;
  const unrelated = [
    useCompositionOptions({ itemId: "other-item" }).queryKey,
    useCompositionOptions({ warehouseId: "warehouse-b" }).queryKey,
    useCompositionOptions({ businessUnitId: "other-bu" }).queryKey,
    useCompositionOptions({ quantityType: "on_hand" }).queryKey,
    ["items", "moulding", "batches"],
  ];
  const before = { ...response, summary: { ...emptySummary, totalQuantity: 7 } };
  for (const key of [active.queryKey, inactive, ...unrelated]) client.setQueryData(key, before);
  client.setQueryData(["sales-orders", "order"], {
    fulfillingWarehouseId: null,
    lineItems: [{ itemId: "moulding" }],
  });
  const after = { ...response, summary: { ...emptySummary, totalQuantity: 3 } };
  mocks.get.mockResolvedValueOnce(after);
  const observer = new QueryObserver(client, active);
  const stop = observer.subscribe(() => {});
  const confirmOrder = useConfirmOrder() as unknown as {
    onSuccess: (
      order: SalesOrderConfirmation,
      variables: { orderId: string; warehouseId: string }
    ) => void;
  };
  confirmOrder.onSuccess(
    { id: "order", business_unit_id: "bu" },
    { orderId: "order", warehouseId: "warehouse-a" }
  );

  await vi.waitFor(() => expect(observer.getCurrentResult().data).toEqual(after));
  expect(mocks.get).toHaveBeenCalledTimes(1);
  expect(client.getQueryState(inactive)?.isInvalidated).toBe(true);
  for (const key of unrelated) expect(client.getQueryState(key)?.isInvalidated).toBe(false);
  stop();
});
