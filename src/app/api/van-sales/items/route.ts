import { NextRequest, NextResponse } from "next/server";
import { withActivityLogging } from "@/lib/activity-logging/route-activity-logger";
import { RESOURCES } from "@/constants/resources";
import { requireTransactionEntryContext } from "@/lib/server/transaction-entry-request";
import { transactionEntryErrorResponse } from "@/lib/server/transaction-entry-errors";
import type {
  VanItemOption,
  VanItemsResponse,
  VanAdjustmentItemsResponse,
} from "@/types/van-item-options";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_PAGE = 10_000;
const MAX_LIMIT = 50;

type ActorVanRow = {
  van_warehouse_id: string | null;
  van_warehouse: {
    id: string;
    company_id: string;
    business_unit_id: string;
    is_active: boolean | null;
    deleted_at: string | null;
  } | null;
};
type VanItemRow = {
  item_id: string;
  available_stock: number | string | null;
  current_stock?: number | string | null;
  items: {
    id: string;
    item_code: string;
    item_name: string;
    sales_price: number | string | null;
    purchase_price?: number | string | null;
    uom_id: string;
    uom: { id: string; name: string };
    category: { name: string } | null;
  };
};
const positiveInteger = (
  value: string | null,
  fallback: number,
  maximum: number
): number | null => {
  if (value === null) return fallback;
  if (!/^[1-9]\d*$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed <= maximum ? parsed : null;
};
const searchPattern = (value: string) =>
  '"%' + value.replaceAll("\\", "\\\\").replaceAll('"', '\\"').replace(/[%_]/g, "\\$&") + '%"';

async function GETHandler(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const purpose = params.get("purpose") ?? "sale";
    if (purpose !== "sale" && purpose !== "adjustment") {
      return transactionEntryErrorResponse("TRANSACTION_ENTRY_INVALID");
    }
    const context = await requireTransactionEntryContext(
      purpose === "adjustment" ? RESOURCES.STOCK_ADJUSTMENTS : RESOURCES.VAN_SALES,
      "create"
    );
    if ("status" in context) return context;
    const { supabase, companyId, currentBusinessUnitId, userId } = context;
    const warehouseId = params.get("warehouseId") ?? "";
    const search = (params.get("search") ?? "").trim();
    const page = positiveInteger(params.get("page"), 1, MAX_PAGE);
    const limit = positiveInteger(params.get("limit"), 5, MAX_LIMIT);
    if (!UUID_PATTERN.test(warehouseId) || page === null || limit === null || search.length > 200) {
      return transactionEntryErrorResponse("TRANSACTION_ENTRY_INVALID");
    }
    const { data: actor, error: actorError } = await supabase
      .from("users")
      .select(
        "van_warehouse_id, van_warehouse:warehouses!users_van_warehouse_id_fkey(id, company_id, business_unit_id, is_active, deleted_at)"
      )
      .eq("id", userId)
      .eq("company_id", companyId)
      .eq("is_active", true)
      .is("deleted_at", null)
      .returns<ActorVanRow[]>()
      .maybeSingle();
    if (actorError) {
      console.error("Failed to resolve van item selection scope", { userId, error: actorError });
      return NextResponse.json({ error: "Could not load van items. Try again." }, { status: 500 });
    }
    const van = actor?.van_warehouse;
    if (
      !van ||
      actor.van_warehouse_id !== warehouseId ||
      van.id !== warehouseId ||
      van.company_id !== companyId ||
      van.business_unit_id !== currentBusinessUnitId ||
      van.is_active !== true ||
      van.deleted_at !== null
    ) {
      return transactionEntryErrorResponse("TRANSACTION_ENTRY_FORBIDDEN");
    }
    let query = supabase
      .from("item_warehouse")
      .select(
        `item_id, available_stock, ${purpose === "adjustment" ? "current_stock," : ""} items!inner(
        id, item_code, item_name, sales_price, ${purpose === "adjustment" ? "purchase_price," : ""} uom_id,
        uom:units_of_measure!items_uom_id_fkey!inner(id, name),
        category:item_categories!items_category_id_fkey(name)
      )`,
        { count: "exact" }
      )
      .eq("company_id", companyId)
      .eq("warehouse_id", warehouseId)
      .eq("is_active", true)
      .is("deleted_at", null)
      .eq("items.company_id", companyId)
      .eq("items.is_active", true)
      .is("items.deleted_at", null)
      .eq("items.uom.is_active", true)
      .is("items.uom.deleted_at", null);
    if (purpose === "sale") query = query.gt("available_stock", 0);
    if (search) {
      const pattern = searchPattern(search);
      query = query.or(`item_code.ilike.${pattern},item_name.ilike.${pattern}`, {
        referencedTable: "items",
      });
    }
    const { data, error, count } = await query
      .order("items(item_name)", { ascending: true })
      .order("item_id", { ascending: true })
      .range((page - 1) * limit, page * limit - 1)
      .returns<VanItemRow[]>();
    if (error) {
      console.error("Failed to load active van item choices", { warehouseId, error });
      return NextResponse.json({ error: "Could not load van items. Try again." }, { status: 500 });
    }
    const toOption = (row: VanItemRow): VanItemOption => ({
      itemId: row.item_id,
      itemCode: row.items.item_code,
      itemName: row.items.item_name,
      unitPrice: Number(row.items.sales_price ?? 0),
      availableStock: Number(row.available_stock ?? 0),
      uomId: row.items.uom_id,
      uomName: row.items.uom.name,
      ...(row.items.category?.name ? { categoryName: row.items.category.name } : {}),
    });
    const pagination = {
      page,
      limit,
      total: count ?? 0,
      totalPages: Math.ceil((count ?? 0) / limit),
    };
    const response: VanItemsResponse | VanAdjustmentItemsResponse =
      purpose === "adjustment"
        ? {
            data: (data ?? []).map((row) => ({
              ...toOption(row),
              currentStock: Number(row.current_stock ?? 0),
              unitCost: Number(row.items.purchase_price ?? 0),
            })),
            pagination,
          }
        : { data: (data ?? []).map(toOption), pagination };
    return NextResponse.json(response);
  } catch (error) {
    console.error("Unexpected van item selection failure", error);
    return NextResponse.json({ error: "Could not load van items. Try again." }, { status: 500 });
  }
}

export const GET = withActivityLogging(GETHandler, {
  action: "list",
  resourceType: "van_sales",
  route: "/api/van-sales/items",
});
