import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { ITEMS_QUERY_KEY } from "@/hooks/queryKeys";
import { itemCategoriesApi } from "@/lib/api/item-categories";
import { useAuthStore } from "@/stores/authStore";
import type { ItemResponse } from "@/types/item";
import type {
  ItemCategoriesResponse,
  ItemCategoryExpirationSettings,
  ItemCategoryFilters,
  ItemCategoryPageFilters,
} from "@/types/item-category";

const CATEGORY_PAGE_SIZE = 6;
const ITEM_CATEGORIES_QUERY_KEY = "item-categories";

/**
 * Pages categories for every category consumer: the first request returns six
 * categories and the combobox appends the next page when the person scrolls to
 * the end, while callers that only need the first rows read `data.pages[0]`.
 * `CATEGORY_PAGE_SIZE` is the one page size for all of them, so appended pages
 * continue the first one without a gap. Search and ordering stay server-owned
 * and each request stays bounded.
 */
export function useItemCategories({
  search = "",
  limit = CATEGORY_PAGE_SIZE,
}: Pick<ItemCategoryFilters, "search" | "limit"> = {}) {
  const companyId = useAuthStore((state) => state.user?.companyId);
  const normalizedSearch = search.trim();
  return useInfiniteQuery({
    queryKey: [ITEM_CATEGORIES_QUERY_KEY, companyId, { search: normalizedSearch, limit }],
    queryFn: ({ pageParam, signal }) =>
      itemCategoriesApi.getCategories({ search: normalizedSearch, page: pageParam, limit }, signal),
    initialPageParam: 1,
    getNextPageParam: (lastPage: ItemCategoriesResponse) =>
      lastPage.pagination.page < lastPage.pagination.totalPages
        ? lastPage.pagination.page + 1
        : undefined,
    enabled: Boolean(companyId),
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * The settings page list. While a new search or filter loads, the previous page stays on
 * screen (`isPlaceholderData`) instead of flashing skeleton rows.
 */
export function useItemCategoriesPage(filters: ItemCategoryPageFilters, enabled: boolean) {
  const companyId = useAuthStore((state) => state.user?.companyId);
  return useQuery({
    queryKey: [ITEM_CATEGORIES_QUERY_KEY, companyId, filters],
    queryFn: ({ signal }) => itemCategoriesApi.getCategoriesPage(filters, signal),
    enabled: Boolean(companyId) && enabled,
    placeholderData: keepPreviousData,
  });
}

export function useUpdateItemCategoryExpiration(id: string) {
  const companyId = useAuthStore((state) => state.user?.companyId);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (settings: ItemCategoryExpirationSettings) =>
      itemCategoriesApi.updateExpiration(id, settings),
    onSuccess: ({ data: category }) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: [ITEM_CATEGORIES_QUERY_KEY, companyId] }),
        queryClient.invalidateQueries({
          queryKey: [ITEMS_QUERY_KEY],
          predicate: ({ queryKey, state }) => {
            if (queryKey.length !== 2 || typeof queryKey[1] !== "string") return false;
            const item = (state.data as ItemResponse | undefined)?.data;
            return (
              item?.companyId === companyId && item?.categoryExpiration?.categoryId === category.id
            );
          },
        }),
      ]),
  });
}
