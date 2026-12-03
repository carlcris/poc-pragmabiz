import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { RESOURCES } from "@/constants/resources";
import { requirePermission } from "@/lib/auth";
import { requireRequestContext } from "@/lib/auth/requestContext";
import { withActivityLogging } from "@/lib/activity-logging/route-activity-logger";
import { fetchWarehouseLocationNamePaths } from "@/lib/reports/warehouse-location-name-paths";
import type { Database } from "@/types/database.types";
import {
  REPORT_LOCATION_SEARCH_MAX_LENGTH,
  type ReportLocationOptionsResponse,
} from "@/types/report-location-options";

type ReportLocationOptionRow = Pick<
  Database["public"]["Tables"]["warehouse_locations"]["Row"],
  "id" | "warehouse_id" | "code" | "name" | "path_ids"
> & {
  warehouse: Pick<Database["public"]["Tables"]["warehouses"]["Row"], "warehouse_name">;
};

const querySchema = z
  .object({
    warehouseId: z.string().uuid().optional(),
    search: z.string().trim().max(REPORT_LOCATION_SEARCH_MAX_LENGTH).optional(),
    page: z.coerce.number().int().min(1).max(1_000_000).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(5),
  })
  .strict();

async function GETHandler(request: NextRequest) {
  try {
    const unauthorized = await requirePermission(RESOURCES.REPORTS, "view");
    if (unauthorized) return unauthorized;

    const parsed = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid report location search parameters" },
        { status: 400 }
      );
    }

    const context = await requireRequestContext();
    if ("status" in context) return context;
    const { supabase, companyId, accessibleBusinessUnitIds } = context;
    const { warehouseId, search, page, limit } = parsed.data;
    const offset = (page - 1) * limit;
    let query = supabase
      .from("warehouse_locations")
      .select(
        "id, warehouse_id, code, name, path_ids, warehouse:warehouses!warehouse_locations_warehouse_id_fkey!inner(warehouse_name)"
      )
      .eq("company_id", companyId)
      .is("deleted_at", null)
      .eq("warehouse.company_id", companyId)
      .is("warehouse.deleted_at", null)
      .order("location_path", { ascending: true })
      .order("id", { ascending: true })
      .range(offset, offset + limit);

    query = accessibleBusinessUnitIds.length
      ? query.or(
          `business_unit_id.is.null,business_unit_id.in.(${accessibleBusinessUnitIds.join(",")})`,
          { referencedTable: "warehouse" }
        )
      : query.is("warehouse.business_unit_id", null);
    if (warehouseId) query = query.eq("warehouse_id", warehouseId);
    if (search) {
      // A literal, unanchored regex searches hierarchy names and codes. The
      // stored address has a trigram index; punctuation cannot become syntax.
      const literalSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query = query.filter("location_path", "imatch", literalSearch);
    }

    // The request-context client is not schema-generic. The named outbound FK
    // is many-to-one, and its inner embed always returns one warehouse object.
    const { data: matches, error } = await query.returns<ReportLocationOptionRow[]>();
    if (error) throw error;
    const locations = (matches ?? []).slice(0, limit);
    const namePaths = await fetchWarehouseLocationNamePaths(supabase, companyId, locations);

    return NextResponse.json<ReportLocationOptionsResponse>({
      data: locations.map((location) => ({
        id: location.id,
        warehouseId: location.warehouse_id,
        warehouseName: location.warehouse?.warehouse_name ?? null,
        code: location.code,
        name: location.name,
        locationNamePath: namePaths.get(location.id) || location.name || location.code,
      })),
      hasMore: (matches?.length ?? 0) > limit,
    });
  } catch (error) {
    console.error("Failed to fetch report location options:", error);
    return NextResponse.json({ error: "Failed to load report location options" }, { status: 500 });
  }
}

export const GET = withActivityLogging(GETHandler, {
  action: "list",
  resourceType: "reports",
  route: "/api/reports/location-options",
});
