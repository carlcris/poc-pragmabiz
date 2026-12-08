import { writeFile } from "node:fs/promises";
import { PDFDocument, PDFRawStream, decodePDFRawStream } from "pdf-lib";
import { expect, it } from "vitest";
import type { ItemWithStock } from "@/app/api/items/route";
import { createInventoryPreviewQuantityFormatter } from "./inventory-preview-quantity";
import {
  buildItemMasterExportRows,
  createItemMasterCsvBlob,
  createItemMasterPdfBlob,
} from "./item-master-export";
import { createItemMasterXlsxBlob } from "./item-master-xlsx-export";

const headers = [
  "Item Code",
  "Item Name",
  "Category",
  "Unit",
  "On Hand",
  "Allocated",
  "Putaway Qty",
  "In Transit",
  "Available",
  "Status",
  "Purchase Price",
  "List Price",
];
const item: ItemWithStock = {
  id: "item",
  code: "ITM-001",
  name: "Framing supply",
  category: "Materials",
  categoryId: "category",
  supplier: "",
  supplierId: null,
  onHand: 3478.75,
  allocated: 49,
  putawayQty: 0,
  inTransitCompanyQty: 250.5,
  available: 3429.75,
  inventoryPreviewUnit: { displayLabel: 'BOX "50"', qtyPerUnit: 50 },
  reorderPoint: 10,
  maxStockLevel: 4000,
  status: "normal",
  uom: "PCS",
  uomId: "unit",
  purchasePrice: 12.5,
  listPrice: 15,
  itemType: "finished_good",
  isActive: true,
};
const formatters = {
  stock: createInventoryPreviewQuantityFormatter("en-US"),
  transit: createInventoryPreviewQuantityFormatter("en-US", { showFractionalBase: true }),
};
const statusLabel = () => "Normal";
const workbookItems: ItemWithStock[] = [
  item,
  {
    ...item,
    code: "ITM-002",
    name: "Archival alpha cellulose matboard with a long finish description",
    category: "Matboard",
    inventoryPreviewUnit: {
      displayLabel: "CTN (125 PCS) • Warehouse carton · 长标签示例",
      qtyPerUnit: 125,
    },
    onHand: 1575.25,
    allocated: 250,
    putawayQty: 100,
    available: 1325.25,
    purchasePrice: 1400.5,
    listPrice: 1675,
  },
  {
    ...item,
    code: "ITM-003",
    name: "Clear glass sheet",
    category: "Glass",
    inventoryPreviewUnit: null,
    onHand: 1024.125,
    allocated: 18,
    available: 1006.125,
    purchasePrice: 275,
    listPrice: 450,
  },
  {
    ...item,
    code: "ITM-004",
    name: "Backing board & hanging hardware",
    category: "Backing",
    inventoryPreviewUnit: { displayLabel: "BUNDLE (10)", qtyPerUnit: 10 },
    onHand: 50,
    putawayQty: 2,
    inTransitCompanyQty: 0,
    available: 1,
  },
];

it("adds whole nominated units to CSV while retaining the exact base and escaping the label", async () => {
  const rows = buildItemMasterExportRows(
    [item, { ...item, code: "ITM-002", inventoryPreviewUnit: null }],
    statusLabel,
    formatters,
    "csv"
  );
  const csv = await createItemMasterCsvBlob(headers, rows).text();
  expect(csv).toContain(
    '"3478.75\n69 BOX ""50""","49\n0 BOX ""50""","0","250.5\n5 BOX ""50""","3429.75\n68 BOX ""50"""'
  );
  expect(csv).toContain('"ITM-002","Framing supply","Materials","PCS","3478.75","49","0","250.5"');
});

it("styles the Excel table while preserving preview labels and numeric base-only quantities", async () => {
  const rows = buildItemMasterExportRows(workbookItems, statusLabel, formatters, "xlsx");
  const workbook = createItemMasterXlsxBlob("Item Master", headers, rows);
  const bytes = await workbook.arrayBuffer();
  if (process.env.ITEM_MASTER_XLSX_TEST_OUTPUT) {
    await writeFile(process.env.ITEM_MASTER_XLSX_TEST_OUTPUT, Buffer.from(bytes));
  }
  // The workbook ZIP stores XML parts without compression.
  const xml = new TextDecoder().decode(bytes);
  expect(xml).toContain('<autoFilter ref="A1:L5"/>');
  expect(xml).toContain('xSplit="2" ySplit="1" topLeftCell="C2"');
  expect(xml).toContain('showGridLines="0"');
  expect(xml).toContain('name="_xlnm.Print_Titles" localSheetId="0">&apos;Item Master&apos;!$1:$1');
  expect(xml).toContain('<pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/>');
  expect(xml).toContain('formatCode="#,##0.####"');
  expect(xml).toMatch(/<xf numFmtId="3"[^>]+applyNumberFormat="1"/);
  expect(xml).toMatch(/<xf numFmtId="4"[^>]+applyNumberFormat="1"/);
  expect(xml).toContain('<col min="2" max="2" width="44" customWidth="1"/>');

  const rowHeight = (row: number) =>
    Number(xml.match(new RegExp(`<row r="${row}" ht="(\\d+)"`))?.[1]);
  expect(rowHeight(3)).toBeGreaterThan(rowHeight(2));
  expect(rowHeight(2)).toBeGreaterThan(rowHeight(4));
  expect(xml).toMatch(
    /<c r="E2" s="3" t="inlineStr"><is><r><rPr>.*?<b\/>.*?<\/rPr><t xml:space="preserve">3478\.75<\/t><\/r><r><rPr>.*?<sz val="9"\/>.*?<\/rPr><t xml:space="preserve">\n69 BOX &quot;50&quot;<\/t><\/r><\/is><\/c>/
  );
  expect(xml).toContain("CTN (125 PCS) • Warehouse carton · 长标签示例");
  expect(xml).toContain('<c r="E4" s="3"><v>1024.125</v></c>');
  expect(xml).toContain('<c r="G2" s="5"><v>0</v></c>');
  expect(xml).toContain('<c r="F4" s="5"><v>18</v></c>');
  expect(xml).toContain('<c r="K2" s="4"><v>12.5</v></c>');
});

it("prints the item code beneath each name and keeps wrapped labels together in a multi-page PDF", async () => {
  const count = Number(process.env.ITEM_MASTER_PDF_TEST_ROWS ?? 40);
  const items = Array.from({ length: count }, (_, index) => {
    const itemNumber = index + 1;
    const code = `ITM-${String(itemNumber).padStart(4, "0")}`;
    const wideText = index === 0 || index === count - 1;
    return {
      ...item,
      code: wideText
        ? `${code} ARCHIVAL-WIDE-MOULDING-CONVERSION-GROUP PACKAGE-LENGTH-TYPE-WAREHOUSE FINAL-CODE-PART`
        : code,
      name: wideText
        ? "Extra-wide archival frame moulding with a detailed finish specification for a lengthy item-name printout ending at FINAL-NAME-PART"
        : `Framing supply ${itemNumber}`,
      inventoryPreviewUnit: wideText
        ? {
            displayLabel: "BOX delivery carton with a long description and final label",
            qtyPerUnit: 50,
          }
        : { displayLabel: "BOX (50)", qtyPerUnit: 50 },
    };
  });
  const rows = buildItemMasterExportRows(items, statusLabel, formatters, "pdf");
  const startedAt = performance.now();
  const blob = await createItemMasterPdfBlob("Item Master", "12/8/2026, 10:30 AM", headers, rows);
  const bytes = await blob.arrayBuffer();
  const document = await PDFDocument.load(bytes);
  expect(document.getTitle()).toBe("Item Master");
  const pages = document.getPages();
  expect(pages.length).toBeGreaterThan(1);
  const pageContents = pages.map((page, index) => {
    const stream = page.node.Contents();
    if (!(stream instanceof PDFRawStream)) throw new Error("Expected a page content stream");
    const contents = Buffer.from(decodePDFRawStream(stream).decode()).toString("ascii");
    expect(contents).toContain("(Item Name)");
    expect(contents).not.toContain("(Item Code)");
    expect(contents).toContain("(On Hand)");
    expect(contents).toContain(`(${index + 1} / ${pages.length})`);
    return contents;
  });
  expect(pageContents[0]).toContain("(3,478)");
  expect(pageContents[0]).toContain("(250.5)");
  expect(pageContents[0]).toContain("(69 BOX");
  expect(pageContents[0]).toContain("label)");
  expect(pageContents.at(-1)).toContain("label)");
  const firstPage = pageContents[0];
  const nameBlock = firstPage.split("BT\n").find((block) => block.includes("(Framing supply 2)"));
  const codeBlock = firstPage.split("BT\n").find((block) => block.includes("(ITM-0002)"));
  expect(nameBlock).toMatch(/ 8 Tf/);
  expect(codeBlock).toMatch(/ 7 Tf/);
  const coordinates = /([\d.]+) ([\d.]+) Td/;
  const [, nameX, nameY] = nameBlock?.match(coordinates) ?? [];
  const [, codeX, codeY] = codeBlock?.match(coordinates) ?? [];
  expect(Number(nameX)).toBe(Number(codeX));
  expect(Number(nameY)).toBeGreaterThan(Number(codeY));
  for (const contents of [firstPage, pageContents.at(-1)!]) {
    expect(contents).toContain("FINAL-NAME-PART)");
    expect(contents).toContain("FINAL-CODE-PART)");
    expect(contents.indexOf("FINAL-NAME-PART)")).toBeLessThan(contents.indexOf("FINAL-CODE-PART)"));
  }
  const printedCodes = Array.from(
    pageContents.join("").matchAll(/\((ITM-\d+)[ )]/g),
    ([, code]) => code
  );
  expect(printedCodes).toEqual(items.map(({ code }) => code.split(" ")[0]));
  if (process.env.ITEM_MASTER_PDF_TEST_OUTPUT) {
    await writeFile(process.env.ITEM_MASTER_PDF_TEST_OUTPUT, Buffer.from(bytes));
    console.info(
      `Item Master PDF: ${count} rows, ${pages.length} pages, ${Math.round(performance.now() - startedAt)}ms`
    );
  }
}, 60_000);
