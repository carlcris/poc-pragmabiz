import type { ItemCategoryExpirationUnit } from "@/types/item-category";

export const MONTHS_PER_YEAR = 12;

export function splitCategoryExpirationDuration(
  duration: number,
  unit: Exclude<ItemCategoryExpirationUnit, "days">
) {
  if (unit === "years") return { years: duration, months: 0 };
  return { years: Math.floor(duration / MONTHS_PER_YEAR), months: duration % MONTHS_PER_YEAR };
}
