import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ApiError, apiRequest } from "./client";

const { logout } = vi.hoisted(() => ({ logout: vi.fn() }));
vi.mock("@/config/env", () => ({
  API_BASE_URL: "http://localhost:3000",
  REQUEST_TIMEOUT_MS: 1000,
}));
vi.mock("@/stores/authStore", () => ({
  useAuthStore: { getState: () => ({ session: null, logout }) },
}));

const fetchMock = vi.fn<typeof fetch>();
const scanPath = "/api/delivery-notes/combined-note/receiving-scans";

beforeEach(() => {
  fetchMock.mockReset();
  logout.mockReset().mockResolvedValue(undefined);
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => vi.unstubAllGlobals());

it("carries line-choice details from a conflict response to the native receiver", async () => {
  const response = {
    error: "Choose the line this box belongs to.",
    code: "DELIVERY_NOTE_RECEIVING_LINE_AMBIGUOUS",
    details: {
      itemId: "same-item",
      itemUnitOptionId: "box-option",
      batchNumber: null,
      locationId: null,
    },
  };
  fetchMock.mockResolvedValue(Response.json(response, { status: 409 }));

  const scan = apiRequest(scanPath, { method: "POST" });
  await expect(scan).rejects.toBeInstanceOf(ApiError);
  await expect(scan).rejects.toMatchObject({
    message: response.error,
    status: 409,
    code: response.code,
    details: response.details,
  });
  expect(logout).not.toHaveBeenCalled();
});

it("logs out on an expired session", async () => {
  fetchMock.mockResolvedValue(Response.json({ error: "Unauthorized" }, { status: 401 }));

  await expect(apiRequest(scanPath)).rejects.toMatchObject({ name: "ApiError", status: 401 });
  expect(logout).toHaveBeenCalledExactlyOnceWith();
});

it("returns successful JSON without changing its response wrapper", async () => {
  const response = { data: { id: "combined-note" } };
  fetchMock.mockResolvedValue(Response.json(response));

  await expect(apiRequest("/api/delivery-notes/combined-note")).resolves.toEqual(response);
  expect(logout).not.toHaveBeenCalled();
});
