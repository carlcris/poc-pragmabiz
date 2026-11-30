import { withActivityLogging } from "@/lib/activity-logging/route-activity-logger";
import { NextRequest, NextResponse } from "next/server";
import { requireLookupDataAccess } from "@/lib/auth";
import { requireRequestContext } from "@/lib/auth/requestContext";
import { RESOURCES } from "@/constants/resources";
import {
  ITEM_CATEGORY_RESPONSE_COLUMNS,
  toItemCategoryResponse,
  type ItemCategoryResponseRow,
} from "@/lib/item-category-response";
import type { ItemCategoryExpirationFilter } from "@/types/item-category";

const EXPIRATION_FILTERS: readonly ItemCategoryExpirationFilter[] = ["set", "not_set"];
const EXPIRATION_COUNTS_INCLUDE = "expirationCounts";

async function GETHandler(request: NextRequest) {
  try {
    const context = await requireRequestContext();
    if ("status" in context) return context;
    const { supabase, userId, companyId, currentBusinessUnitId } = context;
    const permissionCheck = await requireLookupDataAccess(RESOURCES.ITEM_CATEGORIES, {
      id: userId,
      companyId,
      businessUnitId: currentBusinessUnitId,
    });
    if (permissionCheck) return permissionCheck;

    const params = request.nextUrl.searchParams;
    const page = Number(params.get("page") ?? 1);
    const limit = Number(params.get("limit") ?? 5);
    const search = (params.get("search") ?? "").trim();
    const expiration = params.get("expiration");
    const include = params.get("include");
    if (
      !Number.isSafeInteger(page) ||
      page < 1 ||
      !Number.isSafeInteger(limit) ||
      limit < 1 ||
      limit > 50 ||
      search.length > 100 ||
      !Number.isSafeInteger(page * limit) ||
      (expiration !== null &&
        !EXPIRATION_FILTERS.includes(expiration as ItemCategoryExpirationFilter)) ||
      (include !== null && include !== EXPIRATION_COUNTS_INCLUDE)
    ) {
      return NextResponse.json({ error: "Invalid category search parameters" }, { status: 400 });
    }
    const searchPattern = search ? `%${search.replace(/[\\%_]/g, "\\$&")}%` : null;

    let query = supabase
      .from("item_categories")
      .select(ITEM_CATEGORY_RESPONSE_COLUMNS, { count: "exact" })
      .eq("company_id", companyId)
      .is("deleted_at", null)
      .order("name", { ascending: true })
      .order("id", { ascending: true })
      .range((page - 1) * limit, page * limit - 1);
    if (searchPattern) query = query.ilike("name", searchPattern);
    if (expiration === "set") query = query.not("expiration_unit", "is", null);
    if (expiration === "not_set") query = query.is("expiration_unit", null);

    // Filter counts follow the search but not the expiration filter, so each option shows
    // what selecting it would list. Only the settings page asks for them.
    const countCategories = (withExpiration: boolean) => {
      let countQuery = supabase
        .from("item_categories")
        .select("id", { count: "exact", head: true })
        .eq("company_id", companyId)
        .is("deleted_at", null);
      if (searchPattern) countQuery = countQuery.ilike("name", searchPattern);
      return withExpiration
        ? countQuery.not("expiration_unit", "is", null)
        : countQuery.is("expiration_unit", null);
    };
    const includeCounts = include === EXPIRATION_COUNTS_INCLUDE;
    const [result, setCount, notSetCount] = await Promise.all([
      query.returns<ItemCategoryResponseRow[]>(),
      includeCounts ? countCategories(true) : null,
      includeCounts ? countCategories(false) : null,
    ]);
    const countError = setCount?.error ?? notSetCount?.error;
    const filteredCount =
      typeof setCount?.count === "number" && typeof notSetCount?.count === "number"
        ? expiration === "set"
          ? setCount.count
          : expiration === "not_set"
            ? notSetCount.count
            : setCount.count + notSetCount.count
        : null;
    // PostgREST rejects an offset beyond the last row. The page's existing counts let
    // the UI recover to a valid page without another database request.
    const isOutOfRange =
      result.status === 416 &&
      !countError &&
      filteredCount !== null &&
      (page - 1) * limit >= filteredCount;
    if ((result.error && !isOutOfRange) || countError) {
      console.error("Failed to fetch item categories:", result.error ?? countError);
      return NextResponse.json({ error: "Failed to fetch item categories" }, { status: 500 });
    }
    const total = isOutOfRange ? filteredCount : (result.count ?? 0);
    return NextResponse.json({
      data: isOutOfRange ? [] : (result.data ?? []).map(toItemCategoryResponse),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      ...(includeCounts
        ? { expirationCounts: { set: setCount?.count ?? 0, notSet: notSetCount?.count ?? 0 } }
        : {}),
    });
  } catch (error) {
    console.error("Failed to fetch item categories:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export const GET = withActivityLogging(GETHandler, {
  action: "list",
  resourceType: "item_categories",
  route: "/api/item-categories",
});
