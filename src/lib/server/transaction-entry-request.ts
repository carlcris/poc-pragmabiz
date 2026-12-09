import { NextRequest, NextResponse } from "next/server";
import type { Json } from "@/types/database.types";
import type { Resource } from "@/constants/resources";
import { checkPermissionForUser } from "@/lib/auth/checkPermission";
import { requireRequestContext } from "@/lib/auth/requestContext";
import { transactionEntryErrorResponse } from "./transaction-entry-errors";

const MAX_BODY_BYTES = 1024 * 1024;
const MAX_LINES = 500;
type JsonObject = { [key: string]: Json | undefined };

const isObject = (value: Json): value is JsonObject =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const pick = (value: JsonObject, keys: readonly string[]): JsonObject =>
  Object.fromEntries(Object.entries(value).filter(([key]) => keys.includes(key)));

export async function requireTransactionEntryContext(
  resource: Resource,
  action: "create" | "edit"
) {
  const context = await requireRequestContext();
  if ("status" in context) {
    return transactionEntryErrorResponse(
      context.status === 401 ? "TRANSACTION_ENTRY_UNAUTHORIZED" : "TRANSACTION_ENTRY_FORBIDDEN"
    );
  }
  if (!context.currentBusinessUnitId)
    return transactionEntryErrorResponse("TRANSACTION_ENTRY_INVALID");
  const allowed = await checkPermissionForUser(
    {
      id: context.userId,
      companyId: context.companyId,
      businessUnitId: context.currentBusinessUnitId,
    },
    resource,
    action
  );
  return allowed
    ? { ...context, currentBusinessUnitId: context.currentBusinessUnitId }
    : transactionEntryErrorResponse("TRANSACTION_ENTRY_FORBIDDEN");
}

export async function readTransactionEntryPayload(
  request: NextRequest,
  options: {
    keys: readonly string[];
    lineKey: "items" | "lineItems";
    lineKeys: readonly string[];
    requireLines: boolean;
    forbiddenKeys?: readonly string[];
    rejectUnknownKeys?: boolean;
    paymentKeys?: readonly string[];
    requirePayments?: boolean;
  }
): Promise<JsonObject | NextResponse> {
  const invalid = () => transactionEntryErrorResponse("TRANSACTION_ENTRY_INVALID");
  if (!request.body || Number(request.headers.get("content-length")) > MAX_BODY_BYTES)
    return invalid();
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        void reader.cancel();
        return invalid();
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  let body: Json;
  try {
    body = JSON.parse(Buffer.concat(chunks).toString("utf8")) as Json;
  } catch {
    return invalid();
  }
  if (
    !isObject(body) ||
    options.forbiddenKeys?.some((key) => key in body) ||
    (options.rejectUnknownKeys && Object.keys(body).some((key) => !options.keys.includes(key)))
  )
    return invalid();
  const payload = pick(body, options.keys);
  const lines = body[options.lineKey];
  if (lines === undefined && !options.requireLines) return payload;
  if (
    !Array.isArray(lines) ||
    lines.length === 0 ||
    lines.length > MAX_LINES ||
    !lines.every(isObject)
  ) {
    return invalid();
  }
  if (
    options.rejectUnknownKeys &&
    lines.some((line) => Object.keys(line).some((key) => !options.lineKeys.includes(key)))
  )
    return invalid();
  payload[options.lineKey] = lines.map((line) => pick(line, options.lineKeys));
  if (options.requirePayments && !("payments" in payload)) return invalid();
  if ("payments" in payload) {
    const paymentKeys = options.paymentKeys ?? ["method", "amount", "reference"];
    if (
      !Array.isArray(payload.payments) ||
      payload.payments.length === 0 ||
      payload.payments.length > 20 ||
      !payload.payments.every(isObject)
    )
      return invalid();
    if (
      options.rejectUnknownKeys &&
      payload.payments.some((payment) =>
        Object.keys(payment).some((key) => !paymentKeys.includes(key))
      )
    )
      return invalid();
    payload.payments = payload.payments.map((payment) => pick(payment, paymentKeys));
  }
  return payload;
}

export const PURCHASE_ORDER_ENTRY_KEYS = [
  "supplierId",
  "orderDate",
  "expectedDeliveryDate",
  "deliveryAddress",
  "deliveryAddressLine2",
  "deliveryCity",
  "deliveryState",
  "deliveryCountry",
  "deliveryPostalCode",
  "notes",
  "discountAmount",
  "taxAmount",
  "items",
  "status",
] as const;
export const PURCHASE_ORDER_LINE_KEYS = [
  "itemId",
  "quantity",
  "uomId",
  "rate",
  "discountPercent",
  "taxPercent",
] as const;
export const INVOICE_ENTRY_KEYS = [
  "customerId",
  "warehouseId",
  "locationId",
  "salesOrderId",
  "invoiceDate",
  "dueDate",
  "lineItems",
  "billingAddress",
  "billingCity",
  "billingState",
  "billingPostalCode",
  "billingCountry",
  "paymentTerms",
  "notes",
  "primaryEmployeeId",
] as const;
export const INVOICE_LINE_KEYS = [
  "itemId",
  "description",
  "quantity",
  "uomId",
  "pricingTier",
  "pricingTierName",
  "unitPrice",
  "discount",
  "taxRate",
  "frameConfiguration",
  "frameComponents",
  "matLayers",
  "frameSizes",
] as const;
