import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import { GET } from "./route";

const state = vi.hoisted(() => ({
  rpc: vi.fn(),
  permission: vi.fn(),
  context: vi.fn(),
  businessUnitId: "10000000-0000-4000-8000-000000000004" as string | null,
}));
vi.mock("@/lib/activity-logging/route-activity-logger", () => ({
  withActivityLogging: <T>(handler: T) => handler,
}));
vi.mock("@/lib/auth", () => ({ requirePermission: state.permission }));
vi.mock("@/lib/auth/requestContext", () => ({ requireRequestContext: state.context }));

const itemId = "10000000-0000-4000-8000-000000000001";
const warehouseId = "10000000-0000-4000-8000-000000000002";
const companyId = "10000000-0000-4000-8000-000000000003";
const businessUnitId = "10000000-0000-4000-8000-000000000004";
const composition = {
  data: [
    {
      id: "batch-location",
      rowType: "batch",
      warehouseId,
      warehouseCode: "WH-1",
      warehouseName: "Warehouse One",
      locationId: "location",
      locationCode: "RACK-1",
      locationName: "Rack One",
      locationPath: "Rack One",
      batchId: "batch",
      batchCode: "BATCH-1",
      quantity: 8.25,
      reservedQuantity: 0,
      warehouseQuantity: 128.75,
      locationQuantity: 8.25,
      receivedAt: "2026-11-27T00:00:00+00:00",
      expirationDate: "2027-11-27",
    },
  ],
  summary: {
    totalQuantity: 128.75,
    onHandQuantity: 128.75,
    reservedQuantity: 0,
    pendingPutawayQuantity: 0,
    unitCode: "PCS",
  },
  pagination: { page: 2, limit: 20, total: 21, totalPages: 2 },
};
const request = (query = "quantityType=on_hand", id = itemId) =>
  GET(new NextRequest(`http://localhost/api/items/${id}/quantity-composition?${query}`), {
    params: Promise.resolve({ id }),
  });

beforeEach(() => {
  vi.clearAllMocks();
  state.businessUnitId = businessUnitId;
  state.permission.mockResolvedValue(null);
  state.context.mockImplementation(async () => ({
    companyId,
    currentBusinessUnitId: state.businessUnitId,
    supabase: { rpc: state.rpc },
  }));
  state.rpc.mockResolvedValue({ data: composition, error: null });
});

it("returns the RPC page and complete total unchanged with the server's company and business unit scope", async () => {
  const response = await request(`quantityType=available&warehouseId=${warehouseId}&page=2`);
  expect(response.status).toBe(200);
  expect(state.permission).toHaveBeenCalledWith("items", "view");
  expect(state.rpc).toHaveBeenCalledExactlyOnceWith("get_item_quantity_composition", {
    p_company_id: companyId,
    p_item_id: itemId,
    p_business_unit_id: businessUnitId,
    p_warehouse_id: warehouseId,
    p_quantity_type: "available",
    p_page: 2,
    p_limit: 20,
  });
  expect(await response.json()).toEqual(composition);
});

it("defaults to a bounded first page across the selected business unit's warehouses", async () => {
  expect((await request()).status).toBe(200);
  expect(state.rpc).toHaveBeenCalledWith("get_item_quantity_composition", {
    p_company_id: companyId,
    p_item_id: itemId,
    p_business_unit_id: businessUnitId,
    p_warehouse_id: null,
    p_quantity_type: "on_hand",
    p_page: 1,
    p_limit: 20,
  });
});

it.each([
  "",
  "quantityType=allocated",
  "quantityType=on_hand&warehouseId=invalid",
  "quantityType=on_hand&page=0",
  "quantityType=on_hand&page=1.5",
  "quantityType=on_hand&page=1000001",
  "quantityType=on_hand&limit=0",
  "quantityType=on_hand&limit=51",
  "quantityType=on_hand&limit=1.5",
  `quantityType=on_hand&businessUnitId=${businessUnitId}`,
  `quantityType=on_hand&companyId=${companyId}`,
])("rejects invalid or caller-controlled scope parameters: %s", async (query) => {
  expect((await request(query)).status).toBe(400);
  expect(state.rpc).not.toHaveBeenCalled();
});

it("rejects an invalid item identifier before querying stock", async () => {
  expect((await request("quantityType=available", "invalid")).status).toBe(400);
  expect(state.rpc).not.toHaveBeenCalled();
});

it.each([401, 403])("does not load stock when the permission check returns %s", async (status) => {
  state.permission.mockResolvedValue(NextResponse.json({ error: "Access denied" }, { status }));
  expect((await request()).status).toBe(status);
  expect(state.context).not.toHaveBeenCalled();
  expect(state.rpc).not.toHaveBeenCalled();
});

it("preserves context authentication failures without querying stock", async () => {
  state.context.mockResolvedValue(NextResponse.json({ error: "Unauthorized" }, { status: 401 }));
  expect((await request()).status).toBe(401);
  expect(state.rpc).not.toHaveBeenCalled();
});

it("requires an explicit selected business unit instead of widening the scope", async () => {
  state.businessUnitId = null;
  const response = await request();
  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({ code: "BUSINESS_UNIT_REQUIRED" });
  expect(state.rpc).not.toHaveBeenCalled();
});

it("returns a zero-stock response without inventing rows", async () => {
  const empty = {
    data: [],
    summary: {
      totalQuantity: 0,
      onHandQuantity: 0,
      reservedQuantity: 0,
      pendingPutawayQuantity: 0,
      unitCode: "PCS",
    },
    pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
  };
  state.rpc.mockResolvedValue({ data: empty, error: null });
  const response = await request();
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual(empty);
});

it("returns actionable safe guidance for a verified inventory discrepancy", async () => {
  state.rpc.mockResolvedValue({
    data: null,
    error: { code: "P0001", message: "INVENTORY_COMPOSITION_MISMATCH", details: "private detail" },
  });
  const response = await request();
  expect(response.status).toBe(409);
  expect(await response.json()).toEqual({
    code: "INVENTORY_COMPOSITION_MISMATCH",
    error:
      "The stock breakdown does not match the warehouse balance. Ask an inventory administrator to reconcile this item's stock.",
  });
});

it("keeps database access-denial details private", async () => {
  state.rpc.mockResolvedValue({
    data: null,
    error: { code: "42501", message: "private table and policy details" },
  });
  const response = await request();
  expect(response.status).toBe(403);
  expect(await response.json()).toEqual({
    error: "You do not have access to this inventory scope.",
  });
});

it.each([
  [
    "INVENTORY_COMPOSITION_ITEM_NOT_FOUND",
    "This item is no longer available. Refresh the inventory list and try again.",
  ],
  [
    "INVENTORY_COMPOSITION_SCOPE_NOT_FOUND",
    "This warehouse is not available in the selected business unit.",
  ],
])("returns a safe not-found response for %s", async (message, error) => {
  state.rpc.mockResolvedValue({ data: null, error: { code: "P0001", message } });
  const response = await request();
  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({ error });
});

it("maps database query validation failures without exposing their text", async () => {
  state.rpc.mockResolvedValue({
    data: null,
    error: { code: "22023", message: "private validation detail" },
  });
  const response = await request();
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: "Invalid item quantity composition query" });
});

it("does not expose unexpected database errors or lookalike discrepancy text", async () => {
  state.rpc.mockResolvedValue({
    data: null,
    error: { code: "XX000", message: "INVENTORY_COMPOSITION_MISMATCH", details: "private detail" },
  });
  const response = await request();
  expect(response.status).toBe(500);
  expect(await response.json()).toEqual({ error: "Failed to load item quantity composition" });
});

it("returns a safe error when the RPC unexpectedly returns null", async () => {
  state.rpc.mockResolvedValue({ data: null, error: null });
  const response = await request();
  expect(response.status).toBe(500);
  expect(await response.json()).toEqual({ error: "Failed to load item quantity composition" });
});

it("does not expose thrown internal exception text", async () => {
  state.context.mockRejectedValue(new Error("private server detail"));
  const response = await request();
  expect(response.status).toBe(500);
  expect(await response.json()).toEqual({ error: "Failed to load item quantity composition" });
});
