import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";
import { GET } from "./route";

const mocks = vi.hoisted(() => ({ context: vi.fn(), permission: vi.fn(), from: vi.fn() }));
vi.mock("@/lib/activity-logging/route-activity-logger", () => ({
  withActivityLogging: <T>(handler: T) => handler,
}));
vi.mock("@/lib/auth/requestContext", () => ({ requireRequestContext: mocks.context }));
vi.mock("@/lib/auth/checkPermission", () => ({ checkPermissionForUser: mocks.permission }));
const warehouseId = "10000000-0000-4000-8000-000000000001";
const otherWarehouseId = "10000000-0000-4000-8000-000000000002";
const itemId = "10000000-0000-4000-8000-000000000003";
const query = (data: unknown, error: unknown = null, count = 0) => {
  const result = Object.assign(Promise.resolve({ data, error, count }), {
    select: vi.fn(),
    eq: vi.fn(),
    is: vi.fn(),
    gt: vi.fn(),
    or: vi.fn(),
    order: vi.fn(),
    range: vi.fn(),
    returns: vi.fn(),
    maybeSingle: vi.fn(),
  });
  for (const name of [
    "select",
    "eq",
    "is",
    "gt",
    "or",
    "order",
    "range",
    "returns",
    "maybeSingle",
  ] as const)
    result[name].mockReturnValue(result);
  return result;
};
const actor = () => ({
  van_warehouse_id: warehouseId,
  van_warehouse: {
    id: warehouseId,
    company_id: "company",
    business_unit_id: "unit",
    is_van: true,
    is_active: true,
    deleted_at: null,
  },
});
const item = {
  item_id: itemId,
  available_stock: "7",
  items: {
    id: itemId,
    item_code: "ACTIVE",
    item_name: "Active item",
    sales_price: "12.50",
    uom_id: "uom",
    uom: { id: "uom", name: "Piece" },
    category: null,
  },
};
const request = (suffix = "") =>
  GET(new NextRequest(`http://localhost/api/van-sales/items?warehouseId=${warehouseId}${suffix}`));
beforeEach(() => {
  vi.clearAllMocks();
  mocks.permission.mockResolvedValue(true);
  mocks.context.mockResolvedValue({
    supabase: { from: mocks.from },
    userId: "user",
    companyId: "company",
    currentBusinessUnitId: "unit",
  });
});

it("filters active positive stock before paging/counting and returns only the required fields", async () => {
  const actorQuery = query(actor());
  const itemsQuery = query([item], null, 7);
  mocks.from.mockImplementation((table) => (table === "users" ? actorQuery : itemsQuery));
  const response = await request("&page=2&limit=5&search=active");
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    data: [
      {
        itemId,
        itemCode: "ACTIVE",
        itemName: "Active item",
        unitPrice: 12.5,
        availableStock: 7,
        uomId: "uom",
        uomName: "Piece",
      },
    ],
    pagination: { page: 2, limit: 5, total: 7, totalPages: 2 },
  });
  expect(mocks.permission).toHaveBeenCalledWith(expect.any(Object), "van_sales", "create");
  expect(mocks.from.mock.calls).toEqual([["users"], ["item_warehouse"]]);
  expect(itemsQuery.select).toHaveBeenCalledWith(expect.not.stringContaining("*"), {
    count: "exact",
  });
  expect(itemsQuery.select.mock.calls[0][0]).not.toContain("purchase_price");
  for (const filter of [
    ["company_id", "company"],
    ["warehouse_id", warehouseId],
    ["is_active", true],
    ["items.company_id", "company"],
    ["items.is_active", true],
    ["items.uom.is_active", true],
  ])
    expect(itemsQuery.eq).toHaveBeenCalledWith(...filter);
  expect(itemsQuery.is).toHaveBeenCalledWith("deleted_at", null);
  expect(itemsQuery.is).toHaveBeenCalledWith("items.deleted_at", null);
  expect(itemsQuery.gt).toHaveBeenCalledWith("available_stock", 0);
  expect(itemsQuery.or).toHaveBeenCalledWith(expect.stringContaining("item_name.ilike"), {
    referencedTable: "items",
  });
  expect(itemsQuery.order).toHaveBeenNthCalledWith(1, "items(item_name)", { ascending: true });
  expect(itemsQuery.order).toHaveBeenNthCalledWith(2, "item_id", { ascending: true });
  expect(itemsQuery.range).toHaveBeenCalledWith(5, 9);
  expect(
    Math.max(...itemsQuery.eq.mock.invocationCallOrder, ...itemsQuery.gt.mock.invocationCallOrder)
  ).toBeLessThan(itemsQuery.range.mock.invocationCallOrder[0]);
});

it.each([
  "&limit=0",
  "&limit=51",
  "&limit=abc",
  "&page=0",
  "&page=10001",
  "&page=-1",
  "&search=" + "x".repeat(201),
])("rejects invalid bounds before querying: %s", async (suffix) => {
  const response = await request(suffix);
  expect(response.status).toBe(400);
  expect(mocks.from).not.toHaveBeenCalled();
});

it("rejects malformed warehouse IDs and an unassigned or other-BU warehouse", async () => {
  let response = await GET(
    new NextRequest("http://localhost/api/van-sales/items?warehouseId=invalid")
  );
  expect(response.status).toBe(400);
  expect(mocks.from).not.toHaveBeenCalled();
  const actorQuery = query({ ...actor(), van_warehouse_id: otherWarehouseId });
  mocks.from.mockReturnValue(actorQuery);
  response = await request();
  expect(response.status).toBe(403);
  expect(mocks.from).toHaveBeenCalledExactlyOnceWith("users");
});

it("requires van entry permission before accessing assigned stock", async () => {
  mocks.permission.mockResolvedValue(false);
  const response = await request();
  expect(response.status).toBe(403);
  expect(mocks.from).not.toHaveBeenCalled();
});

it("keeps database failure details private", async () => {
  const actorQuery = query(actor());
  mocks.from.mockImplementation((table) =>
    table === "users" ? actorQuery : query(null, { message: "Private SQL failure" })
  );
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    const response = await request();
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain("Private SQL failure");
    expect(log).toHaveBeenCalled();
  } finally {
    log.mockRestore();
  }
});

it("allows zero-stock adjustment choices while excluding inactive items before paging", async () => {
  const actorQuery = query(actor());
  const itemsQuery = query(
    [
      {
        ...item,
        current_stock: 0,
        available_stock: 0,
        items: { ...item.items, purchase_price: 5 },
      },
    ],
    null,
    1
  );
  mocks.from.mockImplementation((table) => (table === "users" ? actorQuery : itemsQuery));
  const response = await request("&purpose=adjustment");
  expect(response.status).toBe(200);
  expect(mocks.permission).toHaveBeenCalledWith(expect.any(Object), "stock_adjustments", "create");
  expect(itemsQuery.gt).not.toHaveBeenCalled();
  expect(itemsQuery.eq).toHaveBeenCalledWith("items.is_active", true);
  expect(itemsQuery.is).toHaveBeenCalledWith("items.deleted_at", null);
  expect(itemsQuery.select).toHaveBeenCalledWith(expect.stringContaining("purchase_price"), {
    count: "exact",
  });
  expect((await response.json()).data[0]).toMatchObject({
    itemId,
    currentStock: 0,
    availableStock: 0,
    unitCost: 5,
  });
});

it.each([
  { company_id: "other-company" },
  { business_unit_id: "other-unit" },
  { is_active: false },
  { deleted_at: "2026-12-08T00:00:00Z" },
])("denies an unavailable or out-of-scope assigned van: %j", async (changes) => {
  mocks.from.mockReturnValue(
    query({ ...actor(), van_warehouse: { ...actor().van_warehouse, ...changes } })
  );
  const response = await request();
  expect(response.status).toBe(403);
  expect(mocks.from).toHaveBeenCalledExactlyOnceWith("users");
});

it("rejects unsupported lookup purposes", async () => {
  const response = await request("&purpose=history");
  expect(response.status).toBe(400);
  expect(mocks.from).not.toHaveBeenCalled();
});

it("accepts an active warehouse explicitly assigned to the actor regardless of warehouse type", async () => {
  const actorQuery = query({
    ...actor(),
    van_warehouse: { ...actor().van_warehouse, is_van: false },
  });
  mocks.from.mockImplementation((table) =>
    table === "users" ? actorQuery : query([item], null, 1)
  );
  const response = await request();
  expect(response.status).toBe(200);
  expect((await response.json()).data[0].itemId).toBe(itemId);
  expect(actorQuery.select).toHaveBeenCalledWith(expect.not.stringContaining("is_van"));
});
