import type { ItemWithStock } from "@/app/api/items/route";
import type { XlsxCellValue } from "@/lib/export/xlsx-workbook";
import type { InventoryPreviewQuantityFormatter } from "@/lib/items/inventory-preview-quantity";

type ItemMasterStockFormatters = {
  stock: InventoryPreviewQuantityFormatter;
  transit: InventoryPreviewQuantityFormatter;
};

/** A PDF stock cell keeps its figure, unit and equivalent apart so each can be set on its own. */
export type ItemMasterPdfQuantity = {
  quantity: string;
  unit: string;
  equivalent: string | null;
};

export type ItemMasterPdfCell = XlsxCellValue | ItemMasterPdfQuantity;

type ItemMasterQuantityContext = {
  item: ItemWithStock;
  quantity: number;
  formatter: InventoryPreviewQuantityFormatter;
  /** Whole nominated units with the saved label, or null when the item shows no second line. */
  equivalent: string | null;
};

const quantityColumns = [
  "onHand",
  "allocated",
  "putawayQty",
  "inTransitCompanyQty",
  "available",
] as const;
const firstQuantityColumn = 3;

function mapItemMasterRows<TQuantity>(
  items: ItemWithStock[],
  getStatusLabel: (status: ItemWithStock["status"]) => string,
  formatters: ItemMasterStockFormatters,
  formatQuantity: (context: ItemMasterQuantityContext) => TQuantity
): (XlsxCellValue | TQuantity)[][] {
  return items.map((item) => [
    item.code,
    item.name,
    item.category,
    ...quantityColumns.map((column) => {
      const quantity = item[column];
      if (quantity === null) return null;

      const formatter = column === "inTransitCompanyQty" ? formatters.transit : formatters.stock;
      const previewUnit = item.inventoryPreviewUnit;
      const wholeUnits =
        previewUnit && quantity !== 0 ? formatter.formatEquivalent(quantity, previewUnit) : null;
      const equivalent =
        previewUnit && wholeUnits !== null ? `${wholeUnits} ${previewUnit.displayLabel}` : null;
      return formatQuantity({ item, quantity, formatter, equivalent });
    }),
    getStatusLabel(item.status),
    item.purchasePrice,
    item.listPrice,
  ]);
}

export function buildItemMasterExportRows(
  items: ItemWithStock[],
  getStatusLabel: (status: ItemWithStock["status"]) => string,
  formatters: ItemMasterStockFormatters,
  format: "csv" | "xlsx"
): XlsxCellValue[][] {
  return mapItemMasterRows(items, getStatusLabel, formatters, ({ item, quantity, equivalent }) => {
    // Excel applies the unit through a number format when there is no second line.
    if (format === "xlsx" && equivalent === null) return quantity;

    // Spreadsheet exports keep exact base quantities.
    const baseLabel = `${quantity} ${item.uom || ""}`.trimEnd();
    return equivalent === null ? baseLabel : `${baseLabel}\n${equivalent}`;
  });
}

/** PDF rows use the table's localized base display, including fractional transit quantities. */
export function buildItemMasterPdfRows(
  items: ItemWithStock[],
  getStatusLabel: (status: ItemWithStock["status"]) => string,
  formatters: ItemMasterStockFormatters
): ItemMasterPdfCell[][] {
  return mapItemMasterRows(
    items,
    getStatusLabel,
    formatters,
    ({ item, quantity, formatter, equivalent }): ItemMasterPdfQuantity => ({
      quantity: formatter.formatBase(quantity),
      unit: item.uom || "",
      equivalent,
    })
  );
}

export function createItemMasterCsvBlob(headers: string[], rows: XlsxCellValue[][]) {
  const escapeCsvCell = (value: XlsxCellValue) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  const content = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(",")).join("\n");
  return new Blob([content], { type: "text/csv;charset=utf-8;" });
}

const isPdfQuantity = (value: ItemMasterPdfCell): value is ItemMasterPdfQuantity =>
  typeof value === "object" && value !== null;

type PdfTextCell = {
  kind: "text";
  baseLines: string[];
  subtextLines: string[];
  fontStyle: "bold" | "normal";
};

type PdfQuantityCell = {
  kind: "quantity";
  quantity: string;
  quantityWidth: number;
  unit: string;
  unitWidth: number;
  /** Empty when the unit fits beside the figure; otherwise the unit's own lines below it. */
  unitLines: string[];
  subtextLines: string[];
  subtextFontSize: number;
};

export async function createItemMasterPdfBlob(
  title: string,
  generatedAt: string,
  headers: string[],
  rows: ItemMasterPdfCell[][]
) {
  const { default: jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const margin = 28;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const pdfHeaders = headers.slice(1);
  const columnWidths = [198, 76, 48, 48, 58, 68, 58, 48, 58, 58];
  const scale = (pageWidth - margin * 2) / columnWidths.reduce((sum, width) => sum + width, 0);
  const widths = columnWidths.map((width) => width * scale);
  const minRowHeight = 24;
  const lineHeight = 10;
  const bodySize = 8;
  const subtextSize = 7;
  // A long equivalent label shrinks to this size to stay on one line before it wraps.
  const minSubtextSize = 6;
  const unitSize = 6;
  const unitGap = 2;
  // Helvetica cap height, used to center the smaller unit on the figure.
  const capHeightRatio = 0.718;
  const unitBaselineOffset = ((bodySize - unitSize) * capHeightRatio) / 2;
  const cellPadding = 2;
  // Right-aligned quantities keep extra space from the left-aligned column after them.
  const quantityEndPadding = 6;
  let y = margin;

  const isQuantityColumn = (pdfIndex: number) =>
    pdfIndex + 1 >= firstQuantityColumn &&
    pdfIndex + 1 < firstQuantityColumn + quantityColumns.length;

  const drawColumnHeaders = () => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(bodySize);
    let x = margin;
    let lineCount = 1;
    pdfHeaders.forEach((header, index) => {
      const isQuantity = isQuantityColumn(index);
      const endPadding = isQuantity ? quantityEndPadding : cellPadding;
      const lines: string[] = doc.splitTextToSize(header, widths[index] - cellPadding - endPadding);
      if (isQuantity) {
        doc.text(lines, x + widths[index] - quantityEndPadding, y, { align: "right" });
      } else {
        doc.text(lines, x + cellPadding, y);
      }
      lineCount = Math.max(lineCount, lines.length);
      x += widths[index];
    });
    y += Math.max(minRowHeight, lineCount * lineHeight + 8);
    doc.line(margin, y - 8, pageWidth - margin, y - 8);
    doc.setFont("helvetica", "normal");
  };

  const layoutQuantity = (value: ItemMasterPdfQuantity, width: number): PdfQuantityCell => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(bodySize);
    const quantityWidth = doc.getTextWidth(value.quantity);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(unitSize);
    const unitWidth = value.unit ? doc.getTextWidth(value.unit) : 0;
    const unitFits = !value.unit || quantityWidth + unitGap + unitWidth <= width;
    const unitLines: string[] = unitFits ? [] : doc.splitTextToSize(value.unit, width);

    doc.setFont("helvetica", "normal");
    let subtextLines: string[] = [];
    let subtextFontSize = subtextSize;
    if (value.equivalent) {
      const equivalent = value.equivalent.replace(/\s+/g, " ");
      for (let size = subtextSize; size >= minSubtextSize; size -= 0.5) {
        doc.setFontSize(size);
        if (doc.getTextWidth(equivalent) <= width) {
          subtextLines = [equivalent];
          subtextFontSize = size;
          break;
        }
      }
      if (subtextLines.length === 0) {
        doc.setFontSize(subtextSize);
        subtextLines = doc.splitTextToSize(equivalent, width);
      }
    }

    return {
      kind: "quantity",
      quantity: value.quantity,
      quantityWidth,
      unit: value.unit,
      unitWidth,
      unitLines,
      subtextLines,
      subtextFontSize,
    };
  };

  const layoutText = (text: string, itemCode: XlsxCellValue, index: number): PdfTextCell => {
    const isItemName = index === 0;
    const base = isItemName ? text.replace(/\s+/g, " ").trim() : text;
    const subtext = isItemName
      ? String(itemCode ?? "")
          .replace(/\s+/g, " ")
          .trim()
      : "";
    const fontStyle = isItemName ? "bold" : "normal";
    const width = widths[index] - cellPadding * 2;
    doc.setFont("helvetica", fontStyle);
    doc.setFontSize(bodySize);
    const wrappedBase: string[] = doc.splitTextToSize(base, width);
    const baseLines = isItemName ? wrappedBase : wrappedBase.slice(0, 2);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(subtextSize);
    const subtextLines: string[] = subtext ? doc.splitTextToSize(subtext, width) : [];
    return { kind: "text", baseLines, subtextLines, fontStyle };
  };

  const lineCountOf = (cell: PdfTextCell | PdfQuantityCell) =>
    cell.kind === "quantity"
      ? 1 + cell.unitLines.length + cell.subtextLines.length
      : cell.baseLines.length + cell.subtextLines.length;

  const drawQuantity = (cell: PdfQuantityCell, right: number) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(bodySize);
    doc.setTextColor(0);
    if (cell.unitLines.length === 0) {
      const unitSpace = cell.unit ? unitGap + cell.unitWidth : 0;
      const start = right - cell.quantityWidth - unitSpace;
      doc.text(cell.quantity, start, y);
      if (cell.unit) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(unitSize);
        doc.text(cell.unit, start + cell.quantityWidth + unitGap, y - unitBaselineOffset);
      }
    } else {
      doc.text(cell.quantity, right, y, { align: "right" });
      doc.setFont("helvetica", "bold");
      doc.setFontSize(unitSize);
      doc.text(cell.unitLines, right, y + lineHeight, {
        align: "right",
        lineHeightFactor: lineHeight / unitSize,
      });
    }
    if (cell.subtextLines.length > 0) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(cell.subtextFontSize);
      doc.setTextColor(100);
      doc.text(cell.subtextLines, right, y + (1 + cell.unitLines.length) * lineHeight, {
        align: "right",
        lineHeightFactor: lineHeight / cell.subtextFontSize,
      });
    }
  };

  const drawText = (cell: PdfTextCell, left: number) => {
    doc.setFont("helvetica", cell.fontStyle);
    doc.setFontSize(bodySize);
    doc.setTextColor(0);
    doc.text(cell.baseLines, left, y, { lineHeightFactor: lineHeight / bodySize });
    if (cell.subtextLines.length > 0) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(subtextSize);
      doc.setTextColor(100);
      doc.text(cell.subtextLines, left, y + cell.baseLines.length * lineHeight, {
        lineHeightFactor: lineHeight / subtextSize,
      });
    }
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
    const pdfItemCode = isPdfQuantity(itemCode) ? null : itemCode;
    const cells = values.map((value, index) =>
      isPdfQuantity(value)
        ? layoutQuantity(value, widths[index] - cellPadding - quantityEndPadding)
        : layoutText(String(value ?? ""), pdfItemCode, index)
    );
    const lineCount = Math.max(...cells.map(lineCountOf));
    const rowHeight = Math.max(minRowHeight, lineCount * lineHeight + 4);
    if (y + rowHeight > pageHeight - margin) {
      doc.addPage();
      y = margin;
      drawColumnHeaders();
    }

    let x = margin;
    cells.forEach((cell, index) => {
      if (cell.kind === "quantity") {
        drawQuantity(cell, x + widths[index] - quantityEndPadding);
      } else {
        drawText(cell, x + cellPadding);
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
