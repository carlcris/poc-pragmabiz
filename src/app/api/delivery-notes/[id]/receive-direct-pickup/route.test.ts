import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import { POST } from "./route";

const mocks = vi.hoisted(() => ({
  permission: vi.fn(),
  context: vi.fn(),
  header: vi.fn(),
  items: vi.fn(),
  detail: vi.fn(),
  rpc: vi.fn(),
  warehouseMap: vi.fn(),
  notify: vi.fn(),
}));

vi.mock("@/lib/activity-logging/route-activity-logger", () => ({
  withActivityLogging: <T>(handler: T) => handler,
}));
vi.mock("@/lib/auth", () => ({ requirePermission: mocks.permission }));
vi.mock("@/app/api/_lib/workflow-notifications", () => ({
  notifyBusinessUnits: mocks.notify,
  getWarehouseBusinessUnitMap: mocks.warehouseMap,
}));
vi.mock("../../_lib", () => ({
  fetchDeliveryNote: mocks.detail,
  fetchDeliveryNoteHeader: mocks.header,
  fetchDeliveryNoteItems: mocks.items,
  getAuthContext: mocks.context,
  toNumber: (value: unknown) => Number(value),
}));

const header = {
  id: "dn",
  dn_no: "DN-COMBINED",
  status: "dispatched",
  fulfillment_mode: "customer_pickup_from_warehouse",
  fulfilling_warehouse_id: null,
  fulfilling_business_unit_id: "source-unit",
  requesting_business_unit_id: "requesting-unit",
};
const request = (body: Record<string, unknown> = {}) =>
  POST(
    new NextRequest("http://localhost/api/delivery-notes/dn/receive-direct-pickup", {
      method: "POST",
      body: JSON.stringify({
        confirmDirectCustomerPickup: true,
        receivedDate: "2026-12-10",
        ...body,
      }),
    }),
    { params: Promise.resolve({ id: "dn" }) }
  );

beforeEach(() => {
  vi.clearAllMocks();
  mocks.permission.mockResolvedValue(null);
  mocks.context.mockResolvedValue({
    companyId: "company",
    userId: "actor",
    currentBusinessUnitId: "source-unit",
    supabase: { rpc: mocks.rpc },
  });
  mocks.header.mockResolvedValue(header);
  mocks.items.mockResolvedValue([
    { id: "first-line", dispatched_qty: 2 },
    { id: "second-line", dispatched_qty: 1 },
  ]);
  mocks.detail.mockResolvedValue({ id: "dn", status: "received" });
  mocks.rpc.mockResolvedValue({ data: null, error: null });
  mocks.notify.mockResolvedValue(undefined);
});

it("completes all combined-source lines once without calling inventory receipt and notifies the source BU", async () => {
  const response = await request();
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ id: "dn", status: "received" });
  expect(mocks.rpc).toHaveBeenCalledExactlyOnceWith(
    "complete_delivery_note_direct_customer_pickup",
    {
      p_company_id: "company",
      p_user_id: "actor",
      p_dn_id: "dn",
      p_received_date: "2026-12-10",
      p_notes: null,
      p_items: [
        { deliveryNoteItemId: "first-line", receivedQty: 2 },
        { deliveryNoteItemId: "second-line", receivedQty: 1 },
      ],
    }
  );
  expect(mocks.notify).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      businessUnitIds: ["source-unit"],
      metadata: expect.objectContaining({
        delivery_note_id: "dn",
        fulfillment_mode: "customer_pickup_from_warehouse",
        status: "received",
      }),
    })
  );
  expect(mocks.warehouseMap).not.toHaveBeenCalled();
});

it("preserves a committed pickup when its post-commit notification fails", async () => {
  const logError = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    mocks.notify.mockRejectedValue(new Error("private notification failure"));
    const response = await request();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: "dn", status: "received" });
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
    expect(mocks.notify).toHaveBeenCalledWith(
      expect.objectContaining({ businessUnitIds: ["source-unit"] })
    );
  } finally {
    logError.mockRestore();
  }
});

it("requires edit permission before reading or posting the pickup", async () => {
  mocks.permission.mockResolvedValue(NextResponse.json({ error: "Forbidden" }, { status: 403 }));
  expect((await request()).status).toBe(403);
  expect(mocks.context).not.toHaveBeenCalled();
  expect(mocks.rpc).not.toHaveBeenCalled();
});

it("requires explicit customer-pickup confirmation", async () => {
  expect((await request({ confirmDirectCustomerPickup: false })).status).toBe(400);
  expect(mocks.header).not.toHaveBeenCalled();
  expect(mocks.rpc).not.toHaveBeenCalled();
});

it.each([
  { status: "confirmed", fulfillment_mode: "customer_pickup_from_warehouse" },
  { status: "dispatched", fulfillment_mode: "warehouse_transfer" },
])("does not post an invalid pickup workflow (%s)", async (overrides) => {
  mocks.header.mockResolvedValue({ ...header, ...overrides });
  expect((await request()).status).toBe(400);
  expect(mocks.rpc).not.toHaveBeenCalled();
  expect(mocks.notify).not.toHaveBeenCalled();
});

it.each([
  { items: [{ deliveryNoteItemId: "other-note-line", receivedQty: 1 }] },
  { items: [{ deliveryNoteItemId: "second-line", receivedQty: 2 }] },
  { items: [{ deliveryNoteItemId: "first-line", receivedQty: -1 }] },
])("rejects another line or quantity outside dispatched bounds", async ({ items }) => {
  expect((await request({ items })).status).toBe(400);
  expect(mocks.rpc).not.toHaveBeenCalled();
  expect(mocks.notify).not.toHaveBeenCalled();
});

it("keeps transaction failure details server-side with no post-commit work", async () => {
  const logError = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    mocks.rpc.mockResolvedValue({ data: null, error: { code: "P0001", message: "private SQL" } });
    const response = await request();
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "The direct pickup could not be completed. Refresh and try again.",
    });
    expect(mocks.notify).not.toHaveBeenCalled();
    expect(mocks.detail).not.toHaveBeenCalled();
  } finally {
    logError.mockRestore();
  }
});
