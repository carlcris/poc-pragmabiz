import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import { GET } from "./route";

const mocks = vi.hoisted(() => ({
  permission: vi.fn(),
  create: vi.fn(),
  from: vi.fn(),
  eq: vi.fn(),
  select: vi.fn(),
}));
vi.mock("@/lib/activity-logging/route-activity-logger", () => ({
  withActivityLogging: (handler: unknown) => handler,
}));
vi.mock("@/lib/auth", () => ({ requirePermission: mocks.permission }));
vi.mock("@/lib/supabase/server-with-bu", () => ({ createServerClientWithBU: mocks.create }));
const firstLine = {
  id: "line-one",
  dn_item_id: "dn-line-one",
  allocated_qty: 1,
  picked_qty: 1,
  short_qty: 0,
  delivery_note_items: { fulfilling_warehouse_id: "warehouse-one" },
};
const secondLine = {
  id: "line-two",
  dn_item_id: "dn-line-two",
  allocated_qty: 2,
  picked_qty: 1,
  short_qty: 1,
  delivery_note_items: { fulfilling_warehouse_id: "warehouse-two" },
};
const list = {
  id: "combined-list",
  pick_list_no: "PL-COMBINED",
  status: "done",
  started_at: "2026-01-01T00:00:00Z",
  completed_at: "2026-01-01T00:30:00Z",
  created_at: "2026-01-01T00:00:00Z",
  delivery_notes: { id: "combined-note", dn_no: "DN-COMBINED" },
  pick_list_items: [firstLine, secondLine],
  pick_list_assignees: [{ user_id: "picker" }],
  delivery_note_item_picks: [
    {
      id: "pick-one",
      delivery_note_item_id: firstLine.dn_item_id,
      pick_list_item_id: firstLine.id,
      item_id: "item",
      picked_qty: 1,
      picker_user_id: "picker",
      picked_at: "2026-01-01T00:10:00Z",
      deleted_at: null,
    },
    {
      id: "pick-two",
      delivery_note_item_id: secondLine.dn_item_id,
      pick_list_item_id: secondLine.id,
      item_id: "item",
      picked_qty: 1,
      picker_user_id: "picker",
      picked_at: "2026-01-01T00:20:00Z",
      deleted_at: null,
    },
  ],
};
const warehouses = [
  { id: "warehouse-one", warehouse_code: "WH-01", warehouse_name: "First" },
  { id: "warehouse-two", warehouse_code: "WH-02", warehouse_name: "Second" },
];

beforeEach(() => {
  vi.clearAllMocks();
  mocks.permission.mockResolvedValue(null);
  mocks.create.mockResolvedValue({
    supabase: {
      auth: { getUser: async () => ({ data: { user: { id: "actor" } }, error: null }) },
      from: mocks.from,
    },
  });
  mocks.from.mockImplementation((table: string) => {
    let warehouse: string | null = null;
    const query = {
      select: (projection: string) => {
        mocks.select(table, projection);
        return query;
      },
      eq: (column: string, value: string) => {
        mocks.eq(column, value);
        if (column === "pick_list_items.delivery_note_items.fulfilling_warehouse_id")
          warehouse = value;
        return query;
      },
      is: () => query,
      in: () => query,
      gte: () => query,
      lte: () => query,
      order: () => query,
      range: () => query,
      single: async () => ({ data: { company_id: "company" }, error: null }),
      then: (resolve: (result: unknown) => unknown) => {
        const data =
          table === "pick_lists"
            ? [
                {
                  ...list,
                  pick_list_items: list.pick_list_items.filter(
                    (line) =>
                      !warehouse || line.delivery_note_items.fulfilling_warehouse_id === warehouse
                  ),
                },
              ]
            : table === "warehouses"
              ? warehouses
              : [
                  {
                    id: "picker",
                    first_name: "Warehouse",
                    last_name: "Picker",
                    email: "picker@example.test",
                  },
                ];
        return Promise.resolve({ data, error: null }).then(resolve);
      },
    };
    return query;
  });
});
const get = (suffix = "") =>
  GET(
    new NextRequest(
      `http://localhost/api/reports/picking-efficiency?startDate=2026-01-01&endDate=2026-01-31&groupBy=warehouse${suffix}`
    )
  );

describe("combined-list warehouse attribution", () => {
  it("attributes each line to its source while counting the combined list once", async () => {
    const response = await get();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.summary).toMatchObject({
      totalPickLists: 1,
      totalLines: 2,
      totalAllocatedQty: 3,
      totalPickedQty: 2,
      warehouseCount: 2,
    });
    expect(body.warehousePerformance).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          warehouseId: "warehouse-one",
          pickListCount: 1,
          lineCount: 1,
          allocatedQty: 1,
          pickedQty: 1,
          shortQty: 0,
        }),
        expect.objectContaining({
          warehouseId: "warehouse-two",
          pickListCount: 1,
          lineCount: 1,
          allocatedQty: 2,
          pickedQty: 1,
          shortQty: 1,
        }),
      ])
    );
  });
  it("filters source lines on the server and excludes other-source picked quantities", async () => {
    const response = await get("&warehouseId=warehouse-two");
    const body = await response.json();
    expect(mocks.eq).toHaveBeenCalledWith(
      "pick_list_items.delivery_note_items.fulfilling_warehouse_id",
      "warehouse-two"
    );
    expect(mocks.eq).not.toHaveBeenCalledWith(
      "delivery_notes.fulfilling_warehouse_id",
      expect.anything()
    );
    expect(body.summary).toMatchObject({
      totalPickLists: 1,
      totalLines: 1,
      totalAllocatedQty: 2,
      totalPickedQty: 1,
      warehouseCount: 1,
    });
    expect(body.pickerLeaderboard[0].pickedQty).toBe(1);
  });
  it("checks report permission before querying data", async () => {
    mocks.permission.mockResolvedValue(NextResponse.json({ error: "Forbidden" }, { status: 403 }));
    expect((await get()).status).toBe(403);
    expect(mocks.create).not.toHaveBeenCalled();
  });
});
