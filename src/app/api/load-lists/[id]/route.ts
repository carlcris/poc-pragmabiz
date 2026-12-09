import { knownTransactionEntryErrorResponse } from "@/lib/server/transaction-entry-errors";
import { withActivityLogging } from "@/lib/activity-logging/route-activity-logger";
import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { requireRequestContext } from "@/lib/auth/requestContext";
import { RESOURCES } from "@/constants/resources";
import { requireLoadListReceivingView } from "@/lib/receiving/permissions";
import {
  LoadListLineValidationError,
  resolveLoadListLineUnitOptions,
} from "../line-item-unit-options";
import { resolveLoadListCapabilities } from "@/lib/load-lists/permissions";

const normalizeOptionalDate = (value: unknown) => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const normalizeCurrency = (value: unknown) => {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toUpperCase();
  return /^[A-Z]{3}$/.test(normalized) ? normalized : null;
};

const resolveRequestCurrency = (value: unknown) => {
  if (value == null || value === "") return "PHP";
  const normalized = normalizeCurrency(value);
  if (!normalized) return null;
  return normalized;
};

type LoadListItemRow = {
  id: string;
  item_id: string;
  item_unit_option_id?: string | null;
  uom_id?: string | null;
  unit_name: string;
  qty_per_unit: number | string;
  load_list_qty: number | string;
  unit_price: number | string;
  notes: string | null;
  item?:
    | {
        id: string;
        item_code: string;
        item_name: string;
      }
    | {
        id: string;
        item_code: string;
        item_name: string;
      }[]
    | null;
  stock_requisition_links?: { id: string }[];
};

// GET /api/load-lists/[id]
async function GETHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const receivingOnly = request.nextUrl.searchParams.get("receivingOnly") === "true";
    const unauthorized = receivingOnly
      ? await requireLoadListReceivingView()
      : await requirePermission(RESOURCES.LOAD_LISTS, "view");
    if (unauthorized) return unauthorized;
    const { id } = await params;
    const context = await requireRequestContext();
    if ("status" in context) return context;
    const { supabase, userId, companyId, currentBusinessUnitId } = context;
    const capabilities = await resolveLoadListCapabilities(userId, currentBusinessUnitId);

    const stockRequisitionLinkProjection = receivingOnly
      ? ""
      : ", stock_requisition_links:load_list_sr_items(id)";
    const loadListQuery = supabase
      .from("load_lists")
      .select(
        `
        id,
        ll_number,
        supplier_ll_number,
        company_id,
        business_unit_id,
        destination_business_unit_id,
        supplier_id,
        container_number,
        seal_number,
        batch_number,
        liner_name,
        estimated_arrival_date,
        actual_arrival_date,
        load_date,
        status,
        currency,
        created_by,
        received_by,
        approved_by,
        received_date,
        approved_date,
        notes,
        created_at,
        updated_at,
        updated_by,
        supplier:suppliers(id, supplier_name, supplier_code, contact_person, email, phone),
        source_business_unit:business_units!load_lists_business_unit_id_fkey(id, name, code),
        destination_business_unit:business_units!load_lists_destination_business_unit_id_fkey(id, name, code),
        created_by_user:users!load_lists_created_by_fkey(id, email, first_name, last_name),
        received_by_user:users!load_lists_received_by_fkey(id, email, first_name, last_name),
        approved_by_user:users!load_lists_approved_by_fkey(id, email, first_name, last_name),
        items:load_list_items(
          id,
          item_id,
          item_unit_option_id,
          uom_id,
          unit_name,
          qty_per_unit,
          load_list_qty,
          unit_price,
          notes,
          item:items(id, item_code, item_name)${stockRequisitionLinkProjection}
        )
      `
      )
      .eq("id", id)
      .eq("company_id", companyId)
      .is("deleted_at", null);

    if (!receivingOnly) {
      loadListQuery.limit(1, { referencedTable: "items.stock_requisition_links" });
    }

    const { data: ll, error } = await loadListQuery.single();

    if (error) {
      console.error("Error fetching load list:", error);
      return NextResponse.json({ error: "Load list not found" }, { status: 404 });
    }

    // Format response
    const sourceBusinessUnit = Array.isArray(ll.source_business_unit)
      ? ll.source_business_unit[0]
      : (ll.source_business_unit ?? null);
    const destinationBusinessUnit = Array.isArray(ll.destination_business_unit)
      ? ll.destination_business_unit[0]
      : (ll.destination_business_unit ?? null);
    const supplier = Array.isArray(ll.supplier) ? ll.supplier[0] : (ll.supplier ?? null);
    const isSourceBusinessUnit = ll.business_unit_id === currentBusinessUnitId;
    const isTargetBusinessUnit = ll.destination_business_unit_id === currentBusinessUnitId;

    if (
      !currentBusinessUnitId ||
      (receivingOnly ? !isTargetBusinessUnit : !isSourceBusinessUnit && !isTargetBusinessUnit)
    ) {
      return NextResponse.json({ error: "Load list not found" }, { status: 404 });
    }
    const createdByUser = Array.isArray(ll.created_by_user)
      ? ll.created_by_user[0]
      : (ll.created_by_user ?? null);
    const receivedByUser = Array.isArray(ll.received_by_user)
      ? ll.received_by_user[0]
      : (ll.received_by_user ?? null);
    const approvedByUser = Array.isArray(ll.approved_by_user)
      ? ll.approved_by_user[0]
      : (ll.approved_by_user ?? null);
    const items = ll.items as LoadListItemRow[] | null;
    const formattedLL = {
      id: ll.id,
      llNumber: ll.ll_number,
      supplierLlNumber: ll.supplier_ll_number,
      companyId: ll.company_id,
      sourceBusinessUnitId: ll.business_unit_id,
      sourceBusinessUnit: sourceBusinessUnit
        ? {
            id: sourceBusinessUnit.id,
            name: sourceBusinessUnit.name,
            code: sourceBusinessUnit.code,
          }
        : null,
      destinationBusinessUnitId: ll.destination_business_unit_id,
      destinationBusinessUnit: destinationBusinessUnit
        ? {
            id: destinationBusinessUnit.id,
            name: destinationBusinessUnit.name,
            code: destinationBusinessUnit.code,
          }
        : null,
      supplierId: ll.supplier_id,
      supplier: supplier
        ? {
            id: supplier.id,
            name: supplier.supplier_name,
            code: supplier.supplier_code,
            contactPerson: supplier.contact_person,
            email: supplier.email,
            phone: supplier.phone,
          }
        : null,
      isSourceBusinessUnit,
      isTargetBusinessUnit,
      containerNumber: ll.container_number,
      sealNumber: ll.seal_number,
      batchNumber: ll.batch_number,
      linerName: ll.liner_name,
      estimatedArrivalDate: ll.estimated_arrival_date,
      actualArrivalDate: ll.actual_arrival_date,
      loadDate: ll.load_date,
      status: ll.status,
      currency: normalizeCurrency(ll.currency) ?? "PHP",
      createdBy: ll.created_by,
      createdByUser: createdByUser
        ? {
            id: createdByUser.id,
            email: createdByUser.email,
            firstName: createdByUser.first_name,
            lastName: createdByUser.last_name,
          }
        : null,
      receivedBy: ll.received_by,
      receivedByUser: receivedByUser
        ? {
            id: receivedByUser.id,
            email: receivedByUser.email,
            firstName: receivedByUser.first_name,
            lastName: receivedByUser.last_name,
          }
        : null,
      approvedBy: ll.approved_by,
      approvedByUser: approvedByUser
        ? {
            id: approvedByUser.id,
            email: approvedByUser.email,
            firstName: approvedByUser.first_name,
            lastName: approvedByUser.last_name,
          }
        : null,
      receivedDate: ll.received_date,
      approvedDate: ll.approved_date,
      notes: ll.notes,
      totalAmount: items?.reduce((sum, item) => {
        return (
          sum +
          parseFloat(String(item.load_list_qty)) *
            parseFloat(String(item.qty_per_unit)) *
            parseFloat(String(item.unit_price))
        );
      }, 0),
      capabilities,
      items: items?.map((item) => {
        const itemDetails = Array.isArray(item.item) ? (item.item[0] ?? null) : (item.item ?? null);
        const qtyPerUnit = parseFloat(String(item.qty_per_unit));
        const loadListQty = parseFloat(String(item.load_list_qty));
        const unitPrice = parseFloat(String(item.unit_price));
        return {
          id: item.id,
          itemId: item.item_id,
          itemUnitOptionId: item.item_unit_option_id,
          uomId: item.uom_id || undefined,
          unitName: item.unit_name,
          qtyPerUnit,
          item: itemDetails
            ? {
                id: itemDetails.id,
                code: itemDetails.item_code,
                name: itemDetails.item_name,
              }
            : null,
          loadListQty,
          unitPrice,
          totalPrice: loadListQty * qtyPerUnit * unitPrice,
          notes: item.notes,
          ...(!receivingOnly && {
            isLinkedToStockRequisition: Boolean(item.stock_requisition_links?.length),
          }),
        };
      }),
      createdAt: ll.created_at,
      updatedAt: ll.updated_at,
      updatedBy: ll.updated_by,
    };

    return NextResponse.json(formattedLL);
  } catch (error) {
    console.error("Internal server error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PUT /api/load-lists/[id]
async function PUTHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const unauthorized = await requirePermission(RESOURCES.LOAD_LISTS, "edit");
    if (unauthorized) return unauthorized;
    const { id } = await params;
    const context = await requireRequestContext();
    if ("status" in context) return context;
    const { supabase, userId, companyId, currentBusinessUnitId } = context;
    const body = await request.json();

    if (!currentBusinessUnitId) {
      return NextResponse.json({ error: "Business unit context required" }, { status: 400 });
    }

    // Check if load list exists
    const { data: existingLL, error: fetchError } = await supabase
      .from("load_lists")
      .select("id, status, currency, liner_name, estimated_arrival_date")
      .eq("id", id)
      .eq("company_id", companyId)
      .eq("business_unit_id", currentBusinessUnitId)
      .is("deleted_at", null)
      .single();

    if (fetchError || !existingLL) {
      return NextResponse.json({ error: "Load list not found" }, { status: 404 });
    }

    // Only allow editing draft and confirmed load lists
    if (!["draft", "confirmed"].includes(existingLL.status)) {
      return NextResponse.json(
        { error: "Only draft or confirmed load lists can be edited" },
        { status: 400 }
      );
    }

    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json({ error: "At least one item is required" }, { status: 400 });
    }

    if (body.items?.some((item: { unitPrice?: unknown }) => item.unitPrice == null)) {
      return NextResponse.json(
        { error: "Unit price is required for each load list line" },
        { status: 400 }
      );
    }

    const currency =
      body.currency === undefined ? existingLL.currency : resolveRequestCurrency(body.currency);

    if (!currency) {
      return NextResponse.json(
        { error: "Currency must be a 3-letter currency code" },
        { status: 400 }
      );
    }

    let resolvedLineItems;
    try {
      resolvedLineItems = await resolveLoadListLineUnitOptions(supabase, companyId, body.items);
    } catch (error) {
      if (error instanceof LoadListLineValidationError) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      throw error;
    }

    const loadDate = normalizeOptionalDate(body.loadDate);

    const rpcItems = resolvedLineItems.map((item) => ({
      item_id: item.itemId,
      item_unit_option_id: item.item_unit_option_id,
      load_list_qty: item.loadListQty,
      unit_price: Number(item.unitPrice),
      notes: item.notes ?? null,
    }));

    const { data: updatedRows, error: updateError } = await supabase.rpc("update_load_list", {
      p_company_id: companyId,
      p_source_business_unit_id: currentBusinessUnitId,
      p_user_id: userId,
      p_load_list_id: id,
      p_supplier_id: body.supplierId,
      p_supplier_ll_number: body.supplierLlNumber ?? null,
      p_container_number: body.containerNumber ?? null,
      p_seal_number: body.sealNumber ?? null,
      p_batch_number: body.batchNumber ?? null,
      // Liner and ETA belong to the in-transit transition; edits keep the stored values.
      p_liner_name: existingLL.liner_name,
      p_estimated_arrival_date: existingLL.estimated_arrival_date,
      p_load_date: loadDate,
      p_currency: currency,
      p_notes: body.notes ?? null,
      p_items: rpcItems,
    });
    const transactionEntryFailure = knownTransactionEntryErrorResponse(updateError);
    if (transactionEntryFailure) return transactionEntryFailure;

    if (updateError) {
      console.error("Error updating load list:", updateError);
      const safeMessages = new Set([
        "Load list not found",
        "Only draft or confirmed load lists can be edited",
        "Supplier not found",
        "Load list items must contain between 1 and 500 lines",
        "Load list contains an invalid line",
      ]);
      const status = updateError.message === "Unauthorized" ? 403 : 400;
      const error = safeMessages.has(updateError.message)
        ? updateError.message
        : "Failed to update load list";
      return NextResponse.json({ error }, { status });
    }

    const ll = updatedRows?.[0];
    if (!ll) {
      return NextResponse.json({ error: "Failed to update load list" }, { status: 500 });
    }
    return NextResponse.json({
      id: ll.id,
      llNumber: ll.ll_number,
      status: ll.status,
      currency: ll.currency,
    });
  } catch (error) {
    console.error("Internal server error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE /api/load-lists/[id] (soft delete)
async function DELETEHandler(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const unauthorized = await requirePermission(RESOURCES.LOAD_LISTS, "delete");
    if (unauthorized) return unauthorized;
    const { id } = await params;
    const context = await requireRequestContext();
    if ("status" in context) return context;
    const { supabase, userId, companyId, currentBusinessUnitId } = context;

    if (!currentBusinessUnitId) {
      return NextResponse.json({ error: "Business unit context required" }, { status: 400 });
    }

    // Check if load list exists
    const { data: existingLL, error: fetchError } = await supabase
      .from("load_lists")
      .select("id, status")
      .eq("id", id)
      .eq("company_id", companyId)
      .eq("business_unit_id", currentBusinessUnitId)
      .is("deleted_at", null)
      .single();

    if (fetchError || !existingLL) {
      return NextResponse.json({ error: "Load list not found" }, { status: 404 });
    }

    // Only allow deleting draft and confirmed load lists
    if (!["draft", "confirmed"].includes(existingLL.status)) {
      return NextResponse.json(
        { error: "Only draft or confirmed load lists can be deleted" },
        { status: 400 }
      );
    }

    // Soft delete
    const { error: deleteError } = await supabase
      .from("load_lists")
      .update({
        deleted_at: new Date().toISOString(),
        updated_by: userId,
      })
      .eq("id", id)
      .eq("business_unit_id", currentBusinessUnitId);

    if (deleteError) {
      console.error("Error deleting load list:", deleteError);
      return NextResponse.json({ error: "Failed to delete load list" }, { status: 500 });
    }

    return NextResponse.json({ message: "Load list deleted successfully" });
  } catch (error) {
    console.error("Internal server error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export const GET = withActivityLogging(GETHandler, {
  action: "view",
  resourceType: "load_lists",
  route: "/api/load-lists/[id]",
});
export const PUT = withActivityLogging(PUTHandler, {
  action: "update",
  resourceType: "load_lists",
  route: "/api/load-lists/[id]",
});
export const DELETE = withActivityLogging(DELETEHandler, {
  action: "delete",
  resourceType: "load_lists",
  route: "/api/load-lists/[id]",
});
