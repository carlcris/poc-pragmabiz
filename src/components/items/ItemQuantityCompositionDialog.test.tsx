import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, expect, it, vi } from "vitest";
import { translations } from "@/lib/i18n/translations";
import type {
  ItemQuantityCompositionResponse,
  ItemQuantityCompositionRow,
  ItemQuantityType,
} from "@/types/item-quantity-composition";
import { createInventoryPreviewQuantityFormatter } from "@/lib/items/inventory-preview-quantity";
import { ItemQuantityCompositionDialog } from "./ItemQuantityCompositionDialog";

const query = vi.hoisted(() => ({
  data: undefined as ItemQuantityCompositionResponse | undefined,
  error: null as Error | null,
  isError: false,
  isPending: false,
  isFetching: false,
  isPlaceholderData: false,
}));

vi.mock("@/hooks/useItemQuantityComposition", () => ({ useItemQuantityComposition: () => query }));
vi.mock("@/components/ui/dialog", () => {
  const Children = ({ children }: { children: ReactNode }) => children;
  return {
    Dialog: Children,
    DialogClose: Children,
    DialogContent: Children,
    DialogHeader: Children,
    DialogTitle: Children,
    DialogDescription: Children,
  };
});

const firstBatch: ItemQuantityCompositionRow = {
  id: "allocation-a",
  rowType: "batch",
  warehouseId: "warehouse-a",
  warehouseName: "Main Warehouse",
  warehouseCode: "WHA",
  locationId: "bin-a",
  locationName: "Bin 1",
  locationCode: "BIN-A1",
  locationPath: "Zone 1 / Rack A / Bin 1",
  batchId: "batch-a",
  batchCode: "BATCH-A",
  quantity: 1143.9999,
  reservedQuantity: 0,
  warehouseQuantity: 3800,
  locationQuantity: 2000,
  receivedAt: "2026-01-01T12:00:00.000Z",
  expirationDate: "2027-05-01",
};

const summary = {
  totalQuantity: 4152.5,
  onHandQuantity: 4152.5,
  reservedQuantity: 0,
  pendingPutawayQuantity: 0,
  unitCode: "STICK",
};

const renderDialog = (quantityType: ItemQuantityType = "on_hand") =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="en"
      messages={translations.en}
      timeZone="America/Los_Angeles"
      now={new Date("2026-12-01T20:00:00.000Z")}
    >
      <ItemQuantityCompositionDialog
        itemId="item"
        itemName="Frame moulding"
        itemCode="PM001"
        previewUnit={{ displayLabel: "BOX (144)", qtyPerUnit: 144 }}
        businessUnitId="bu"
        warehouseId={undefined}
        quantityType={quantityType}
        formatQuantity={createInventoryPreviewQuantityFormatter("en-US")}
        trigger={{} as HTMLButtonElement}
        onClose={() => {}}
      />
    </NextIntlClientProvider>
  );

const rowHeadings = (html: string) =>
  Array.from(
    html.matchAll(/<span class="break-words font-semibold">(.*?)<\/span>/g),
    ([, label]) => label
  );

beforeEach(() => {
  query.error = null;
  query.isError = false;
  query.isPending = false;
  query.isFetching = false;
  query.isPlaceholderData = false;
  query.data = {
    data: [
      firstBatch,
      {
        ...firstBatch,
        id: "allocation-b",
        batchId: "batch-b",
        batchCode: "BATCH-B",
        expirationDate: null,
      },
      {
        ...firstBatch,
        id: "allocation-c",
        locationId: "bin-b",
        locationCode: "BIN-B1",
        locationPath: "Zone 1 / Rack B / Bin 1",
        locationQuantity: 36,
        batchId: "batch-c",
        batchCode: "BATCH-C",
        quantity: 36,
        expirationDate: "2026-12-09",
      },
      {
        ...firstBatch,
        id: "allocation-d",
        warehouseId: "warehouse-b",
        warehouseCode: "WHB",
        warehouseName: "Other Warehouse",
        warehouseQuantity: 352.5,
        locationId: "bin-c",
        locationCode: "BIN-C1",
        locationPath: "Zone 2 / Rack C / Bin 1",
        locationQuantity: 14,
        batchId: "batch-d",
        batchCode: "BATCH-D",
        quantity: 14,
        expirationDate: "2026-11-20",
      },
    ],
    summary,
    pagination: { page: 1, limit: 20, total: 21, totalPages: 2 },
  };
});

it("groups each page with full-scope subtotals and shows the list's whole, grouped figures", () => {
  const html = renderDialog();
  expect(html).toContain("On Hand Breakdown");
  expect(html).toMatch(/<span class="[^"]*font-medium[^"]*">PM001<\/span> · Frame moulding/);
  expect(rowHeadings(html)).toEqual([
    "Main Warehouse",
    "Zone 1 / Rack A / Bin 1",
    "Zone 1 / Rack B / Bin 1",
    "Other Warehouse",
    "Zone 2 / Rack C / Bin 1",
  ]);
  expect(html).toMatch(
    /Main Warehouse<\/span>.*?>Total<\/span><span[^>]*>26 BOX \(144\)<\/span><span[^>]*>· 3,800 STICK</
  );
  expect(html).toMatch(
    /Rack A \/ Bin 1<\/span>.*?>Subtotal<\/span><span[^>]*>13 BOX \(144\)<\/span><span[^>]*>· 2,000 STICK</
  );
  expect(html).toMatch(
    /Other Warehouse<\/span>.*?>Total<\/span><span[^>]*>2 BOX \(144\)<\/span><span[^>]*>· 352 STICK</
  );
  expect(html).toMatch(
    /Rack A.*BATCH-A.*BATCH-B.*Rack B.*BATCH-C.*Other Warehouse.*Rack C.*BATCH-D/
  );
  expect(html).not.toMatch(/WHA|WHB|BIN-[ABC]1/);
  // The Items list truncates and groups whole units; the dialog must show the same figure.
  expect(html).toContain(">1,143 STICK<");
  expect(html).not.toContain("1,143.9999");
  // The header total leads with whole packs, then the base quantity.
  expect(html).toMatch(
    />28<span[^>]*>BOX \(144\)<\/span><\/p><p[^>]*>Total On Hand · 4,152 STICK</
  );
  // The packaging leads each figure, so the header does not claim the base unit.
  expect(html).toMatch(/scope="col">Qty</);
  expect(html).toContain("Jan 1, 2026");
  // Expiration is date-only and must not become April 30 in a negative UTC offset.
  expect(html).toContain("May 1, 2027");
  expect(html).toContain("Page 1 of 2");
  expect(html).toContain("Subtotals include rows on other pages.");
  expect(html).not.toContain("Available Breakdown");
});

it("keeps subtotals out of the Qty column and omits one that repeats its only batch", () => {
  const html = renderDialog();
  // Group headings span the whole row, so the Qty column holds batch figures only.
  expect(html.match(/<th[^>]*colSpan="4"/g)).toHaveLength(5);
  // Rack A holds two batches, so its subtotal is a real summary.
  expect(html).toMatch(/Rack A \/ Bin 1<\/span><span[^>]*><span>Subtotal</);
  // Rack B and Rack C each hold one batch whose figure a subtotal would only repeat.
  expect(html).toMatch(/Rack B \/ Bin 1<\/span><\/span><\/th>/);
  expect(html).toMatch(/Rack C \/ Bin 1<\/span><\/span><\/th>/);
  expect(html).toMatch(
    /<tr class="[^"]*border-b-0[^"]*"><th[^>]*><span[^>]*><span[^>]*>Zone 1 \/ Rack A \/ Bin 1/
  );
  // Batches in the same location share a lighter divider; the last one keeps the full divider.
  expect(html).toMatch(/<tr class="[^"]*border-border\/40[^"]*"><td[^>]*>BATCH-A</);
  expect(html).not.toMatch(/<tr class="[^"]*border-border\/40[^"]*"><td[^>]*>BATCH-B</);
  // Batch quantities lead with the item's packaging; the base quantity is the detail line.
  expect(html).toMatch(
    />BATCH-A<span.*?<\/td><td[^>]*><span[^>]*>7 BOX \(144\)<\/span><span[^>]*>1,143 STICK</
  );
  expect(html).toContain(">Received<");
  expect(html).toContain(">Expires<");
});

it("folds the date columns into labelled lines under the batch on phones", () => {
  const html = renderDialog();
  // Both date columns stay as columns from sm up and are hidden below it.
  expect(
    html.match(/<th class="[^"]*hidden[^"]*sm:table-cell[^"]*"[^>]*>(Received|Expires)</g)
  ).toHaveLength(2);
  expect(html.match(/<td class="[^"]*hidden[^"]*sm:table-cell/g)).toHaveLength(8);
  // On phones the batch cell carries the dates, labelled, with the expiry status inline.
  expect(html).toMatch(
    />BATCH-A<span class="[^"]*sm:hidden[^"]*"><span[^>]*>Received Jan 1, 2026<\/span><span[^>]*>Expires May 1, 2027<\/span>/
  );
  // A missing expiration date is left out rather than shown as a dash.
  expect(html).toMatch(/>BATCH-B<span[^>]*><span[^>]*>Received Jan 1, 2026<\/span><\/span><\/td>/);
  expect(html).toMatch(/Expires Dec 9, 2026<span class="[^"]*text-amber-700[^"]*"> · In 8 Days</);
});

it("flags expired and soon-expiring batches as status text", () => {
  const html = renderDialog();
  expect(html).toMatch(/Dec 9, 2026<span class="[^"]*text-amber-700[^"]*">In 8 Days</);
  expect(html).toMatch(/Nov 20, 2026<span class="[^"]*text-red-700[^"]*">Expired</);
  expect(html).not.toMatch(/May 1, 2027<span/);
});

it("reconciles Available, keeps fully reserved batches at zero, and signs warehouse commitments", () => {
  query.data = {
    data: [
      { ...firstBatch, quantity: 360, reservedQuantity: 576, warehouseQuantity: 320 },
      {
        ...firstBatch,
        id: "allocation-b",
        batchCode: "BATCH-B",
        quantity: 0,
        reservedQuantity: 144,
        warehouseQuantity: 320,
      },
      {
        ...firstBatch,
        id: "reservations:warehouse-a",
        rowType: "reservation_adjustment",
        locationId: null,
        locationCode: null,
        locationName: null,
        locationPath: null,
        batchId: null,
        batchCode: null,
        quantity: -40,
        reservedQuantity: null,
        warehouseQuantity: 320,
        locationQuantity: -40,
        receivedAt: null,
        expirationDate: null,
      },
    ],
    summary: {
      totalQuantity: 320,
      onHandQuantity: 1100,
      reservedQuantity: 760,
      pendingPutawayQuantity: 20,
      unitCode: "STICK",
    },
    pagination: { page: 1, limit: 20, total: 3, totalPages: 1 },
  };

  const html = renderDialog("available");
  expect(html).toContain("Available Breakdown");
  expect(html).toMatch(/>2<span[^>]*>BOX \(144\)<\/span><\/p><p[^>]*>Total Available · 320 STICK</);
  expect(html).toContain(
    "1,100 On Hand \u2212 760 Reserved \u2212 20 Pending Putaway = 320 Available"
  );
  expect(html).toMatch(
    /<span[^>]*>2 BOX \(144\)<\/span><span[^>]*>360 STICK<\/span><span[^>]*>576 Reserved</
  );
  expect(html).toMatch(/<tr class="[^"]*text-muted-foreground[^"]*"><td[^>]*>BATCH-B/);
  expect(html).toMatch(/BATCH-B.*>0<span[^>]*>144 Reserved</);
  // Less than one pack leads with the base figure instead of "0 BOX".
  expect(html).toMatch(/batch\.<\/span><\/td><td[^>]*>\u221240<\/td>/);
  expect(html).not.toContain("0 BOX");
  expect(html).toMatch(/>Total<\/span><span[^>]*>2 BOX \(144\)</);
  expect(html).toContain("Warehouse Reservation Adjustment");
  expect(html).toContain("Reserved at warehouse level, not yet allocated to a batch.");
  expect(html).not.toContain("Subtotals include rows on other pages.");
});

it("labels unnamed assigned locations separately from unassigned stock without displaying a location code", () => {
  query.data = {
    data: [
      { ...firstBatch, locationName: null, locationPath: null },
      {
        ...firstBatch,
        id: "unassigned-batch",
        batchCode: "BATCH-B",
        locationId: null,
        locationCode: null,
        locationName: null,
        locationPath: null,
      },
      {
        ...firstBatch,
        id: "putaway:warehouse-a",
        rowType: "pending_putaway",
        locationId: null,
        locationCode: null,
        locationName: null,
        locationPath: null,
        batchId: null,
        batchCode: null,
        reservedQuantity: null,
        receivedAt: null,
        expirationDate: null,
      },
    ],
    summary,
    pagination: { page: 1, limit: 20, total: 3, totalPages: 1 },
  };

  const html = renderDialog();
  expect(html).toMatch(/Unnamed Location.*BATCH-A.*Unassigned Location.*BATCH-B.*Pending Putaway/);
  expect(html).toContain("Received, not shelved yet.");
  expect(html).not.toContain("BIN-A1");
});

it("dims the previous page while the next page loads", () => {
  expect(renderDialog()).not.toContain("opacity-60");
  query.isPlaceholderData = true;
  expect(renderDialog()).toMatch(/class="[^"]*opacity-60[^"]*" role="region"/);
});

it("shows a zero available total and the empty message when no stock contributes", () => {
  query.data = {
    data: [],
    summary: { ...summary, totalQuantity: 0, onHandQuantity: 0 },
    pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
  };
  const html = renderDialog("available");
  expect(html).toContain("Available Breakdown");
  expect(html).toContain("No stock to show for this quantity.");
  expect(html).toMatch(/>0<span[^>]*>STICK<\/span><\/p><p[^>]*>Total Available</);
  expect(html).not.toContain("BOX (144)");
});

it("shows recovery guidance and no stale total when the balances no longer reconcile", () => {
  query.isError = true;
  query.error = new Error("Internal error", { cause: { code: "INVENTORY_COMPOSITION_MISMATCH" } });
  const html = renderDialog("available");
  expect(html).toContain("ask your inventory administrator to reconcile");
  expect(html).toContain("Retry");
  expect(html).not.toContain("4,152");
  expect(html).not.toContain("Reserved =");
  expect(html).not.toContain("Internal error");
});
