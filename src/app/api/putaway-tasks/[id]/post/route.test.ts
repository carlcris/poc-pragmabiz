import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import { POST } from "./route";

const mocks = vi.hoisted(() => ({
  permission: vi.fn(),
  context: vi.fn(),
  rpc: vi.fn(),
}));

vi.mock("@/lib/activity-logging/route-activity-logger", () => ({
  withActivityLogging: <T>(handler: T) => handler,
}));
vi.mock("@/lib/auth", () => ({ requirePermission: mocks.permission }));
vi.mock("@/lib/supabase/server-with-bu", () => ({ createServerClientWithBU: mocks.context }));

const taskId = "10000000-0000-4000-8000-000000000001";
const locationId = "10000000-0000-4000-8000-000000000002";
const validBody = { locationId, quantity: 1, batchCode: "Z00129273" };
const request = (body: unknown = validBody, id = taskId) =>
  POST(
    new NextRequest(`http://localhost/api/putaway-tasks/${id}/post`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id }) }
  );

beforeEach(() => {
  vi.clearAllMocks();
  mocks.permission.mockResolvedValue(null);
  mocks.context.mockResolvedValue({ supabase: { rpc: mocks.rpc }, userId: "actor" });
  mocks.rpc.mockResolvedValue({
    data: [
      {
        transaction_id: "transaction",
        batch_location_id: "batch-location",
        batch_location_sku: "SKU",
        batch_code: "Z00129273",
        posted_quantity: "1.00",
        posted_date: "2026-11-27",
        location_id: locationId,
      },
    ],
    error: null,
  });
});

it("posts once through the transactional RPC and preserves the success contract", async () => {
  const response = await request();
  expect(response.status).toBe(200);
  expect(mocks.permission).toHaveBeenCalledWith("warehouses", "edit");
  expect(mocks.rpc).toHaveBeenCalledExactlyOnceWith("post_putaway_task", {
    p_task_id: taskId,
    p_location_id: locationId,
    p_quantity: 1,
    p_batch_code: "Z00129273",
    p_user_id: "actor",
  });
  expect(await response.json()).toMatchObject({
    transactionId: "transaction",
    batchLocationId: "batch-location",
    batchCode: "Z00129273",
    postedQuantity: 1,
    postedDate: "2026-11-27",
    locationId,
  });
});

it.each([
  ["SA005", 400, "PUTAWAY_EXPIRATION_INVALID"],
  ["PA001", 409, "PUTAWAY_RECEIPT_UNAVAILABLE"],
  ["XX000", 500, "PUTAWAY_POST_FAILED"],
])("maps %s to a safe and actionable public code", async (code, status, publicCode) => {
  const logError = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    mocks.rpc.mockResolvedValue({ data: null, error: { code, message: "private SQL details" } });
    const response = await request();
    expect(response.status).toBe(status);
    const body = await response.json();
    expect(body.code).toBe(publicCode);
    expect(JSON.stringify(body)).not.toContain("private SQL details");
    expect(logError).toHaveBeenCalledWith("Error posting putaway task:", {
      code,
      message: "private SQL details",
    });
  } finally {
    logError.mockRestore();
  }
});

it("preserves known task validation as a safe 400 response", async () => {
  const logError = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    mocks.rpc.mockResolvedValue({
      data: null,
      error: { code: "P0001", message: "Putaway quantity exceeds pending quantity" },
    });
    const response = await request();
    expect(response.status).toBe(400);
    expect((await response.json()).code).toBe("PUTAWAY_POST_INVALID");
  } finally {
    logError.mockRestore();
  }
});

it.each([
  'time zone "Not/A_Timezone" not recognized',
  'time zone "Not/"A_Timezone" not recognized',
])(
  "returns actionable timezone guidance for the observed database timezone failure %s",
  async (message) => {
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      mocks.rpc.mockResolvedValue({
        data: null,
        error: { code: "22023", message },
      });
      const response = await request();
      expect(response.status).toBe(409);
      expect(await response.json()).toEqual({
        code: "PUTAWAY_TIMEZONE_INVALID",
        error:
          "The business unit timezone is invalid. Ask an administrator to correct it in Business Unit Settings, then try again.",
      });
      expect(logError).toHaveBeenCalled();
    } finally {
      logError.mockRestore();
    }
  }
);

it.each([
  { code: "22023", message: "private invalid argument details" },
  { code: "XX000", message: 'time zone "private timezone" not recognized' },
])("keeps unrelated or unexpected database errors generic %j", async (error) => {
  const logError = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    mocks.rpc.mockResolvedValue({ data: null, error });
    const response = await request();
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      code: "PUTAWAY_POST_FAILED",
      error: "Failed to post putaway task. Try again.",
    });
  } finally {
    logError.mockRestore();
  }
});

it("does not classify arbitrary database exception text as a known business failure", async () => {
  const logError = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    mocks.rpc.mockResolvedValue({
      data: null,
      error: { code: "P0001", message: "private SQL implementation details" },
    });
    const response = await request();
    expect(response.status).toBe(500);
    expect((await response.json()).code).toBe("PUTAWAY_POST_FAILED");
  } finally {
    logError.mockRestore();
  }
});

it.each([
  { ...validBody, quantity: 0 },
  { ...validBody, quantity: Number.MAX_SAFE_INTEGER + 1 },
  { ...validBody, locationId: "invalid" },
  { ...validBody, batchCode: "a".repeat(151) },
  { ...validBody, companyId: "other-company" },
])("rejects invalid or ownership-bearing input without posting %j", async (body) => {
  const response = await request(body);
  expect(response.status).toBe(400);
  expect((await response.json()).code).toBe("PUTAWAY_POST_INVALID");
  expect(mocks.rpc).not.toHaveBeenCalled();
});

it("rejects invalid task identifiers", async () => {
  const response = await request(validBody, "invalid");
  expect(response.status).toBe(400);
  expect(mocks.rpc).not.toHaveBeenCalled();
});

it("does not post without warehouse edit permission", async () => {
  mocks.permission.mockResolvedValue(NextResponse.json({}, { status: 403 }));
  expect((await request()).status).toBe(403);
  expect(mocks.rpc).not.toHaveBeenCalled();
});

it("keeps thrown failures generic and server-only", async () => {
  const logError = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    mocks.rpc.mockRejectedValue(new Error("private connection details"));
    const response = await request();
    expect(response.status).toBe(500);
    const body = await response.json();
    expect(body.code).toBe("PUTAWAY_POST_FAILED");
    expect(JSON.stringify(body)).not.toContain("private connection details");
  } finally {
    logError.mockRestore();
  }
});

it("treats a missing transaction result as an unexpected failure", async () => {
  const logError = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    mocks.rpc.mockResolvedValue({ data: [], error: null });
    const response = await request();
    expect(response.status).toBe(500);
    expect((await response.json()).code).toBe("PUTAWAY_POST_FAILED");
  } finally {
    logError.mockRestore();
  }
});
