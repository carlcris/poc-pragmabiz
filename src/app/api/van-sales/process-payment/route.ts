import { withActivityLogging } from "@/lib/activity-logging/route-activity-logger";
import { NextRequest, NextResponse } from "next/server";
import { RESOURCES } from "@/constants/resources";
import {
  readTransactionEntryPayload,
  requireTransactionEntryContext,
} from "@/lib/server/transaction-entry-request";
import { unexpectedTransactionEntryErrorResponse } from "@/lib/server/transaction-entry-errors";
import { recordTransactionEntryActivity } from "@/lib/server/transaction-entry-activity";

async function POSTHandler(request: NextRequest) {
  try {
    const context = await requireTransactionEntryContext(RESOURCES.VAN_SALES, "create");
    if ("status" in context) return context;
    const payload = await readTransactionEntryPayload(request, {
      keys: ["customerId", "warehouseId", "lineItems", "payments", "notes"],
      lineKey: "lineItems",
      lineKeys: ["itemId", "description", "quantity", "uomId", "unitPrice", "discount"],
      requireLines: true,
      requirePayments: true,
      paymentKeys: ["paymentMethod", "amount", "reference"],
      rejectUnknownKeys: true,
    });
    if (payload instanceof NextResponse) return payload;
    const { supabase, companyId, currentBusinessUnitId, userId } = context;
    const { data, error } = await supabase.rpc("process_van_sale_transaction", {
      p_company_id: companyId,
      p_business_unit_id: currentBusinessUnitId,
      p_user_id: userId,
      p_payload: payload,
    });
    if (error || !data)
      return unexpectedTransactionEntryErrorResponse("Failed to process van sale", error);
    recordTransactionEntryActivity(data);
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    return unexpectedTransactionEntryErrorResponse("Failed to process van sale", error);
  }
}

export const POST = withActivityLogging(POSTHandler, {
  action: "process_payment",
  resourceType: "van_sales",
  route: "/api/van-sales/process-payment",
  captureRequestBody: false,
});
