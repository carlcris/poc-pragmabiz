import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";
const mocks = vi.hoisted(() => ({
  context: vi.fn(),
  permission: vi.fn(),
  from: vi.fn(),
  result: {
    data: [
      {
        id: "category",
        code: "ZEB",
        name: "Zebra",
        description: null,
        is_active: null,
        updated_at: "2026-11-28T03:15:00Z",
        expiration_duration: 1,
        updater: { first_name: " ", last_name: null, username: "jdelacruz" },
        expiration_unit: "years",
      },
    ],
    error: null as unknown,
    count: 11,
    status: 200,
  },
  countResults: [] as {
    data: null;
    error: unknown;
    count: number | null;
    status: number;
  }[],
  operations: [] as unknown[][],
}));
vi.mock("@/lib/activity-logging/route-activity-logger", () => ({
  withActivityLogging: (handler: unknown) => handler,
}));
vi.mock("@/lib/auth/requestContext", () => ({ requireRequestContext: mocks.context }));
vi.mock("@/lib/auth", () => ({ requireLookupDataAccess: mocks.permission }));
function query() {
  let isCount = false;
  const builder = {
    select: (...args: unknown[]) => {
      mocks.operations.push(["select", ...args]);
      isCount = args[0] === "id";
      return builder;
    },
    eq: (...args: unknown[]) => {
      mocks.operations.push(["eq", ...args]);
      return builder;
    },
    is: (...args: unknown[]) => {
      mocks.operations.push(["is", ...args]);
      return builder;
    },
    order: (...args: unknown[]) => {
      mocks.operations.push(["order", ...args]);
      return builder;
    },
    range: (...args: unknown[]) => {
      mocks.operations.push(["range", ...args]);
      return builder;
    },
    ilike: (...args: unknown[]) => {
      mocks.operations.push(["ilike", ...args]);
      return builder;
    },
    not: (...args: unknown[]) => {
      mocks.operations.push(["not", ...args]);
      return builder;
    },
    returns: () => builder,
    then: (resolve: (result: unknown) => unknown) =>
      Promise.resolve(isCount ? (mocks.countResults.shift() ?? mocks.result) : mocks.result).then(
        resolve
      ),
  };
  return builder;
}
beforeEach(() => {
  vi.clearAllMocks();
  mocks.operations = [];
  mocks.result.error = null;
  mocks.result.count = 11;
  mocks.result.status = 200;
  mocks.countResults = [];
  mocks.from.mockImplementation(query);
  mocks.permission.mockResolvedValue(null);
  mocks.context.mockResolvedValue({
    supabase: { from: mocks.from },
    userId: "user",
    companyId: "company",
    currentBusinessUnitId: "unit",
  });
});
it("returns five initial results with company scope and deterministic pagination", async () => {
  const response = await GET(new NextRequest("http://localhost/api/item-categories"));
  expect(response.status).toBe(200);
  const body = await response.json();
  expect(body.data).toEqual([
    {
      id: "category",
      code: "ZEB",
      name: "Zebra",
      description: null,
      isActive: false,
      updatedAt: "2026-11-28T03:15:00Z",
      updatedByName: "jdelacruz",
      expirationDuration: 1,
      expirationUnit: "years",
    },
  ]);
  expect(body).not.toHaveProperty("expirationCounts");
  expect(mocks.from).toHaveBeenCalledTimes(1);
  expect(body.pagination).toEqual({
    page: 1,
    limit: 5,
    total: 11,
    totalPages: 3,
  });
  expect(mocks.operations).toContainEqual(["range", 0, 4]);
  expect(mocks.operations).toContainEqual([
    "select",
    "id, code, name, description, is_active, updated_at, expiration_duration, expiration_unit, updater:users!item_categories_updated_by_fkey(first_name, last_name, username)",
    { count: "exact" },
  ]);
  expect(mocks.operations).toContainEqual(["eq", "company_id", "company"]);
  expect(mocks.operations).toContainEqual(["order", "id", { ascending: true }]);
  expect(mocks.context).toHaveBeenCalledTimes(1);
  expect(mocks.permission).toHaveBeenCalledWith("item_categories", {
    id: "user",
    companyId: "company",
    businessUnitId: "unit",
  });
});
it("searches on the server and supports later pages", async () => {
  await GET(new NextRequest("http://localhost/api/item-categories?search=Zebra&page=2&limit=5"));
  expect(mocks.operations).toContainEqual(["ilike", "name", "%Zebra%"]);
  expect(mocks.operations).toContainEqual(["range", 5, 9]);
});
it.each([
  ["not_set", ["is", "expiration_unit", null]],
  ["set", ["not", "expiration_unit", "is", null]],
])("filters %s categories on the server", async (expiration, operation) => {
  await GET(new NextRequest(`http://localhost/api/item-categories?expiration=${expiration}`));
  expect(mocks.operations).toContainEqual(operation);
  expect(mocks.from).toHaveBeenCalledTimes(1);
});
it("adds searched expiration counts only when the settings page asks for them", async () => {
  const response = await GET(
    new NextRequest(
      "http://localhost/api/item-categories?search=Zeb&expiration=set&include=expirationCounts"
    )
  );
  const body = await response.json();
  expect(body.expirationCounts).toEqual({ set: 11, notSet: 11 });
  expect(mocks.from).toHaveBeenCalledTimes(3);
  expect(mocks.operations).toContainEqual(["select", "id", { count: "exact", head: true }]);
  expect(mocks.operations.filter(([name]) => name === "ilike")).toHaveLength(3);
  expect(mocks.operations).toContainEqual(["is", "expiration_unit", null]);
});
it.each([
  ["set", 10, 3, 10, 1],
  ["not_set", 3, 10, 10, 1],
  [null, 4, 6, 10, 1],
  [null, 0, 0, 0, 0],
])(
  "returns an empty page with verified counts for an out-of-range %s list",
  async (expiration, set, notSet, total, totalPages) => {
    mocks.result.error = { code: "PGRST103", message: "private range details" };
    mocks.result.status = 416;
    mocks.countResults = [set, notSet].map((count) => ({
      data: null,
      error: null,
      count,
      status: 200,
    }));
    const params = new URLSearchParams({ page: "2", limit: "10", include: "expirationCounts" });
    if (expiration) params.set("expiration", expiration);

    const response = await GET(new NextRequest(`http://localhost/api/item-categories?${params}`));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: [],
      pagination: { page: 2, limit: 10, total, totalPages },
      expirationCounts: { set, notSet },
    });
    expect(mocks.from).toHaveBeenCalledTimes(3);
  }
);
it.each([
  { include: false, count: 10, countError: null, status: 416 },
  { include: true, count: 11, countError: null, status: 416 },
  { include: true, count: null, countError: null, status: 416 },
  { include: true, count: 10, countError: { message: "private count error" }, status: 416 },
  { include: true, count: 10, countError: null, status: 500 },
])(
  "keeps unverifiable range failures generic %j",
  async ({ include, count, countError, status }) => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      mocks.result.error = { code: "PGRST103", message: "private range details" };
      mocks.result.status = status;
      mocks.countResults = [
        { data: null, error: countError, count, status: countError ? 500 : 200 },
        { data: null, error: null, count: 0, status: 200 },
      ];
      const params = new URLSearchParams({ page: "2", limit: "10", expiration: "set" });
      if (include) params.set("include", "expirationCounts");

      const response = await GET(new NextRequest(`http://localhost/api/item-categories?${params}`));

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: "Failed to fetch item categories" });
      expect(mocks.from).toHaveBeenCalledTimes(include ? 3 : 1);
    } finally {
      log.mockRestore();
    }
  }
);
it.each([
  "limit=51",
  "limit=0",
  "page=-1",
  "page=1.5",
  "page=abc",
  `search=${"a".repeat(101)}`,
  "expiration=never",
  "include=items",
])("rejects invalid bounds %s", async (params) => {
  expect(
    (await GET(new NextRequest(`http://localhost/api/item-categories?${params}`))).status
  ).toBe(400);
  expect(mocks.from).not.toHaveBeenCalled();
});
it("does not query categories when lookup access is denied", async () => {
  mocks.permission.mockResolvedValue(new Response(null, { status: 403 }));
  expect((await GET(new NextRequest("http://localhost/api/item-categories"))).status).toBe(403);
  expect(mocks.from).not.toHaveBeenCalled();
});
it("does not expose database errors", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  mocks.result.error = { message: "private database details" };
  const response = await GET(new NextRequest("http://localhost/api/item-categories"));
  expect(response.status).toBe(500);
  expect(await response.text()).not.toContain("private");
  log.mockRestore();
});
