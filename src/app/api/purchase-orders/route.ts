import {
  readTransactionEntryPayload,
  requireTransactionEntryContext,
  PURCHASE_ORDER_ENTRY_KEYS,
  PURCHASE_ORDER_LINE_KEYS,
} from "@/lib/server/transaction-entry-request";
import { unexpectedTransactionEntryErrorResponse } from "@/lib/server/transaction-entry-errors";
import { recordTransactionEntryActivity } from "@/lib/server/transaction-entry-activity";
import { withActivityLogging } from "@/lib/activity-logging/route-activity-logger";
import { createServerClientWithBU } from "@/lib/supabase/server-with-bu";
import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { RESOURCES } from "@/constants/resources";
import type { Tables } from "@/types/supabase";

const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;

type PurchaseOrderRow = Tables<"purchase_orders">;
type PurchaseOrderItemRow = Tables<"purchase_order_items">;
type SupplierRow = Tables<"suppliers">;
type ItemRow = Tables<"items">;
type UnitRow = Tables<"units_of_measure">;

type SupplierSummary = Pick<SupplierRow, "id" | "supplier_code" | "supplier_name">;
type ItemSummary = Pick<ItemRow, "id" | "item_code" | "item_name">;
type UnitSummary = Pick<UnitRow, "id" | "code" | "name">;

type PurchaseOrderItemQueryRow = PurchaseOrderItemRow & {
  item?: ItemSummary | ItemSummary[] | null;
  uom?: UnitSummary | UnitSummary[] | null;
};

type PurchaseOrderQueryRow = Pick<
  PurchaseOrderRow,
  | "id"
  | "company_id"
  | "order_code"
  | "supplier_id"
  | "order_date"
  | "expected_delivery_date"
  | "delivery_address_line1"
  | "delivery_address_line2"
  | "delivery_city"
  | "delivery_state"
  | "delivery_country"
  | "delivery_postal_code"
  | "subtotal"
  | "discount_amount"
  | "tax_amount"
  | "total_amount"
  | "status"
  | "notes"
  | "approved_by"
  | "approved_at"
  | "created_by"
  | "created_at"
  | "updated_at"
> & {
  supplier?: SupplierSummary | SupplierSummary[] | null;
  items?: PurchaseOrderItemQueryRow[] | null;
};

// GET /api/purchase-orders
async function GETHandler(request: NextRequest) {
  try {
    const unauthorized = await requirePermission(RESOURCES.PURCHASE_ORDERS, "view");
    if (unauthorized) return unauthorized;
    const { supabase, currentBusinessUnitId } = await createServerClientWithBU();
    const { searchParams } = new URL(request.url);

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get user's company
    const { data: userData } = await supabase
      .from("users")
      .select("company_id")
      .eq("id", user.id)
      .single();

    if (!userData?.company_id) {
      return NextResponse.json({ error: "User company not found" }, { status: 400 });
    }

    // Build query
    let query = supabase
      .from("purchase_orders")
      .select(
        `
        id,
        company_id,
        order_code,
        supplier_id,
        order_date,
        expected_delivery_date,
        delivery_address_line1,
        delivery_address_line2,
        delivery_city,
        delivery_state,
        delivery_country,
        delivery_postal_code,
        subtotal,
        discount_amount,
        tax_amount,
        total_amount,
        status,
        notes,
        approved_by,
        approved_at,
        created_by,
        created_at,
        updated_at,
        supplier:suppliers!purchase_orders_supplier_id_fkey(id, supplier_code, supplier_name),
        items:purchase_order_items(
          id,
          item_id,
          item:items(id, item_code, item_name),
          quantity,
          uom:units_of_measure(id, code, name),
          rate,
          discount_percent,
          tax_percent,
          line_total,
          quantity_received
        )
      `,
        { count: "exact" }
      )
      .eq("company_id", userData.company_id)
      .is("deleted_at", null);

    if (currentBusinessUnitId) {
      query = query.eq("business_unit_id", currentBusinessUnitId);
    }

    // Apply filters
    const status = searchParams.get("status");
    if (status && status !== "all") {
      query = query.eq("status", status);
    }

    const supplierId = searchParams.get("supplier_id");
    if (supplierId) {
      query = query.eq("supplier_id", supplierId);
    }

    const search = searchParams.get("search");
    if (search) {
      query = query.or(`order_code.ilike.%${search}%`);
    }

    // Date range filters
    const fromDate = searchParams.get("from_date");
    if (fromDate) {
      query = query.gte("order_date", fromDate);
    }

    const toDate = searchParams.get("to_date");
    if (toDate) {
      query = query.lte("order_date", toDate);
    }

    // Pagination
    const parsedPage = Number.parseInt(searchParams.get("page") || "1", 10);
    const parsedLimit = Number.parseInt(searchParams.get("limit") || `${DEFAULT_PAGE_SIZE}`, 10);
    const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const limit =
      Number.isFinite(parsedLimit) && parsedLimit > 0
        ? Math.min(parsedLimit, MAX_PAGE_SIZE)
        : DEFAULT_PAGE_SIZE;
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    query = query.range(from, to).order("created_at", { ascending: false });

    const { data: purchaseOrders, error, count } = await query;

    if (error) {
      return NextResponse.json({ error: "Failed to fetch purchase orders" }, { status: 500 });
    }

    // Format response
    const formattedOrders = (purchaseOrders as PurchaseOrderQueryRow[] | null)?.map((order) => {
      const supplier = Array.isArray(order.supplier) ? order.supplier[0] : (order.supplier ?? null);

      return {
        id: order.id,
        companyId: order.company_id,
        orderCode: order.order_code,
        supplierId: order.supplier_id,
        supplier: supplier
          ? {
              id: supplier.id,
              code: supplier.supplier_code,
              name: supplier.supplier_name,
            }
          : null,
        orderDate: order.order_date,
        expectedDeliveryDate: order.expected_delivery_date,
        deliveryAddress: order.delivery_address_line1,
        deliveryAddressLine2: order.delivery_address_line2,
        deliveryCity: order.delivery_city,
        deliveryState: order.delivery_state,
        deliveryCountry: order.delivery_country,
        deliveryPostalCode: order.delivery_postal_code,
        subtotal: Number(order.subtotal || 0),
        discountAmount: Number(order.discount_amount || 0),
        taxAmount: Number(order.tax_amount || 0),
        totalAmount: Number(order.total_amount || 0),
        status: order.status,
        notes: order.notes,
        approvedBy: order.approved_by,
        approvedAt: order.approved_at,
        items: order.items?.map((item) => {
          const itemDetails = Array.isArray(item.item) ? item.item[0] : (item.item ?? null);
          const uom = Array.isArray(item.uom) ? item.uom[0] : (item.uom ?? null);

          return {
            id: item.id,
            itemId: item.item_id,
            item: itemDetails
              ? {
                  id: itemDetails.id,
                  code: itemDetails.item_code,
                  name: itemDetails.item_name,
                }
              : null,
            quantity: Number(item.quantity),
            uom: uom
              ? {
                  id: uom.id,
                  code: uom.code,
                  name: uom.name,
                }
              : null,
            rate: Number(item.rate),
            discountPercent: Number(item.discount_percent || 0),
            taxPercent: Number(item.tax_percent || 0),
            lineTotal: Number(item.line_total),
            quantityReceived: Number(item.quantity_received || 0),
          };
        }),
        createdBy: order.created_by,
        createdAt: order.created_at,
        updatedAt: order.updated_at,
      };
    });

    return NextResponse.json({
      data: formattedOrders,
      pagination: {
        total: count || 0,
        page,
        limit,
        totalPages: Math.ceil((count || 0) / limit),
      },
    });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST /api/purchase-orders
async function POSTHandler(request: NextRequest) {
  try {
    const context = await requireTransactionEntryContext(RESOURCES.PURCHASE_ORDERS, "create");
    if ("status" in context) return context;
    const payload = await readTransactionEntryPayload(request, {
      keys: PURCHASE_ORDER_ENTRY_KEYS,
      lineKey: "items",
      lineKeys: PURCHASE_ORDER_LINE_KEYS,
      requireLines: true,
      forbiddenKeys: ["orderCode"],
    });
    if (payload instanceof NextResponse) return payload;
    const { supabase, companyId, currentBusinessUnitId, userId } = context;
    const { data, error } = await supabase.rpc("save_purchase_order_transaction", {
      p_company_id: companyId,
      p_business_unit_id: currentBusinessUnitId,
      p_user_id: userId,
      p_payload: payload,
    });
    if (error || !data)
      return unexpectedTransactionEntryErrorResponse("Failed to save purchase_orders", error);
    recordTransactionEntryActivity(data);
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    return unexpectedTransactionEntryErrorResponse("Failed to save purchase_orders", error);
  }
}

export const GET = withActivityLogging(GETHandler, {
  action: "list",
  resourceType: "purchase_orders",
  route: "/api/purchase-orders",
});
export const POST = withActivityLogging(POSTHandler, {
  action: "create",
  resourceType: "purchase_orders",
  route: "/api/purchase-orders",
  captureRequestBody: false,
});
