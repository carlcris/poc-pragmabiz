import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";
import { POST as createPurchaseOrder } from "./purchase-orders/route";
import { PUT as updatePurchaseOrder } from "./purchase-orders/[id]/route";
import { POST as createInvoice } from "./invoices/route";
import { PUT as updateInvoice } from "./invoices/[id]/route";
import { POST as checkout } from "./pos/transactions/route";
import { POST as createStockEntry } from "./stock-transactions/route";

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), context: vi.fn(), permission: vi.fn() }));
vi.mock("@/lib/activity-logging/route-activity-logger", () => ({
  withActivityLogging: <T>(handler: T) => handler,
  setActivityContextIfAvailable: vi.fn(),
}));
vi.mock("@/lib/auth/requestContext", () => ({ requireRequestContext: mocks.context }));
vi.mock("@/lib/auth/checkPermission", () => ({ checkPermissionForUser: mocks.permission }));
vi.mock("@/lib/auth", () => ({ requirePermission: async () => null }));

const id = "10000000-0000-4000-8000-000000000001";
const item = {
  itemId: id,
  quantity: 2,
  uomId: id,
  unitCost: 2,
  unitPrice: 2,
  rate: 2,
  itemName: "Display only",
};
const cases = [
  {
    name: "purchase order create",
    handler: createPurchaseOrder,
    method: "POST",
    rpc: "save_purchase_order_transaction",
    body: { supplierId: id, items: [item] },
    result: { id, orderCode: "PO-1", totalAmount: 4 },
  },
  {
    name: "purchase order edit",
    handler: updatePurchaseOrder,
    method: "PUT",
    rpc: "save_purchase_order_transaction",
    body: { notes: "Edited", items: [item] },
    result: { id, orderCode: "PO-1", totalAmount: 4 },
  },
  {
    name: "invoice create",
    handler: createInvoice,
    method: "POST",
    rpc: "save_sales_invoice_transaction",
    body: { companyId: "untrusted", customerId: id, lineItems: [item] },
    result: { id, invoiceNumber: "INV-1" },
  },
  {
    name: "invoice edit",
    handler: updateInvoice,
    method: "PUT",
    rpc: "save_sales_invoice_transaction",
    body: { notes: "Edited", lineItems: [item] },
    result: { success: true },
  },
  {
    name: "POS checkout",
    handler: checkout,
    method: "POST",
    rpc: "checkout_pos_transaction",
    body: { items: [item], payments: [{ method: "cash", amount: 4 }] },
    result: { data: { id, transactionNumber: "POS-1" }, integrations: { stockTransactionId: id } },
  },
  {
    name: "stock entry",
    handler: createStockEntry,
    method: "POST",
    rpc: "create_stock_entry_transaction",
    body: {
      transactionType: "in",
      warehouseId: id,
      toWarehouseId: null,
      items: [{ itemId: id, quantity: 2, uomId: id, unitCost: 2 }],
    },
    result: { id, transactionCode: "ST-1", message: "Stock transaction created successfully" },
  },
] as const;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.permission.mockResolvedValue(true);
  mocks.context.mockResolvedValue({
    supabase: { rpc: mocks.rpc },
    companyId: "company",
    currentBusinessUnitId: "unit",
    userId: "user",
  });
});

it.each(cases)("uses a single atomic RPC and preserves the $name response", async (entry) => {
  mocks.rpc.mockResolvedValue({ data: entry.result, error: null });
  const response = await entry.handler(
    new NextRequest("http://localhost/api/transaction", {
      method: entry.method,
      body: JSON.stringify(entry.body),
    }),
    { params: Promise.resolve({ id }) }
  );
  expect(response.status).toBe(entry.method === "POST" ? 201 : 200);
  expect(await response.json()).toEqual(entry.result);
  expect(mocks.rpc).toHaveBeenCalledTimes(1);
  expect(mocks.rpc).toHaveBeenCalledWith(
    entry.rpc,
    expect.objectContaining({
      p_company_id: "company",
      p_business_unit_id: "unit",
      p_user_id: "user",
    })
  );
  const payload = mocks.rpc.mock.calls[0][1].p_payload;
  expect(payload.companyId).toBeUndefined();
  if (entry.name === "stock entry") expect(payload.toWarehouseId).toBeUndefined();
});

it.each(cases)(
  "returns a safe stale-item conflict without partial writes for $name",
  async (entry) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.rpc.mockResolvedValue({
      data: null,
      error: { code: "P0001", message: "TRANSACTION_ITEM_INACTIVE", details: "Private details" },
    });
    try {
      const response = await entry.handler(
        new NextRequest("http://localhost/api/transaction", {
          method: entry.method,
          body: JSON.stringify(entry.body),
        }),
        { params: Promise.resolve({ id }) }
      );
      expect(response.status).toBe(409);
      const body = await response.json();
      expect(body.code).toBe("TRANSACTION_ITEM_INACTIVE");
      expect(JSON.stringify(body)).not.toContain("Private details");
      expect(mocks.rpc).toHaveBeenCalledTimes(1);
    } finally {
      warn.mockRestore();
      log.mockRestore();
    }
  }
);

it("rejects malformed or oversized bodies before calling a transaction RPC", async () => {
  for (const body of [
    "not-json",
    "null",
    "[]",
    JSON.stringify({ items: Array.from({ length: 501 }, () => item) }),
    `${" ".repeat(1024 * 1024)}{}`,
  ]) {
    const response = await createPurchaseOrder(
      new NextRequest("http://localhost/api/purchase-orders", { method: "POST", body })
    );
    expect(response.status).toBe(400);
    expect((await response.json()).code).toBe("TRANSACTION_ENTRY_INVALID");
  }
  expect(mocks.rpc).not.toHaveBeenCalled();
});

it("rejects edit-denied requests and forbidden creation linkage on invoice edits", async () => {
  mocks.permission.mockResolvedValue(false);
  let response = await updateInvoice(
    new NextRequest("http://localhost/api/invoices/id", {
      method: "PUT",
      body: JSON.stringify({ notes: "test" }),
    }),
    { params: Promise.resolve({ id }) }
  );
  expect(response.status).toBe(403);
  mocks.permission.mockResolvedValue(true);
  response = await updateInvoice(
    new NextRequest("http://localhost/api/invoices/id", {
      method: "PUT",
      body: JSON.stringify({ salesOrderId: id }),
    }),
    { params: Promise.resolve({ id }) }
  );
  expect(response.status).toBe(400);
  expect(mocks.rpc).not.toHaveBeenCalled();
});
