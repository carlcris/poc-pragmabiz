import { expect, it, vi } from "vitest";
import { TRANSACTION_ENTRY_ERROR_CODES } from "@/types/transaction-entry";
import {
  knownTransactionEntryErrorResponse,
  unexpectedTransactionEntryErrorResponse,
} from "./transaction-entry-errors";

it.each(TRANSACTION_ENTRY_ERROR_CODES)(
  "maps %s without exposing internal details",
  async (code) => {
    const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const response = knownTransactionEntryErrorResponse({
        message: code,
        code: "P0001",
        details: "Internal SQL details",
      });
      expect(response).not.toBeNull();
      const body = await response!.json();
      expect(body.code).toBe(code);
      expect(JSON.stringify(body)).not.toContain("Internal SQL details");
      expect(response!.status).toBe(
        code.endsWith("UNAUTHORIZED")
          ? 401
          : code.endsWith("FORBIDDEN")
            ? 403
            : code.endsWith("INVALID")
              ? 400
              : code.endsWith("NOT_FOUND")
                ? 404
                : 409
      );
    } finally {
      warning.mockRestore();
    }
  }
);

it("keeps unknown database failures generic and logged only on the server", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const error = { code: "XX000", message: "Private database failure", details: "SQL text" };
  try {
    expect(knownTransactionEntryErrorResponse(error)).toBeNull();
    const response = unexpectedTransactionEntryErrorResponse("Test save failure", error);
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Could not save the transaction. Try again." });
    expect(log).toHaveBeenCalledWith("Test save failure", error);
  } finally {
    log.mockRestore();
  }
});
