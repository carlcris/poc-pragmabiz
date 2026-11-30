import { withActivityLogging } from "@/lib/activity-logging/route-activity-logger";
import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { RESOURCES } from "@/constants/resources";
import {
  DELIVERY_NOTE_RECEIVING_FORBIDDEN_ERROR,
  getDeliveryNoteReceiveError,
} from "@/lib/delivery-notes/receive-errors";
import {
  getWarehouseBusinessUnitMap,
  notifyBusinessUnits,
} from "@/app/api/_lib/workflow-notifications";
import {
  fetchDeliveryNote,
  fetchDeliveryNoteHeader,
  fetchDeliveryNoteItems,
  getAuthContext,
  toNumber,
} from "../../_lib";

type RouteContext = {
  params: Promise<{ id: string }>;
};

type ReceiveBody = {
  receivedDate?: string;
  notes?: string;
  items?: Array<{
    deliveryNoteItemId: string;
    receivedQty: number;
    locationId?: string | null;
  }>;
};

// POST /api/delivery-notes/[id]/receive
async function POSTHandler(request: NextRequest, context: RouteContext) {
  try {
    const unauthorized = await requirePermission(RESOURCES.DELIVERY_NOTES, "edit");
    if (unauthorized?.status === 403) {
      return NextResponse.json(DELIVERY_NOTE_RECEIVING_FORBIDDEN_ERROR, { status: 403 });
    }
    if (unauthorized) return unauthorized;

    const auth = await getAuthContext();
    if (auth instanceof NextResponse) return auth;

    const { id } = await context.params;
    const body = (await request.json().catch(() => ({}))) as ReceiveBody;

    const header = await fetchDeliveryNoteHeader(auth.supabase, auth.companyId, id);
    if (!header) {
      return NextResponse.json({ error: "Delivery note not found" }, { status: 404 });
    }

    if (header.status !== "dispatched") {
      return NextResponse.json(
        { error: "Only dispatched delivery notes can be received" },
        { status: 400 }
      );
    }

    if (header.fulfillment_mode === "customer_pickup_from_warehouse") {
      return NextResponse.json(
        {
          error:
            "This delivery note is configured for direct customer pickup. Use /receive-direct-pickup instead of /receive.",
        },
        { status: 400 }
      );
    }

    const dnItems = await fetchDeliveryNoteItems(auth.supabase, auth.companyId, id);
    if (dnItems.length === 0) {
      return NextResponse.json({ error: "Delivery note has no items" }, { status: 400 });
    }

    const itemMap = new Map(dnItems.map((item) => [item.id, item]));
    const receiveItems = (body.items || []).length
      ? (body.items || []).map((line) => ({
          deliveryNoteItemId: line.deliveryNoteItemId,
          receivedQty: toNumber(line.receivedQty),
          locationId: line.locationId || null,
        }))
      : dnItems.map((line) => ({
          deliveryNoteItemId: line.id,
          receivedQty: toNumber(line.dispatched_qty),
          locationId: null,
        }));

    for (const line of receiveItems) {
      const dnItem = itemMap.get(line.deliveryNoteItemId);
      if (!dnItem) {
        return NextResponse.json(
          { error: `Invalid delivery note item ${line.deliveryNoteItemId}` },
          { status: 400 }
        );
      }

      const maxReceivable = toNumber(dnItem.dispatched_qty);
      if (line.receivedQty < 0 || line.receivedQty > maxReceivable) {
        return NextResponse.json(
          { error: `Received quantity must be between 0 and ${maxReceivable}` },
          { status: 400 }
        );
      }
    }

    const businessUnitId = auth.currentBusinessUnitId || header.business_unit_id;
    if (!businessUnitId) {
      return NextResponse.json({ error: "Business unit context required" }, { status: 400 });
    }

    const receivedDate = body.receivedDate || new Date().toISOString().split("T")[0];

    const { error: postingError } = await auth.supabase.rpc("post_delivery_note_receive", {
      p_company_id: auth.companyId,
      p_user_id: auth.userId,
      p_dn_id: id,
      p_business_unit_id: businessUnitId,
      p_received_date: receivedDate,
      p_notes: body.notes || null,
      p_items: receiveItems,
    });

    if (postingError) {
      console.error("Failed to receive delivery note:", postingError);
      const knownError = getDeliveryNoteReceiveError(postingError);
      if (knownError) {
        return NextResponse.json(
          { error: knownError.error, code: knownError.code },
          { status: knownError.status }
        );
      }
      return NextResponse.json(
        { error: "The delivery note could not be received. Refresh and try again." },
        { status: postingError.code === "P0001" ? 400 : 500 }
      );
    }

    try {
      const warehouseBuMap = await getWarehouseBusinessUnitMap(auth.supabase, auth.companyId, [
        header.fulfilling_warehouse_id,
      ]);
      const fulfillingBuId = warehouseBuMap.get(header.fulfilling_warehouse_id);

      await notifyBusinessUnits({
        supabase: auth.supabase,
        companyId: auth.companyId,
        actorUserId: auth.userId,
        businessUnitIds: [fulfillingBuId],
        title: "Delivery received",
        message: `Delivery note ${header.dn_no} has been received.`,
        type: "delivery_note_workflow",
        metadata: {
          delivery_note_id: header.id,
          dn_no: header.dn_no,
          status: "received",
        },
      });
    } catch (notificationError) {
      console.error("Error creating receive notifications:", notificationError);
    }

    const dn = await fetchDeliveryNote(auth.supabase, auth.companyId, id);
    return NextResponse.json(dn);
  } catch (error) {
    console.error("Unexpected delivery note receiving error:", error);
    return NextResponse.json({ error: "Failed to receive delivery note" }, { status: 500 });
  }
}

export const POST = withActivityLogging(POSTHandler, {
  action: "receive",
  resourceType: "delivery_notes",
  route: "/api/delivery-notes/[id]/receive",
});
