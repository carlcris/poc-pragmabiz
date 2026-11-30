import { addDays, addMonths, addYears, format, parseISO } from "date-fns";
import type { ItemCategoryExpirationSettings } from "@/types/item-category";
import { batchReceivedDateSchema } from "./batch-received-date";
import type { StockAdjustmentLineItemFormValues } from "./line-item-schema";

export function getCategoryExpirationDate(
  settings: ItemCategoryExpirationSettings | null,
  receivedDate: string
): string {
  if (
    !settings ||
    settings.expirationDuration === null ||
    settings.expirationUnit === null ||
    !batchReceivedDateSchema.safeParse(receivedDate).success
  ) {
    return "";
  }

  const { expirationDuration, expirationUnit } = settings;
  const received = parseISO(receivedDate);
  const addDuration =
    expirationUnit === "days" ? addDays : expirationUnit === "months" ? addMonths : addYears;
  const expiration = format(addDuration(received, expirationDuration), "yyyy-MM-dd");
  return batchReceivedDateSchema.safeParse(expiration).success ? expiration : "";
}

type StockAdjustmentBatchDateFields = Pick<
  StockAdjustmentLineItemFormValues,
  | "itemBatchId"
  | "itemBatchLocationId"
  | "batchReceivedAt"
  | "batchExpirationDate"
  | "batchExpirationDateOverridden"
>;

export function getNewBatchDateFields(item: StockAdjustmentBatchDateFields) {
  if (item.itemBatchId || item.itemBatchLocationId) return {};

  return {
    batchReceivedDate: item.batchReceivedAt,
    // Omission asks the database to apply the current category setting. Null is an explicit clear.
    ...(item.batchExpirationDateOverridden
      ? { batchExpirationDate: item.batchExpirationDate || null }
      : {}),
  };
}
