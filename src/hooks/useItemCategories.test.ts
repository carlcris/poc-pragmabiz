import { InfiniteQueryObserver, QueryClient, QueryObserver } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";
import type { ItemCategoryExpirationResponse, ItemCategoriesResponse } from "@/types/item-category";
import { useUpdateItemCategoryExpiration } from "./useItemCategories";

const state = vi.hoisted(() => ({
  client: null as QueryClient | null,
  onSuccess: undefined as
    | ((result: ItemCategoryExpirationResponse) => Promise<unknown>)
    | undefined,
}));

vi.mock("@tanstack/react-query", async (load) => ({
  ...(await load<typeof import("@tanstack/react-query")>()),
  useQueryClient: () => state.client,
  useMutation: (options: { onSuccess: typeof state.onSuccess }) => {
    state.onSuccess = options.onSuccess;
    return {};
  },
}));
vi.mock("@/stores/authStore", () => ({
  useAuthStore: (select: (state: { user: { companyId: string } }) => unknown) =>
    select({ user: { companyId: "company" } }),
}));

const category = {
  id: "category",
  code: "MOLD",
  name: "Molding",
  description: null,
  isActive: true,
  updatedAt: "2026-11-28T03:15:00Z",
  updatedByName: null,
  expirationDuration: null,
  expirationUnit: null,
};
const savedCategory = { ...category, expirationDuration: 1, expirationUnit: "years" } as const;
const before: ItemCategoriesResponse = {
  data: [category],
  pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
};
const after: ItemCategoriesResponse = { ...before, data: [savedCategory] };
const itemDetail = (categoryId: string, companyId = "company") => ({
  data: {
    companyId,
    categoryExpiration: { categoryId, expirationDuration: null, expirationUnit: null },
  },
});

it("refreshes active category and item detail views and marks only affected inactive queries stale", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  });
  state.client = client;
  const list = ["item-categories", "company", { page: 1, limit: 10, search: "" }];
  const selector = ["item-categories", "company", { limit: 6, search: "" }];
  const activeDetail = ["items", "active-item"];
  const inactiveList = ["item-categories", "company", { page: 2, limit: 10, search: "" }];
  const inactiveDetail = ["items", "inactive-item"];
  const otherCategoryCompany = ["item-categories", "other-company", { limit: 6, search: "" }];
  const otherItemCategory = ["items", "different-category-item"];
  const otherItemCompany = ["items", "different-company-item"];
  const batches = ["items", "active-item", "batches"];
  const itemsList = ["items", { limit: 10 }];
  client.setQueryData(list, before);
  client.setQueryData(selector, { pages: [before], pageParams: [1] });
  client.setQueryData(activeDetail, itemDetail(category.id));
  client.setQueryData(inactiveList, before);
  client.setQueryData(inactiveDetail, itemDetail(category.id));
  client.setQueryData(otherCategoryCompany, before);
  client.setQueryData(otherItemCategory, itemDetail("other-category"));
  client.setQueryData(otherItemCompany, itemDetail(category.id, "other-company"));
  client.setQueryData(batches, { data: [] });
  client.setQueryData(itemsList, { data: [] });

  const fetchList = vi.fn(async () => after);
  const fetchSelector = vi.fn(async () => after);
  const nextDetail = {
    data: {
      companyId: "company",
      categoryExpiration: { categoryId: category.id, ...savedCategory },
    },
  };
  const fetchDetail = vi.fn(async () => nextDetail);
  const stops = [
    new QueryObserver(client, { queryKey: list, queryFn: fetchList }).subscribe(() => {}),
    new InfiniteQueryObserver(client, {
      queryKey: selector,
      queryFn: fetchSelector,
      initialPageParam: 1,
      getNextPageParam: () => undefined,
    }).subscribe(() => {}),
    new QueryObserver(client, { queryKey: activeDetail, queryFn: fetchDetail }).subscribe(() => {}),
  ];

  try {
    useUpdateItemCategoryExpiration(category.id);
    await state.onSuccess!({ data: savedCategory });

    expect(fetchList).toHaveBeenCalledTimes(1);
    expect(client.getQueryData(list)).toEqual(after);
    expect(fetchSelector).toHaveBeenCalledTimes(1);
    expect(client.getQueryData(selector)).toEqual({ pages: [after], pageParams: [1] });
    expect(fetchDetail).toHaveBeenCalledTimes(1);
    expect(client.getQueryData(activeDetail)).toEqual(nextDetail);
    expect(client.getQueryState(inactiveList)?.isInvalidated).toBe(true);
    expect(client.getQueryState(inactiveDetail)?.isInvalidated).toBe(true);
    for (const key of [
      otherCategoryCompany,
      otherItemCategory,
      otherItemCompany,
      batches,
      itemsList,
    ]) {
      expect(client.getQueryState(key)?.isInvalidated).toBe(false);
    }
  } finally {
    stops.forEach((stop) => stop());
    client.clear();
    state.client = null;
  }
});
