import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";
import { POST } from "./route";
const mocks = vi.hoisted(() => ({ context: vi.fn(), permission: vi.fn(), rpc: vi.fn() }));
vi.mock("@/lib/activity-logging/route-activity-logger", () => ({
  withActivityLogging: <T>(handler: T) => handler,
  setActivityContextIfAvailable: vi.fn(),
}));
vi.mock("@/lib/auth/requestContext", () => ({ requireRequestContext: mocks.context }));
vi.mock("@/lib/auth/checkPermission", () => ({ checkPermissionForUser: mocks.permission }));
const id = "10000000-0000-4000-8000-000000000001";
const payload = {
  customerId: id,
  warehouseId: id,
  lineItems: [
    { itemId: id, description: "Item", quantity: 2, uomId: id, unitPrice: 10, discount: 0 },
  ],
  payments: [{ paymentMethod: "cash", amount: 22.4, reference: "cash" }],
  notes: "Van sale",
};
const request = (body: unknown = payload) =>
  POST(
    new NextRequest("http://localhost/api/van-sales/process-payment", {
      method: "POST",
      body: JSON.stringify(body),
    })
  );
beforeEach(() => {
  vi.clearAllMocks();
  mocks.permission.mockResolvedValue(true);
  mocks.context.mockResolvedValue({
    supabase: { rpc: mocks.rpc },
    userId: "user",
    companyId: "company",
    currentBusinessUnitId: "unit",
  });
});

it("preserves paymentMethod and the existing success wrapper through one atomic RPC", async () => {
  const result = {
    success: true,
    data: {
      orderNumber: "SO-1",
      invoiceNumber: "INV-1",
      paymentCodes: ["PAY-1"],
      payments: [{ paymentCode: "PAY-1", method: "cash", amount: 22.4 }],
      totalAmount: 22.4,
      orderId: id,
      invoiceId: id,
      paymentIds: [id],
    },
  };
  mocks.rpc.mockResolvedValue({ data: result, error: null });
  const response = await request();
  expect(response.status).toBe(201);
  expect(await response.json()).toEqual(result);
  expect(mocks.rpc).toHaveBeenCalledExactlyOnceWith("process_van_sale_transaction", {
    p_company_id: "company",
    p_business_unit_id: "unit",
    p_user_id: "user",
    p_payload: payload,
  });
});

it("returns the shared safe inactive-item conflict", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  mocks.rpc.mockResolvedValue({
    data: null,
    error: { code: "P0001", message: "TRANSACTION_ITEM_INACTIVE", details: "Private row details" },
  });
  try {
    const response = await request();
    expect(response.status).toBe(409);
    const body = await response.json();
    expect(body.code).toBe("TRANSACTION_ITEM_INACTIVE");
    expect(JSON.stringify(body)).not.toContain("Private row details");
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
  } finally {
    log.mockRestore();
    warn.mockRestore();
  }
});

it.each([
  { ...payload, companyId: "forged" },
  { ...payload, payments: [{ method: "cash", amount: 22.4 }] },
  { ...payload, payments: [] },
  { ...payload, lineItems: Array.from({ length: 501 }, () => payload.lineItems[0]) },
])("rejects invalid transaction shape before any RPC", async (body) => {
  const response = await request(body);
  expect(response.status).toBe(400);
  expect(mocks.rpc).not.toHaveBeenCalled();
});
