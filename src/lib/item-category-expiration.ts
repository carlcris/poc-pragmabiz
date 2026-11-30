import { z } from "zod";

export const ITEM_CATEGORY_EXPIRATION_LIMITS = {
  days: 36500,
  months: 1200,
  years: 100,
} as const;

export const itemCategoryExpirationSchema = z.discriminatedUnion("expirationUnit", [
  z
    .object({
      expirationDuration: z.int().min(1).max(ITEM_CATEGORY_EXPIRATION_LIMITS.days),
      expirationUnit: z.literal("days"),
    })
    .strict(),
  z
    .object({
      expirationDuration: z.int().min(1).max(ITEM_CATEGORY_EXPIRATION_LIMITS.months),
      expirationUnit: z.literal("months"),
    })
    .strict(),
  z
    .object({
      expirationDuration: z.int().min(1).max(ITEM_CATEGORY_EXPIRATION_LIMITS.years),
      expirationUnit: z.literal("years"),
    })
    .strict(),
  z.object({ expirationDuration: z.null(), expirationUnit: z.null() }).strict(),
]);

export const ITEM_CATEGORY_EXPIRATION_ERROR_CODES = [
  "CATEGORY_EXPIRATION_INVALID",
  "CATEGORY_EXPIRATION_UNAUTHORIZED",
  "CATEGORY_EXPIRATION_FORBIDDEN",
  "CATEGORY_EXPIRATION_NOT_FOUND",
  "CATEGORY_EXPIRATION_FAILED",
] as const;

export type ItemCategoryExpirationErrorCode = (typeof ITEM_CATEGORY_EXPIRATION_ERROR_CODES)[number];
