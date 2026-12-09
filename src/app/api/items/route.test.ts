import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";
const mocks = vi.hoisted(() => ({
  context: vi.fn(),
  rpc: vi.fn(),
  from: vi.fn(),
  capabilities: vi.fn(),
  permission: vi.fn(),
  allowed: false,
}));
vi.mock("@/lib/activity-logging/route-activity-logger", () => ({
  withActivityLogging: (handler: unknown) => handler,
}));
vi.mock("@/lib/auth", () => ({ requirePermission: mocks.permission }));
vi.mock("@/lib/auth/requestContext", () => ({ requireRequestContext: mocks.context }));
vi.mock("@/services/permissions/permissionResolver", () => ({
  getUserCapabilities: mocks.capabilities,
  hasCapability: () => mocks.allowed,
}));
const row = {
  id: "item",
  item_code: "ITEM",
  supplier_code: null,
  item_name: "Item",
  item_name_cn: null,
  category_name: "Category",
  uom_code: "PCS",
  on_hand: 8,
  allocated: 2,
  available: 6,
  putaway_qty: 1,
  in_transit_company_qty: 125.5,
  reorder_point: 3,
  status: "normal",
  total_count: 81,
  purchase_price: 99,
  custom_fields: { large: "unused" },
};
const inventoryUnitOption = {
  id: "preview-option",
  item_id: "item",
  uom_id: "box",
  option_label: null as string | null,
  qty_per_unit: "50",
  barcode: "0000000001",
  is_base: false,
  is_default: false,
  is_active: true,
  is_inventory_preview: true,
  sort_order: 1,
  units_of_measure: { id: "box", code: "BOX", name: "Box", symbol: null },
};
beforeEach(() => {
  vi.clearAllMocks();
  mocks.allowed = false;
  mocks.permission.mockResolvedValue(null);
  mocks.context.mockResolvedValue({
    supabase: { rpc: mocks.rpc, from: mocks.from },
    companyId: "company",
    currentBusinessUnitId: "unit",
    userId: "user",
  });
  mocks.capabilities.mockResolvedValue({});
  mocks.rpc.mockResolvedValue({ data: [row], error: null });
  mocks.from.mockImplementation(() => {
    throw new Error("Unexpected enrichment read");
  });
});

const mockInventoryPreviewRead = (
  data: Array<{
    item_id: string;
    option_label: string | null;
    qty_per_unit: number;
    units_of_measure: { code: string };
  }>
) => {
  const query = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    in: vi.fn().mockReturnThis(),
    is: vi.fn().mockResolvedValue({ data, error: null }),
  };
  mocks.from.mockReturnValue(query);
  return query;
};

it("returns nominated options alongside stock and only enriches the current page", async () => {
  mocks.rpc.mockResolvedValue({
    data: [
      row,
      { ...row, id: "second-item", item_code: "SECOND", uom_code: null, in_transit_company_qty: 0 },
    ],
    error: null,
  });
  const query = mockInventoryPreviewRead([
    { item_id: "item", option_label: null, qty_per_unit: 50, units_of_measure: { code: "BOX" } },
  ]);
  const response = await GET(
    new NextRequest("http://localhost/api/items?view=inventory&page=2&limit=10")
  );
  expect(response.status).toBe(200);
  const body = await response.json();
  expect(body.data[0]).toMatchObject({
    id: "item",
    baseUnitCode: "PCS",
    onHand: 8,
    allocated: 2,
    available: 6,
    putawayQty: 1,
    inTransitCompanyQty: 125.5,
    inventoryPreviewUnit: { displayLabel: "BOX (50 PCS)", qtyPerUnit: 50 },
  });
  expect(body.data[1].inventoryPreviewUnit).toBeNull();
  expect(body.data[1].inTransitCompanyQty).toBe(0);
  expect(body.data[1].baseUnitCode).toBe("");
  expect(body.data[0]).not.toHaveProperty("baseUomCode");
  expect(body.data[0]).not.toHaveProperty("purchasePrice");
  expect(body.data[0]).not.toHaveProperty("customFields");
  expect(body.pagination).toEqual({ page: 2, limit: 10, total: 81, totalPages: 9 });
  expect(mocks.rpc).toHaveBeenCalledWith(
    "get_items_enhanced_page",
    expect.objectContaining({
      p_business_unit_id: "unit",
      p_company_id: "company",
      p_page: 2,
      p_limit: 10,
      p_include_transit: true,
    })
  );
  expect(mocks.rpc).toHaveBeenCalledTimes(1);
  expect(mocks.permission).toHaveBeenCalledExactlyOnceWith("items", "view");
  expect(mocks.from).toHaveBeenCalledExactlyOnceWith("item_unit_options");
  expect(query.in).toHaveBeenCalledExactlyOnceWith("item_id", ["item", "second-item"]);
  expect(query.eq).toHaveBeenCalledWith("company_id", "company");
  expect(query.eq).toHaveBeenCalledWith("is_inventory_preview", true);
  expect(query.eq).toHaveBeenCalledWith("is_active", true);
  expect(query.eq).toHaveBeenCalledWith("is_base", false);
  expect(query.is).toHaveBeenCalledWith("deleted_at", null);
  expect(mocks.capabilities).not.toHaveBeenCalled();
});

it("enriches only the returned item after first-page search ranking", async () => {
  mocks.rpc.mockResolvedValue({
    data: [{ ...row, id: "match", item_code: "MATCH-OTHER" }, row],
    error: null,
  });
  const query = mockInventoryPreviewRead([
    {
      item_id: "item",
      option_label: "Small carton",
      qty_per_unit: 2.5,
      units_of_measure: { code: "CTN" },
    },
  ]);
  const response = await GET(
    new NextRequest("http://localhost/api/items?view=inventory&search=ITEM&limit=1")
  );
  expect(response.status).toBe(200);
  const body = await response.json();
  expect(body.data).toMatchObject([
    { id: "item", inventoryPreviewUnit: { displayLabel: "Small carton", qtyPerUnit: 2.5 } },
  ]);
  expect(query.in).toHaveBeenCalledExactlyOnceWith("item_id", ["item"]);
  expect(mocks.rpc).toHaveBeenCalledExactlyOnceWith(
    "get_items_enhanced_page",
    expect.objectContaining({ p_limit: 100, p_include_transit: true })
  );
});

it("skips the unit option read when the inventory page is empty", async () => {
  mocks.rpc.mockResolvedValue({ data: [], error: null });
  const response = await GET(new NextRequest("http://localhost/api/items?view=inventory"));
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ data: [] });
  expect(mocks.from).not.toHaveBeenCalled();
});
it.each([false, true])(
  "stats skips settings and redacts total value when allowed=%s",
  async (allowed) => {
    mocks.allowed = allowed;
    mocks.rpc.mockResolvedValue({
      data: [
        { total_available_value: 123, low_stock_count: 2, out_of_stock_count: 1, total_count: 81 },
      ],
      error: null,
    });
    const response = await GET(
      new NextRequest("http://localhost/api/items?statsOnly=true&includeStats=true")
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.statistics.totalAvailableValue).toBe(allowed ? 123 : null);
    expect(body.capabilities.canViewTotalAvailableValue).toBe(allowed);
    expect(mocks.from).not.toHaveBeenCalled();
    expect(mocks.permission).not.toHaveBeenCalled();
    expect(mocks.rpc).toHaveBeenCalledExactlyOnceWith(
      "get_items_enhanced_stats",
      expect.not.objectContaining({ p_include_transit: expect.anything() })
    );
  }
);
it.each(["includeStock=false", "includeStats=true", "statsOnly=true", "exportMode=csv"])(
  "rejects mixed inventory contract %s",
  async (param) => {
    expect(
      (await GET(new NextRequest(`http://localhost/api/items?view=inventory&${param}`))).status
    ).toBe(400);
    expect(mocks.rpc).not.toHaveBeenCalled();
  }
);
it("preserves authentication failure", async () => {
  mocks.context.mockResolvedValue(new Response(null, { status: 401 }));
  expect((await GET(new NextRequest("http://localhost/api/items?view=inventory"))).status).toBe(
    401
  );
  expect(mocks.rpc).not.toHaveBeenCalled();
});

it.each([
  "exportMode=csv&includeStock=false",
  "exportMode=xlsx&includeStock=false",
  "exportMode=pdf&includeStock=false",
  "exportMode=csv&statsOnly=true",
  "exportMode=xlsx&statsOnly=true",
  "exportMode=pdf&statsOnly=true",
  "exportMode=xml",
  "exportMode=",
])("rejects invalid stock export contracts: %s", async (params) => {
  const response = await GET(new NextRequest(`http://localhost/api/items?${params}`));
  expect(response.status).toBe(400);
  expect(mocks.permission).not.toHaveBeenCalled();
  expect(mocks.rpc).not.toHaveBeenCalled();
  expect(mocks.from).not.toHaveBeenCalled();
});

it.each([
  { suffix: "", count: 1, optionLabel: null },
  { suffix: "&exportMode=csv", count: 501, optionLabel: null },
  { suffix: "&exportMode=xlsx", count: 1001, optionLabel: "BOX(50)" },
  { suffix: "&exportMode=pdf", count: 5000, optionLabel: "Small carton" },
])(
  "keeps full pricing and transit expansion for $suffix ($count rows)",
  async ({ suffix, count, optionLabel }) => {
    const rows = Array.from({ length: count }, (_, index) => ({
      ...row,
      id: index === 0 ? "item" : `item-${index}`,
      sales_price: 10,
      total_count: count,
    }));
    mocks.rpc.mockResolvedValue({
      data: suffix ? { rows, total_count: count } : rows,
      error: null,
    });
    const unitOptionSelect = vi.fn();
    const unitOptionIn = vi.fn();
    const unitOptionFilters = vi.fn();
    mocks.from.mockImplementation((table: string) => {
      let setting = "";
      let itemIds: string[] = [];
      const builder = {
        select: (projection: string) => {
          if (table === "item_unit_options") unitOptionSelect(projection);
          return builder;
        },
        eq: (column: string, value: string) => {
          if (column === "setting_key") setting = value;
          return builder;
        },
        in: (column: string, values: string[]) => {
          if (table === "item_unit_options") unitOptionIn(column, values);
          itemIds = values;
          return builder;
        },
        is: (column: string, value: null) => {
          if (table === "item_unit_options") unitOptionFilters(column, value);
          return builder;
        },
        lte: () => builder,
        or: () => builder,
        order: () => builder,
        maybeSingle: async () => ({
          data: { value: setting === "timezone" ? "Asia/Manila" : "standard" },
          error: null,
        }),
        then: (resolve: (result: unknown) => unknown) =>
          Promise.resolve({
            data:
              table === "item_prices"
                ? [
                    {
                      id: "price",
                      item_id: "item",
                      price_tier: "standard",
                      price_tier_name: "Standard",
                      price: 25,
                      currency_code: "PHP",
                      effective_from: "2026-01-01",
                      effective_to: null,
                      is_active: true,
                    },
                  ]
                : table === "item_unit_options" && itemIds.includes("item")
                  ? [{ ...inventoryUnitOption, option_label: optionLabel }]
                  : [],
            error: null,
          }).then(resolve),
      };
      return builder;
    });
    const response = await GET(
      new NextRequest(`http://localhost/api/items?includeStock=true${suffix}`)
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data[0]).toMatchObject({
      purchasePrice: 99,
      listPrice: 25,
      customFields: { large: "unused" },
      inTransitCompanyQty: suffix ? 125.5 : null,
      inventoryPreviewUnit: { displayLabel: optionLabel ?? "BOX (50 PCS)", qtyPerUnit: 50 },
    });
    if (count > 1) expect(body.data[1].inventoryPreviewUnit).toBeNull();
    expect(body.data).toHaveLength(count);
    expect(body.data[0].priceTiers).toHaveLength(1);
    expect(mocks.from).toHaveBeenCalledWith("item_unit_options");
    const expectedChunks = Math.ceil(count / 100);
    expect(unitOptionSelect).toHaveBeenCalledTimes(expectedChunks);
    expect(unitOptionSelect).toHaveBeenCalledWith(expect.stringContaining("is_inventory_preview"));
    expect(unitOptionIn).toHaveBeenCalledTimes(expectedChunks);
    expect(unitOptionIn.mock.calls.every(([, itemIds]) => itemIds.length <= 100)).toBe(true);
    expect(unitOptionFilters).toHaveBeenCalledWith("deleted_at", null);
    expect(mocks.from.mock.calls.filter(([table]) => table === "item_unit_options")).toHaveLength(
      expectedChunks
    );
    if (suffix) {
      expect(mocks.rpc).toHaveBeenCalledExactlyOnceWith("get_items_enhanced_export", {
        p_company_id: "company",
        p_is_active: null,
        p_business_unit_id: "unit",
        p_search: null,
        p_category_id: null,
        p_warehouse_id: null,
        p_item_type: null,
        p_status: null,
      });
    } else {
      expect(mocks.rpc).toHaveBeenCalledExactlyOnceWith(
        "get_items_enhanced_page",
        expect.objectContaining({ p_include_transit: false, p_limit: 10 })
      );
    }
    expect(mocks.permission).toHaveBeenCalledTimes(suffix ? 1 : 0);
  }
);

it.each(["view=inventory", "exportMode=csv", "exportMode=xlsx", "exportMode=pdf"])(
  "rejects transit-bearing requests without items.view: %s",
  async (params) => {
    mocks.permission.mockResolvedValue(new Response(null, { status: 403 }));
    const response = await GET(new NextRequest(`http://localhost/api/items?${params}`));
    expect(response.status).toBe(403);
    expect(mocks.permission).toHaveBeenCalledExactlyOnceWith("items", "view");
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(mocks.from).not.toHaveBeenCalled();
    expect(mocks.capabilities).not.toHaveBeenCalled();
  }
);

it.each([
  { name: "unnominated", is_inventory_preview: false, is_active: true, is_base: false },
  { name: "inactive", is_inventory_preview: true, is_active: false, is_base: false },
  { name: "base", is_inventory_preview: true, is_active: true, is_base: true },
])("omits an $name unit from export preview metadata", async (flags) => {
  mocks.rpc.mockResolvedValue({ data: { rows: [row], total_count: 1 }, error: null });
  mocks.from.mockImplementation((table: string) => {
    let setting = "";
    const builder = {
      select: () => builder,
      eq: (column: string, value: string) => {
        if (column === "setting_key") setting = value;
        return builder;
      },
      in: () => builder,
      is: () => builder,
      lte: () => builder,
      or: () => builder,
      order: () => builder,
      maybeSingle: async () => ({
        data: { value: setting === "timezone" ? "Asia/Manila" : "standard" },
        error: null,
      }),
      then: (resolve: (result: unknown) => unknown) =>
        Promise.resolve({
          data: table === "item_unit_options" ? [{ ...inventoryUnitOption, ...flags }] : [],
          error: null,
        }).then(resolve),
    };
    return builder;
  });

  const response = await GET(new NextRequest("http://localhost/api/items?exportMode=csv"));
  expect(response.status).toBe(200);
  expect((await response.json()).data[0].inventoryPreviewUnit).toBeNull();
});

it("refuses exports exceeding 5000 rows before further enrichment", async () => {
  mocks.rpc.mockResolvedValue({ data: { rows: [], total_count: 5001 }, error: null });
  const response = await GET(new NextRequest("http://localhost/api/items?exportMode=csv"));
  expect(response.status).toBe(413);
  expect(mocks.from).not.toHaveBeenCalled();
});

it("returns an empty export with zero count", async () => {
  mocks.rpc.mockResolvedValue({ data: { rows: [], total_count: 0 }, error: null });
  // Empty exports must not need pricing or unit-option enrichment.
  const response = await GET(new NextRequest("http://localhost/api/items?exportMode=csv"));
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({
    data: [],
    pagination: { page: 1, limit: 5000, total: 0, totalPages: 0 },
  });
});

it.each([
  null,
  [],
  { rows: [], total_count: "0" },
  { rows: [], total_count: -1 },
  { rows: [], total_count: 1.5 },
  { rows: [], total_count: 1001 },
  { rows: [null], total_count: 1 },
  { rows: [{ id: "item" }], total_count: 5001 },
])("fails safely for malformed or incomplete export envelopes: %j", async (data) => {
  mocks.rpc.mockResolvedValue({ data, error: null });
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    const response = await GET(new NextRequest("http://localhost/api/items?exportMode=csv"));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Failed to fetch items" });
    expect(mocks.from).not.toHaveBeenCalled();
  } finally {
    log.mockRestore();
  }
});

it.each([null, undefined, "invalid"])(
  "fails safely instead of inventing a transit zero for an invalid RPC field: %s",
  async (quantity) => {
    mocks.rpc.mockResolvedValue({
      data: [{ ...row, in_transit_company_qty: quantity }],
      error: null,
    });
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const response = await GET(new NextRequest("http://localhost/api/items?view=inventory"));
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: "Failed to fetch items" });
      expect(log).toHaveBeenCalled();
      expect(mocks.from).not.toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  }
);

it.each([true, false, undefined])(
  "forwards isActive=%s before inventory paging and counting",
  async (isActive) => {
    mockInventoryPreviewRead([]);
    const flag = isActive === undefined ? "" : `&isActive=${isActive}`;
    const response = await GET(
      new NextRequest(`http://localhost/api/items?view=inventory&page=2&limit=5${flag}`)
    );
    expect(response.status).toBe(200);
    expect(mocks.rpc).toHaveBeenCalledExactlyOnceWith(
      "get_items_enhanced_page",
      expect.objectContaining({ p_is_active: isActive ?? null, p_page: 2, p_limit: 5 })
    );
    expect((await response.json()).pagination).toEqual({
      page: 2,
      limit: 5,
      total: 81,
      totalPages: 17,
    });
  }
);

it("forwards the same active filter to statistics without filtering history by default", async () => {
  const response = await GET(
    new NextRequest("http://localhost/api/items?statsOnly=true&isActive=true")
  );
  expect(response.status).toBe(200);
  expect(mocks.rpc).toHaveBeenCalledExactlyOnceWith(
    "get_items_enhanced_stats",
    expect.objectContaining({ p_is_active: true })
  );
});
