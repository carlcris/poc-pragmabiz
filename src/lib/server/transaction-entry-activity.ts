import { setActivityContextIfAvailable } from "@/lib/activity-logging/route-activity-logger";
import type { Json } from "@/types/database.types";

export const recordTransactionEntryActivity = (result: Json) => {
  if (typeof result !== "object" || result === null || Array.isArray(result)) return;
  const entity =
    typeof result.data === "object" && result.data !== null && !Array.isArray(result.data)
      ? result.data
      : result;
  const entityId = entity.id ?? entity.invoiceId ?? entity.orderId;
  if (typeof entityId !== "string") return;
  const code =
    entity.orderCode ?? entity.invoiceNumber ?? entity.transactionCode ?? entity.transactionNumber;
  setActivityContextIfAvailable({
    entityId,
    ...(typeof code === "string" ? { entityCode: code } : {}),
  });
};
