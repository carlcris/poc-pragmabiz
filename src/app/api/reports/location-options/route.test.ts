import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";
import type { Database } from "@/types/database.types";
import { GET } from "./route";

const state = vi.hoisted(() => ({
  permission: vi.fn(),
  context: vi.fn(),
  fetch: vi.fn<typeof fetch>(),
}));
vi.mock("@/lib/auth", () => ({ requirePermission: state.permission }));
vi.mock("@/lib/auth/requestContext", () => ({ requireRequestContext: state.context }));
vi.mock("@/lib/activity-logging/route-activity-logger", () => ({
  withActivityLogging: <T>(handler: T) => handler,
}));

const warehouseId = "10000000-0000-4000-8000-000000000001";
const request = (params: Record<string, string> = {}) =>
  GET(
    new NextRequest("http://localhost/api/reports/location-options?" + new URLSearchParams(params))
  );
const lookupQuery = (index = 0) => {
  const input = state.fetch.mock.calls[index][0];
  return new URL(input instanceof Request ? input.url : input);
};
const location = (id: string, pathIds = [id]) => ({
  id,
  warehouse_id: warehouseId,
  code: "CODE-" + id,
  name: "Location " + id,
  path_ids: pathIds,
  warehouse: { warehouse_name: "Main Warehouse" },
});

beforeEach(() => {
  vi.resetAllMocks();
  state.permission.mockResolvedValue(null);
  state.context.mockResolvedValue({
    userId: "user",
    companyId: "company",
    currentBusinessUnitId: "business-unit",
    accessibleBusinessUnitIds: ["business-unit", "other-unit"],
    supabase: createClient<Database>("http://localhost", "test-key", {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: state.fetch },
    }),
  });
});

it("checks Reports permission before context or location work", async () => {
  state.permission.mockResolvedValue(NextResponse.json({}, { status: 403 }));
  expect((await request({ page: "0" })).status).toBe(403);
  expect(state.permission).toHaveBeenCalledExactlyOnceWith("reports", "view");
  expect(state.context).not.toHaveBeenCalled();
  expect(state.fetch).not.toHaveBeenCalled();
});

it("returns unavailable authenticated request scope before reading locations", async () => {
  state.context.mockResolvedValue(NextResponse.json({ error: "Unauthorized" }, { status: 401 }));
  expect((await request()).status).toBe(401);
  expect(state.fetch).not.toHaveBeenCalled();
});

it("returns five locations with warehouse labels and bounded server scope", async () => {
  const locations = Array.from({ length: 6 }, (_, id) => location(String(id)));
  state.fetch.mockResolvedValue(Response.json(locations));
  const response = await request();
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    data: locations.slice(0, 5).map((row) => ({
      id: row.id,
      warehouseId,
      warehouseName: "Main Warehouse",
      code: row.code,
      name: row.name,
      locationNamePath: row.name,
    })),
    hasMore: true,
  });
  expect(state.fetch).toHaveBeenCalledTimes(1);
  const query = lookupQuery();
  expect(query.pathname).toBe("/rest/v1/warehouse_locations");
  expect(Object.fromEntries(query.searchParams)).toEqual({
    select:
      "id,warehouse_id,code,name,path_ids,warehouse:warehouses!warehouse_locations_warehouse_id_fkey!inner(warehouse_name)",
    company_id: "eq.company",
    deleted_at: "is.null",
    "warehouse.company_id": "eq.company",
    "warehouse.deleted_at": "is.null",
    "warehouse.or": "(business_unit_id.is.null,business_unit_id.in.(business-unit,other-unit))",
    order: "location_path.asc,id.asc",
    offset: "0",
    limit: "6",
  });
  expect(query.searchParams.has("is_active")).toBe(false);
});

it("applies literal hierarchy search, warehouse filter, and later-page bounds on the server", async () => {
  state.fetch.mockResolvedValue(Response.json([]));
  const response = await request({ warehouseId, page: "2", limit: "5", search: "  Rack *(1)  " });
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ data: [], hasMore: false });
  const params = lookupQuery().searchParams;
  expect(params.get("warehouse_id")).toBe("eq." + warehouseId);
  expect(params.get("offset")).toBe("5");
  expect(params.get("limit")).toBe("6");
  expect(params.get("location_path")).toBe(String.raw`imatch.Rack \*\(1\)`);
});

it("resolves shared ancestors once for only the displayed page", async () => {
  state.fetch
    .mockResolvedValueOnce(
      Response.json([location("a", ["ancestor", "a"]), location("b", ["ancestor", "b"])])
    )
    .mockResolvedValueOnce(Response.json([{ id: "ancestor", name: "Zone" }]));
  const response = await request();
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({
    data: [{ locationNamePath: "Zone / Location a" }, { locationNamePath: "Zone / Location b" }],
  });
  expect(state.fetch).toHaveBeenCalledTimes(2);
  expect(lookupQuery(1).searchParams.get("id")).toBe("in.(ancestor)");
  expect(lookupQuery(1).searchParams.get("select")).toBe("id,name");
});

it("retains shared warehouses when no business units are accessible", async () => {
  const context = await state.context();
  state.context.mockResolvedValue({ ...context, accessibleBusinessUnitIds: [] });
  state.fetch.mockResolvedValue(Response.json([location("shared")]));
  const response = await request();
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ data: [{ id: "shared" }], hasMore: false });
  expect(lookupQuery().searchParams.get("warehouse.business_unit_id")).toBe("is.null");
  expect(lookupQuery().searchParams.has("warehouse.or")).toBe(false);
});

it.each<Record<string, string>>([
  { warehouseId: "invalid" },
  { page: "0" },
  { page: "1.5" },
  { page: "1000001" },
  { limit: "0" },
  { limit: "51" },
  { search: "x".repeat(101) },
  { companyId: "other" },
])("rejects invalid location arguments %o before reading", async (params) => {
  expect((await request(params)).status).toBe(400);
  expect(state.fetch).not.toHaveBeenCalled();
});

it("keeps internal database errors out of the response", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  state.fetch.mockResolvedValue(
    Response.json({ message: "private database details" }, { status: 500 })
  );
  const response = await request();
  expect(response.status).toBe(500);
  expect(await response.json()).toEqual({ error: "Failed to load report location options" });
  expect(log).toHaveBeenCalled();
  log.mockRestore();
});
