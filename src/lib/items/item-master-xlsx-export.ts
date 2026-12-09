import {
  createXlsxWorkbookBlob,
  type XlsxCellValue,
  type XlsxColumn,
} from "@/lib/export/xlsx-workbook";

const itemMasterColumns = [
  { width: 20, format: "text" }, // Item Code
  { width: 44, format: "text" }, // Item Name
  { width: 22, format: "text" }, // Category
  { width: 21, format: "quantity" }, // On Hand
  { width: 21, format: "quantity" }, // Allocated
  { width: 21, format: "quantity" }, // Putaway Qty
  { width: 22, format: "quantity" }, // In Transit
  { width: 21, format: "quantity" }, // Available
  { width: 18, format: "text" }, // Status
  { width: 18, format: "price" }, // Purchase Price
  { width: 18, format: "price" }, // List Price
] satisfies readonly XlsxColumn[];

export function createItemMasterXlsxBlob(
  title: string,
  headers: string[],
  rows: XlsxCellValue[][],
  quantityUnitCodes: readonly string[]
) {
  return createXlsxWorkbookBlob({
    sheetName: title,
    headers,
    rows,
    quantityUnitCodes,
    columns: itemMasterColumns,
    frozenColumns: 2,
  });
}
