export const PUTAWAY_POST_ERROR_CODES = [
  "PUTAWAY_EXPIRATION_INVALID",
  "PUTAWAY_RECEIPT_UNAVAILABLE",
  "PUTAWAY_TIMEZONE_INVALID",
  "PUTAWAY_POST_INVALID",
  "PUTAWAY_POST_FAILED",
] as const;

export type PutawayPostErrorCode = (typeof PUTAWAY_POST_ERROR_CODES)[number];

type PutawayPostError = {
  code: PutawayPostErrorCode;
  error: string;
  status: 400 | 409;
};

const KNOWN_PUTAWAY_BUSINESS_FAILURES = new Set([
  "Unauthorized",
  "Putaway task not found",
  "Putaway task is not open",
  "Putaway quantity must be greater than zero",
  "Putaway quantity exceeds pending quantity",
  "Selected location is not valid for putaway",
  "Batch code is required",
  "Item warehouse stock not found",
]);

export const getPutawayPostError = (error: unknown): PutawayPostError | null => {
  if (!error || typeof error !== "object") return null;
  const failure = error as { code?: unknown; message?: unknown };
  if (
    failure.code === "22023" &&
    typeof failure.message === "string" &&
    failure.message.startsWith('time zone "') &&
    failure.message.endsWith('" not recognized')
  ) {
    return {
      code: "PUTAWAY_TIMEZONE_INVALID",
      error:
        "The business unit timezone is invalid. Ask an administrator to correct it in Business Unit Settings, then try again.",
      status: 409,
    };
  }
  if (failure.code === "SA005") {
    return {
      code: "PUTAWAY_EXPIRATION_INVALID",
      error:
        "The receiving date and category duration produce an invalid expiration date. Correct the receiving date or category duration, then try again.",
      status: 400,
    };
  }
  if (failure.code === "PA001") {
    return {
      code: "PUTAWAY_RECEIPT_UNAVAILABLE",
      error: "The source goods receipt is no longer available. Refresh the task before retrying.",
      status: 409,
    };
  }
  if (
    failure.code === "P0001" &&
    typeof failure.message === "string" &&
    KNOWN_PUTAWAY_BUSINESS_FAILURES.has(failure.message)
  ) {
    return {
      code: "PUTAWAY_POST_INVALID",
      error: "The task, location, or quantity is no longer valid. Refresh the task and try again.",
      status: 400,
    };
  }
  return null;
};
