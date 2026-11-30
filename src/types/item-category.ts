export type ItemCategory = {
  id: string;
  name: string;
};

export type ItemCategoryExpirationUnit = "days" | "months" | "years";

export type ItemCategoryExpirationSettings = {
  expirationDuration: number | null;
  expirationUnit: ItemCategoryExpirationUnit | null;
};

export type ItemCategoryWithExpiration = ItemCategory & {
  code: string;
  description: string | null;
  isActive: boolean;
  /** ISO timestamp of the category's last change. */
  updatedAt: string;
  /** Display name of whoever last changed the category, when known. */
  updatedByName: string | null;
} & ItemCategoryExpirationSettings;

export type ItemCategoryExpirationResponse = {
  data: ItemCategoryWithExpiration;
};

export type ItemCategoryFilters = {
  search?: string;
  page?: number;
  limit?: number;
};

/** Narrows the list to categories with or without automatic expiration. */
export type ItemCategoryExpirationFilter = "set" | "not_set";

export type ItemCategoryPageFilters = Required<ItemCategoryFilters> & {
  expiration: ItemCategoryExpirationFilter | null;
};

export type ItemCategoriesResponse = {
  data: ItemCategoryWithExpiration[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};

/** Counts for the current search, independent of the expiration filter. */
export type ItemCategoryExpirationCounts = {
  set: number;
  notSet: number;
};

export type ItemCategoriesPageResponse = ItemCategoriesResponse & {
  expirationCounts: ItemCategoryExpirationCounts;
};
