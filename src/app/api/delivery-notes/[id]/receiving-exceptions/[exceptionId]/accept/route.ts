import { knownTransactionEntryErrorResponse } from "@/lib/server/transaction-entry-errors";
import { withActivityLogging } from "@/lib/activity-logging/route-activity-logger";
import { NextRequest, NextResponse } from "next/server";
import { requireDeliveryNoteReceivingAccess } from "@/lib/delivery-notes/permissions";
import {
  DELIVERY_NOTE_RECEIVING_FORBIDDEN_ERROR,
  getDeliveryNoteReceiveError,
} from "@/lib/delivery-notes/receive-errors";
import {
  fetchDeliveryNote,
  fetchDeliveryNoteHeader,
  getAuthContext,
  isReceivingBusinessUnit,
} from "../../../../_lib";

type RouteContext = {
  params: Promise<{ id: string; exceptionId: string }>;
};

type ReviewReceivingExceptionBody = {
  notes?: string | null;
};

const userSafeReviewMessage = (message: string | undefined) => {
  const allowedMessages = new Set([
    "Delivery note not found",
    "Receiving exception not found",
    "Only pending receiving exceptions can be reviewed",
    "Accepted quantity must be greater than zero",
    "Item not found",
    "Delivery note receiving warehouse is missing",
  ]);

  return message && allowedMessages.has(message) ? message : "Failed to accept receiving exception";
};

// POST /api/delivery-notes/[id]/receiving-exceptions/[exceptionId]/accept
async function POSTHandler(request: NextRequest, context: RouteContext) {
  try {
    const unauthorized = await requireDeliveryNoteReceivingAccess("edit");
    if (unauthorized?.status === 403) {
      return NextResponse.json(DELIVERY_NOTE_RECEIVING_FORBIDDEN_ERROR, { status: 403 });
    }
    if (unauthorized) return unauthorized;

    const auth = await getAuthContext();
    if (auth instanceof NextResponse) return auth;

    const { id, exceptionId } = await context.params;
    const body = (await request.json().catch(() => ({}))) as ReviewReceivingExceptionBody;

    const header = await fetchDeliveryNoteHeader(auth.supabase, auth.companyId, id);
    if (!header) {
      return NextResponse.json({ error: "Delivery note not found" }, { status: 404 });
    }

    if (!auth.currentBusinessUnitId) {
      return NextResponse.json({ error: "Business unit context required" }, { status: 400 });
    }

    const canReceive = isReceivingBusinessUnit(
      auth.currentBusinessUnitId,
      header.requesting_business_unit_id
    );
    if (!canReceive) {
      return NextResponse.json(
        {
          error: "Only the receiving business unit can review receiving exceptions",
          code: "DELIVERY_NOTE_RECEIVING_FORBIDDEN",
        },
        { status: 403 }
      );
    }

    const { error } = await auth.supabase.rpc("accept_delivery_note_receiving_exception", {
      p_company_id: auth.companyId,
      p_business_unit_id: auth.currentBusinessUnitId,
      p_user_id: auth.userId,
      p_dn_id: id,
      p_exception_id: exceptionId,
      p_notes: body.notes || null,
    });
    const transactionEntryFailure = knownTransactionEntryErrorResponse(error);
    if (transactionEntryFailure) return transactionEntryFailure;

    if (error) {
      console.error("Error accepting delivery note receiving exception:", error);
      const knownError = getDeliveryNoteReceiveError(error);
      if (knownError) {
        return NextResponse.json(
          { error: knownError.error, code: knownError.code },
          { status: knownError.status }
        );
      }
      return NextResponse.json(
        { error: userSafeReviewMessage(error.message) },
        { status: error.code === "P0001" ? 400 : 500 }
      );
    }

    const dn = await fetchDeliveryNote(
      auth.supabase,
      auth.companyId,
      id,
      auth.currentBusinessUnitId
    );
    if (!dn) {
      return NextResponse.json({ error: "Delivery note not found" }, { status: 404 });
    }

    return NextResponse.json(dn);
  } catch (error) {
    console.error("Unexpected error accepting delivery note receiving exception:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export const POST = withActivityLogging(POSTHandler, {
  action: "accept",
  resourceType: "delivery_notes",
  route: "/api/delivery-notes/[id]/receiving-exceptions/[exceptionId]/accept",
});
