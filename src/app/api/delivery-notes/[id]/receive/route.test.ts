import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import { POST } from "./route";
import { POST as submitReceiving } from "../submit-receiving/route";

const mocks = vi.hoisted(() => ({
  permission: vi.fn(),
  receivingAccess: vi.fn(),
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
vi.mock("@/lib/delivery-notes/permissions", () => ({
  requireDeliveryNoteReceivingAccess: mocks.receivingAccess,
}));
vi.mock("@/app/api/_lib/workflow-notifications", () => ({
  getWarehouseBusinessUnitMap: mocks.warehouseMap,
  notifyBusinessUnits: mocks.notify,
}));
vi.mock("../../_lib", () => ({
  fetchDeliveryNote: mocks.detail,
  fetchDeliveryNoteHeader: mocks.header,
  fetchDeliveryNoteItems: mocks.items,
  getAuthContext: mocks.context,
  toNumber: (value: unknown) => Number(value),
  isReceivingBusinessUnit: (current: string, receiving: string) => current === receiving,
}));

const receivedDate = "2026-11-27";
const request = (handler = POST) =>
  handler(
    new NextRequest("http://localhost/api/delivery-notes/dn/receive", {
      method: "POST",
      body: JSON.stringify({ receivedDate }),
    }),
    { params: Promise.resolve({ id: "dn" }) }
  );

beforeEach(() => {
  vi.clearAllMocks();
  mocks.permission.mockResolvedValue(null);
  mocks.receivingAccess.mockResolvedValue(null);
  mocks.context.mockResolvedValue({
    companyId: "company",
    userId: "actor",
    currentBusinessUnitId: "receiving-unit",
    supabase: { rpc: mocks.rpc },
  });
  mocks.header.mockResolvedValue({
    id: "dn",
    dn_no: "DN-1",
    status: "dispatched",
    fulfillment_mode: "warehouse_transfer",
    fulfilling_warehouse_id: "source-warehouse",
    fulfilling_business_unit_id: "source-unit",
    business_unit_id: "source-unit",
    requesting_business_unit_id: "receiving-unit",
  });
  mocks.items.mockResolvedValue([{ id: "line", dispatched_qty: 5 }]);
  mocks.detail.mockResolvedValue({ id: "dn", status: "received" });
  mocks.rpc.mockResolvedValue({ data: null, error: null });
  mocks.warehouseMap.mockResolvedValue(new Map([["source-warehouse", "source-unit"]]));
  mocks.notify.mockResolvedValue(undefined);
});

it.each([
  ["DN005", 409, "DELIVERY_NOTE_BATCH_EXPIRATION_CONFLICT"],
  ["DN006", 400, "DELIVERY_NOTE_RECEIVING_LOCATION_INVALID"],
  ["42501", 403, "DELIVERY_NOTE_RECEIVING_FORBIDDEN"],
])(
  "returns a safe actionable error for %s without post-commit work",
  async (code, status, publicCode) => {
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      mocks.rpc.mockResolvedValue({ data: null, error: { code, message: "private SQL details" } });
      const response = await request();
      expect(response.status).toBe(status);
      const body = await response.json();
      expect(body.code).toBe(publicCode);
      expect(JSON.stringify(body)).not.toContain("private SQL details");
      expect(mocks.rpc).toHaveBeenCalledExactlyOnceWith("post_delivery_note_receive", {
        p_company_id: "company",
        p_user_id: "actor",
        p_dn_id: "dn",
        p_business_unit_id: "receiving-unit",
        p_received_date: receivedDate,
        p_notes: null,
        p_items: [{ deliveryNoteItemId: "line", receivedQty: 5, locationId: null }],
      });
      expect(mocks.notify).not.toHaveBeenCalled();
      expect(mocks.detail).not.toHaveBeenCalled();
      expect(logError).toHaveBeenCalledWith("Failed to receive delivery note:", {
        code,
        message: "private SQL details",
      });
    } finally {
      logError.mockRestore();
    }
  }
);

it.each([
  ["P0001", 400],
  ["XX000", 500],
])("keeps other %s failures generic", async (code, status) => {
  const logError = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    mocks.rpc.mockResolvedValue({ data: null, error: { code, message: "private SQL details" } });
    const response = await request();
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({
      error: "The delivery note could not be received. Refresh and try again.",
    });
    expect(mocks.notify).not.toHaveBeenCalled();
  } finally {
    logError.mockRestore();
  }
});

it.each([
  ["DN005", 409, "DELIVERY_NOTE_BATCH_EXPIRATION_CONFLICT"],
  ["DN006", 400, "DELIVERY_NOTE_RECEIVING_LOCATION_INVALID"],
  ["42501", 403, "DELIVERY_NOTE_RECEIVING_FORBIDDEN"],
])(
  "preserves the same %s error through scanned receiving submission",
  async (code, status, publicCode) => {
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      mocks.rpc.mockResolvedValue({ data: null, error: { code, message: "private SQL details" } });
      const response = await request(submitReceiving);
      expect(response.status).toBe(status);
      const body = await response.json();
      expect(body.code).toBe(publicCode);
      expect(JSON.stringify(body)).not.toContain("private SQL details");
      expect(mocks.rpc).toHaveBeenCalledExactlyOnceWith("submit_delivery_note_receiving", {
        p_company_id: "company",
        p_business_unit_id: "receiving-unit",
        p_user_id: "actor",
        p_dn_id: "dn",
        p_received_date: receivedDate,
        p_notes: null,
        p_acknowledge_discrepancy: false,
        p_discrepancy_notes: null,
      });
      expect(mocks.notify).not.toHaveBeenCalled();
      expect(mocks.detail).not.toHaveBeenCalled();
    } finally {
      logError.mockRestore();
    }
  }
);

it("preserves the successful receive and notification contract", async () => {
  const response = await request();
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ id: "dn", status: "received" });
  expect(mocks.rpc).toHaveBeenCalledTimes(1);
  expect(mocks.notify).toHaveBeenCalledOnce();
  expect(mocks.notify).toHaveBeenCalledWith(
    expect.objectContaining({ businessUnitIds: ["source-unit"] })
  );
  expect(mocks.warehouseMap).not.toHaveBeenCalled();
  expect(mocks.detail).toHaveBeenCalledOnce();
});

it("notifies the source business unit when a combined receipt has no common warehouse", async () => {
  mocks.header.mockResolvedValue({
    id: "dn",
    dn_no: "DN-COMBINED",
    status: "dispatched",
    fulfillment_mode: "warehouse_transfer",
    fulfilling_warehouse_id: null,
    fulfilling_business_unit_id: "source-unit",
    business_unit_id: "source-unit",
    requesting_business_unit_id: "receiving-unit",
  });
  mocks.items.mockResolvedValue([
    { id: "first-line", dispatched_qty: 2 },
    { id: "second-line", dispatched_qty: 1 },
  ]);

  expect((await request()).status).toBe(200);
  expect(mocks.rpc).toHaveBeenCalledExactlyOnceWith(
    "post_delivery_note_receive",
    expect.objectContaining({
      p_business_unit_id: "receiving-unit",
      p_items: [
        { deliveryNoteItemId: "first-line", receivedQty: 2, locationId: null },
        { deliveryNoteItemId: "second-line", receivedQty: 1, locationId: null },
      ],
    })
  );
  expect(mocks.notify).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      businessUnitIds: ["source-unit"],
      metadata: expect.objectContaining({ delivery_note_id: "dn", dn_no: "DN-COMBINED" }),
    })
  );
  expect(mocks.warehouseMap).not.toHaveBeenCalled();
});

it("keeps a committed receipt successful when notification delivery fails", async () => {
  const logError = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    mocks.notify.mockRejectedValue(new Error("private notification details"));
    const response = await request();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: "dn", status: "received" });
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
  } finally {
    logError.mockRestore();
  }
});

it("does not receive without edit permission", async () => {
  mocks.permission.mockResolvedValue(NextResponse.json({}, { status: 403 }));
  const response = await request();
  expect(response.status).toBe(403);
  expect((await response.json()).code).toBe("DELIVERY_NOTE_RECEIVING_FORBIDDEN");
  expect(mocks.rpc).not.toHaveBeenCalled();
});

it("preserves the same forbidden code for scanned receiving edit denial", async () => {
  mocks.receivingAccess.mockResolvedValue(NextResponse.json({}, { status: 403 }));
  const response = await request(submitReceiving);
  expect(response.status).toBe(403);
  expect((await response.json()).code).toBe("DELIVERY_NOTE_RECEIVING_FORBIDDEN");
  expect(mocks.rpc).not.toHaveBeenCalled();
});
