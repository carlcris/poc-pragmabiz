import { getApiErrorCode } from "@/lib/api";
import type { TranslationKeys } from "@/lib/i18n/translations";
import type { ItemActivationErrorCode } from "@/types/item";

const supportedCodes = [
  "ITEM_ACTIVATION_INVALID_REQUEST",
  "ITEM_ACTIVATION_UNAUTHORIZED",
  "ITEM_ACTIVATION_FORBIDDEN",
  "ITEM_ACTIVATION_NOT_FOUND",
  "ITEM_ACTIVATION_FAILED",
] as const satisfies readonly ItemActivationErrorCode[];

export const getItemActivationErrorMessage = (
  error: unknown,
  translate: (key: keyof TranslationKeys["itemsPage"]) => string
): string => {
  switch (getApiErrorCode(error, supportedCodes)) {
    case "ITEM_ACTIVATION_INVALID_REQUEST":
      return translate("activationInvalidRequest");
    case "ITEM_ACTIVATION_UNAUTHORIZED":
      return translate("activationUnauthorized");
    case "ITEM_ACTIVATION_FORBIDDEN":
      return translate("activationForbidden");
    case "ITEM_ACTIVATION_NOT_FOUND":
      return translate("activationNotFound");
    default:
      return translate("activationFailed");
  }
};
