import { format } from "date-fns";
import { getCategoryExpirationDate } from "@/lib/stock-adjustments/new-batch-date-fields";
import type { ItemCategoryExpirationSettings } from "@/types/item-category";

/**
 * Formats a date-only preview value without shifting it into the viewer's timezone: the
 * value is pinned to UTC midnight and formatted in UTC.
 */
export const CATEGORY_EXPIRATION_PREVIEW_FORMAT = {
  dateStyle: "medium",
  timeZone: "UTC",
} as const satisfies Intl.DateTimeFormatOptions;

/** Today's calendar date on this device, matching the stock adjustment New Batch preview. */
export const getPreviewReceivedDate = () => format(new Date(), "yyyy-MM-dd");

/**
 * When a batch received on `receivedDate` would expire under `settings`, using the same
 * calendar arithmetic as the receiving database functions. Null when expiration is off.
 */
export function getCategoryExpirationPreview(
  settings: ItemCategoryExpirationSettings,
  receivedDate: string
): Date | null {
  const expiration = getCategoryExpirationDate(settings, receivedDate);
  return expiration ? new Date(`${expiration}T00:00:00Z`) : null;
}
