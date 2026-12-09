export type XlsxCellValue = string | number | boolean | null | undefined;

const bodyFormats = ["text", "quantity", "price", "wholeQuantity"] as const;
type XlsxBodyFormat = (typeof bodyFormats)[number];
type XlsxColumnFormat = Exclude<XlsxBodyFormat, "wholeQuantity">;
export type XlsxColumn = {
  width: number;
  format: XlsxColumnFormat;
};

type XlsxTable = {
  sheetName: string;
  headers: string[];
  rows: XlsxCellValue[][];
  quantityUnitCodes: readonly string[];
  columns: readonly XlsxColumn[];
  frozenColumns: number;
};

type XlsxUnitFormats = Map<string, { id: number; code: string; styleIndex: number }>;

const textEncoder = new TextEncoder();
const bodyFont = "Calibri";
const bodyLineHeight = 14;
const bodyRowHeight = 24;
const headerRowHeight = 32;
const maxRowHeight = 409;
const bodyFillIds = [0, 3];
const baseCellStyleCount = 2 + bodyFormats.length * bodyFillIds.length;
const fractionalQuantityFormat = "#,##0.####";
const fractionalQuantityFormatId = 164;

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(data: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function xmlEscape(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function columnName(index: number) {
  let result = "";
  let current = index + 1;
  while (current > 0) {
    const remainder = (current - 1) % 26;
    result = String.fromCharCode(65 + remainder) + result;
    current = Math.floor((current - 1) / 26);
  }
  return result;
}

const estimateTextWidth = (text: string) => text.replace(/[^\u0000-\u00ff]|[MW]/g, "00").length;

function estimateLineCount(text: string, width: number) {
  // Excel's width is measured in digits. Allow room for the indent and wide glyphs.
  const available = Math.max(1, width - 4);
  let count = 0;
  for (const line of text.split(/\r?\n/)) {
    let used = 0;
    count += 1;
    for (const word of line.match(/\S+/g) ?? []) {
      const wordWidth = estimateTextWidth(word);
      if (used > 0 && used + 1 + wordWidth > available) {
        count += 1;
        used = 0;
      }
      if (wordWidth > available) {
        count += Math.ceil(wordWidth / available) - 1;
        used = wordWidth % available || available;
      } else {
        used += used > 0 ? wordWidth + 1 : wordWidth;
      }
    }
  }
  return count;
}

const textXml = (value: string) => `<t xml:space="preserve">${xmlEscape(value)}</t>`;

function inlineTextXml(text: string, format: XlsxColumnFormat) {
  const previewStart = format === "quantity" ? text.indexOf("\n") : -1;
  if (previewStart < 0) return textXml(text);

  return [
    `<r><rPr><rFont val="${bodyFont}"/><b/><sz val="11"/><color rgb="FF0F172A"/></rPr>${textXml(text.slice(0, previewStart))}</r>`,
    `<r><rPr><rFont val="${bodyFont}"/><sz val="9"/><color rgb="FF475569"/></rPr>${textXml(text.slice(previewStart))}</r>`,
  ].join("");
}

function getQuantityUnitStyle(
  unitFormats: XlsxUnitFormats,
  unit: string,
  whole: boolean,
  stripe: number
) {
  const key = (whole ? "0" : "1") + unit;
  let unitFormat = unitFormats.get(key);
  if (!unitFormat) {
    // Quote literal text, escaping embedded quotes outside the quoted spans.
    const suffix = (" " + unit)
      .split('"')
      .map((part) => '"' + part + '"')
      .join('\\"');
    unitFormat = {
      id: fractionalQuantityFormatId + 1 + unitFormats.size,
      code: (whole ? "#,##0" : fractionalQuantityFormat) + suffix,
      styleIndex: baseCellStyleCount + unitFormats.size * bodyFillIds.length,
    };
    unitFormats.set(key, unitFormat);
  }
  return unitFormat.styleIndex + stripe;
}

function createWorksheetXml(
  { headers, rows, quantityUnitCodes, columns, frozenColumns }: XlsxTable,
  unitFormats: XlsxUnitFormats
) {
  const columnWidths = columns.map(({ width }) => width);
  const quantityWidthFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 });
  const range = `A1:${columnName(headers.length - 1)}${rows.length + 1}`;
  const firstScrollableCell = `${columnName(frozenColumns)}2`;
  const headerHeight = Math.max(
    headerRowHeight,
    ...headers.map(
      (header, index) => estimateLineCount(header, columns[index].width - 2) * bodyLineHeight + 8
    )
  );
  const headerCells = headers
    .map(
      (header, index) =>
        `<c r="${columnName(index)}1" s="1" t="inlineStr"><is>${textXml(header)}</is></c>`
    )
    .join("");
  const bodyRows = rows
    .map((row, rowIndex) => {
      const rowNumber = rowIndex + 2;
      const unit = quantityUnitCodes[rowIndex];
      const stripe = rowIndex % bodyFillIds.length;
      let lineCount = 1;
      const cells = row
        .map((cell, columnIndex) => {
          const { format, width } = columns[columnIndex];
          const ref = `${columnName(columnIndex)}${rowNumber}`;
          const cellFormat =
            format === "quantity" && typeof cell === "number" && Number.isInteger(cell)
              ? "wholeQuantity"
              : format;
          let style = 2 + bodyFormats.indexOf(cellFormat) + stripe * bodyFormats.length;
          if (format === "quantity" && typeof cell === "number" && unit) {
            style = getQuantityUnitStyle(unitFormats, unit, cellFormat === "wholeQuantity", stripe);
            // Numeric display formats do not wrap. Widen only when a formatted quantity needs room.
            const label = quantityWidthFormatter.format(cell) + " " + unit;
            columnWidths[columnIndex] = Math.max(
              columnWidths[columnIndex],
              estimateTextWidth(label) + 4
            );
          }
          const attributes = `r="${ref}" s="${style}"`;
          if (cell === null || cell === undefined) {
            return `<c ${attributes}/>`;
          }
          if (typeof cell === "number") {
            return `<c ${attributes}><v>${Number.isFinite(cell) ? cell : 0}</v></c>`;
          }
          if (typeof cell === "boolean") {
            return `<c ${attributes} t="b"><v>${cell ? 1 : 0}</v></c>`;
          }
          lineCount = Math.max(lineCount, estimateLineCount(cell, width));
          return `<c ${attributes} t="inlineStr"><is>${inlineTextXml(cell, format)}</is></c>`;
        })
        .join("");
      const height = Math.min(
        maxRowHeight,
        Math.max(bodyRowHeight, lineCount * bodyLineHeight + 8)
      );
      return `<row r="${rowNumber}" ht="${height}" customHeight="1">${cells}</row>`;
    })
    .join("");

  const columnWidthsXml = columnWidths
    .map(
      (width, index) =>
        `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`
    )
    .join("");
  const activePane = frozenColumns > 0 ? "bottomRight" : "bottomLeft";

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>
  <dimension ref="${range}"/>
  <sheetViews><sheetView showGridLines="0" workbookViewId="0">
    <pane xSplit="${frozenColumns}" ySplit="1" topLeftCell="${firstScrollableCell}" activePane="${activePane}" state="frozen"/>
    <selection pane="${activePane}" activeCell="${firstScrollableCell}" sqref="${firstScrollableCell}"/>
  </sheetView></sheetViews>
  <sheetFormatPr defaultRowHeight="${bodyRowHeight}"/>
  <cols>${columnWidthsXml}</cols>
  <sheetData><row r="1" ht="${headerHeight}" customHeight="1">${headerCells}</row>${bodyRows}</sheetData>
  <autoFilter ref="${range}"/>
  <pageMargins left="0.3" right="0.3" top="0.45" bottom="0.45" header="0.2" footer="0.2"/>
  <pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/>
</worksheet>`;
}

function bodyStyleXml(numberFormatId: number, fillId: number, align: "left" | "right") {
  return `<xf numFmtId="${numberFormatId}" fontId="0" fillId="${fillId}" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="${align}" vertical="center" indent="1" wrapText="1"/></xf>`;
}

function createStylesXml(unitFormats: XlsxUnitFormats) {
  const formatIds: Record<XlsxBodyFormat, number> = {
    text: 0,
    quantity: fractionalQuantityFormatId,
    price: 4,
    wholeQuantity: 3,
  };
  const bodyStyles = bodyFillIds.flatMap((fillId) =>
    bodyFormats.map((format) =>
      bodyStyleXml(formatIds[format], fillId, format === "text" ? "left" : "right")
    )
  );
  const numberFormats = [
    `<numFmt numFmtId="${fractionalQuantityFormatId}" formatCode="${fractionalQuantityFormat}"/>`,
  ];
  for (const { id, code } of unitFormats.values()) {
    numberFormats.push(`<numFmt numFmtId="${id}" formatCode="${xmlEscape(code)}"/>`);
    bodyStyles.push(...bodyFillIds.map((fillId) => bodyStyleXml(id, fillId, "right")));
  }

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="${numberFormats.length}">${numberFormats.join("")}</numFmts>
  <fonts count="2">
    <font><sz val="11"/><color rgb="FF0F172A"/><name val="${bodyFont}"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="${bodyFont}"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF4C1D95"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF5F3FF"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="2"><border/><border><bottom style="thin"><color rgb="FFE2E8F0"/></bottom></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="${2 + bodyStyles.length}">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1" wrapText="1"/></xf>
    ${bodyStyles.join("")}
  </cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
}

function writeUint16(view: DataView, offset: number, value: number) {
  view.setUint16(offset, value, true);
}

function writeUint32(view: DataView, offset: number, value: number) {
  view.setUint32(offset, value, true);
}

function concatBytes(chunks: Uint8Array[]) {
  const length = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const output = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.length;
  }
  return output;
}

function createLocalFileHeader(fileName: Uint8Array, data: Uint8Array, crc: number) {
  const header = new Uint8Array(30 + fileName.length);
  const view = new DataView(header.buffer);
  writeUint32(view, 0, 0x04034b50);
  writeUint16(view, 4, 20);
  writeUint16(view, 6, 0x0800);
  writeUint16(view, 8, 0);
  writeUint16(view, 10, 0);
  writeUint16(view, 12, 0);
  writeUint32(view, 14, crc);
  writeUint32(view, 18, data.length);
  writeUint32(view, 22, data.length);
  writeUint16(view, 26, fileName.length);
  writeUint16(view, 28, 0);
  header.set(fileName, 30);
  return header;
}

function createCentralDirectoryHeader(
  fileName: Uint8Array,
  data: Uint8Array,
  crc: number,
  localHeaderOffset: number
) {
  const header = new Uint8Array(46 + fileName.length);
  const view = new DataView(header.buffer);
  writeUint32(view, 0, 0x02014b50);
  writeUint16(view, 4, 20);
  writeUint16(view, 6, 20);
  writeUint16(view, 8, 0x0800);
  writeUint16(view, 10, 0);
  writeUint16(view, 12, 0);
  writeUint16(view, 14, 0);
  writeUint32(view, 16, crc);
  writeUint32(view, 20, data.length);
  writeUint32(view, 24, data.length);
  writeUint16(view, 28, fileName.length);
  writeUint16(view, 30, 0);
  writeUint16(view, 32, 0);
  writeUint16(view, 34, 0);
  writeUint16(view, 36, 0);
  writeUint32(view, 38, 0);
  writeUint32(view, 42, localHeaderOffset);
  header.set(fileName, 46);
  return header;
}

function createEndOfCentralDirectory(
  fileCount: number,
  centralDirectorySize: number,
  offset: number
) {
  const header = new Uint8Array(22);
  const view = new DataView(header.buffer);
  writeUint32(view, 0, 0x06054b50);
  writeUint16(view, 4, 0);
  writeUint16(view, 6, 0);
  writeUint16(view, 8, fileCount);
  writeUint16(view, 10, fileCount);
  writeUint32(view, 12, centralDirectorySize);
  writeUint32(view, 16, offset);
  writeUint16(view, 20, 0);
  return header;
}

export function createXlsxWorkbookBlob(table: XlsxTable) {
  if (table.quantityUnitCodes.length !== table.rows.length) {
    throw new Error("Each workbook row needs a corresponding quantity unit code");
  }
  const sheetName = table.sheetName.slice(0, 31) || "Sheet1";
  const printHeaders = xmlEscape(`'${sheetName.replaceAll("'", "''")}'!$1:$1`);
  const unitFormats: XlsxUnitFormats = new Map();
  const worksheetXml = createWorksheetXml(table, unitFormats);
  const files = [
    {
      path: "[Content_Types].xml",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`,
    },
    {
      path: "_rels/.rels",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`,
    },
    {
      path: "xl/workbook.xml",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <bookViews><workbookView/></bookViews>
  <sheets><sheet name="${xmlEscape(sheetName)}" sheetId="1" r:id="rId1"/></sheets>
  <definedNames><definedName name="_xlnm.Print_Titles" localSheetId="0">${printHeaders}</definedName></definedNames>
</workbook>`,
    },
    {
      path: "xl/_rels/workbook.xml.rels",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`,
    },
    {
      path: "xl/styles.xml",
      content: createStylesXml(unitFormats),
    },
    {
      path: "xl/worksheets/sheet1.xml",
      content: worksheetXml,
    },
  ];

  const localChunks: Uint8Array[] = [];
  const centralChunks: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const fileName = textEncoder.encode(file.path);
    const data = textEncoder.encode(file.content);
    const crc = crc32(data);
    const localHeader = createLocalFileHeader(fileName, data, crc);
    localChunks.push(localHeader, data);
    centralChunks.push(createCentralDirectoryHeader(fileName, data, crc, offset));
    offset += localHeader.length + data.length;
  }

  const centralDirectory = concatBytes(centralChunks);
  const endOfCentralDirectory = createEndOfCentralDirectory(
    files.length,
    centralDirectory.length,
    offset
  );
  const workbook = concatBytes([...localChunks, centralDirectory, endOfCentralDirectory]);

  return new Blob([workbook], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}
