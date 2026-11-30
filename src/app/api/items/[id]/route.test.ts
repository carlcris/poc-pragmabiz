import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";
import { GET, PUT } from "./route";

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
}));

vi.mock("@/lib/activity-logging/route-activity-logger", () => ({
  withActivityLogging: <T>(handler: T) => handler,
  setActivityContext: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ requirePermission: async () => null }));
vi.mock("@/lib/supabase/server-with-bu", () => ({
  createServerClientWithBU: async () => ({
    currentBusinessUnitId: "business-unit",
    supabase: {
      auth: { getUser: async () => ({ data: { user: { id: "user" } } }) },
      from: mocks.from,
    },
  }),
}));
vi.mock("@/services/permissions/permissionResolver", () => ({
  getUserCapabilities: async () => ({}),
  hasCapability: () => false,
}));

const itemId = "10000000-0000-4000-8000-000000000001";
const companyId = "company";
const box = {
  id: "box",
  item_id: itemId,
  uom_id: "box-uom",
  option_label: "BOX(144)",
  qty_per_unit: 144,
  is_base: false,
  is_default: false,
  is_active: true,
  sort_order: 0,
  barcode: "123",
  units_of_measure: { code: "BOX", id: "box-uom", name: "Box", symbol: null },
};

const tableQuery = (data: unknown, error: unknown = null) => {
  const query = Object.assign(Promise.resolve({ data, error }), {
    select: vi.fn(),
    returns: vi.fn(),
    eq: vi.fn(),
    is: vi.fn(),
    lte: vi.fn(),
    or: vi.fn(),
    order: vi.fn(),
    maybeSingle: vi.fn(),
    single: vi.fn(),
    update: vi.fn(),
  });
  for (const method of [
    "select",
    "returns",
    "eq",
    "is",
    "lte",
    "or",
    "order",
    "maybeSingle",
    "single",
    "update",
  ] as const) {
    query[method].mockReturnValue(query);
  }
  return query;
};

const mockDetailQueries = (
  unitOptions: ReturnType<typeof tableQuery>,
  category: {
    id: string;
    company_id: string;
    name: string;
    deleted_at: string | null;
    expiration_duration: number | null;
    expiration_unit: string | null;
  } | null = null
) => {
  const tables = {
    items: tableQuery({
      id: itemId,
      company_id: companyId,
      item_name: "Test item",
      item_code: "TEST",
      unit_of_measure: { code: "PCS" },
      purchase_price: 25,
      sales_price: 50,
      item_category: category,
    }),
    item_unit_options: unitOptions,
    settings: tableQuery(null),
    item_prices: tableQuery([]),
    item_warehouse: tableQuery([
      { current_stock: 1000, reserved_stock: 200, available_stock: 800 },
    ]),
  };
  mocks.from.mockImplementation((table: keyof typeof tables) => tables[table]);
  return tables.items;
};

const request = () =>
  GET(new NextRequest(`http://localhost/api/items/${itemId}`), {
    params: Promise.resolve({ id: itemId }),
  });

beforeEach(() => vi.clearAllMocks());

it.each([true, false])("returns the inventory unit only when nominated (%s)", async (nominated) => {
  const unitOptions = tableQuery([{ ...box, is_inventory_preview: nominated }]);
  mockDetailQueries(unitOptions);

  const response = await request();

  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({
    data: {
      inventoryPreviewUnit: nominated ? { displayLabel: "BOX(144)", qtyPerUnit: 144 } : null,
      onHand: 1000,
      allocated: 200,
      available: 800,
      purchasePrice: null,
      listPrice: null,
      unitOptions: [{ id: "box", displayLabel: "BOX(144)", qtyPerUnit: 144 }],
    },
  });
  expect(mocks.from.mock.calls.filter(([table]) => table === "item_unit_options")).toHaveLength(1);
  expect(unitOptions.select).toHaveBeenCalledWith(expect.stringContaining("is_inventory_preview"));
  expect(unitOptions.eq).toHaveBeenCalledWith("company_id", companyId);
  expect(unitOptions.eq).toHaveBeenCalledWith("item_id", itemId);
  expect(unitOptions.is).toHaveBeenCalledWith("deleted_at", null);
});

it("preserves the nomination in the item update response", async () => {
  const items = mockDetailQueries(tableQuery([{ ...box, is_inventory_preview: true }]));
  const response = await PUT(
    new NextRequest(`http://localhost/api/items/${itemId}`, {
      method: "PUT",
      body: JSON.stringify({ name: "Renamed item" }),
    }),
    { params: Promise.resolve({ id: itemId }) }
  );

  expect(response.status).toBe(200);
  expect(items.update).toHaveBeenCalledExactlyOnceWith({
    item_name: "Renamed item",
    updated_by: "user",
  });
  expect(await response.json()).toMatchObject({
    data: { inventoryPreviewUnit: { displayLabel: "BOX(144)", qtyPerUnit: 144 } },
  });
});

it.each([
  { expiration_duration: 1, expiration_unit: "years" },
  { expiration_duration: null, expiration_unit: null },
])("includes category expiration metadata without exposing pricing %j", async (settings) => {
  const items = mockDetailQueries(tableQuery([]), {
    id: "category",
    company_id: companyId,
    name: "Molding",
    deleted_at: null,
    ...settings,
  });
  const response = await request();
  expect(response.status).toBe(200);
  expect((await response.json()).data).toMatchObject({
    category: "Molding",
    categoryExpiration: {
      categoryId: "category",
      expirationDuration: settings.expiration_duration,
      expirationUnit: settings.expiration_unit,
    },
    purchasePrice: null,
    listPrice: null,
  });
  const projection = items.select.mock.calls[0]?.[0];
  expect(projection).toContain("expiration_duration, expiration_unit");
  expect(projection).not.toContain("*");
});

it.each([
  { company_id: "other-company", deleted_at: null },
  { company_id: companyId, deleted_at: "2026-11-27T00:00:00Z" },
])("does not provide defaults from deleted or unrelated categories %j", async (categoryScope) => {
  mockDetailQueries(tableQuery([]), {
    id: "category",
    name: "Molding",
    expiration_duration: 1,
    expiration_unit: "years",
    ...categoryScope,
  });
  expect((await (await request()).json()).data.categoryExpiration).toBeNull();
});

it("logs a failed unit option read without returning database details", async () => {
  const error = { code: "42703", message: "database implementation details" };
  mockDetailQueries(tableQuery(null, error));
  const logError = vi.spyOn(console, "error").mockImplementation(() => {});

  try {
    const response = await request();

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Internal server error" });
    expect(logError).toHaveBeenCalledWith("Failed to load item unit options", {
      companyId,
      itemId,
      error,
    });
  } finally {
    logError.mockRestore();
  }
});
