import { describe, expect, it } from "vitest";
import { itemCategoryExpirationSchema } from "./item-category-expiration";

describe("category expiration settings", () => {
  it.each([
    { expirationDuration: 36500, expirationUnit: "days" },
    { expirationDuration: 1200, expirationUnit: "months" },
    { expirationDuration: 100, expirationUnit: "years" },
    { expirationDuration: null, expirationUnit: null },
  ])("accepts a bounded duration or a disabled pair %j", (body) => {
    expect(itemCategoryExpirationSchema.safeParse(body).success).toBe(true);
  });

  it.each([
    {},
    { expirationDuration: 1 },
    { expirationDuration: null, expirationUnit: "years" },
    { expirationDuration: 1, expirationUnit: null },
    { expirationDuration: 1, expirationUnit: "weeks" },
    { expirationDuration: 0, expirationUnit: "days" },
    { expirationDuration: -1, expirationUnit: "months" },
    { expirationDuration: 1.5, expirationUnit: "years" },
    { expirationDuration: "1", expirationUnit: "years" },
    { expirationDuration: 36501, expirationUnit: "days" },
    { expirationDuration: 1201, expirationUnit: "months" },
    { expirationDuration: 101, expirationUnit: "years" },
    { expirationDuration: null, expirationUnit: null, companyId: "other" },
  ])("rejects malformed, unbounded, or identity-bearing input %j", (body) => {
    expect(itemCategoryExpirationSchema.safeParse(body).success).toBe(false);
  });
});
