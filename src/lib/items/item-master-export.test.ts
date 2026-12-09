import { writeFile } from "node:fs/promises";
import { PDFDocument, PDFRawStream, decodePDFRawStream } from "pdf-lib";
import { expect, it } from "vitest";
import type { ItemWithStock } from "@/app/api/items/route";
import { createInventoryPreviewQuantityFormatter } from "./inventory-preview-quantity";
import {
  buildItemMasterExportRows,
  buildItemMasterPdfRows,
  createItemMasterCsvBlob,
  createItemMasterPdfBlob,
} from "./item-master-export";
import { createItemMasterXlsxBlob } from "./item-master-xlsx-export";

const headers = [
  "Item Code",
  "Item Name",
  "Category",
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
    uom: "STICK",
    inventoryPreviewUnit: {
      displayLabel: "CTN (125 PCS) • Warehouse carton · 长标签示例",
      qtyPerUnit: 125,
    },
    onHand: 1575.25,
    allocated: 250,
    putawayQty: 100,
    inTransitCompanyQty: null,
    available: 1325.25,
    purchasePrice: 1400.5,
    listPrice: 1675,
  },
  {
    ...item,
    code: "ITM-003",
    name: "Clear glass sheet",
    category: "Glass",
    uom: "SHEET",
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
    uom: "ROLL",
    inventoryPreviewUnit: { displayLabel: "BUNDLE (10)", qtyPerUnit: 10 },
    onHand: 50,
    putawayQty: 2,
    inTransitCompanyQty: 0,
    available: 1,
  },
  {
    ...item,
    code: "ITM-005",
    name: "Archival supply with a long base unit",
    uom: 'ARCHIVAL SHEET "A&B"',
    inventoryPreviewUnit: null,
    onHand: 123456789.125,
  },
];

it("includes each base unit in CSV while retaining exact quantities and escaping preview labels", async () => {
  const rows = buildItemMasterExportRows(
    [
      item,
      {
        ...item,
        code: "ITM-002",
        uom: "STICK",
        inventoryPreviewUnit: null,
        inTransitCompanyQty: null,
      },
    ],
    statusLabel,
    formatters,
    "csv"
  );
  const csv = await createItemMasterCsvBlob(headers, rows).text();
  expect(csv.split("\n")[0]).toBe(
    '"Item Code","Item Name","Category","On Hand","Allocated","Putaway Qty","In Transit","Available","Status","Purchase Price","List Price"'
  );
  expect(csv).toContain(
    '"ITM-001","Framing supply","Materials","3478.75 PCS\n69 BOX ""50""","49 PCS\n0 BOX ""50""","0 PCS","250.5 PCS\n5 BOX ""50""","3429.75 PCS\n68 BOX ""50"""'
  );
  expect(csv).toContain(
    '"ITM-002","Framing supply","Materials","3478.75 STICK","49 STICK","0 STICK","","3429.75 STICK","Normal","12.5","15"'
  );
});

it("styles the Excel table while preserving preview labels and numeric base-only quantities", async () => {
  const rows = buildItemMasterExportRows(workbookItems, statusLabel, formatters, "xlsx");
  const workbook = createItemMasterXlsxBlob(
    "Item Master",
    headers,
    rows,
    workbookItems.map(({ uom }) => uom)
  );
  const bytes = await workbook.arrayBuffer();
  if (process.env.ITEM_MASTER_XLSX_TEST_OUTPUT) {
    await writeFile(process.env.ITEM_MASTER_XLSX_TEST_OUTPUT, Buffer.from(bytes));
  }
  // The workbook ZIP stores XML parts without compression.
  const xml = new TextDecoder().decode(bytes);
  expect(xml).toContain('<dimension ref="A1:K6"/>');
  expect(xml).toContain('<autoFilter ref="A1:K6"/>');
  expect(xml).toContain('<c r="D1" s="1" t="inlineStr"><is><t xml:space="preserve">On Hand</t>');
  expect(xml).not.toContain(">Unit</t>");
  expect(xml).not.toContain(">PCS</t>");
  expect(xml).not.toMatch(/<c r="L\d+"/);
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
    /<c r="D2" s="3" t="inlineStr"><is><r><rPr>.*?<b\/>.*?<\/rPr><t xml:space="preserve">3478\.75 PCS<\/t><\/r><r><rPr>.*?<sz val="9"\/>.*?<\/rPr><t xml:space="preserve">\n69 BOX &quot;50&quot;<\/t><\/r><\/is><\/c>/
  );
  expect(xml).toContain("CTN (125 PCS) • Warehouse carton · 长标签示例");
  expect(xml).toMatch(/<c r="G3" s="\d+"\/>/);
  const cellStyles = xml
    .match(/<cellXfs count="\d+">([\s\S]+?)<\/cellXfs>/)?.[1]
    .match(/<xf [^>]+>/g);
  const expectFormattedQuantity = (ref: string, quantity: number, code: string, fill = 0) => {
    const [, styleIndex, value] =
      xml.match(new RegExp(`<c r="${ref}" s="(\\d+)"><v>([^<]+)</v></c>`)) ?? [];
    expect(value).toBe(String(quantity));
    const style = cellStyles?.[Number(styleIndex)];
    expect(style).toContain(`fillId="${fill}"`);
    const numberFormatId = style?.match(/numFmtId="(\d+)"/)?.[1];
    expect(xml).toContain(`<numFmt numFmtId="${numberFormatId}" formatCode="${code}"/>`);
  };
  expectFormattedQuantity("F2", 0, "#,##0&quot; PCS&quot;");
  expectFormattedQuantity("D4", 1024.125, "#,##0.####&quot; SHEET&quot;");
  expectFormattedQuantity("E4", 18, "#,##0&quot; SHEET&quot;");
  expectFormattedQuantity("F4", 0, "#,##0&quot; SHEET&quot;");
  expectFormattedQuantity("G4", 250.5, "#,##0.####&quot; SHEET&quot;");
  expectFormattedQuantity("H4", 1006.125, "#,##0.####&quot; SHEET&quot;");
  expectFormattedQuantity("G5", 0, "#,##0&quot; ROLL&quot;", 3);
  expectFormattedQuantity(
    "D6",
    123456789.125,
    "#,##0.####&quot; ARCHIVAL SHEET &quot;\\&quot;&quot;A&amp;B&quot;\\&quot;&quot;&quot;"
  );
  expect(xml.match(/formatCode="#,##0\.####&quot; SHEET&quot;"/g)).toHaveLength(1);
  expect(Number(xml.match(/<col min="4" max="4" width="(\d+)"/)?.[1])).toBeGreaterThan(21);
  expect(xml).toContain('<c r="J2" s="4"><v>12.5</v></c>');
  expect(xml).toContain('<c r="K2" s="4"><v>15</v></c>');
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
      uom: index === 1 ? "STICK" : index === 2 ? "ROLL" : item.uom,
      inTransitCompanyQty: index === 2 ? null : item.inTransitCompanyQty,
      inventoryPreviewUnit: wideText
        ? {
            displayLabel: "BOX delivery carton with a long description and final label",
            qtyPerUnit: 50,
          }
        : { displayLabel: "BOX (50)", qtyPerUnit: 50 },
    };
  });
  const rows = buildItemMasterPdfRows(items, statusLabel, formatters);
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
    expect(contents).not.toContain("(Unit)");
    expect(contents).toContain("(On Hand)");
    expect(contents).toContain(`(${index + 1} / ${pages.length})`);
    return contents;
  });
  const firstPageBlocks = pageContents[0].split("BT\n");
  const coordinatesOf = (block: string | undefined) =>
    (block?.match(/([\d.]+) ([\d.]+) Td/) ?? []).slice(1).map(Number);
  // Each figure is followed by its unit in a smaller bold font, beside it and centered on it.
  const expectQuantityWithUnit = (quantity: string, unit: string) => {
    const figureIndex = firstPageBlocks.findIndex(
      (block, index) =>
        block.includes(`(${quantity}) Tj`) && firstPageBlocks[index + 1]?.includes(`(${unit}) Tj`)
    );
    expect(figureIndex).toBeGreaterThan(-1);
    const figureBlock = firstPageBlocks[figureIndex];
    const unitBlock = firstPageBlocks[figureIndex + 1];
    expect(figureBlock).toMatch(/\/F1 8 Tf/);
    expect(unitBlock).toMatch(/\/F2 6 Tf/);
    const [figureX, figureY] = coordinatesOf(figureBlock);
    const [unitX, unitY] = coordinatesOf(unitBlock);
    expect(unitX).toBeGreaterThan(figureX);
    expect(unitY - figureY).toBeCloseTo(0.718, 2);
  };
  for (const quantity of ["3,478", "49", "0", "250.5", "3,429"]) {
    expectQuantityWithUnit(quantity, "PCS");
  }
  expectQuantityWithUnit("3,478", "STICK");
  expect(pageContents[0]).not.toContain("3,478 PCS");
  // The ROLL row has no company transit, so only its four stock figures carry the unit.
  expect(pageContents[0].match(/\(ROLL\) Tj/g)).toHaveLength(4);
  // A short equivalent stays on one line in the subtext size.
  const equivalentBlock = firstPageBlocks.find((block) => block.includes("(69 BOX \\(50\\)) Tj"));
  expect(equivalentBlock).toMatch(/\/F1 7 Tf/);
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
