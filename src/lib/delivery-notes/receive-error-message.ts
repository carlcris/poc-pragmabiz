import { getApiErrorCode } from "@/lib/api";
import { DELIVERY_NOTE_RECEIVE_ERROR_CODES } from "./receive-errors";

type ReceiptErrorFallback = "receiveFailed" | "acceptUnexpectedItemFailed" | "acceptOverageFailed";

export function getDeliveryNoteReceiveErrorMessage(
  error: unknown,
  t: (
    key:
      | "receiveBatchExpirationConflict"
      | "receiveLocationUnavailable"
      | "receiveExpirationInvalid"
      | "receiveForbidden"
      | ReceiptErrorFallback
  ) => string,
  fallback: ReceiptErrorFallback = "receiveFailed"
) {
  switch (getApiErrorCode(error, DELIVERY_NOTE_RECEIVE_ERROR_CODES)) {
    case "DELIVERY_NOTE_BATCH_EXPIRATION_CONFLICT":
      return t("receiveBatchExpirationConflict");
    case "DELIVERY_NOTE_RECEIVING_LOCATION_INVALID":
      return t("receiveLocationUnavailable");
    case "DELIVERY_NOTE_EXPIRATION_INVALID":
      return t("receiveExpirationInvalid");
    case "DELIVERY_NOTE_RECEIVING_FORBIDDEN":
      return t("receiveForbidden");
    default:
      return t(fallback);
  }
}
