import {
  readTransactionEntryPayload,
  requireTransactionEntryContext,
  PURCHASE_ORDER_ENTRY_KEYS,
  PURCHASE_ORDER_LINE_KEYS,
} from "@/lib/server/transaction-entry-request";
import {
  transactionEntryErrorResponse,
  unexpectedTransactionEntryErrorResponse,
} from "@/lib/server/transaction-entry-errors";
import { recordTransactionEntryActivity } from "@/lib/server/transaction-entry-activity";
import { withActivityLogging } from "@/lib/activity-logging/route-activity-logger";
import { createServerClientWithBU } from "@/lib/supabase/server-with-bu";
import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { RESOURCES } from "@/constants/resources";
import type { Tables } from "@/types/supabase";

type PurchaseOrderRow = Tables<"purchase_orders">;
type PurchaseOrderItemRow = Tables<"purchase_order_items">;
type SupplierRow = Tables<"suppliers">;
type ItemRow = Tables<"items">;
type UnitRow = Tables<"units_of_measure">;

type SupplierSummary = Pick<
  SupplierRow,
  "id" | "supplier_code" | "supplier_name" | "email" | "phone" | "contact_person"
>;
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

// GET /api/purchase-orders/[id]
async function GETHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const unauthorized = await requirePermission(RESOURCES.PURCHASE_ORDERS, "view");
    if (unauthorized) return unauthorized;
    const { id } = await params;
    const { supabase } = await createServerClientWithBU();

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

    // Fetch purchase order with related data
    const { data: purchaseOrderData, error } = await supabase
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
        supplier:suppliers!purchase_orders_supplier_id_fkey(id, supplier_code, supplier_name, email, phone, contact_person),
        items:purchase_order_items(
          id,
          item_id,
          item:items(id, item_code, item_name),
          quantity,
          uom_id,
          uom:units_of_measure(id, code, name),
          rate,
          discount_percent,
          tax_percent,
          line_total,
          quantity_received
        )
      `
      )
      .eq("id", id)
      .eq("company_id", userData.company_id)
      .is("deleted_at", null)
      .single();

    if (error) {
      return NextResponse.json({ error: "Purchase order not found" }, { status: 404 });
    }
    const purchaseOrder = purchaseOrderData as PurchaseOrderQueryRow;
    const supplier = Array.isArray(purchaseOrder.supplier)
      ? purchaseOrder.supplier[0]
      : (purchaseOrder.supplier ?? null);

    // Format response
    const formattedOrder = {
      id: purchaseOrder.id,
      companyId: purchaseOrder.company_id,
      orderCode: purchaseOrder.order_code,
      supplierId: purchaseOrder.supplier_id,
      supplier: supplier
        ? {
            id: supplier.id,
            code: supplier.supplier_code,
            name: supplier.supplier_name,
            email: supplier.email,
            phone: supplier.phone,
            contactPerson: supplier.contact_person,
          }
        : null,
      orderDate: purchaseOrder.order_date,
      expectedDeliveryDate: purchaseOrder.expected_delivery_date,
      deliveryAddress: purchaseOrder.delivery_address_line1,
      deliveryAddressLine2: purchaseOrder.delivery_address_line2,
      deliveryCity: purchaseOrder.delivery_city,
      deliveryState: purchaseOrder.delivery_state,
      deliveryCountry: purchaseOrder.delivery_country,
      deliveryPostalCode: purchaseOrder.delivery_postal_code,
      subtotal: Number(purchaseOrder.subtotal || 0),
      discountAmount: Number(purchaseOrder.discount_amount || 0),
      taxAmount: Number(purchaseOrder.tax_amount || 0),
      totalAmount: Number(purchaseOrder.total_amount || 0),
      status: purchaseOrder.status,
      notes: purchaseOrder.notes,
      approvedBy: purchaseOrder.approved_by,
      approvedAt: purchaseOrder.approved_at,
      items: purchaseOrder.items?.map((item) => {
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
          uomId: item.uom_id,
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
      createdBy: purchaseOrder.created_by,
      createdAt: purchaseOrder.created_at,
      updatedAt: purchaseOrder.updated_at,
    };

    return NextResponse.json(formattedOrder);
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PUT /api/purchase-orders/[id]
async function PUTHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const context = await requireTransactionEntryContext(RESOURCES.PURCHASE_ORDERS, "edit");
    if ("status" in context) return context;
    const { id } = await params;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))
      return transactionEntryErrorResponse("TRANSACTION_ENTRY_INVALID");
    const payload = await readTransactionEntryPayload(request, {
      keys: PURCHASE_ORDER_ENTRY_KEYS,
      lineKey: "items",
      lineKeys: PURCHASE_ORDER_LINE_KEYS,
      requireLines: false,
      forbiddenKeys: ["orderCode"],
    });
    if (payload instanceof NextResponse) return payload;
    const { supabase, companyId, currentBusinessUnitId, userId } = context;
    const { data, error } = await supabase.rpc("save_purchase_order_transaction", {
      p_company_id: companyId,
      p_business_unit_id: currentBusinessUnitId,
      p_user_id: userId,
      p_purchase_order_id: id,
      p_payload: payload,
    });
    if (error || !data)
      return unexpectedTransactionEntryErrorResponse("Failed to save purchase_orders", error);
    recordTransactionEntryActivity(data);
    return NextResponse.json(data);
  } catch (error) {
    return unexpectedTransactionEntryErrorResponse("Failed to save purchase_orders", error);
  }
}

// DELETE /api/purchase-orders/[id]
async function DELETEHandler(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requirePermission(RESOURCES.PURCHASE_ORDERS, "delete");
    const { id } = await params;
    const { supabase } = await createServerClientWithBU();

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

    // Check if purchase order exists
    const { data: purchaseOrder, error: fetchError } = await supabase
      .from("purchase_orders")
      .select("id, order_code, status")
      .eq("id", id)
      .eq("company_id", userData.company_id)
      .is("deleted_at", null)
      .single();

    if (fetchError || !purchaseOrder) {
      return NextResponse.json({ error: "Purchase order not found" }, { status: 404 });
    }

    // Only draft purchase orders can be deleted
    if (purchaseOrder.status !== "draft") {
      return NextResponse.json(
        { error: "Only draft purchase orders can be deleted" },
        { status: 400 }
      );
    }

    // Soft delete purchase order (line items will be cascade deleted due to ON DELETE CASCADE)
    const { error: deleteError } = await supabase
      .from("purchase_orders")
      .update({
        deleted_at: new Date().toISOString(),
        updated_by: user.id,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("company_id", userData.company_id);

    if (deleteError) {
      return NextResponse.json({ error: "Failed to delete purchase order" }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: `Purchase order ${purchaseOrder.order_code} deleted successfully`,
    });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export const GET = withActivityLogging(GETHandler, {
  action: "view",
  resourceType: "purchase_orders",
  route: "/api/purchase-orders/[id]",
});
export const PUT = withActivityLogging(PUTHandler, {
  action: "update",
  resourceType: "purchase_orders",
  route: "/api/purchase-orders/[id]",
  captureRequestBody: false,
});
export const DELETE = withActivityLogging(DELETEHandler, {
  action: "delete",
  resourceType: "purchase_orders",
  route: "/api/purchase-orders/[id]",
});
