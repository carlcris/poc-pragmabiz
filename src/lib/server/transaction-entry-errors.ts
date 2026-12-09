import { NextResponse } from "next/server";
import type { TransactionEntryErrorCode } from "@/types/transaction-entry";

const errors = {
  TRANSACTION_ITEM_INACTIVE: {
    status: 409,
    error: "A selected item is inactive. Replace or reactivate it before saving.",
  },
  TRANSACTION_ITEM_UNAVAILABLE: {
    status: 409,
    error: "A selected item is no longer available. Refresh and replace it before saving.",
  },
  TRANSACTION_ENTRY_UNAUTHORIZED: { status: 401, error: "Sign in before saving this transaction." },
  TRANSACTION_ENTRY_FORBIDDEN: {
    status: 403,
    error: "You do not have permission to save this transaction.",
  },
  TRANSACTION_ENTRY_INVALID: { status: 400, error: "Check the transaction details and try again." },
  TRANSACTION_ENTRY_NOT_FOUND: {
    status: 404,
    error: "This transaction is no longer available. Refresh the list.",
  },
  TRANSACTION_ENTRY_NOT_DRAFT: {
    status: 409,
    error: "This transaction is no longer a draft. Refresh it before making changes.",
  },
  TRANSACTION_ENTRY_INSUFFICIENT_STOCK: {
    status: 409,
    error: "Available stock has changed. Review the quantities and try again.",
  },
  TRANSACTION_ENTRY_ACCOUNTING_UNAVAILABLE: {
    status: 409,
    error: "Required accounting setup is unavailable. Ask an administrator to check it.",
  },
} as const satisfies Record<TransactionEntryErrorCode, { status: number; error: string }>;

export const transactionEntryErrorResponse = (code: TransactionEntryErrorCode) => {
  const failure = errors[code];
  return NextResponse.json({ error: failure.error, code }, { status: failure.status });
};

export const knownTransactionEntryErrorResponse = (error: unknown): NextResponse | null => {
  const message =
    typeof error === "object" && error !== null && "message" in error ? error.message : null;
  if (typeof message !== "string" || !Object.prototype.hasOwnProperty.call(errors, message)) {
    return null;
  }
  console.warn("Transaction entry rejected", { code: message });
  return transactionEntryErrorResponse(message as TransactionEntryErrorCode);
};

export const unexpectedTransactionEntryErrorResponse = (operation: string, error: unknown) => {
  console.error(operation, error);
  const databaseCode =
    typeof error === "object" && error !== null && "code" in error ? error.code : null;
  if (
    typeof databaseCode === "string" &&
    ["22P02", "22003", "22007", "22008", "22023"].includes(databaseCode)
  ) {
    return transactionEntryErrorResponse("TRANSACTION_ENTRY_INVALID");
  }
  return (
    knownTransactionEntryErrorResponse(error) ??
    NextResponse.json({ error: "Could not save the transaction. Try again." }, { status: 500 })
  );
};
