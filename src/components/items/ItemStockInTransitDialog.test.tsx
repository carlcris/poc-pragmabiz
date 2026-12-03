import type { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { translations } from "@/lib/i18n/translations";
import { createInventoryPreviewQuantityFormatter } from "@/lib/items/inventory-preview-quantity";
import type { StockInTransitItemArrivalsResponse } from "@/types/stock-in-transit";
import { ItemStockInTransitDialog } from "./ItemStockInTransitDialog";

const query = vi.hoisted(() => ({
  data: undefined as { pages: StockInTransitItemArrivalsResponse[] } | undefined,
  isPending: false,
  isError: false,
  hasNextPage: false,
}));

vi.mock("@/hooks/useStockInTransitItemArrivals", () => ({
  useStockInTransitItemArrivals: () => query,
}));
vi.mock("@/hooks/usePermissions", () => ({ useCanView: () => false }));
vi.mock("@/stores/businessUnitStore", () => ({ useBusinessUnitStore: () => "unit" }));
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

const box = { unitName: "Box", quantity: 1, quantityPerUnit: 50 };
const initialPage: StockInTransitItemArrivalsResponse = {
  data: [
    {
      loadListId: "load-list-id",
      loadListNumber: "LOAD-001",
      supplierName: "Paper Supplier",
      sourceBusinessUnitId: "source",
      destinationBusinessUnitId: "destination",
      destinationBusinessUnitName: "Main Warehouse",
      estimatedArrivalDate: null,
      daysUntilArrival: null,
      arrivalWindow: "no_eta",
      linerName: "Shipping Line",
      containerNumber: "CONT-001",
      baseQuantity: 50,
      orderedUnitTotals: [box],
      arrivalBaseQuantity: 50,
      arrivalOrderedUnitTotals: [box],
      arrivalShipmentCount: 1,
      arrivalContainerCount: 1,
      arrivalDestinationTotals: [],
    },
  ],
  summary: {
    arrivalWindowTotals: { late: 100.5, next_7_days: 0, days_8_to_14: 0, later: 0, no_eta: 50 },
    arrivalWindowOrderedUnitTotals: {
      late: [
        { ...box, quantity: 2 },
        { unitName: "Roll", quantity: 0.5, quantityPerUnit: 1 },
      ],
      next_7_days: [],
      days_8_to_14: [],
      later: [],
      no_eta: [box],
    },
  },
  pagination: { page: 1, limit: 1, total: 2, totalPages: 2 },
};

const renderDialog = () =>
  renderToStaticMarkup(
    <NextIntlClientProvider locale="en" messages={translations.en} timeZone="Asia/Manila">
      <ItemStockInTransitDialog
        itemId="item"
        itemCode="ITEM001"
        itemName="Paper Roll"
        baseUnitCode="ROLL"
        companyId="company"
        formatQuantity={createInventoryPreviewQuantityFormatter("en", { showFractionalBase: true })}
        returnFocus={() => {}}
        onClose={() => {}}
      />
    </NextIntlClientProvider>
  );

it("shows totals across all shipments while displaying only loaded arrival rows", () => {
  query.data = { pages: [initialPage] };
  query.hasNextPage = true;
  const html = renderDialog();

  expect(html).toContain("150.5 ROLL in transit on 2 load lists");
  expect(html).toContain("3 Box + 0.5 Roll");
  expect(html).toContain("LOAD-001");
  expect(html).toContain("CONT-001");
  expect(html).toContain("Load More");
});

it("shows an empty state when the last shipment leaves transit during refresh", () => {
  query.data = {
    pages: [
      {
        data: [],
        summary: {
          arrivalWindowTotals: { late: 0, next_7_days: 0, days_8_to_14: 0, later: 0, no_eta: 0 },
          arrivalWindowOrderedUnitTotals: {
            late: [],
            next_7_days: [],
            days_8_to_14: [],
            later: [],
            no_eta: [],
          },
        },
        pagination: { page: 1, limit: 1, total: 0, totalPages: 1 },
      },
    ],
  };
  query.hasNextPage = false;
  const html = renderDialog();

  expect(html).toContain("No stock is currently in transit");
  expect(html).not.toContain("LOAD-001");
  expect(html).not.toContain("Load More");
});
