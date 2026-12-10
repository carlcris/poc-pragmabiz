import { parseItemBatchQr, serializeItemBatchQr } from "../item-batch-qr";

export type ParsedReceivingScan = {
  qrCode: string;
  boxId: string | null;
  itemId: string | null;
  itemUnitOptionId: string | null;
  qty: number | null;
  batchNumber: string | null;
  locationId: string | null;
};

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const readScanText = (value: unknown) =>
  typeof value === "string" && value.trim() ? value.trim() : null;

const readScanUuid = (value: unknown) => {
  const text = readScanText(value);
  return text && uuidPattern.test(text) ? text : null;
};

const scanRepresentations = (raw: string) => {
  const trimmed = raw.trim();
  try {
    const decoded = decodeURIComponent(trimmed);
    return decoded === trimmed ? [trimmed] : [trimmed, decoded];
  } catch {
    return [trimmed];
  }
};

const readScanRecord = (value: string): Record<string, unknown> | null => {
  try {
    const parsed: unknown = JSON.parse(value);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
};

export function extractReceivingScanCandidates(rawScan: string) {
  const representations = scanRepresentations(rawScan);
  const values = new Set(representations.filter(Boolean));
  const identityFields = ["id", "itemId", "item", "itemCode", "code", "barcode", "boxId", "box"];
  for (const representation of representations) {
    const record = readScanRecord(representation);
    if (!record) continue;
    for (const field of identityFields) {
      const text = readScanText(record[field]);
      if (text) values.add(text);
    }
  }
  for (const token of rawScan.trim().split(/[\s|,;]+/g)) {
    if (token) values.add(token);
  }
  return values;
}

export function parseReceivingScan(rawScan: string): ParsedReceivingScan {
  for (const candidate of scanRepresentations(rawScan)) {
    const itemBatch = parseItemBatchQr(candidate);
    if (itemBatch) {
      // Repeated item-batch labels use the same scan reference for auditing.
      const reference = serializeItemBatchQr(itemBatch);
      return {
        qrCode: reference,
        boxId: reference,
        itemId: itemBatch.itemId,
        itemUnitOptionId: null,
        qty: 1,
        batchNumber: itemBatch.batchNumber,
        locationId: null,
      };
    }

    const record = readScanRecord(candidate);
    if (!record) continue;
    const quantity = record.qty ?? record.quantity ?? record.totalQty ?? record.boxQty;
    const qty =
      typeof quantity === "number"
        ? quantity
        : typeof quantity === "string"
          ? parseFloat(quantity)
          : null;
    return {
      qrCode: candidate,
      boxId: readScanText(record.boxId) ?? readScanText(record.box) ?? readScanText(record.id),
      itemId: readScanUuid(record.itemId),
      itemUnitOptionId: readScanUuid(record.itemUnitOptionId) ?? readScanUuid(record.unitOptionId),
      qty: qty !== null && Number.isFinite(qty) && qty > 0 ? qty : null,
      batchNumber: readScanText(record.batchNumber),
      locationId: readScanUuid(record.locationId) ?? readScanUuid(record.location),
    };
  }

  const qrCode = rawScan.trim();
  return {
    qrCode,
    boxId: qrCode || null,
    itemId: null,
    itemUnitOptionId: null,
    qty: null,
    batchNumber: null,
    locationId: null,
  };
}
