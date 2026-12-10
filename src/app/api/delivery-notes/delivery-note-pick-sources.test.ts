import { createClient } from "@supabase/supabase-js";
import { expect, it, vi } from "vitest";
import { fetchDeliveryNote } from "./_lib";

it("returns distinct active actual warehouses per DN line in the detail query", async () => {
  const requests: URL[] = [];
  const record = {
    id: "note",
    requesting_business_unit_id: "receiving",
    fulfilling_business_unit_id: "fulfilling",
    requesting_warehouse_id: null,
    fulfilling_warehouse_id: null,
    delivery_note_items: [
      {
        id: "line-one",
        item_id: "item-one",
        fulfilling_warehouse_id: "planned-one",
        delivery_note_item_picks: [
          { source_warehouse_id: "actual-three", deleted_at: null },
          { source_warehouse_id: "actual-three", deleted_at: null },
          { source_warehouse_id: "planned-one", deleted_at: null },
          { source_warehouse_id: "deleted-source", deleted_at: "2026-12-09T00:00:00Z" },
        ],
      },
      {
        id: "line-two",
        item_id: "item-two",
        fulfilling_warehouse_id: "planned-two",
        delivery_note_item_picks: [],
      },
    ],
  };
  const client = createClient("http://localhost:54321", "test-key", {
    auth: { autoRefreshToken: false, persistSession: false },
    global: {
      fetch: vi.fn<typeof fetch>(async (input) => {
        requests.push(new URL(input instanceof Request ? input.url : input.toString()));
        return Response.json(record);
      }),
    },
  });
  const detail = await fetchDeliveryNote(client, "company", "note", "fulfilling");
  expect(detail?.delivery_note_items).toMatchObject([
    { id: "line-one", picked_source_warehouse_ids: ["actual-three", "planned-one"] },
    { id: "line-two", picked_source_warehouse_ids: [] },
  ]);
  expect(detail?.delivery_note_items[0]).not.toHaveProperty("delivery_note_item_picks");
  expect(requests).toHaveLength(1);
  const projection = requests[0].searchParams.get("select")?.replace(/\s+/g, "");
  expect(projection).toContain(
    "delivery_note_item_picks!delivery_note_item_picks_delivery_note_item_id_fkey(source_warehouse_id,deleted_at)"
  );
});
