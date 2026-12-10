import { beforeEach, expect, it, vi } from "vitest";
import { GRANULAR_CAPABILITIES } from "@/constants/granular-permissions";
import type { MobileWarehouseDashboardData } from "@/types/mobile-warehouse-dashboard";
import { GET } from "./route";

type QueryResult = { data: unknown; error: { message: string } | null; count?: number };
type QueryCall = { table: string; method: string; args: unknown[] };
type Query = {
  select: (...args: unknown[]) => Query;
  eq: (...args: unknown[]) => Query;
  in: (...args: unknown[]) => Query;
  is: (...args: unknown[]) => Query;
  not: (...args: unknown[]) => Query;
  order: (...args: unknown[]) => Query;
  limit: (...args: unknown[]) => Query;
  maybeSingle: () => Promise<QueryResult>;
  then: (resolve: (value: QueryResult) => unknown) => Promise<unknown>;
};

const state = vi.hoisted(() => ({
  currentBusinessUnitId: "selected-unit" as string | null,
  user: { id: "actor" } as { id: string } | null,
  access: [{ business_unit_id: "selected-unit" }, { business_unit_id: "other-unit" }],
  assigned: null as Record<string, unknown> | null,
  canPick: true,
  canReceive: true,
  errorTable: null as string | null,
  calls: [] as QueryCall[],
  capabilities: vi.fn(),
}));

vi.mock("@/lib/activity-logging/route-activity-logger", () => ({
  withActivityLogging: <T>(handler: T) => handler,
}));
vi.mock("@/services/permissions/permissionResolver", () => ({
  getUserCapabilities: state.capabilities,
  hasCapability: (capabilities: Set<string>, key: string) => capabilities.has(key),
}));
vi.mock("@/lib/supabase/server-with-bu", () => ({
  createServerClientWithBU: async () => ({
    currentBusinessUnitId: state.currentBusinessUnitId,
    supabase: {
      auth: { getUser: async () => ({ data: { user: state.user }, error: null }) },
      from: (table: string) => {
        state.calls.push({ table, method: "from", args: [] });
        const result = (assigned = false): QueryResult => ({
          data:
            table === "user_business_unit_access" ? state.access : assigned ? state.assigned : null,
          count: table === "stock_requests" ? 1 : 2,
          error: state.errorTable === table ? { message: "private database details" } : null,
        });
        const chain = (method: string, args: unknown[]) => {
          state.calls.push({ table, method, args });
          return query;
        };
        const query: Query = {
          select: (...args) => chain("select", args),
          eq: (...args) => chain("eq", args),
          in: (...args) => chain("in", args),
          is: (...args) => chain("is", args),
          not: (...args) => chain("not", args),
          order: (...args) => chain("order", args),
          limit: (...args) => chain("limit", args),
          maybeSingle: async () => result(true),
          then: (resolve) => Promise.resolve(result()).then(resolve),
        };
        return query;
      },
    },
  }),
}));

const assignment = (deliveryNotes: unknown = null) => ({
  id: "combined-list",
  pick_list_no: "PL-001",
  status: "in_progress",
  delivery_notes: deliveryNotes,
  pick_list_items: [{ picked_qty: 0 }, { picked_qty: "1" }, { picked_qty: 2 }],
});

beforeEach(() => {
  vi.clearAllMocks();
  state.calls = [];
  state.currentBusinessUnitId = "selected-unit";
  state.user = { id: "actor" };
  state.access = [{ business_unit_id: "selected-unit" }, { business_unit_id: "other-unit" }];
  state.assigned = null;
  state.errorTable = null;
  state.canPick = true;
  state.canReceive = true;
  state.capabilities.mockImplementation(
    async () =>
      new Set([
        ...(state.canPick ? [GRANULAR_CAPABILITIES.DASHBOARD_PICK_LIST_CARD] : []),
        ...(state.canReceive ? [GRANULAR_CAPABILITIES.DASHBOARD_INCOMING_SHIPMENTS_CARD] : []),
      ])
  );
});

it("summarizes every unique active source warehouse on a combined assigned list", async () => {
  const north = { id: "north", warehouse_name: "North Warehouse" };
  const west = { id: "west", warehouse_name: "West Warehouse" };
  state.assigned = assignment({
    dn_no: "DN-001",
    fulfilling_warehouse_id: null,
    delivery_note_items: [
      { is_voided: false, fulfilling_warehouse: [west] },
      { is_voided: false, fulfilling_warehouse: north },
      { is_voided: false, fulfilling_warehouse: north },
      { is_voided: true, fulfilling_warehouse: { id: "removed", warehouse_name: "Removed" } },
      { is_voided: false, fulfilling_warehouse: null },
    ],
  });
  const response = await GET();
  const data: MobileWarehouseDashboardData = await response.json();
  expect(response.status).toBe(200);
  expect(data.picking.assignedPickList).toEqual({
    id: "combined-list",
    code: "PL-001",
    status: "in_progress",
    deliveryNoteCode: "DN-001",
    warehouseName: "North Warehouse / West Warehouse",
    lineCount: 3,
    pickedLineCount: 2,
  });
  expect(data.receiving).toEqual({ ready: 4, inProgress: 4 });
  expect(state.capabilities).toHaveBeenCalledExactlyOnceWith("actor", "selected-unit");
  expect(state.calls).toContainEqual({ table: "pick_lists", method: "limit", args: [1] });
  expect(state.calls).toContainEqual({
    table: "pick_lists",
    method: "eq",
    args: ["assignee.user_id", "actor"],
  });
});

it.each([null, { dn_no: "DN-001", delivery_note_items: [] }])(
  "keeps a missing source relation empty rather than using an unrelated warehouse",
  async (deliveryNote) => {
    state.assigned = assignment(deliveryNote);
    const data: MobileWarehouseDashboardData = await (await GET()).json();
    expect(data.picking.assignedPickList?.warehouseName).toBeNull();
  }
);

it("supports array-shaped DN relations for a single source", async () => {
  state.assigned = assignment([
    {
      dn_no: "DN-SINGLE",
      delivery_note_items: [
        { is_voided: false, fulfilling_warehouse: { id: "north", warehouse_name: "North" } },
      ],
    },
  ]);
  const data: MobileWarehouseDashboardData = await (await GET()).json();
  expect(data.picking.assignedPickList).toMatchObject({
    deliveryNoteCode: "DN-SINGLE",
    warehouseName: "North",
  });
});

it("returns no assigned card when the user has no open assigned list", async () => {
  const data: MobileWarehouseDashboardData = await (await GET()).json();
  expect(data.picking.assignedPickList).toBeNull();
});

it("does not query picking or incoming card data without their capabilities", async () => {
  state.canPick = false;
  state.canReceive = false;
  const data: MobileWarehouseDashboardData = await (await GET()).json();
  expect(data.receiving).toEqual({ ready: 0, inProgress: 0 });
  expect(data.picking).toEqual({ pending: 0, inProgress: 0, assignedPickList: null });
  expect(state.calls.filter((call) => call.method === "from").map((call) => call.table)).toEqual([
    "user_business_unit_access",
    "stock_requests",
  ]);
});

it.each(["selected-unit", null])(
  "scopes counts to the selected BU or accessible memberships (%s)",
  async (selected) => {
    state.currentBusinessUnitId = selected;
    expect((await GET()).status).toBe(200);
    const scopes = state.calls.filter(
      (call) => call.method === "in" && String(call.args[0]).endsWith("business_unit_id")
    );
    expect(scopes.length).toBeGreaterThan(0);
    for (const call of scopes) {
      expect(call.args[1]).toEqual(selected ? ["selected-unit"] : ["selected-unit", "other-unit"]);
    }
  }
);

it("rejects an unauthenticated caller before querying dashboard data", async () => {
  state.user = null;
  expect((await GET()).status).toBe(401);
  expect(state.calls).toEqual([]);
});

it("rejects a caller without any BU scope", async () => {
  state.currentBusinessUnitId = null;
  state.access = [];
  expect((await GET()).status).toBe(403);
  expect(state.calls.filter((call) => call.method === "from")).toHaveLength(1);
});

it("keeps query failures server-side", async () => {
  const logError = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    state.errorTable = "pick_lists";
    const response = await GET();
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Internal server error" });
  } finally {
    logError.mockRestore();
  }
});
