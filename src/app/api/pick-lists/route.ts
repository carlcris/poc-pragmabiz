import { withActivityLogging } from "@/lib/activity-logging/route-activity-logger";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/lib/auth";
import { RESOURCES } from "@/constants/resources";
import {
  DELIVERY_NOTE_SOURCE_WAREHOUSE_SELECT,
  fetchDeliveryNoteHeader,
} from "../delivery-notes/_lib";
import { notifyBusinessUnits } from "@/app/api/_lib/workflow-notifications";
import {
  createPickListForDn,
  fetchPickList,
  getPickListAuthContext,
  isAssignedPickListScopeEnabled,
  mapPickListRecord,
  type PickListStatus,
} from "./_lib";

const createPickListSchema = z
  .object({
    dnId: z.string().uuid(),
    pickerUserIds: z.array(z.string().uuid()).min(1).max(100),
    notes: z.string().trim().max(4000).optional(),
    batchAllocationMode: z.enum(["single_sufficient", "split"]).default("split"),
    locationScopes: z
      .array(
        z
          .object({
            warehouseId: z.string().uuid(),
            locationId: z.string().uuid(),
          })
          .strict()
      )
      .max(100)
      .optional(),
  })
  .strict()
  .superRefine((body, context) => {
    const warehouses = new Set<string>();
    for (const scope of body.locationScopes ?? []) {
      if (warehouses.has(scope.warehouseId)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["locationScopes"],
          message: "Duplicate warehouse scope",
        });
      }
      warehouses.add(scope.warehouseId);
    }
  });
type PickListApiRecord = Record<string, unknown>;

const DEFAULT_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 100;

const parsePositiveInt = (value: string | null, fallback: number) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

const CREATE_PICK_LIST_ERROR: Record<string, { message: string; status: number }> = {
  PICK_ALLOCATION_SCOPE_INVALID: {
    message: "Select an active allocation location in the fulfilling warehouse",
    status: 400,
  },
  LOCATION_PICKING_UNAVAILABLE: {
    message: "The source is no longer available for picking. Refresh and retry.",
    status: 409,
  },
  LOCATION_STORAGE_UNAVAILABLE: {
    message: "The source is no longer available. Refresh and retry.",
    status: 409,
  },
  PICK_LIST_UNAUTHORIZED: { message: "Not authorized to create pick list", status: 403 },
  PICK_LIST_DELIVERY_NOTE_NOT_FOUND: { message: "Delivery note not found", status: 404 },
  PICK_LIST_INVALID_DELIVERY_NOTE_STATUS: {
    message: "Pick list can only be created from confirmed or dispatched delivery notes",
    status: 400,
  },
  PICK_LIST_ACTIVE_EXISTS: {
    message: "Delivery note already has an active pick list",
    status: 409,
  },
  PICK_LIST_PICKER_REQUIRED: { message: "At least one picker must be assigned", status: 400 },
  PICK_LIST_INVALID_PICKER: { message: "One or more picker users are invalid", status: 400 },
  PICK_LIST_NO_PENDING_LINES: {
    message: "Delivery note has no pending lines for picking",
    status: 400,
  },
  PICK_ALLOCATION_INVALID_MODE: { message: "Invalid batch allocation mode", status: 400 },
  PICK_ALLOCATION_CHOICE_REQUIRED: {
    message: "Batch allocation choice is required",
    status: 409,
  },
  PICK_ALLOCATION_SINGLE_SOURCE_UNAVAILABLE: {
    message: "No single batch has enough quantity for this allocation",
    status: 400,
  },
  PICK_ALLOCATION_INSUFFICIENT_BATCH_QUANTITY: {
    message: "Batch quantity is not enough for this allocation",
    status: 400,
  },
};

const toCreatePickListError = (error: unknown) => {
  const rawMessage = error instanceof Error ? error.message : "";
  const mapped = CREATE_PICK_LIST_ERROR[rawMessage];
  return mapped
    ? { ...mapped, code: rawMessage }
    : { message: "Failed to create pick list", status: 500, code: "PICK_LIST_CREATE_FAILED" };
};

// GET /api/pick-lists
async function GETHandler(request: NextRequest) {
  try {
    const unauthorized = await requirePermission(RESOURCES.PICK_LISTS, "view");
    if (unauthorized) return unauthorized;

    const auth = await getPickListAuthContext();
    if (auth instanceof NextResponse) return auth;

    if (!auth.currentBusinessUnitId) {
      return NextResponse.json({ error: "Business unit context is required" }, { status: 400 });
    }
    const assignedOnly = await isAssignedPickListScopeEnabled(
      auth.userId,
      auth.currentBusinessUnitId
    );

    const status = request.nextUrl.searchParams.get("status") as PickListStatus | null;
    const dnId = request.nextUrl.searchParams.get("dnId");
    const search = request.nextUrl.searchParams.get("search")?.trim() || "";
    const page = parsePositiveInt(request.nextUrl.searchParams.get("page"), 1);
    const limit = Math.min(
      parsePositiveInt(request.nextUrl.searchParams.get("limit"), DEFAULT_PAGE_SIZE),
      MAX_PAGE_SIZE
    );
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const actorAssignmentSelection = assignedOnly
      ? "actor_assignment:pick_list_assignees!inner(user_id),"
      : "";
    const pickListSelection: string = `
      id,
      company_id,
      business_unit_id,
      dn_id,
      pick_list_no,
      status,
      notes,
      cancel_reason,
      started_at,
      completed_at,
      created_by,
      created_at,
      updated_by,
      updated_at,
      deleted_at,
      ${actorAssignmentSelection}
      delivery_notes(
        id,
        dn_no,
        status,
        requesting_business_unit_id,
        fulfilling_business_unit_id,
        requesting_warehouse_id,
        fulfilling_warehouse_id,
        delivery_note_items(is_voided, ${DELIVERY_NOTE_SOURCE_WAREHOUSE_SELECT})
      ),
      delivery_note_item_picks(
        id,
        company_id,
        dn_id,
        delivery_note_item_id,
        pick_list_item_id,
        pick_list_id,
        item_id,
        source_warehouse_id,
        picked_location_id,
        picked_batch_code,
        picked_batch_received_at,
        batch_location_sku,
        picked_qty,
        dispatched_qty,
        received_qty,
        reversed_qty,
        picker_user_id,
        picked_at,
        is_mismatch_warning_acknowledged,
        mismatch_reason,
        version,
        created_by,
        created_at,
        updated_by,
        updated_at,
        deleted_at
      ),
      pick_list_assignees(
        company_id,
        pick_list_id,
        user_id,
        assigned_at,
        assigned_by,
        users:users!pick_list_assignees_user_id_fkey(id, email, first_name, last_name)
      ),
      pick_list_items(
        id,
        company_id,
        pick_list_id,
        dn_item_id,
        sr_id,
        sr_item_id,
        item_id,
        item_unit_option_id,
        uom_id,
        allocated_qty,
        picked_qty,
        short_qty,
        suggested_pick_location_id,
        suggested_pick_batch_code,
        suggested_pick_batch_received_at,
        suggested_batch_location_sku,
        created_at,
        updated_at,
        item_unit_options!pick_list_items_item_unit_option_id_fkey(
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
          units_of_measure(
            id,
            code,
            name,
            symbol
          )
        ),
        items!pick_list_items_item_id_fkey(item_name, item_code),
        units_of_measure!pick_list_items_uom_id_fkey(code, symbol, name)
      )
    `;

    let query = auth.supabase
      .from("pick_lists")
      .select(pickListSelection, { count: "exact" })
      .eq("company_id", auth.companyId)
      .eq("business_unit_id", auth.currentBusinessUnitId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, to);

    if (assignedOnly) {
      query = query.eq("actor_assignment.user_id", auth.userId);
    }

    if (status) {
      query =
        status === "in_progress"
          ? query.in("status", ["in_progress", "paused"])
          : query.eq("status", status);
    }
    if (dnId) {
      query = query.eq("dn_id", dnId);
    }
    if (search) {
      query = query.ilike("pick_list_no", `%${search}%`);
    }

    const { data, error, count } = await query;
    if (error) {
      console.error("Failed to fetch pick lists", error);
      return NextResponse.json({ error: "Failed to fetch pick lists" }, { status: 500 });
    }

    const total = count || 0;
    return NextResponse.json({
      data: (data || []).map((row) => mapPickListRecord(row as unknown as PickListApiRecord)),
      pagination: {
        page,
        limit,
        total,
        totalPages: total > 0 ? Math.ceil(total / limit) : 0,
      },
    });
  } catch (error) {
    console.error("Unexpected pick list fetch error", error);
    return NextResponse.json({ error: "Failed to fetch pick lists" }, { status: 500 });
  }
}

// POST /api/pick-lists
async function POSTHandler(request: NextRequest) {
  try {
    const unauthorized = await requirePermission(RESOURCES.PICK_LISTS, "edit");
    if (unauthorized) return unauthorized;

    const auth = await getPickListAuthContext();
    if (auth instanceof NextResponse) return auth;

    const parsed = createPickListSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      const invalidScope = parsed.error.issues.some((issue) => issue.path[0] === "locationScopes");
      return NextResponse.json(
        {
          error: invalidScope ? "Invalid allocation locations" : "Invalid pick list details",
          code: invalidScope ? "PICK_ALLOCATION_SCOPE_INVALID" : "PICK_LIST_INVALID_INPUT",
        },
        { status: 400 }
      );
    }
    const body = parsed.data;
    const dnId = body.dnId;
    const uniquePickers = [...new Set(body.pickerUserIds)];

    const header = await fetchDeliveryNoteHeader(auth.supabase, auth.companyId, dnId);
    if (!header) {
      return NextResponse.json({ error: "Delivery note not found" }, { status: 404 });
    }

    if (!["confirmed", "dispatched"].includes(header.status)) {
      return NextResponse.json(
        { error: "Pick list can only be created from confirmed or dispatched delivery notes" },
        { status: 400 }
      );
    }

    let createdPickList;
    try {
      createdPickList = await createPickListForDn({
        supabase: auth.supabase,
        companyId: auth.companyId,
        userId: auth.userId,
        currentBusinessUnitId: auth.currentBusinessUnitId,
        dnId,
        pickerUserIds: uniquePickers,
        notes: body.notes?.trim() || null,
        batchAllocationMode: body.batchAllocationMode,
        locationScopes: body.locationScopes,
      });
    } catch (createPickListError) {
      console.error("Failed to create pick list", createPickListError);
      const mapped = toCreatePickListError(createPickListError);
      return NextResponse.json(
        { error: mapped.message, code: mapped.code },
        { status: mapped.status }
      );
    }

    try {
      await notifyBusinessUnits({
        supabase: auth.supabase,
        companyId: auth.companyId,
        actorUserId: auth.userId,
        businessUnitIds: [header.requesting_business_unit_id],
        title: "Picking in progress",
        message: `Delivery note ${header.dn_no} has been queued for picking.`,
        type: "pick_list_workflow",
        metadata: {
          delivery_note_id: header.id,
          dn_no: header.dn_no,
          pick_list_id: createdPickList.pickListId,
          pick_list_no: createdPickList.pickListNo,
          status: "queued_for_picking",
        },
      });
    } catch (notificationError) {
      console.error("Error creating queue picking notifications:", notificationError);
    }

    const pickList = await fetchPickList(auth.supabase, auth.companyId, createdPickList.pickListId);
    return NextResponse.json(pickList, { status: 201 });
  } catch (error) {
    console.error("Unexpected pick list creation error", error);
    return NextResponse.json({ error: "Failed to create pick list" }, { status: 500 });
  }
}

export const GET = withActivityLogging(GETHandler, {
  action: "list",
  resourceType: "pick_lists",
  route: "/api/pick-lists",
});
export const POST = withActivityLogging(POSTHandler, {
  action: "create",
  resourceType: "pick_lists",
  route: "/api/pick-lists",
});
