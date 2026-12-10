import type { RecordDeliveryNoteReceivingScanPayload } from "@/contracts/receiving";
import { beforeEach, expect, it, vi } from "vitest";
import { getDeliveryNote, recordDeliveryNoteReceivingScan } from "./receiving";

const { request } = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("@/api/client", () => ({ apiRequest: request }));

const firstLine = {
  id: "first-line",
  item_id: "same-item",
  item_unit_option_id: "box-option",
  items: { item_code: "PM301MR000", item_name: "Frame moulding" },
  item_unit_options: { id: "box-option", barcode: "3050788994", option_label: "BOX (72)" },
  stock_requests: { request_code: "SR-001" },
  fulfilling_warehouse: { warehouse_code: "WH-BU01" },
  allocated_qty: 3,
  dispatched_qty: 2,
  received_qty: 1,
  delivery_note_item_receiving_scans: [
    { id: "active-scan", scanned_at: "2026-12-09T09:00:00Z", voided_at: null },
    { id: "void-scan", scanned_at: "2026-12-09T10:00:00Z", voided_at: "2026-12-09T10:10:00Z" },
  ],
};

const secondLine = {
  ...firstLine,
  id: "second-line",
  stock_requests: [{ request_code: "SR-002" }],
  fulfilling_warehouse: [{ warehouse_code: "WH-BU02" }],
  dispatched_qty: 0,
  received_qty: 0,
  delivery_note_item_receiving_scans: [],
};

const note = {
  id: "combined-note",
  dn_no: "DN-001",
  status: "dispatched",
  fulfilling_warehouse_id: null,
  delivery_note_items: [
    firstLine,
    secondLine,
    { ...secondLine, id: "void-line", is_voided: true, dispatched_qty: 8 },
  ],
};

beforeEach(() => request.mockReset());

it("lists separate requests and warehouses for the same item and counts only dispatched active lines", async () => {
  request.mockResolvedValue({ data: note });

  const delivery = await getDeliveryNote(note.id);

  expect(request).toHaveBeenCalledExactlyOnceWith(`/api/delivery-notes/${note.id}`, {
    query: { receivingOnly: true },
  });
  expect(delivery).toMatchObject({ code: "DN-001", totalQty: 2, receivedQty: 1 });
  expect(delivery.items).toMatchObject([
    {
      id: "first-line",
      itemId: "same-item",
      itemUnitOptionId: "box-option",
      barcode: "3050788994",
      uom: "BOX (72)",
      requestCode: "SR-001",
      sourceWarehouseCode: "WH-BU01",
      allocatedQty: 2,
      receivedQty: 1,
      latestActiveScanId: "active-scan",
    },
    {
      id: "second-line",
      itemId: "same-item",
      itemUnitOptionId: "box-option",
      requestCode: "SR-002",
      sourceWarehouseCode: "WH-BU02",
      allocatedQty: 0,
      receivedQty: 0,
      latestActiveScanId: null,
    },
  ]);
});

it("submits the chosen line and returns its updated receiving progress", async () => {
  const payload: RecordDeliveryNoteReceivingScanPayload = {
    deliveryNoteItemId: "first-line",
    qrCode: "barcode",
    boxId: "box-002",
    itemId: "same-item",
    itemUnitOptionId: "box-option",
    qty: 1,
  };
  request.mockResolvedValue({
    result: { type: "item_scan", scan_id: "next-scan", delivery_note_item_id: "first-line" },
    deliveryNote: {
      ...note,
      delivery_note_items: [{ ...firstLine, received_qty: 2 }, secondLine],
    },
  });

  const response = await recordDeliveryNoteReceivingScan(note.id, payload);

  expect(request).toHaveBeenCalledExactlyOnceWith(
    `/api/delivery-notes/${note.id}/receiving-scans`,
    {
      method: "POST",
      body: payload,
    }
  );
  expect(response.result).toMatchObject({ scanId: "next-scan", deliveryNoteItemId: "first-line" });
  expect(response.deliveryNote.items.map(({ id, receivedQty }) => ({ id, receivedQty }))).toEqual([
    { id: "first-line", receivedQty: 2 },
    { id: "second-line", receivedQty: 0 },
  ]);
});
