import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import { GET, POST } from "./route";

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  detail: vi.fn(),
  permission: vi.fn(),
  receivingAccess: vi.fn(),
  auth: vi.fn(),
  from: vi.fn(),
  select: vi.fn(),
  eq: vi.fn(),
  is: vi.fn(),
  order: vi.fn(),
  range: vi.fn(),
  or: vi.fn(),
  in: vi.fn(),
  currentBusinessUnitId: "fulfilling-bu",
  rows: [] as Record<string, unknown>[],
}));

vi.mock("@/lib/activity-logging/route-activity-logger", () => ({
  withActivityLogging: (handler: unknown) => handler,
}));
vi.mock("@/lib/auth", () => ({ requirePermission: mocks.permission }));
vi.mock("@/lib/delivery-notes/permissions", () => ({
  requireDeliveryNoteReceivingAccess: mocks.receivingAccess,
}));
vi.mock("./_lib", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./_lib")>()),
  getAuthContext: mocks.auth,
  fetchDeliveryNote: mocks.detail,
}));

const requestingBusinessUnit = { id: "requesting-bu", code: "REQ", name: "Requesting Branch" };
const fulfillingBusinessUnit = { id: "fulfilling-bu", code: "FUL", name: "Fulfilling Depot" };
const record = {
  id: "transfer",
  company_id: "company",
  business_unit_id: fulfillingBusinessUnit.id,
  requesting_business_unit_id: requestingBusinessUnit.id,
  fulfilling_business_unit_id: fulfillingBusinessUnit.id,
  requesting_warehouse_id: null,
  fulfilling_warehouse_id: "warehouse",
  requesting_business_unit: requestingBusinessUnit,
  fulfilling_business_unit: fulfillingBusinessUnit,
  dn_no: "DN-TRANSFER-001",
  status: "dispatched",
  receiving_notes: "Receiving-only notes",
  delivery_note_items: [{ sr_item_id: "request-line", allocated_qty: 1, received_qty: 1 }],
};
const get = (query = "") => GET(new NextRequest(`http://localhost/api/delivery-notes${query}`));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.currentBusinessUnitId = fulfillingBusinessUnit.id;
  mocks.rows = [record];
  mocks.permission.mockResolvedValue(null);
  mocks.receivingAccess.mockResolvedValue(null);
  mocks.auth.mockImplementation(async () => ({
    companyId: "company",
    currentBusinessUnitId: mocks.currentBusinessUnitId,
    userId: "single-business-unit-user",
    supabase: { from: mocks.from, rpc: mocks.rpc },
  }));
  const query = {
    select: mocks.select,
    eq: mocks.eq,
    is: mocks.is,
    order: mocks.order,
    range: mocks.range,
    or: mocks.or,
    in: mocks.in,
    then: (
      resolve: (result: { data: Record<string, unknown>[]; error: null; count: number }) => unknown
    ) => Promise.resolve({ data: mocks.rows, error: null, count: mocks.rows.length }).then(resolve),
  };
  for (const method of [
    mocks.select,
    mocks.eq,
    mocks.is,
    mocks.order,
    mocks.range,
    mocks.or,
    mocks.in,
  ]) {
    method.mockReturnValue(query);
  }
  mocks.from.mockReturnValue(query);
});

describe("delivery-note list business-unit summaries", () => {
  it.each([fulfillingBusinessUnit.id, requestingBusinessUnit.id])(
    "returns both summaries when the user's selected business unit is %s",
    async (businessUnitId) => {
      mocks.currentBusinessUnitId = businessUnitId;
      const response = await get();
      expect(response.status).toBe(200);
      const body = await response.json();
      expect(body.data[0]).toMatchObject({
        requesting_business_unit: requestingBusinessUnit,
        fulfilling_business_unit: fulfillingBusinessUnit,
        can_view_receiving_details: businessUnitId === requestingBusinessUnit.id,
      });
      if (businessUnitId === fulfillingBusinessUnit.id) {
        expect(body.data[0]).not.toHaveProperty("receiving_notes");
        expect(body.data[0].delivery_note_items[0]).not.toHaveProperty("received_qty");
      } else {
        expect(body.data[0].receiving_notes).toBe(record.receiving_notes);
      }
      expect(mocks.eq).toHaveBeenCalledWith("company_id", "company");
      expect(mocks.is).toHaveBeenCalledWith("deleted_at", null);
      expect(mocks.or).toHaveBeenCalledWith(
        `requesting_business_unit_id.eq.${businessUnitId},fulfilling_business_unit_id.eq.${businessUnitId}`
      );
      expect(mocks.from).toHaveBeenCalledExactlyOnceWith("delivery_notes");
    }
  );

  it("joins only the related business-unit summary columns in the paginated query", async () => {
    const response = await get("?page=2&limit=5");
    const projection = String(mocks.select.mock.calls[0][0]).replace(/\s+/g, "");
    for (const side of ["requesting", "fulfilling"]) {
      expect(projection).toContain(
        `${side}_business_unit:business_units!delivery_notes_${side}_business_unit_id_fkey(id,code,name)`
      );
    }
    expect(mocks.select).toHaveBeenCalledWith(expect.any(String), { count: "exact" });
    expect(mocks.range).toHaveBeenCalledWith(5, 9);
    expect(await response.json()).toMatchObject({
      pagination: { page: 2, limit: 5, total: 1, totalPages: 1 },
    });
    expect(mocks.from).toHaveBeenCalledTimes(1);
  });

  it("keeps receiving-only lists restricted to the requesting business unit", async () => {
    mocks.currentBusinessUnitId = requestingBusinessUnit.id;
    const response = await get("?receivingOnly=true");
    expect(response.status).toBe(200);
    expect(mocks.receivingAccess).toHaveBeenCalledWith("view");
    expect(mocks.eq).toHaveBeenCalledWith("requesting_business_unit_id", requestingBusinessUnit.id);
    expect(mocks.or).not.toHaveBeenCalled();
    expect((await response.json()).data[0].fulfilling_business_unit).toEqual(
      fulfillingBusinessUnit
    );
  });

  it("does not load labels or documents when the module permission is denied", async () => {
    mocks.permission.mockResolvedValue(NextResponse.json({ error: "Forbidden" }, { status: 403 }));
    const response = await get();
    expect(response.status).toBe(403);
    expect(mocks.auth).not.toHaveBeenCalled();
    expect(mocks.from).not.toHaveBeenCalled();
  });
});

const sourceWarehouse = (id: string, code: string) => ({
  id,
  warehouse_code: code,
  warehouse_name: code,
  address_line1: null,
  address_line2: null,
  city: null,
  state: null,
  postal_code: null,
  country: null,
});

describe("combined delivery-note contracts", () => {
  it("returns recoverable conflict guidance when allocation changed while waiting for stock", async () => {
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      mocks.rpc.mockResolvedValue({
        data: null,
        error: { code: "P0001", message: "DELIVERY_NOTE_ALLOCATION_CHANGED" },
      });
      const response = await POST(
        new NextRequest("http://localhost/api/delivery-notes", {
          method: "POST",
          body: JSON.stringify({
            items: [{ srItemId: "11111111-1111-4111-8111-111111111111", allocatedQty: 1 }],
          }),
        })
      );
      expect(response.status).toBe(409);
      const body = await response.json();
      expect(body.error).toMatch(/refresh|try again/i);
      expect(body.error).not.toContain("DELIVERY_NOTE_ALLOCATION_CHANGED");
      expect(body.error).not.toContain("P0001");
      expect(mocks.rpc).toHaveBeenCalledTimes(1);
      expect(mocks.detail).not.toHaveBeenCalled();
    } finally {
      logError.mockRestore();
    }
  });

  it("returns all line warehouses in the paginated list with no header warehouse", async () => {
    const first = sourceWarehouse("warehouse-one", "WH-01");
    const second = sourceWarehouse("warehouse-two", "WH-02");
    mocks.rows = [
      {
        ...record,
        fulfilling_warehouse_id: null,
        delivery_note_items: [
          {
            sr_item_id: "a",
            fulfilling_warehouse_id: second.id,
            fulfilling_warehouse: second,
            allocated_qty: 1,
          },
          {
            sr_item_id: "b",
            fulfilling_warehouse_id: first.id,
            fulfilling_warehouse: first,
            allocated_qty: 1,
          },
          {
            sr_item_id: "c",
            fulfilling_warehouse_id: first.id,
            fulfilling_warehouse: first,
            allocated_qty: 1,
          },
        ],
      },
    ];
    const response = await get();
    const body = await response.json();
    expect(body.data[0].fulfilling_warehouse_id).toBeNull();
    expect(body.data[0].fulfilling_warehouses).toEqual([first, second]);
    expect(mocks.select.mock.calls[0][0]).toContain(
      "delivery_note_items_fulfilling_warehouse_id_fkey"
    );
    expect(mocks.from).toHaveBeenCalledTimes(1);
  });

  it("keeps actual pick warehouses associated with their own item line in list responses", async () => {
    mocks.rows = [
      {
        ...record,
        delivery_note_items: [
          {
            sr_item_id: "first",
            fulfilling_warehouse_id: "planned-one",
            delivery_note_item_picks: [
              { source_warehouse_id: "actual-three", deleted_at: null },
              { source_warehouse_id: "actual-three", deleted_at: null },
              { source_warehouse_id: "deleted", deleted_at: "2026-12-09T00:00:00Z" },
            ],
          },
          {
            sr_item_id: "second",
            fulfilling_warehouse_id: "planned-two",
            delivery_note_item_picks: [],
          },
        ],
      },
    ];
    const body = await (await get()).json();
    expect(body.data[0].delivery_note_items).toMatchObject([
      { sr_item_id: "first", picked_source_warehouse_ids: ["actual-three"] },
      { sr_item_id: "second", picked_source_warehouse_ids: [] },
    ]);
    expect(mocks.select.mock.calls[0][0]).toContain("source_warehouse_id, deleted_at");
    expect(mocks.from).toHaveBeenCalledTimes(1);
  });

  it("omits warehouses referenced only by voided lines from operational source summaries", async () => {
    const active = sourceWarehouse("active", "WH-01");
    const removed = sourceWarehouse("voided", "WH-02");
    mocks.rows = [
      {
        ...record,
        fulfilling_warehouse_id: null,
        delivery_note_items: [
          { sr_item_id: "a", is_voided: false, fulfilling_warehouse: active, allocated_qty: 1 },
          { sr_item_id: "b", is_voided: true, fulfilling_warehouse: removed, allocated_qty: 1 },
        ],
      },
    ];
    const response = await get();
    const body = await response.json();
    expect(body.data[0].fulfilling_warehouses).toEqual([active]);
    expect(body.data[0].delivery_note_items).toHaveLength(2);
    expect(mocks.select.mock.calls[0][0]).toContain("is_voided");
  });

  it("creates the combined DN with one transactional request and preserves the response wrapper", async () => {
    const dnId = "33333333-3333-4333-8333-333333333333";
    const items = [
      { srItemId: "11111111-1111-4111-8111-111111111111", allocatedQty: 1 },
      { srItemId: "22222222-2222-4222-8222-222222222222", allocatedQty: 1 },
    ];
    const combined = {
      ...record,
      id: dnId,
      fulfilling_warehouse_id: null,
      fulfilling_warehouses: [sourceWarehouse("one", "WH-01"), sourceWarehouse("two", "WH-02")],
    };
    mocks.rpc.mockResolvedValue({
      data: { deliveryNotes: [{ deliveryNoteId: dnId }] },
      error: null,
    });
    mocks.detail.mockResolvedValue(combined);
    const response = await POST(
      new NextRequest("http://localhost/api/delivery-notes", {
        method: "POST",
        body: JSON.stringify({ items }),
      })
    );
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ data: [combined] });
    expect(mocks.rpc).toHaveBeenCalledExactlyOnceWith(
      "create_delivery_notes_transactionally",
      expect.objectContaining({
        p_lines: items.map((item) => ({ sr_item_id: item.srItemId, allocated_qty: 1 })),
      })
    );
    expect(mocks.detail).toHaveBeenCalledTimes(1);
  });
});
