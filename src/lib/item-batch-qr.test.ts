import { describe, expect, it } from "vitest";
import { parseItemBatchQr, serializeItemBatchQr } from "./item-batch-qr";
import { generateQRCode } from "./barcode";

const identity = { itemId: "11111111-1111-4111-8111-111111111111", batchNumber: "BATCH-A" };
const legacyLabel = {
  id: "batch-47c6ccc9-7be6-40b2-b35b-ce32f77a6efc-416c8752-bb70-4477-9260-bfd0065c1adb",
  batchNumber: "Z669",
  itemId: "016e73c7-fa47-4765-be36-c95ac4360c46",
  item: "PM1001BK00",
  box: 1,
  qty: 144,
  date: "2026-09-08T00:00:00+00:00",
  location: "49c5ffd2-dfb0-453b-bc75-457d5e26ff6b",
  batchLocationSku: "1984653476",
};

describe("location-independent item-batch QR", () => {
  it("serializes exactly item and batch and parses the printed identity", () => {
    const encoded = serializeItemBatchQr(identity);
    expect(JSON.parse(encoded)).toEqual(identity);
    expect(parseItemBatchQr(encoded)).toEqual(identity);
    expect(parseItemBatchQr(encoded, { allowLegacyMetadata: true })).toEqual(identity);
  });

  it("uses only the item and batch from an existing printed label during picking", () => {
    const raw = JSON.stringify(legacyLabel);
    const { itemId, batchNumber } = legacyLabel;
    expect(parseItemBatchQr(raw, { allowLegacyMetadata: true })).toEqual({ itemId, batchNumber });
    expect(parseItemBatchQr(raw)).toBeNull();
    expect(JSON.parse(serializeItemBatchQr(legacyLabel))).toEqual({ itemId, batchNumber });
  });

  it("accepts printed labels with container and seal information during picking", () => {
    const raw = JSON.stringify({ ...legacyLabel, container: "CONT-1", seal: "SEAL-1" });
    expect(parseItemBatchQr(raw, { allowLegacyMetadata: true })).toEqual({
      itemId: legacyLabel.itemId,
      batchNumber: legacyLabel.batchNumber,
    });
  });

  it.each([
    ["a plain stock SKU", "1234567890"],
    ["malformed JSON", "{"],
    ["null", "null"],
    ["an array", "[]"],
    ["an empty object", "{}"],
    ["a missing batch", JSON.stringify({ itemId: identity.itemId })],
    [
      "a missing item ID",
      JSON.stringify({ batchNumber: identity.batchNumber, batchLocationSku: "1984653476" }),
    ],
    ["a blank batch", JSON.stringify({ ...legacyLabel, batchNumber: " " })],
    ["a numeric batch", JSON.stringify({ ...legacyLabel, batchNumber: 123 })],
    ["an invalid item ID", JSON.stringify({ ...legacyLabel, itemId: "ITEM-A" })],
    ["a batch over 100 characters", JSON.stringify({ ...identity, batchNumber: "A".repeat(101) })],
    ["a payload over 1000 characters", JSON.stringify({ ...legacyLabel, item: "A".repeat(1000) })],
  ])("rejects %s even when allowing older labels", (_description, raw) => {
    expect(parseItemBatchQr(raw)).toBeNull();
    expect(parseItemBatchQr(raw, { allowLegacyMetadata: true })).toBeNull();
  });
  it("prints identical QR images regardless of label quantity or item display name", async () => {
    const label = { ...identity, itemCode: "ITEM-A", itemName: "Item A", qtyPerBox: 1 };
    expect(await generateQRCode(label)).toBe(
      await generateQRCode({ ...label, itemName: "Updated name", qtyPerBox: 12 })
    );
  });
});
