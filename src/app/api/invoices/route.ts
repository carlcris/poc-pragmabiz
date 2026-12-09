import type { Json, Tables } from "@/types/database.types";
import {
  readTransactionEntryPayload,
  requireTransactionEntryContext,
  INVOICE_ENTRY_KEYS,
  INVOICE_LINE_KEYS,
} from "@/lib/server/transaction-entry-request";
import { unexpectedTransactionEntryErrorResponse } from "@/lib/server/transaction-entry-errors";
import { recordTransactionEntryActivity } from "@/lib/server/transaction-entry-activity";
import { withActivityLogging } from "@/lib/activity-logging/route-activity-logger";
import { createServerClientWithBU } from "@/lib/supabase/server-with-bu";
import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { RESOURCES } from "@/constants/resources";
type InvoiceListRow = Pick<
  Tables<"sales_invoices">,
  | "id"
  | "company_id"
  | "invoice_code"
  | "customer_id"
  | "warehouse_id"
  | "sales_order_id"
  | "invoice_date"
  | "due_date"
  | "status"
  | "subtotal"
  | "discount_amount"
  | "tax_amount"
  | "total_amount"
  | "amount_paid"
  | "amount_due"
  | "billing_address_line1"
  | "billing_city"
  | "billing_state"
  | "billing_postal_code"
  | "billing_country"
  | "payment_terms"
  | "notes"
  | "primary_employee_id"
  | "commission_total"
  | "commission_split_count"
  | "created_by"
  | "created_at"
  | "updated_at"
> & {
  custom_fields: Json;
  customers: { id: string; customer_name: string; email: string | null } | null;
  sales_orders: { id: string; order_code: string } | null;
  primary_employee: { id: string; first_name: string; last_name: string } | null;
};
type InvoiceListItemRow = Pick<
  Tables<"sales_invoice_items">,
  | "id"
  | "invoice_id"
  | "item_id"
  | "item_description"
  | "quantity"
  | "uom_id"
  | "pricing_tier"
  | "pricing_tier_name"
  | "rate"
  | "discount_percent"
  | "tax_percent"
  | "line_total"
  | "sort_order"
> & {
  items: { item_code: string; item_name: string } | null;
  units_of_measure: { code: string; name: string } | null;
};
const invoiceLocationId = (fields: Json): string | null =>
  typeof fields === "object" &&
  fields !== null &&
  !Array.isArray(fields) &&
  typeof fields.locationId === "string"
    ? fields.locationId
    : null;

// GET /api/invoices
async function GETHandler(request: NextRequest) {
  try {
    const unauthorized = await requirePermission(RESOURCES.SALES_INVOICES, "view");
    if (unauthorized) return unauthorized;
    const { supabase } = await createServerClientWithBU();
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
      .from("sales_invoices")
      .select(
        `
        id, company_id, invoice_code, customer_id, warehouse_id, custom_fields, sales_order_id, invoice_date, due_date, status, subtotal, discount_amount, tax_amount, total_amount, amount_paid, amount_due, billing_address_line1, billing_city, billing_state, billing_postal_code, billing_country, payment_terms, notes, primary_employee_id, commission_total, commission_split_count, created_by, created_at, updated_at,
        customers:customer_id (
          id,
          customer_name,
          email
        ),
        sales_orders:sales_order_id (
          id,
          order_code
        ),
        primary_employee:primary_employee_id (
          id,
          first_name,
          last_name
        )
      `,
        { count: "exact" }
      )
      .eq("company_id", userData.company_id)
      .is("deleted_at", null);

    // Apply filters
    const status = searchParams.get("status");
    if (status && status !== "all") {
      query = query.eq("status", status);
    }

    const customerId = searchParams.get("customerId");
    if (customerId) {
      query = query.eq("customer_id", customerId);
    }

    const search = searchParams.get("search");
    if (search) {
      query = query.or(`invoice_code.ilike.%${search}%`);
    }

    const dateFrom = searchParams.get("dateFrom");
    if (dateFrom) {
      query = query.gte("invoice_date", dateFrom);
    }

    const dateTo = searchParams.get("dateTo");
    if (dateTo) {
      query = query.lte("invoice_date", dateTo);
    }

    const employeeId = searchParams.get("employeeId");
    if (employeeId) {
      query = query.eq("primary_employee_id", employeeId);
    }

    // Pagination
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    query = query.range(from, to).order("created_at", { ascending: false });

    const { data: invoices, error, count } = await query.returns<InvoiceListRow[]>();

    if (error) {
      return NextResponse.json({ error: "Failed to fetch invoices" }, { status: 500 });
    }

    const locationIds = new Set<string>();
    const warehouseIds = new Set<string>();
    invoices?.forEach((invoice) => {
      const locationId = invoiceLocationId(invoice.custom_fields);
      if (locationId) locationIds.add(locationId);
      if (invoice.warehouse_id) warehouseIds.add(invoice.warehouse_id);
    });

    const [locationsData, warehousesData] = await Promise.all([
      locationIds.size > 0
        ? supabase
            .from("warehouse_locations")
            .select("id, code, name")
            .in("id", Array.from(locationIds))
        : Promise.resolve({ data: [] }),
      warehouseIds.size > 0
        ? supabase
            .from("warehouses")
            .select("id, warehouse_name")
            .in("id", Array.from(warehouseIds))
        : Promise.resolve({ data: [] }),
    ]);

    const locationsMap = new Map(locationsData?.data?.map((loc) => [loc.id, loc]) || []);
    const warehousesMap = new Map(warehousesData?.data?.map((wh) => [wh.id, wh]) || []);

    // Fetch line items for each invoice
    const invoiceIds = invoices?.map((inv) => inv.id) || [];
    const { data: items } = await supabase
      .from("sales_invoice_items")
      .select(
        `
        id, invoice_id, item_id, item_description, quantity, uom_id, pricing_tier, pricing_tier_name, rate, discount_percent, tax_percent, line_total, sort_order,
        items:item_id (
          item_code,
          item_name
        ),
        units_of_measure:uom_id (
          code,
          name
        )
      `
      )
      .in("invoice_id", invoiceIds)
      .is("deleted_at", null)
      .order("sort_order", { ascending: true })
      .returns<InvoiceListItemRow[]>();

    // Format response
    const formattedInvoices = invoices?.map((invoice) => {
      const invoiceItems = items?.filter((item) => item.invoice_id === invoice.id) || [];
      const locationId = invoiceLocationId(invoice.custom_fields);
      const location = locationId ? locationsMap.get(locationId) : null;
      const warehouse = invoice.warehouse_id ? warehousesMap.get(invoice.warehouse_id) : null;

      return {
        id: invoice.id,
        companyId: invoice.company_id,
        invoiceNumber: invoice.invoice_code,
        customerId: invoice.customer_id,
        customerName: invoice.customers?.customer_name || "",
        customerEmail: invoice.customers?.email || "",
        warehouseId: invoice.warehouse_id || null,
        warehouseName: warehouse?.warehouse_name || "",
        locationId: invoiceLocationId(invoice.custom_fields) || null,
        locationCode: location?.code || null,
        locationName: location?.name || null,
        salesOrderId: invoice.sales_order_id,
        salesOrderNumber: invoice.sales_orders?.order_code,
        invoiceDate: invoice.invoice_date,
        dueDate: invoice.due_date,
        status: invoice.status,
        lineItems: invoiceItems.map((item) => ({
          id: item.id,
          itemId: item.item_id,
          itemCode: item.items?.item_code || "",
          itemName: item.items?.item_name || "",
          description: item.item_description || "",
          quantity: Number(item.quantity),
          uomId: item.uom_id,
          uomCode: item.units_of_measure?.code || "",
          pricingTier: item.pricing_tier || undefined,
          pricingTierName: item.pricing_tier_name || undefined,
          unitPrice: Number(item.rate),
          discount: Number(item.discount_percent),
          taxRate: Number(item.tax_percent),
          lineTotal: Number(item.line_total),
        })),
        subtotal: Number(invoice.subtotal),
        totalDiscount: Number(invoice.discount_amount),
        totalTax: Number(invoice.tax_amount),
        totalAmount: Number(invoice.total_amount),
        amountPaid: Number(invoice.amount_paid),
        amountDue: Number(invoice.amount_due),
        billingAddress: invoice.billing_address_line1 || "",
        billingCity: invoice.billing_city || "",
        billingState: invoice.billing_state || "",
        billingPostalCode: invoice.billing_postal_code || "",
        billingCountry: invoice.billing_country || "",
        paymentTerms: invoice.payment_terms || "",
        notes: invoice.notes || "",
        primaryEmployeeId: invoice.primary_employee_id,
        primaryEmployeeName: invoice.primary_employee
          ? `${invoice.primary_employee.first_name} ${invoice.primary_employee.last_name}`
          : "",
        commissionTotal: Number(invoice.commission_total),
        commissionSplitCount: invoice.commission_split_count,
        createdBy: invoice.created_by,
        createdAt: invoice.created_at,
        updatedAt: invoice.updated_at,
      };
    });

    return NextResponse.json({
      data: formattedInvoices,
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

// POST /api/invoices
async function POSTHandler(request: NextRequest) {
  try {
    const context = await requireTransactionEntryContext(RESOURCES.SALES_INVOICES, "create");
    if ("status" in context) return context;
    const payload = await readTransactionEntryPayload(request, {
      keys: INVOICE_ENTRY_KEYS,
      lineKey: "lineItems",
      lineKeys: INVOICE_LINE_KEYS,
      requireLines: true,
      forbiddenKeys: ["invoiceNumber", "invoiceCode"],
    });
    if (payload instanceof NextResponse) return payload;
    const { supabase, companyId, currentBusinessUnitId, userId } = context;
    const { data, error } = await supabase.rpc("save_sales_invoice_transaction", {
      p_company_id: companyId,
      p_business_unit_id: currentBusinessUnitId,
      p_user_id: userId,
      p_payload: payload,
    });
    if (error || !data)
      return unexpectedTransactionEntryErrorResponse("Failed to save sales_invoices", error);
    recordTransactionEntryActivity(data);
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    return unexpectedTransactionEntryErrorResponse("Failed to save sales_invoices", error);
  }
}

export const GET = withActivityLogging(GETHandler, {
  action: "list",
  resourceType: "invoices",
  route: "/api/invoices",
});
export const POST = withActivityLogging(POSTHandler, {
  action: "create",
  resourceType: "invoices",
  route: "/api/invoices",
  captureRequestBody: false,
});
