import { describe, expect, it } from "vitest";
import { createStockAdjustmentLineItemSchema } from "./line-item-schema";
import { getCategoryExpirationDate, getNewBatchDateFields } from "./new-batch-date-fields";
import type { ItemCategoryExpirationUnit } from "@/types/item-category";

describe("category expiration preview", () => {
  it.each<[string, number, ItemCategoryExpirationUnit, string]>([
    ["2026-11-27", 1, "years", "2027-11-27"],
    ["2024-02-29", 1, "years", "2025-02-28"],
    ["2026-01-31", 1, "months", "2026-02-28"],
    ["2023-11-30", 3, "months", "2024-02-29"],
    ["2026-12-31", 1, "days", "2027-01-01"],
    ["2026-02-29", 1, "years", ""],
    ["", 1, "years", ""],
  ])("adds to %s a duration of %i %s for %s", (received, duration, unit, expected) => {
    expect(
      getCategoryExpirationDate({ expirationDuration: duration, expirationUnit: unit }, received)
    ).toBe(expected);
  });

  it("leaves the date empty for uncategorized items and disabled category settings", () => {
    expect(getCategoryExpirationDate(null, "2026-11-27")).toBe("");
    expect(
      getCategoryExpirationDate({ expirationDuration: null, expirationUnit: null }, "2026-11-27")
    ).toBe("");
  });
});

describe("stock adjustment draft batch date payload", () => {
  const schema = createStockAdjustmentLineItemSchema((key) => key, "quantityError");
  const newBatch = {
    itemId: "item",
    batchEntryMode: "new",
    batchCode: "Z00129273",
    batchReceivedAt: "2026-11-27",
    batchExpirationDate: "2027-11-27",
    batchExpirationDateOverridden: false,
    uomId: "unit",
    currentQty: 0,
    adjustedQty: 1,
    adjustmentAmount: 1,
    adjustmentType: "add",
    unitCost: 1,
  };

  it("omits the preview date so the database uses the current category setting", () => {
    expect(getNewBatchDateFields(schema.parse(newBatch))).toStrictEqual({
      batchReceivedDate: "2026-11-27",
    });
  });

  it.each([
    ["", null],
    ["2028-01-01", "2028-01-01"],
  ])("preserves manual expiration input %j across validation and save", (entered, expected) => {
    const line = schema.parse({
      ...newBatch,
      batchExpirationDate: entered,
      batchExpirationDateOverridden: true,
    });
    expect(getNewBatchDateFields(line)).toStrictEqual({
      batchReceivedDate: "2026-11-27",
      batchExpirationDate: expected,
    });
  });

  it.each([{ itemBatchId: "batch" }, { itemBatchLocationId: "location" }])(
    "omits date fields when referencing an existing batch via %o",
    (batchReference) => {
      expect(
        getNewBatchDateFields({
          ...newBatch,
          ...batchReference,
          batchExpirationDateOverridden: true,
        })
      ).toStrictEqual({});
    }
  );
});
