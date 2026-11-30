import type {
  ItemCategoryExpirationUnit,
  ItemCategoryWithExpiration,
} from "@/types/item-category";

/** Columns the category list and expiration update return, including who last changed it. */
export const ITEM_CATEGORY_RESPONSE_COLUMNS =
  "id, code, name, description, is_active, updated_at, expiration_duration, expiration_unit, updater:users!item_categories_updated_by_fkey(first_name, last_name, username)";

type ItemCategoryUpdater = {
  first_name: string | null;
  last_name: string | null;
  username: string;
};

export type ItemCategoryResponseRow = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  is_active: boolean | null;
  updated_at: string;
  expiration_duration: number | null;
  expiration_unit: string | null;
  updater: ItemCategoryUpdater | null;
};

function formatUpdaterName(updater: ItemCategoryUpdater | null) {
  if (!updater) return null;
  const fullName = [updater.first_name, updater.last_name]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(" ");
  return fullName || updater.username;
}

export const toItemCategoryResponse = (
  category: ItemCategoryResponseRow
): ItemCategoryWithExpiration => ({
  id: category.id,
  code: category.code,
  name: category.name,
  description: category.description,
  isActive: category.is_active === true,
  updatedAt: category.updated_at,
  updatedByName: formatUpdaterName(category.updater),
  expirationDuration: category.expiration_duration,
  expirationUnit: category.expiration_unit as ItemCategoryExpirationUnit | null,
});
