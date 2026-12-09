import { getApiErrorCode } from "@/lib/api";
import type { TranslationKeys } from "@/lib/i18n/translations";
import { TRANSACTION_ENTRY_ERROR_CODES } from "@/types/transaction-entry";

export const getTransactionEntryErrorMessage = (
  error: unknown,
  translate: (key: keyof TranslationKeys["transactionEntryErrors"]) => string
): string | null => {
  switch (getApiErrorCode(error, TRANSACTION_ENTRY_ERROR_CODES)) {
    case "TRANSACTION_ITEM_INACTIVE":
      return translate("inactive");
    case "TRANSACTION_ITEM_UNAVAILABLE":
      return translate("unavailable");
    case "TRANSACTION_ENTRY_UNAUTHORIZED":
      return translate("unauthorized");
    case "TRANSACTION_ENTRY_FORBIDDEN":
      return translate("forbidden");
    case "TRANSACTION_ENTRY_INVALID":
      return translate("invalid");
    case "TRANSACTION_ENTRY_NOT_FOUND":
      return translate("notFound");
    case "TRANSACTION_ENTRY_NOT_DRAFT":
      return translate("notDraft");
    case "TRANSACTION_ENTRY_INSUFFICIENT_STOCK":
      return translate("insufficientStock");
    case "TRANSACTION_ENTRY_ACCOUNTING_UNAVAILABLE":
      return translate("accountingUnavailable");
    default:
      return null;
  }
};
