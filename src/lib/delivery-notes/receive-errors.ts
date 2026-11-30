export const DELIVERY_NOTE_RECEIVE_ERROR_CODES = [
  "DELIVERY_NOTE_BATCH_EXPIRATION_CONFLICT",
  "DELIVERY_NOTE_RECEIVING_LOCATION_INVALID",
  "DELIVERY_NOTE_EXPIRATION_INVALID",
  "DELIVERY_NOTE_RECEIVING_FORBIDDEN",
] as const;

export type DeliveryNoteReceiveErrorCode = (typeof DELIVERY_NOTE_RECEIVE_ERROR_CODES)[number];

type DeliveryNoteReceiveError = {
  code: DeliveryNoteReceiveErrorCode;
  error: string;
  status: 400 | 403 | 409;
};

export const DELIVERY_NOTE_RECEIVING_FORBIDDEN_ERROR = {
  code: "DELIVERY_NOTE_RECEIVING_FORBIDDEN",
  error:
    "You cannot receive this delivery note. Ask an administrator to check your receiving access.",
} as const;

export const getDeliveryNoteReceiveError = (error: unknown): DeliveryNoteReceiveError | null => {
  if (!error || typeof error !== "object") return null;
  const failure = error as { code?: unknown };
  if (failure.code === "42501") {
    return { ...DELIVERY_NOTE_RECEIVING_FORBIDDEN_ERROR, status: 403 };
  }
  if (failure.code === "SA005") {
    return {
      code: "DELIVERY_NOTE_EXPIRATION_INVALID",
      error:
        "The recorded receiving date and category duration produce an invalid expiration date. Correct the receiving date or category expiration duration, then try again.",
      status: 400,
    };
  }
  if (failure.code === "DN005") {
    return {
      code: "DELIVERY_NOTE_BATCH_EXPIRATION_CONFLICT",
      error:
        "The destination batch has different received or expiration dates. Reconcile the recorded source and destination batch dates before receiving again.",
      status: 409,
    };
  }
  if (failure.code === "DN006") {
    return {
      code: "DELIVERY_NOTE_RECEIVING_LOCATION_INVALID",
      error:
        "The receiving location is unavailable. Choose an active storage location in the receiving warehouse and try again.",
      status: 400,
    };
  }
  return null;
};
