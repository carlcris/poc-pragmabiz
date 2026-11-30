import { apiClient } from "@/lib/api";
import type {
  ItemCategoriesPageResponse,
  ItemCategoriesResponse,
  ItemCategoryExpirationResponse,
  ItemCategoryExpirationSettings,
  ItemCategoryFilters,
  ItemCategoryPageFilters,
} from "@/types/item-category";

function categorySearchParams({ page, limit, search }: ItemCategoryFilters) {
  const params = new URLSearchParams({ page: String(page ?? 1), limit: String(limit ?? 5) });
  if (search) params.set("search", search);
  return params;
}

export const itemCategoriesApi = {
  getCategories: (
    filters: ItemCategoryFilters = {},
    signal?: AbortSignal
  ): Promise<ItemCategoriesResponse> =>
    apiClient.get<ItemCategoriesResponse>(`/api/item-categories?${categorySearchParams(filters)}`, {
      signal,
    }),
  /** The settings page's list: adds the expiration filter and its option counts. */
  getCategoriesPage: (
    { expiration, ...filters }: ItemCategoryPageFilters,
    signal?: AbortSignal
  ): Promise<ItemCategoriesPageResponse> => {
    const params = categorySearchParams(filters);
    if (expiration) params.set("expiration", expiration);
    params.set("include", "expirationCounts");
    return apiClient.get<ItemCategoriesPageResponse>(`/api/item-categories?${params}`, {
      signal,
    });
  },
  updateExpiration: (id: string, settings: ItemCategoryExpirationSettings) =>
    apiClient.patch<ItemCategoryExpirationResponse>(
      `/api/item-categories/${id}/expiration`,
      settings
    ),
};
