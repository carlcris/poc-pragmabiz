import type { Tables } from "@/types/database.types";
import { knownTransactionEntryErrorResponse } from "@/lib/server/transaction-entry-errors";
import { withActivityLogging } from "@/lib/activity-logging/route-activity-logger";
import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { requireRequestContext } from "@/lib/auth/requestContext";
import { RESOURCES } from "@/constants/resources";
import {
  resolveStockRequisitionLineUnitOptions,
  StockRequisitionLineValidationError,
  type ResolvedStockRequisitionLineInput,
} from "./line-item-unit-options";
import { transformItemUnitOptionRow, type DbItemUnitOptionRow } from "@/lib/items/itemUnitOptions";
import { resolveStockRequisitionCapabilities } from "@/lib/stock-requisitions/permissions";
import {
  buildStockRequisitionHeader,
  createStockRequisitionRequestSchema,
  createStockRequisitionSaveErrorResponse,
} from "./save-request";
import { resolveStockRequisitionDocumentSettings } from "@/lib/stock-requisitions/document-settings";
type StockRequisitionListItemRow = {
  id: string;
  sr_id: string;
  item_id: string;
  item_unit_option_id?: string | null;
  uom_id: string;
  units_of_measure?: {
    id: string;
    code: string;
    symbol?: string | null;
  } | null;
  item_unit_options?:
    | (DbItemUnitOptionRow & {
        units_of_measure?:
          | {
              id: string;
              code: string;
              name: string;
              symbol: string | null;
            }
          | {
              id: string;
              code: string;
              name: string;
              symbol: string | null;
            }[]
          | null;
      })
    | null;
  item?: {
    id: string;
    item_code: string;
    item_name: string;
  } | null;
  requested_qty: number | string;
  unit_price: number | string;
  total_price: number | string;
  fulfilled_qty: number | string;
  outstanding_qty: number | string;
  notes: string | null;
};
type StockRequisitionListQueryRow = Pick<
  Tables<"stock_requisitions">,
  | "id"
  | "company_id"
  | "business_unit_id"
  | "sr_number"
  | "supplier_id"
  | "requisition_date"
  | "required_by_date"
  | "requested_by"
  | "status"
  | "notes"
  | "currency"
  | "created_by"
  | "created_at"
  | "updated_at"
> & {
  business_unit: { id: string; name: string; code: string } | null;
  supplier: {
    id: string;
    supplier_name: string;
    supplier_code: string;
    lang?: string | null;
    contact_person?: string | null;
    email?: string | null;
    phone?: string | null;
  } | null;
  requested_by_user: { id: string; email: string; first_name: string; last_name: string } | null;
  created_by_user: { id: string; email: string; first_name: string; last_name: string } | null;
  items: StockRequisitionListItemRow[] | null;
};

const normalizeCurrency = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toUpperCase();
  return normalized.length > 0 ? normalized : null;
};

// GET /api/stock-requisitions
async function GETHandler(request: NextRequest) {
  try {
    const unauthorized = await requirePermission(RESOURCES.STOCK_REQUISITIONS, "view");
    if (unauthorized) return unauthorized;
    const context = await requireRequestContext();
    if ("status" in context) return context;
    const { supabase, userId, companyId, currentBusinessUnitId } = context;
    const { searchParams } = new URL(request.url);

    if (!currentBusinessUnitId) {
      return NextResponse.json({ error: "Business unit context required" }, { status: 400 });
    }

    const capabilities = await resolveStockRequisitionCapabilities(userId, currentBusinessUnitId);
    const documentSettings = await resolveStockRequisitionDocumentSettings(
      supabase,
      companyId,
      currentBusinessUnitId
    );

    // Build query
    let query = supabase
      .from("stock_requisitions")
      .select(
        `
        id, company_id, business_unit_id, sr_number, supplier_id, requisition_date, required_by_date, requested_by, status, notes, currency, created_by, created_at, updated_at,
        supplier:suppliers(id, supplier_name, supplier_code),
        business_unit:business_units(id, name, code),
        requested_by_user:users!stock_requisitions_requested_by_fkey(id, email, first_name, last_name),
        created_by_user:users!stock_requisitions_created_by_fkey(id, email, first_name, last_name),
        items:stock_requisition_items(
          id,
          sr_id,
          item_id,
          item_unit_option_id,
          uom_id,
          requested_qty,
          unit_price,
          total_price,
          fulfilled_qty,
          outstanding_qty,
          notes,
          item:items(id, item_code, item_name),
          units_of_measure(id, code, symbol),
          item_unit_options(
            id,
            item_id,
            uom_id,
            option_label,
            qty_per_unit,
            barcode,
            is_base,
            is_default,
            is_active,
            sort_order,
            units_of_measure(id, code, name, symbol)
          )
        )
      `,
        { count: "exact" }
      )
      .eq("company_id", companyId)
      .eq("business_unit_id", currentBusinessUnitId)
      .is("deleted_at", null);

    // Apply filters
    const status = searchParams.get("status");
    if (status && status !== "all") {
      query = query.eq("status", status);
    }

    const supplierId = searchParams.get("supplierId");
    if (supplierId) {
      query = query.eq("supplier_id", supplierId);
    }

    const search = searchParams.get("search");
    if (search) {
      query = query.or(`sr_number.ilike.%${search}%,notes.ilike.%${search}%`);
    }

    // Date range filters
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    if (startDate) {
      query = query.gte("requisition_date", startDate);
    }
    if (endDate) {
      query = query.lte("requisition_date", endDate);
    }

    // Pagination
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    query = query.range(from, to).order("created_at", { ascending: false });

    const {
      data: requisitions,
      error,
      count,
    } = await query.returns<StockRequisitionListQueryRow[]>();

    if (error) {
      console.error("Error fetching stock requisitions:", error);
      return NextResponse.json({ error: "Failed to fetch stock requisitions" }, { status: 500 });
    }

    // Format response
    const formattedRequisitions = requisitions?.map((sr) => {
      const canShowDocumentUnitPrice =
        documentSettings.showUnitPrice && capabilities.canViewUnitCost;
      const canShowDocumentLineTotal =
        documentSettings.showLineTotal && capabilities.canViewTotalAmount;
      const canShowDocumentTotalAmount =
        documentSettings.showTotalAmount && capabilities.canViewTotalAmount;
      const formattedItems =
        (sr.items as StockRequisitionListItemRow[] | null)?.map((item) => {
          const itemUnitOptionDetails = Array.isArray(item.item_unit_options)
            ? (item.item_unit_options[0] ?? null)
            : (item.item_unit_options ?? null);
          const baseUomCode = item.units_of_measure?.code || "";
          const qtyPerUnit = Number(itemUnitOptionDetails?.qty_per_unit ?? 1) || 1;
          const requestedQty = Number(item.requested_qty ?? 0);
          const unitPrice = Number(item.unit_price ?? 0);
          const totalPrice = requestedQty * qtyPerUnit * unitPrice;

          return {
            id: item.id,
            srId: item.sr_id,
            itemId: item.item_id,
            itemUnitOptionId: item.item_unit_option_id,
            uomId: item.uom_id,
            uomCode: item.units_of_measure?.code || undefined,
            itemUnitOption: itemUnitOptionDetails
              ? transformItemUnitOptionRow(
                  itemUnitOptionDetails as DbItemUnitOptionRow,
                  baseUomCode
                )
              : null,
            item: item.item
              ? {
                  id: item.item.id,
                  code: item.item.item_code,
                  name: item.item.item_name,
                }
              : null,
            requestedQty,
            unitPrice: capabilities.canViewUnitCost ? unitPrice : null,
            totalPrice: capabilities.canViewTotalAmount ? totalPrice : null,
            documentUnitPrice: canShowDocumentUnitPrice ? unitPrice : null,
            documentTotalPrice:
              canShowDocumentLineTotal || canShowDocumentTotalAmount ? totalPrice : null,
            fulfilledQty: Number(item.fulfilled_qty ?? 0),
            outstandingQty: Number(item.outstanding_qty ?? 0),
            notes: item.notes,
          };
        }) || [];

      return {
        id: sr.id,
        srNumber: sr.sr_number,
        companyId: sr.company_id,
        businessUnitId: sr.business_unit_id,
        businessUnit: sr.business_unit
          ? {
              id: sr.business_unit.id,
              name: sr.business_unit.name,
              code: sr.business_unit.code,
            }
          : null,
        supplierId: sr.supplier_id,
        supplier: sr.supplier
          ? {
              id: sr.supplier.id,
              name: sr.supplier.supplier_name,
              code: sr.supplier.supplier_code,
            }
          : null,
        requisitionDate: sr.requisition_date,
        requiredByDate: sr.required_by_date,
        requestedBy: sr.requested_by,
        requestedByUser: sr.requested_by_user
          ? {
              id: sr.requested_by_user.id,
              email: sr.requested_by_user.email,
              firstName: sr.requested_by_user.first_name,
              lastName: sr.requested_by_user.last_name,
            }
          : null,
        status: sr.status,
        notes: sr.notes,
        currency:
          capabilities.canViewTotalAmount || capabilities.canViewUnitCost
            ? (normalizeCurrency(sr.currency) ?? "PHP")
            : null,
        totalAmount: capabilities.canViewTotalAmount
          ? formattedItems.reduce((sum, item) => sum + (item.totalPrice ?? 0), 0)
          : null,
        documentCurrency:
          canShowDocumentUnitPrice || canShowDocumentLineTotal || canShowDocumentTotalAmount
            ? (normalizeCurrency(sr.currency) ?? "PHP")
            : null,
        documentTotalAmount: canShowDocumentTotalAmount
          ? formattedItems.reduce((sum, item) => sum + (item.documentTotalPrice ?? 0), 0)
          : null,
        items: formattedItems,
        capabilities,
        documentSettings,
        createdBy: sr.created_by,
        createdByUser: sr.created_by_user
          ? {
              id: sr.created_by_user.id,
              email: sr.created_by_user.email,
              firstName: sr.created_by_user.first_name,
              lastName: sr.created_by_user.last_name,
            }
          : null,
        createdAt: sr.created_at,
        updatedAt: sr.updated_at,
      };
    });

    return NextResponse.json({
      data: formattedRequisitions,
      capabilities,
      documentSettings,
      pagination: {
        total: count || 0,
        page,
        limit,
        totalPages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (error) {
    console.error("Internal server error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST /api/stock-requisitions
async function POSTHandler(request: NextRequest) {
  try {
    const unauthorized = await requirePermission(RESOURCES.STOCK_REQUISITIONS, "create");
    if (unauthorized) return unauthorized;
    const context = await requireRequestContext();
    if ("status" in context) return context;
    const { supabase, userId, companyId, currentBusinessUnitId } = context;
    const parsedBody = createStockRequisitionRequestSchema.safeParse(
      await request.json().catch(() => null)
    );

    if (!currentBusinessUnitId) {
      return NextResponse.json({ error: "Business unit context required" }, { status: 400 });
    }
    if (!parsedBody.success) {
      return NextResponse.json(
        { error: "Invalid stock requisition", code: "STOCK_REQUISITION_INVALID_REQUEST" },
        { status: 400 }
      );
    }
    const body = parsedBody.data;
    const capabilities = await resolveStockRequisitionCapabilities(userId, currentBusinessUnitId);
    if (
      !capabilities.canViewUnitCost &&
      (body.currency != null || body.items.some((item) => item.unitPrice !== undefined))
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    let resolvedLines: ResolvedStockRequisitionLineInput[];
    try {
      resolvedLines = await resolveStockRequisitionLineUnitOptions(supabase, companyId, body.items);
    } catch (error) {
      if (error instanceof StockRequisitionLineValidationError) {
        return createStockRequisitionSaveErrorResponse("Selected unit option is unavailable");
      }
      throw error;
    }

    const { data, error } = await supabase.rpc("save_stock_requisition", {
      p_company_id: companyId,
      p_business_unit_id: currentBusinessUnitId,
      p_user_id: userId,
      p_header: buildStockRequisitionHeader(body),
      p_lines: resolvedLines.map((item) => ({
        item_id: item.itemId,
        item_unit_option_id: item.item_unit_option_id,
        uom_id: item.uom_id,
        requested_qty: item.requestedQty,
        ...(item.unitPrice !== undefined ? { unit_price: item.unitPrice } : {}),
        ...(item.notes !== undefined ? { notes: item.notes } : {}),
      })),
    });
    const transactionEntryFailure = knownTransactionEntryErrorResponse(error);
    if (transactionEntryFailure) return transactionEntryFailure;
    if (error) {
      console.error("Error creating stock requisition:", error);
      return createStockRequisitionSaveErrorResponse(error.message);
    }
    const saved = data?.[0];
    if (!saved) {
      return createStockRequisitionSaveErrorResponse("");
    }
    return NextResponse.json(
      { id: saved.id, srNumber: saved.sr_number, status: saved.status },
      { status: 201 }
    );
  } catch (error) {
    console.error("Internal server error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export const GET = withActivityLogging(GETHandler, {
  action: "list",
  resourceType: "stock_requisitions",
  route: "/api/stock-requisitions",
});
export const POST = withActivityLogging(POSTHandler, {
  action: "create",
  resourceType: "stock_requisitions",
  route: "/api/stock-requisitions",
});
