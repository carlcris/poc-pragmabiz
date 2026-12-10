import { expect, it } from "vitest";
import { extractReceivingScanCandidates, parseReceivingScan } from "./receiving-scan";

const itemId = "d4265043-e884-4277-b993-6ffd9abe6b4e";
const unitId = "d1a40f72-d60e-43dc-8196-d7dd7fd09bf1";
const locationId = "da9d95bd-ad36-4c43-970f-86b25b984c0b";

it.each(["5350264021", "0005350264021", "true", "null", '"5350264021"', '["5350264021"]'])(
  "preserves %s as a raw barcode lookup without interpreting JSON primitives or arrays as labels",
  (scan) => {
    expect(parseReceivingScan(`  ${scan}  `)).toEqual({
      qrCode: scan,
      boxId: scan,
      itemId: null,
      itemUnitOptionId: null,
      qty: null,
      batchNumber: null,
      locationId: null,
    });
    expect(extractReceivingScanCandidates(scan)).toContain(scan);
  }
);

it("preserves the box and item identities on structured labels", () => {
  const qrCode = JSON.stringify({
    box: "BOX-3",
    itemId,
    unitOptionId: unitId,
    quantity: "2",
    batchNumber: " BATCH-A ",
    location: locationId,
  });

  expect(parseReceivingScan(qrCode)).toEqual({
    qrCode,
    boxId: "BOX-3",
    itemId,
    itemUnitOptionId: unitId,
    qty: 2,
    batchNumber: "BATCH-A",
    locationId,
  });
  expect(extractReceivingScanCandidates(qrCode)).toContain("BOX-3");
});

it("uses the canonical batch label as the scan reference for unencoded and encoded labels", () => {
  const qrCode = JSON.stringify({ itemId, batchNumber: "BATCH-B" });
  for (const scan of [qrCode, encodeURIComponent(qrCode)]) {
    expect(parseReceivingScan(scan)).toEqual({
      qrCode,
      boxId: qrCode,
      itemId,
      itemUnitOptionId: null,
      qty: 1,
      batchNumber: "BATCH-B",
      locationId: null,
    });
  }
});
