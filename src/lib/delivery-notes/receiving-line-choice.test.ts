import { expect, it } from "vitest";
import { readReceivingLineChoice } from "./receiving-line-choice";

const code = "DELIVERY_NOTE_RECEIVING_LINE_AMBIGUOUS";
const identity = {
  itemId: "same-item",
  itemUnitOptionId: "box-option",
  batchNumber: "JAN-LOT",
  locationId: "source-location",
};

it("keeps the exact scan identity when the receiver needs to choose a line", () => {
  expect(readReceivingLineChoice({ code, details: { ...identity, unrelated: true } })).toEqual(
    identity
  );
});

it("allows a unit barcode to identify only the item", () => {
  const details = {
    itemId: "same-item",
    itemUnitOptionId: null,
    batchNumber: null,
    locationId: null,
  };
  expect(readReceivingLineChoice({ code, details })).toEqual(details);
});

it.each([
  ["ordinary error", new Error("Scan failed")],
  ["wrong batch error", { code: "DELIVERY_NOTE_RECEIVING_BATCH_MISMATCH", details: identity }],
  ["missing details", { code }],
  ["non-object details", { code, details: "same-item" }],
  ["missing item", { code, details: { ...identity, itemId: null } }],
  ["missing unit", { code, details: { ...identity, itemUnitOptionId: undefined } }],
  ["invalid batch", { code, details: { ...identity, batchNumber: 1 } }],
  ["invalid location", { code, details: { ...identity, locationId: {} } }],
])("does not open the chooser on %s", (_scenario, payload) => {
  expect(readReceivingLineChoice(payload)).toBeNull();
});
