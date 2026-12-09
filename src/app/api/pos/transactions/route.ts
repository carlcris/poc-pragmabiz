import {
  readTransactionEntryPayload,
  requireTransactionEntryContext,
} from "@/lib/server/transaction-entry-request";
import { unexpectedTransactionEntryErrorResponse } from "@/lib/server/transaction-entry-errors";
import { recordTransactionEntryActivity } from "@/lib/server/transaction-entry-activity";
import { withActivityLogging } from "@/lib/activity-logging/route-activity-logger";
import { NextRequest, NextResponse } from "next/server";
import { createServerClientWithBU } from "@/lib/supabase/server-with-bu";
import { requirePermission } from "@/lib/auth";
import { RESOURCES } from "@/constants/resources";
import type { Tables } from "@/types/supabase";

type POSTransactionRow = Tables<"pos_transactions">;
type POSTransactionItemRow = Tables<"pos_transaction_items">;
type POSTransactionPaymentRow = Tables<"pos_transaction_payments">;

type POSTransactionQueryRow = POSTransactionRow & {
  pos_transaction_items?: POSTransactionItemRow[];
  pos_transaction_payments?: POSTransactionPaymentRow[];
};

async function GETHandler(request: NextRequest) {
  try {
    const unauthorized = await requirePermission(RESOURCES.POS, "view");
    if (unauthorized) return unauthorized;

    const { supabase, companyId } = await createServerClientWithBU();

    if (!companyId) {
      return NextResponse.json({ error: "User company not found" }, { status: 400 });
    }

    // Get query parameters
    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get("search") || "";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(Math.max(1, parseInt(searchParams.get("limit") || "10", 10)), 50);
    const status = searchParams.get("status");
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");
    const cashierId = searchParams.get("cashierId");
    const includeDetails = searchParams.get("includeDetails") === "true";

    const baseSelect = `
      id,
      transaction_code,
      transaction_date,
      customer_id,
      customer_name,
      subtotal,
      total_discount,
      tax_rate,
      total_tax,
      total_amount,
      amount_paid,
      change_amount,
      status,
      cashier_id,
      cashier_name,
      notes,
      created_at,
      updated_at
    `;

    const fullSelect = `
      id,
      transaction_code,
      transaction_date,
      customer_id,
      customer_name,
      subtotal,
      total_discount,
      tax_rate,
      total_tax,
      total_amount,
      amount_paid,
      change_amount,
      status,
      cashier_id,
      cashier_name,
      notes,
      created_at,
      updated_at,
      pos_transaction_items (
        id,
        item_id,
        item_code,
        item_name,
        quantity,
        unit_price,
        discount,
        line_total
      ),
      pos_transaction_payments (
        id,
        payment_method,
        amount,
        reference
      )
    `;

    // Build query
    let query = includeDetails
      ? supabase
          .from("pos_transactions")
          .select(fullSelect, { count: "exact" })
          .eq("company_id", companyId)
          .order("transaction_date", { ascending: false })
      : supabase
          .from("pos_transactions")
          .select(baseSelect, { count: "exact" })
          .eq("company_id", companyId)
          .order("transaction_date", { ascending: false });

    // Apply filters
    if (search) {
      query = query.or(
        `transaction_code.ilike.%${search}%,customer_name.ilike.%${search}%,cashier_name.ilike.%${search}%`
      );
    }

    if (status) {
      query = query.eq("status", status);
    }

    if (dateFrom) {
      query = query.gte("transaction_date", dateFrom);
    }

    if (dateTo) {
      // Add one day to include the entire end date
      const endDate = new Date(dateTo);
      endDate.setDate(endDate.getDate() + 1);
      query = query.lt("transaction_date", endDate.toISOString().split("T")[0]);
    }

    if (cashierId) {
      query = query.eq("cashier_id", cashierId);
    }

    // Apply pagination
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;

    if (error) {
      return NextResponse.json({ error: "Failed to fetch POS transactions" }, { status: 500 });
    }

    const itemCountByTransactionId = new Map<string, number>();
    if (!includeDetails) {
      const transactionIds = ((data as POSTransactionQueryRow[] | null) || []).map((txn) => txn.id);
      if (transactionIds.length > 0) {
        const { data: itemRows } = await supabase
          .from("pos_transaction_items")
          .select("pos_transaction_id")
          .in("pos_transaction_id", transactionIds);
        (itemRows || []).forEach((row) => {
          const key = row.pos_transaction_id;
          itemCountByTransactionId.set(key, (itemCountByTransactionId.get(key) || 0) + 1);
        });
      }
    }

    // Transform data to match POSTransaction type
    const transactions =
      (data as POSTransactionQueryRow[] | null)?.map((txn) => ({
        id: txn.id,
        companyId,
        transactionNumber: txn.transaction_code,
        transactionDate: txn.transaction_date,
        customerId: txn.customer_id,
        customerName: txn.customer_name,
        items:
          txn.pos_transaction_items?.map((item) => ({
            id: item.id,
            itemId: item.item_id,
            itemCode: item.item_code,
            itemName: item.item_name,
            quantity: Number(item.quantity),
            pricingTier: item.pricing_tier || undefined,
            pricingTierName: item.pricing_tier_name || undefined,
            unitPrice: Number(item.unit_price),
            discount: Number(item.discount),
            lineTotal: Number(item.line_total),
          })) || [],
        subtotal: Number(txn.subtotal),
        totalDiscount: Number(txn.total_discount),
        taxRate: Number(txn.tax_rate),
        totalTax: Number(txn.total_tax),
        totalAmount: Number(txn.total_amount),
        payments:
          txn.pos_transaction_payments?.map((payment) => ({
            method: payment.payment_method,
            amount: Number(payment.amount),
            reference: payment.reference,
          })) || [],
        amountPaid: Number(txn.amount_paid),
        changeAmount: Number(txn.change_amount),
        status: txn.status,
        cashierId: txn.cashier_id,
        cashierName: txn.cashier_name,
        itemCount: includeDetails
          ? txn.pos_transaction_items?.length || 0
          : itemCountByTransactionId.get(txn.id) || 0,
        notes: txn.notes,
        createdAt: txn.created_at,
        updatedAt: txn.updated_at,
      })) || [];

    return NextResponse.json({
      data: transactions,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

async function POSTHandler(request: NextRequest) {
  try {
    const context = await requireTransactionEntryContext(RESOURCES.POS, "create");
    if ("status" in context) return context;
    const payload = await readTransactionEntryPayload(request, {
      keys: ["customerId", "warehouseId", "items", "payments", "notes"],
      lineKey: "items",
      lineKeys: [
        "itemId",
        "itemCode",
        "itemName",
        "quantity",
        "pricingTier",
        "pricingTierName",
        "unitPrice",
        "discount",
      ],
      requireLines: true,
    });
    if (payload instanceof NextResponse) return payload;
    const { supabase, companyId, currentBusinessUnitId, userId } = context;
    const { data, error } = await supabase.rpc("checkout_pos_transaction", {
      p_company_id: companyId,
      p_business_unit_id: currentBusinessUnitId,
      p_user_id: userId,
      p_payload: payload,
    });
    if (error || !data)
      return unexpectedTransactionEntryErrorResponse("Failed to checkout POS transaction", error);
    recordTransactionEntryActivity(data);
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    return unexpectedTransactionEntryErrorResponse("Failed to checkout POS transaction", error);
  }
}

export const GET = withActivityLogging(GETHandler, {
  action: "list",
  resourceType: "pos",
  route: "/api/pos/transactions",
});
export const POST = withActivityLogging(POSTHandler, {
  action: "create",
  resourceType: "pos",
  route: "/api/pos/transactions",
  captureRequestBody: false,
});
