import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { RESOURCES } from "@/constants/resources";
import { withActivityLogging } from "@/lib/activity-logging/route-activity-logger";
import { requirePermission } from "@/lib/auth";
import { requireRequestContext } from "@/lib/auth/requestContext";

const querySchema = z
  .object({
    quantityType: z.enum(["on_hand", "available"]),
    warehouseId: z.string().uuid().optional(),
    page: z.coerce.number().int().min(1).max(1_000_000).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .strict();

async function GETHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const unauthorized = await requirePermission(RESOURCES.ITEMS, "view");
    if (unauthorized) return unauthorized;

    const context = await requireRequestContext();
    if ("status" in context) return context;

    const { id } = await params;
    const parsed = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
    if (!z.string().uuid().safeParse(id).success || !parsed.success) {
      return NextResponse.json(
        { error: "Invalid item quantity composition query" },
        { status: 400 }
      );
    }
    if (!context.currentBusinessUnitId) {
      return NextResponse.json(
        {
          error: "Select a business unit before viewing the quantity breakdown.",
          code: "BUSINESS_UNIT_REQUIRED",
        },
        { status: 400 }
      );
    }

    const { data, error } = await context.supabase.rpc("get_item_quantity_composition", {
      p_company_id: context.companyId,
      p_item_id: id,
      p_business_unit_id: context.currentBusinessUnitId,
      p_warehouse_id: parsed.data.warehouseId ?? null,
      p_quantity_type: parsed.data.quantityType,
      p_page: parsed.data.page,
      p_limit: parsed.data.limit,
    });

    if (error) {
      console.error("Failed to load item quantity composition", { itemId: id, error });
      if (error.code === "P0001" && error.message === "INVENTORY_COMPOSITION_ITEM_NOT_FOUND") {
        return NextResponse.json(
          { error: "This item is no longer available. Refresh the inventory list and try again." },
          { status: 404 }
        );
      }
      if (error.code === "P0001" && error.message === "INVENTORY_COMPOSITION_SCOPE_NOT_FOUND") {
        return NextResponse.json(
          { error: "This warehouse is not available in the selected business unit." },
          { status: 404 }
        );
      }
      if (error.code === "P0001" && error.message === "INVENTORY_COMPOSITION_MISMATCH") {
        return NextResponse.json(
          {
            error:
              "The stock breakdown does not match the warehouse balance. Ask an inventory administrator to reconcile this item's stock.",
            code: "INVENTORY_COMPOSITION_MISMATCH",
          },
          { status: 409 }
        );
      }
      if (error.code === "42501") {
        return NextResponse.json(
          { error: "You do not have access to this inventory scope." },
          { status: 403 }
        );
      }
      if (error.code === "22023") {
        return NextResponse.json(
          { error: "Invalid item quantity composition query" },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: "Failed to load item quantity composition" },
        { status: 500 }
      );
    }
    if (data === null) {
      console.error("Item quantity composition returned no response", { itemId: id });
      return NextResponse.json(
        { error: "Failed to load item quantity composition" },
        { status: 500 }
      );
    }
    return NextResponse.json(data);
  } catch (error) {
    console.error("Unexpected item quantity composition error", error);
    return NextResponse.json(
      { error: "Failed to load item quantity composition" },
      { status: 500 }
    );
  }
}

export const GET = withActivityLogging(GETHandler, {
  action: "list",
  resourceType: "items",
  route: "/api/items/[id]/quantity-composition",
});
