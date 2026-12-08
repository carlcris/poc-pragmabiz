import type { ItemWithStock } from "@/app/api/items/route";
import type { XlsxCellValue } from "@/lib/export/xlsx-workbook";
import type { InventoryPreviewQuantityFormatter } from "@/lib/items/inventory-preview-quantity";

type ItemMasterStockFormatters = {
  stock: InventoryPreviewQuantityFormatter;
  transit: InventoryPreviewQuantityFormatter;
};

const quantityColumns = [
  "onHand",
  "allocated",
  "putawayQty",
  "inTransitCompanyQty",
  "available",
] as const;
const firstQuantityColumn = 4;

export function buildItemMasterExportRows(
  items: ItemWithStock[],
  getStatusLabel: (status: ItemWithStock["status"]) => string,
  formatters: ItemMasterStockFormatters,
  format: "csv" | "xlsx" | "pdf"
): XlsxCellValue[][] {
  return items.map((item) => [
    item.code,
    item.name,
    item.category,
    item.uom || "",
    ...quantityColumns.map((column) => {
      const quantity = item[column];
      if (quantity === null) return null;

      const formatter = column === "inTransitCompanyQty" ? formatters.transit : formatters.stock;
      // Keep exact base quantities in spreadsheet exports. PDF displays the table's base format.
      const base = format === "pdf" ? formatter.formatBase(quantity) : quantity;
      const unit = item.inventoryPreviewUnit;
      if (!unit || quantity === 0) return base;

      const equivalent = formatter.formatEquivalent(quantity, unit);
      return equivalent === null ? base : `${base}\n${equivalent} ${unit.displayLabel}`;
    }),
    getStatusLabel(item.status),
    item.purchasePrice,
    item.listPrice,
  ]);
}

export function createItemMasterCsvBlob(headers: string[], rows: XlsxCellValue[][]) {
  const escapeCsvCell = (value: XlsxCellValue) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  const content = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(",")).join("\n");
  return new Blob([content], { type: "text/csv;charset=utf-8;" });
}

export async function createItemMasterPdfBlob(
  title: string,
  generatedAt: string,
  headers: string[],
  rows: XlsxCellValue[][]
) {
  const { default: jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const margin = 28;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const pdfHeaders = headers.slice(1);
  const columnWidths = [198, 76, 42, 48, 48, 58, 68, 58, 48, 58, 58];
  const scale = (pageWidth - margin * 2) / columnWidths.reduce((sum, width) => sum + width, 0);
  const widths = columnWidths.map((width) => width * scale);
  const minRowHeight = 24;
  const lineHeight = 10;
  const bodySize = 8;
  const subtextSize = 7;
  let y = margin;

  const drawColumnHeaders = () => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(bodySize);
    let x = margin;
    let lineCount = 1;
    pdfHeaders.forEach((header, index) => {
      const lines: string[] = doc.splitTextToSize(header, widths[index] - 4);
      doc.text(lines, x + 2, y);
      lineCount = Math.max(lineCount, lines.length);
      x += widths[index];
    });
    y += Math.max(minRowHeight, lineCount * lineHeight + 8);
    doc.line(margin, y - 8, pageWidth - margin, y - 8);
    doc.setFont("helvetica", "normal");
  };

  doc.setProperties({ title });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(title, margin, y);
  y += 20;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(generatedAt, margin, y);
  y += 18;
  drawColumnHeaders();

  for (const row of rows) {
    const [itemCode, ...values] = row;
    const cells = values.map((value, index) => {
      const text = String(value ?? "");
      const isItemName = index === 0;
      const originalIndex = index + 1;
      const isQuantity =
        originalIndex >= firstQuantityColumn &&
        originalIndex < firstQuantityColumn + quantityColumns.length;
      const previewStart = isQuantity ? text.indexOf("\n") : -1;
      let base = text;
      let subtext = "";
      if (isItemName) {
        base = text.replace(/\s+/g, " ").trim();
        subtext = String(itemCode ?? "")
          .replace(/\s+/g, " ")
          .trim();
      } else if (previewStart >= 0) {
        base = text.slice(0, previewStart);
        subtext = text.slice(previewStart + 1).replace(/\s+/g, " ");
      }
      const fontStyle = isItemName ? "bold" : "normal";
      const width = widths[index] - 4;
      doc.setFont("helvetica", fontStyle);
      doc.setFontSize(bodySize);
      const wrappedBase: string[] = doc.splitTextToSize(base, width);
      const baseLines = isItemName || isQuantity ? wrappedBase : wrappedBase.slice(0, 2);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(subtextSize);
      const subtextLines: string[] = subtext ? doc.splitTextToSize(subtext, width) : [];
      return { baseLines, subtextLines, fontStyle };
    });
    const lineCount = Math.max(
      ...cells.map(({ baseLines, subtextLines }) => baseLines.length + subtextLines.length)
    );
    const rowHeight = Math.max(minRowHeight, lineCount * lineHeight + 4);
    if (y + rowHeight > pageHeight - margin) {
      doc.addPage();
      y = margin;
      drawColumnHeaders();
    }

    let x = margin;
    cells.forEach(({ baseLines, subtextLines, fontStyle }, index) => {
      doc.setFont("helvetica", fontStyle);
      doc.setFontSize(bodySize);
      doc.setTextColor(0);
      doc.text(baseLines, x + 2, y, { lineHeightFactor: lineHeight / bodySize });
      if (subtextLines.length > 0) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(subtextSize);
        doc.setTextColor(100);
        doc.text(subtextLines, x + 2, y + baseLines.length * lineHeight, {
          lineHeightFactor: lineHeight / subtextSize,
        });
      }
      x += widths[index];
    });
    doc.setTextColor(0);
    y += rowHeight;
  }

  const totalPages = doc.getNumberOfPages();
  doc.setFontSize(bodySize);
  doc.setTextColor(100);
  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    doc.text(`${page} / ${totalPages}`, pageWidth - margin, pageHeight - margin / 2, {
      align: "right",
    });
  }

  return doc.output("blob");
}
