import { readTransactionEntryPayload } from "@/lib/server/transaction-entry-request";
import {
  knownTransactionEntryErrorResponse,
  transactionEntryErrorResponse,
  unexpectedTransactionEntryErrorResponse,
} from "@/lib/server/transaction-entry-errors";
import { recordTransactionEntryActivity } from "@/lib/server/transaction-entry-activity";
import { fetchStockTransactionLocationPaths } from "@/lib/stock-transaction-location-paths";
import {
  setActivityContextIfAvailable,
  withActivityLogging,
} from "@/lib/activity-logging/route-activity-logger";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/lib/auth";
import { requireRequestContext } from "@/lib/auth/requestContext";
import { RESOURCES } from "@/constants/resources";
import { stockMoveSchema } from "@/lib/validations/stock-move";
import { mapStockMoveRpcError, stockMoveErrorResponse } from "./stock-move-errors";
import type { StockMoveResponse } from "@/types/stock-move";

type TransactionListItemRow = {
  id: string;
  quantity: number | string | null;
  unit_cost: number | string | null;
  total_cost: number | string | null;
  batch_no: string | null;
  serial_no: string | null;
  expiry_date: string | null;
  notes: string | null;
  created_at: string;
  transaction:
    | {
        id: string;
        transaction_code: string;
        transaction_type: string;
        transaction_date: string;
        warehouse_id: string | null;
        to_warehouse_id: string | null;
        from_location_id: string | null;
        to_location_id: string | null;
        reference_type: string | null;
        reference_id: string | null;
        status: string;
        notes: string | null;
        created_by: string | null;
        created_at: string;
        warehouse:
          | { id: string; warehouse_code: string | null; warehouse_name: string | null }
          | { id: string; warehouse_code: string | null; warehouse_name: string | null }[]
          | null;
        toWarehouse:
          | { id: string; warehouse_code: string | null; warehouse_name: string | null }
          | { id: string; warehouse_code: string | null; warehouse_name: string | null }[]
          | null;
        fromLocation:
          | { id: string; code: string | null; name: string | null; path_ids: string[] }
          | { id: string; code: string | null; name: string | null; path_ids: string[] }[]
          | null;
        toLocation:
          | { id: string; code: string | null; name: string | null; path_ids: string[] }
          | { id: string; code: string | null; name: string | null; path_ids: string[] }[]
          | null;
        creator:
          | { id: string; first_name: string | null; last_name: string | null }
          | { id: string; first_name: string | null; last_name: string | null }[]
          | null;
      }
    | {
        id: string;
        transaction_code: string;
        transaction_type: string;
        transaction_date: string;
        warehouse_id: string | null;
        to_warehouse_id: string | null;
        from_location_id: string | null;
        to_location_id: string | null;
        reference_type: string | null;
        reference_id: string | null;
        status: string;
        notes: string | null;
        created_by: string | null;
        created_at: string;
        warehouse:
          | { id: string; warehouse_code: string | null; warehouse_name: string | null }
          | { id: string; warehouse_code: string | null; warehouse_name: string | null }[]
          | null;
        toWarehouse:
          | { id: string; warehouse_code: string | null; warehouse_name: string | null }
          | { id: string; warehouse_code: string | null; warehouse_name: string | null }[]
          | null;
        fromLocation:
          | { id: string; code: string | null; name: string | null; path_ids: string[] }
          | { id: string; code: string | null; name: string | null; path_ids: string[] }[]
          | null;
        toLocation:
          | { id: string; code: string | null; name: string | null; path_ids: string[] }
          | { id: string; code: string | null; name: string | null; path_ids: string[] }[]
          | null;
        creator:
          | { id: string; first_name: string | null; last_name: string | null }
          | { id: string; first_name: string | null; last_name: string | null }[]
          | null;
      }[]
    | null;
  item:
    | {
        id: string;
        item_code: string | null;
        item_name: string | null;
        uom?:
          | {
              id: string;
              code: string | null;
              name: string | null;
            }
          | {
              id: string;
              code: string | null;
              name: string | null;
            }[]
          | null;
      }
    | {
        id: string;
        item_code: string | null;
        item_name: string | null;
        uom?:
          | {
              id: string;
              code: string | null;
              name: string | null;
            }
          | {
              id: string;
              code: string | null;
              name: string | null;
            }[]
          | null;
      }[]
    | null;
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const PUTAWAY_LOCATION_LABEL = "PUTAWAY";
const transactionDateFilterSchema = z.iso.date().refine((value) => value >= "0001-01-01");

const parsePositiveInt = (value: string | null, fallback: number) => {
  const parsed = Number.parseInt(value || "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const normalizeSearch = (value: string | null) => {
  if (!value) return null;
  const normalized = value.trim();
  return normalized.length > 0 ? normalized : null;
};

const quoteSearchLiteral = (search: string) => {
  // Use an escaped regex so punctuation, including PostgREST's LIKE "*", stays literal.
  const literal = search.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&");
  return '"' + literal.replace(/["\\]/g, "\\$&") + '"';
};

const pickFirst = <T>(value: T | T[] | null | undefined): T | null => {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }
  return value ?? null;
};

const isPutawayTransfer = (
  transaction: { transaction_type: string | null; reference_type: string | null } | null
) => transaction?.transaction_type === "transfer" && transaction.reference_type === "putaway_task";

// GET /api/stock-transactions
async function GETHandler(request: NextRequest) {
  try {
    // Require 'stock_transactions' view permission
    const unauthorized = await requirePermission(RESOURCES.STOCK_TRANSACTIONS, "view");
    if (unauthorized) return unauthorized;

    const context = await requireRequestContext();
    if ("status" in context) return context;
    const { supabase, companyId, currentBusinessUnitId } = context;
    const { searchParams } = new URL(request.url);

    const page = parsePositiveInt(searchParams.get("page"), 1);
    const limit = Math.min(parsePositiveInt(searchParams.get("limit"), DEFAULT_LIMIT), MAX_LIMIT);
    const offset = (page - 1) * limit;
    const search = normalizeSearch(searchParams.get("search"));
    const transactionType = searchParams.get("transactionType");
    const warehouseId = searchParams.get("warehouseId");
    const itemId = searchParams.get("itemId");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    if (
      (startDate && !transactionDateFilterSchema.safeParse(startDate).success) ||
      (endDate && !transactionDateFilterSchema.safeParse(endDate).success) ||
      (startDate && endDate && startDate > endDate)
    ) {
      return NextResponse.json({ error: "Invalid transaction date range" }, { status: 400 });
    }

    if (warehouseId && !UUID_REGEX.test(warehouseId)) {
      return NextResponse.json({ error: "Invalid warehouse filter" }, { status: 400 });
    }
    if (itemId && !UUID_REGEX.test(itemId)) {
      return NextResponse.json({ error: "Invalid item filter" }, { status: 400 });
    }
    if (
      transactionType &&
      transactionType !== "all" &&
      transactionType !== "in" &&
      transactionType !== "out" &&
      transactionType !== "transfer" &&
      transactionType !== "adjustment"
    ) {
      return NextResponse.json({ error: "Invalid transaction type" }, { status: 400 });
    }

    let query = supabase
      .from("stock_transaction_items")
      .select(
        `
        id,
        quantity,
        unit_cost,
        total_cost,
        batch_no,
        serial_no,
        expiry_date,
        notes,
        created_at,
        transaction:stock_transactions!inner(
          id,
          transaction_code,
          transaction_type,
          transaction_date,
          warehouse_id,
          to_warehouse_id,
          from_location_id,
          to_location_id,
          reference_type,
          reference_id,
          status,
          notes,
          created_by,
          created_at,
          warehouse:warehouses!stock_transactions_warehouse_id_fkey(id, warehouse_code, warehouse_name),
          toWarehouse:warehouses!stock_transactions_to_warehouse_id_fkey(id, warehouse_code, warehouse_name),
          fromLocation:warehouse_locations!stock_transactions_from_location_id_fkey(id, code, name, path_ids),
          toLocation:warehouse_locations!stock_transactions_to_location_id_fkey(id, code, name, path_ids),
          creator:users!stock_transactions_created_by_fkey(id, first_name, last_name)
        ),
        item:items!inner(
          id,
          item_code,
          item_name,
          uom:units_of_measure(id, code, name)
        )
        ${search ? ", matching_item:items(), matching_transaction:stock_transactions()" : ""}
      `,
        { count: "exact" }
      )
      .eq("transaction.company_id", companyId)
      .is("deleted_at", null)
      .is("transaction.deleted_at", null);

    if (currentBusinessUnitId) {
      query = query.eq("transaction.business_unit_id", currentBusinessUnitId);
    }

    if (transactionType && transactionType !== "all") {
      query = query.eq("transaction.transaction_type", transactionType);
    }
    if (warehouseId) {
      query = query.eq("transaction.warehouse_id", warehouseId);
    }
    if (itemId) {
      query = query.eq("item_id", itemId);
    }
    if (startDate) {
      query = query.gte("transaction.transaction_date", startDate);
    }
    if (endDate) {
      query = query.lte("transaction.transaction_date", endDate);
    }
    if (search) {
      const value = quoteSearchLiteral(search);
      // Filter-only embeds let SQL combine item and transaction matches before pagination.
      query = query
        .eq("matching_item.company_id", companyId)
        .is("matching_item.deleted_at", null)
        .or(`item_code.imatch.${value},item_name.imatch.${value}`, {
          referencedTable: "matching_item",
        })
        .or(`transaction_code.imatch.${value},notes.imatch.${value}`, {
          referencedTable: "matching_transaction",
        })
        .or("matching_item.not.is.null,matching_transaction.not.is.null");
    }

    const {
      data: transactionItems,
      error: txError,
      count,
    } = await query
      .order("transaction(created_at)", { ascending: false })
      .order("id", { ascending: false })
      .range(offset, offset + limit - 1);

    if (txError) {
      console.error("Error fetching stock transactions", txError);
      return NextResponse.json({ error: "Failed to fetch transactions" }, { status: 500 });
    }

    // Format stock transactions
    const typedTransactionItems = (transactionItems || []) as unknown as TransactionListItemRow[];

    const locations = typedTransactionItems.flatMap((item) => {
      const transaction = pickFirst(item.transaction);
      return [pickFirst(transaction?.fromLocation), pickFirst(transaction?.toLocation)].filter(
        (location) => location !== null
      );
    });
    const locationPaths = await fetchStockTransactionLocationPaths(supabase, companyId, locations);
    const formatLocationPath = (location: (typeof locations)[number] | null) =>
      location ? locationPaths.get(location.id) || null : null;

    const formattedTransactions = typedTransactionItems
      .map((item) => {
        const transaction = pickFirst(item.transaction);
        const itemRecord = pickFirst(item.item);
        const uomRecord = pickFirst(itemRecord?.uom);
        const warehouseRecord = pickFirst(transaction?.warehouse);
        const toWarehouseRecord = pickFirst(transaction?.toWarehouse);
        const fromLocationRecord = pickFirst(transaction?.fromLocation);
        const toLocationRecord = pickFirst(transaction?.toLocation);
        const creatorRecord = pickFirst(transaction?.creator);

        if (!transaction || !itemRecord) {
          return null;
        }

        return {
          id: item.id, // Use transaction item ID as unique key
          transactionId: transaction.id,
          companyId,
          transactionCode: transaction.transaction_code,
          transactionDate: transaction.transaction_date,
          transactionType: transaction.transaction_type,
          itemId: itemRecord.id,
          itemCode: itemRecord.item_code,
          itemName: itemRecord.item_name,
          warehouseId: transaction.warehouse_id,
          warehouseCode: warehouseRecord?.warehouse_code || "",
          warehouseName: warehouseRecord?.warehouse_name || "",
          fromLocationId: transaction.from_location_id,
          fromLocationCode:
            fromLocationRecord?.code ||
            (isPutawayTransfer(transaction) ? PUTAWAY_LOCATION_LABEL : ""),
          fromLocationName: fromLocationRecord?.name || "",
          fromLocationPath:
            formatLocationPath(fromLocationRecord) ||
            (isPutawayTransfer(transaction) ? PUTAWAY_LOCATION_LABEL : null),
          toWarehouseId: transaction.to_warehouse_id,
          toWarehouseCode: toWarehouseRecord?.warehouse_code || "",
          toWarehouseName: toWarehouseRecord?.warehouse_name || "",
          toLocationId: transaction.to_location_id,
          toLocationCode: toLocationRecord?.code || "",
          toLocationName: toLocationRecord?.name || "",
          toLocationPath: formatLocationPath(toLocationRecord),
          quantity: parseFloat(String(item.quantity ?? 0)),
          uom: uomRecord?.code || "",
          unitCost: parseFloat(String(item.unit_cost ?? 0)),
          totalCost: parseFloat(String(item.total_cost ?? 0)),
          batchNo: item.batch_no,
          serialNo: item.serial_no,
          expiryDate: item.expiry_date,
          referenceType: transaction.reference_type,
          referenceId: transaction.reference_id,
          referenceNumber: transaction.transaction_code,
          reason: transaction.notes || "",
          notes: item.notes || "",
          createdBy: transaction.created_by,
          createdByName:
            `${creatorRecord?.first_name || ""} ${creatorRecord?.last_name || ""}`.trim() ||
            "Unknown",
          createdAt: transaction.created_at,
          updatedAt: item.created_at,
        };
      })
      .filter((item) => item !== null);

    return NextResponse.json({
      data: formattedTransactions,
      pagination: {
        total: count || 0,
        page,
        limit,
        totalPages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (error) {
    console.error("Error listing stock transactions", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST /api/stock-transactions
async function POSTHandler(request: NextRequest) {
  try {
    const unauthorized = await requirePermission(RESOURCES.STOCK_TRANSACTIONS, "create");
    if (unauthorized) {
      const failure = stockMoveErrorResponse(
        unauthorized.status === 401 ? "STOCK_MOVE_UNAUTHORIZED" : "STOCK_MOVE_FORBIDDEN"
      );
      return NextResponse.json(failure.body, { status: failure.status });
    }

    const context = await requireRequestContext();
    if ("status" in context) {
      const failure = stockMoveErrorResponse(
        context.status === 401 ? "STOCK_MOVE_UNAUTHORIZED" : "STOCK_MOVE_CONTEXT_INVALID"
      );
      return NextResponse.json(failure.body, { status: failure.status });
    }
    const { supabase, companyId, currentBusinessUnitId, userId } = context;
    const body = await readTransactionEntryPayload(request, {
      keys: [
        "transactionType",
        "transactionDate",
        "warehouseId",
        "toWarehouseId",
        "fromLocationId",
        "toLocationId",
        "referenceType",
        "referenceId",
        "referenceCode",
        "notes",
        "items",
      ],
      lineKey: "items",
      lineKeys: [
        "itemId",
        "quantity",
        "unitCost",
        "uomId",
        "batchNo",
        "serialNo",
        "expiryDate",
        "notes",
        "batchSelection",
      ],
      requireLines: true,
      rejectUnknownKeys: true,
    });
    if (body instanceof NextResponse) {
      const failure = stockMoveErrorResponse("STOCK_MOVE_DETAILS_INVALID");
      return NextResponse.json(failure.body, { status: failure.status });
    }
    if (!currentBusinessUnitId) {
      const failure = stockMoveErrorResponse("STOCK_MOVE_CONTEXT_INVALID");
      return NextResponse.json(failure.body, { status: failure.status });
    }

    if (body.transactionType === "transfer") {
      const locationUnauthorized = await requirePermission(
        RESOURCES.TRANSFER_BETWEEN_LOCATIONS,
        "create"
      );
      if (locationUnauthorized) {
        const failure = stockMoveErrorResponse(
          locationUnauthorized.status === 401 ? "STOCK_MOVE_UNAUTHORIZED" : "STOCK_MOVE_FORBIDDEN"
        );
        return NextResponse.json(failure.body, { status: failure.status });
      }
      const parsed = stockMoveSchema.safeParse(body);
      if (!parsed.success) {
        const failure = stockMoveErrorResponse("STOCK_MOVE_DETAILS_INVALID");
        return NextResponse.json(failure.body, { status: failure.status });
      }
      const move = parsed.data;
      const [item] = move.items;
      const { data, error } = await supabase.rpc("move_stock_transactionally", {
        p_business_unit_id: currentBusinessUnitId,
        p_item_id: item.itemId,
        p_source_warehouse_id: move.warehouseId,
        p_destination_warehouse_id: move.toWarehouseId,
        p_from_location_id: move.fromLocationId,
        p_to_location_id: move.toLocationId,
        p_quantity: item.quantity,
        p_batch_selection_mode: item.batchSelection.mode,
        p_batch_location_ids: item.batchSelection.batchLocationIds,
        p_transaction_date: move.transactionDate,
      });
      if (error || !data) {
        console.error("Error moving stock transactionally", {
          error,
          itemId: item.itemId,
        });
        const knownFailure = knownTransactionEntryErrorResponse(error);
        if (knownFailure) return knownFailure;
        const failure = mapStockMoveRpcError(error?.message ?? "");
        return NextResponse.json(failure.body, { status: failure.status });
      }
      const result = data as StockMoveResponse;
      setActivityContextIfAvailable({ entityId: result.id, entityCode: result.transactionCode });
      return NextResponse.json(result, { status: 201 });
    }
    if (body.transactionType !== "in" && body.transactionType !== "out") {
      return NextResponse.json({ error: "Invalid stock transaction type" }, { status: 400 });
    }

    if (body.toWarehouseId) return transactionEntryErrorResponse("TRANSACTION_ENTRY_INVALID");
    const stockPayload = { ...body };
    delete stockPayload.toWarehouseId;
    stockPayload.items = Array.isArray(body.items)
      ? body.items.map((line) => {
          if (typeof line !== "object" || line === null || Array.isArray(line)) return line;
          const item = { ...line };
          delete item.batchSelection;
          return item;
        })
      : [];
    const { data, error } = await supabase.rpc("create_stock_entry_transaction", {
      p_company_id: companyId,
      p_business_unit_id: currentBusinessUnitId,
      p_user_id: userId,
      p_payload: stockPayload,
    });
    if (error || !data)
      return unexpectedTransactionEntryErrorResponse("Failed to create stock entry", error);
    recordTransactionEntryActivity(data);
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    console.error("Error creating stock transaction", error);
    const failure = stockMoveErrorResponse("STOCK_MOVE_FAILED");
    return NextResponse.json(failure.body, { status: failure.status });
  }
}

export const GET = withActivityLogging(GETHandler, {
  action: "list",
  resourceType: "stock_transactions",
  route: "/api/stock-transactions",
});
export const POST = withActivityLogging(POSTHandler, {
  action: "create",
  resourceType: "stock_transactions",
  route: "/api/stock-transactions",
  captureRequestBody: false,
});
