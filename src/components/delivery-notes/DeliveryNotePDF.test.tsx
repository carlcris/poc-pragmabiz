import { Font, Text, renderToBuffer } from "@react-pdf/renderer";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument } from "pdf-lib";
import { Children, isValidElement, type ReactNode } from "react";
import { expect, it } from "vitest";
import type { DeliveryNote, DeliveryNoteItem, DeliveryNoteWarehouse } from "@/types/delivery-note";
import { translations } from "@/lib/i18n/translations";
import { DeliveryNotePDF } from "./DeliveryNotePDF";

const createdAt = "2026-12-09T10:15:00Z";
const origins: DeliveryNoteWarehouse[] = [
  {
    id: "source-a",
    warehouse_code: "WH-BU01",
    warehouse_name: "North Warehouse",
    address_line1: "101 North Road",
    address_line2: null,
    city: "Bulacan",
    state: null,
    postal_code: "3000",
    country: "Philippines",
  },
  {
    id: "source-b",
    warehouse_code: "WH-BU02",
    warehouse_name: "West Warehouse",
    address_line1: "202 West Road",
    address_line2: null,
    city: "Bulacan",
    state: null,
    postal_code: "3000",
    country: "Philippines",
  },
];

const createLine = (source: DeliveryNoteWarehouse, lineNumber: number): DeliveryNoteItem => ({
  id: `line-${lineNumber}`,
  company_id: "company",
  dn_id: "delivery-note",
  sr_id: `stock-request-${lineNumber}`,
  sr_item_id: `request-line-${lineNumber}`,
  requesting_warehouse_id: "destination",
  fulfilling_warehouse_id: source.id,
  fulfilling_warehouse: source,
  picked_source_warehouse_ids: [source.id],
  item_id: `item-${lineNumber}`,
  uom_id: "box",
  allocated_qty: 1,
  picked_qty: 1,
  short_qty: 0,
  dispatched_qty: 1,
  created_at: createdAt,
  updated_at: createdAt,
  items: { item_code: `ITEM-${lineNumber}`, item_name: `Frame moulding ${lineNumber}` },
  units_of_measure: { code: "BOX" },
});

function readTextBlocks(node: ReactNode): string[] {
  return Children.toArray(node).flatMap((child) => {
    if (!isValidElement<{ children?: ReactNode }>(child)) return [];
    if (child.type === Text) return [Children.toArray(child.props.children).join("")];
    return readTextBlocks(child.props.children);
  });
}

it.each([
  {
    scenario: "single",
    warehouses: origins.slice(0, 1),
    documentNumber: "DN-SINGLE-TEST",
    locale: "en",
  },
  { scenario: "combined", warehouses: origins, documentNumber: "DN-COMBINED-TEST", locale: "en" },
  {
    scenario: "multipage",
    warehouses: origins,
    documentNumber: "DN-MULTIPAGE-TEST",
    locale: "en",
  },
  {
    scenario: "zh",
    warehouses: [
      { ...origins[0], warehouse_name: "北仓库", address_line1: "北路101号", city: "布拉干" },
      { ...origins[1], warehouse_name: "西仓库", address_line1: "西路202号", city: "布拉干" },
    ],
    documentNumber: "DN-ZH-TEST",
    locale: "zh",
  },
] as const)(
  "prints the $scenario DN with its addresses and each line's source",
  async ({ scenario, warehouses, documentNumber, locale }) => {
    const lineWarehouses =
      scenario === "multipage"
        ? Array.from({ length: 64 }, (_, index) => warehouses[index % warehouses.length])
        : warehouses;
    const deliveryNote: DeliveryNote = {
      id: "delivery-note",
      company_id: "company",
      business_unit_id: "fulfilling-bu",
      requesting_business_unit_id: "requesting-bu",
      fulfilling_business_unit_id: "fulfilling-bu",
      requesting_warehouse_id: "destination",
      fulfilling_warehouse_id: warehouses.length === 1 ? warehouses[0].id : null,
      fulfilling_warehouses: [...warehouses],
      dn_no: documentNumber,
      status: "dispatched",
      confirmed_at: createdAt,
      picking_started_at: createdAt,
      picking_started_by: "picker",
      picking_completed_at: createdAt,
      picking_completed_by: "picker",
      dispatched_at: createdAt,
      received_at: null,
      voided_at: null,
      void_reason: null,
      driver_name: "Test Driver",
      driver_signature: "Test Driver",
      helper_name: null,
      delivery_time: "14:30:00",
      plate_number: "TST 001",
      notes: null,
      created_by: "user",
      created_at: createdAt,
      updated_by: "user",
      updated_at: createdAt,
      delivery_note_items: lineWarehouses.map((warehouse, index) =>
        createLine(warehouse, index + 1)
      ),
    };
    const sources = warehouses.map((warehouse) => ({
      id: warehouse.id,
      label: `${warehouse.warehouse_code} - ${warehouse.warehouse_name}`,
      address: `${warehouse.address_line1}, ${warehouse.city}, ${warehouse.postal_code}, ${warehouse.country}`,
    }));
    const props = {
      deliveryNote,
      sourceWarehouses: sources,
      sourceWarehouseLabel: translations[locale].deliveryNotesPage.sourceWarehouse,
      destinationLabel: "Abad Santos",
      destinationAddress: "303 Receiving Road, Manila",
    };
    const text = readTextBlocks(await DeliveryNotePDF(props));
    expect(text.filter((block) => block === documentNumber)).toHaveLength(1);
    const shipFrom = text.indexOf("Ship From");
    const shipTo = text.indexOf("Ship To");
    expect(text.slice(shipFrom, shipTo + 3)).toEqual([
      "Ship From",
      ...sources.flatMap(({ label, address }) => [label, address]),
      "Ship To",
      props.destinationLabel,
      props.destinationAddress,
    ]);
    expect(text.filter((block) => block.startsWith(`${props.sourceWarehouseLabel} · `))).toEqual(
      lineWarehouses.map(
        ({ warehouse_code }) => `${props.sourceWarehouseLabel} · ${warehouse_code}`
      )
    );
    for (const [index, warehouse] of lineWarehouses.entries()) {
      const lineText = text.indexOf(`Frame moulding ${index + 1}`);
      expect(text.slice(lineText, lineText + 2)).toEqual([
        `Frame moulding ${index + 1}`,
        `${props.sourceWarehouseLabel} · ${warehouse.warehouse_code}`,
      ]);
    }

    if (locale === "zh") {
      Font.getFont({ fontFamily: "ArialUnicode" }).src = path.resolve(
        "public/fonts/ArialUnicode.ttf"
      );
    }
    const pdf = await renderToBuffer(<DeliveryNotePDF {...props} />);
    expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
    const rendered = await PDFDocument.load(pdf);
    if (scenario === "multipage") expect(rendered.getPageCount()).toBeGreaterThan(1);
    else expect(rendered.getPageCount()).toBe(1);
    if (locale === "zh") expect(pdf.toString("latin1")).toContain("/FontFile2");
    await writeFile(`/tmp/one-dn-${scenario}-print-test.pdf`, pdf);
  }
);
