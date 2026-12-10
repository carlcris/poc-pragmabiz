import { createClient } from "@supabase/supabase-js";
import { expect, it, vi } from "vitest";
import { fetchPickList, mapPickListRecord } from "./_lib";

it("loads planned and actual location names in the same ancestor lookup", async () => {
  const plannedBin = { id: "bin-1", code: "B1", name: "Bin 1", path_ids: ["rack", "bin-1"] };
  const actualBin = { id: "bin-3", code: "B3", name: "Bin 3", path_ids: ["rack", "bin-3"] };
  const pickList = {
    pick_list_items: [{ id: "line", suggested_pick_location: plannedBin }],
    delivery_note_item_picks: [
      { id: "pick-3", picked_location: actualBin, picked_location_id: actualBin.id, picked_qty: 2 },
      {
        id: "pick-1",
        picked_location: plannedBin,
        picked_location_id: plannedBin.id,
        picked_qty: 1,
      },
    ],
  };
  const requests: URL[] = [];
  const supabase = createClient("http://localhost:54321", "test-key", {
    auth: { autoRefreshToken: false, persistSession: false },
    global: {
      fetch: vi.fn<typeof fetch>(async (input) => {
        const url = new URL(input instanceof Request ? input.url : input.toString());
        requests.push(url);
        if (url.pathname.endsWith("/pick_lists")) return Response.json(pickList);
        return Response.json([{ id: "rack", code: "R1", name: "Rack A" }]);
      }),
    },
  });

  const detail = await fetchPickList(supabase, "company", "list");

  expect(detail).toMatchObject({
    pick_list_items: [{ suggested_pick_location: { location_name_path: "Rack A / Bin 1" } }],
    delivery_note_item_picks: [
      { picked_location_name_path: "Rack A / Bin 3", picked_qty: 2 },
      { picked_location_name_path: "Rack A / Bin 1", picked_qty: 1 },
    ],
  });
  expect(requests.map((url) => url.pathname)).toEqual([
    "/rest/v1/pick_lists",
    "/rest/v1/warehouse_locations",
  ]);
  expect(requests[0].searchParams.get("select")).toContain(
    "picked_location:warehouse_locations!delivery_note_item_picks_picked_location_id_fkey"
  );
  expect(requests[0].searchParams.get("delivery_note_item_picks.deleted_at")).toBe("is.null");
  expect(requests[1].searchParams.get("id")).toBe("in.(rack)");
});

it.each([
  {
    caseName: "unnamed ancestors and leaf",
    name: "   ",
    ancestors: [
      { id: "zone", code: "SECRET-ZONE", name: "Zone - Cold" },
      { id: "rack", code: "SECRET-RACK", name: null },
    ],
    plannedPath: "Zone - Cold",
    actualPath: "Zone - Cold / SECRET-RACK / SECRET-BIN",
  },
  {
    caseName: "entirely unnamed locations",
    name: null,
    ancestors: [
      { id: "zone", code: "SECRET-ZONE", name: "   " },
      { id: "rack", code: "SECRET-RACK", name: null },
    ],
    plannedPath: "",
    actualPath: "SECRET-ZONE / SECRET-RACK / SECRET-BIN",
  },
  {
    caseName: "hyphenated and code-like names",
    name: "Z01-R01",
    ancestors: [
      { id: "zone", code: "SECRET-ZONE", name: "Zone - Cold" },
      { id: "rack", code: "SECRET-RACK", name: "Rack A - Tall" },
    ],
    plannedPath: "Zone - Cold / Rack A - Tall / Z01-R01",
    actualPath: "Zone - Cold / Rack A - Tall / Z01-R01",
  },
])(
  "keeps planned paths names-only for $caseName",
  async ({ name, ancestors, plannedPath, actualPath }) => {
    const location = {
      id: "bin",
      warehouse_id: "warehouse",
      code: "SECRET-BIN",
      name,
      location_path: "SECRET-ZONE / SECRET-RACK / SECRET-BIN",
      path_ids: ["zone", "rack", "bin"],
    };
    const pickList = {
      pick_list_items: [
        {
          id: "line",
          suggested_batch_location_sku: "3148472256",
          suggested_pick_location: location,
        },
      ],
      delivery_note_item_picks: [
        { id: "pick", picked_location: location, picked_location_id: location.id, picked_qty: 1 },
      ],
    };
    const requests: URL[] = [];
    const supabase = createClient("http://localhost:54321", "test-key", {
      auth: { autoRefreshToken: false, persistSession: false },
      global: {
        fetch: vi.fn<typeof fetch>(async (input) => {
          const url = new URL(input instanceof Request ? input.url : input.toString());
          requests.push(url);
          return Response.json(url.pathname.endsWith("/pick_lists") ? pickList : ancestors);
        }),
      },
    });

    const detail = await fetchPickList(supabase, "company", "list");

    expect(detail).toMatchObject({
      pick_list_items: [
        {
          suggested_batch_location_sku: "3148472256",
          suggested_pick_location: {
            code: "SECRET-BIN",
            location_path: location.location_path,
            location_name_path: plannedPath,
          },
        },
      ],
      delivery_note_item_picks: [{ picked_location_name_path: actualPath, picked_qty: 1 }],
    });
    expect(requests.map((url) => url.pathname)).toEqual([
      "/rest/v1/pick_lists",
      "/rest/v1/warehouse_locations",
    ]);
    expect(requests[1].searchParams.get("id")).toBe("in.(zone,rack)");
  }
);

it("preserves a combined pick list's distinct active source warehouses", () => {
  const warehouse = (id: string, code: string) => ({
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
  const first = warehouse("one", "WH-01");
  const second = warehouse("two", "WH-02");
  const ignored = warehouse("voided", "WH-03");
  const result = mapPickListRecord({
    delivery_notes: {
      id: "dn",
      dn_no: "DN-COMBINED",
      status: "queued_for_picking",
      requesting_business_unit_id: "requesting",
      fulfilling_business_unit_id: "fulfilling",
      requesting_warehouse_id: null,
      fulfilling_warehouse_id: null,
      delivery_note_items: [
        { fulfilling_warehouse: second },
        { fulfilling_warehouse: first },
        { fulfilling_warehouse: first },
        { fulfilling_warehouse: ignored, is_voided: true },
      ],
    },
  });
  expect(result.delivery_notes?.fulfilling_warehouse_id).toBeNull();
  expect(result.delivery_notes?.fulfilling_warehouses).toEqual([first, second]);
});
