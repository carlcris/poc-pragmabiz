import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { RESOURCES } from "@/constants/resources";
import {
  setActivityContextIfAvailable,
  withActivityLogging,
} from "@/lib/activity-logging/route-activity-logger";
import { checkPermissionForUser } from "@/lib/auth/checkPermission";
import { requireRequestContext } from "@/lib/auth/requestContext";
import {
  itemCategoryExpirationSchema,
  type ItemCategoryExpirationErrorCode,
} from "@/lib/item-category-expiration";
import {
  ITEM_CATEGORY_RESPONSE_COLUMNS,
  toItemCategoryResponse,
  type ItemCategoryResponseRow,
} from "@/lib/item-category-response";

type RouteContext = { params: Promise<{ id: string }> };
const MAX_BODY_BYTES = 1024;

const expirationError = (code: ItemCategoryExpirationErrorCode, error: string, status: number) =>
  NextResponse.json({ error, code }, { status });

const invalidExpiration = () =>
  expirationError(
    "CATEGORY_EXPIRATION_INVALID",
    "Enter a whole-number duration within the selected unit's limit, or disable automatic expiration.",
    400
  );

async function readExpirationPayload(request: NextRequest): Promise<unknown> {
  if (!request.body || Number(request.headers.get("content-length")) > MAX_BODY_BYTES) {
    return null;
  }
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        void reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } catch {
    return null;
  }
}

async function PATCHHandler(request: NextRequest, { params }: RouteContext) {
  try {
    const context = await requireRequestContext();
    if ("status" in context) {
      return context.status === 401
        ? expirationError("CATEGORY_EXPIRATION_UNAUTHORIZED", "Sign in and try again.", 401)
        : expirationError(
            "CATEGORY_EXPIRATION_FORBIDDEN",
            "Your account cannot change category expiration settings.",
            403
          );
    }
    const { supabase, userId, companyId, currentBusinessUnitId } = context;
    const canEdit = await checkPermissionForUser(
      { id: userId, companyId, businessUnitId: currentBusinessUnitId },
      RESOURCES.ITEM_CATEGORIES,
      "edit"
    );
    if (!canEdit) {
      return expirationError(
        "CATEGORY_EXPIRATION_FORBIDDEN",
        "You cannot change category expiration settings. Ask an administrator for access.",
        403
      );
    }

    const { id } = await params;
    if (!z.uuid().safeParse(id).success) return invalidExpiration();
    const body = itemCategoryExpirationSchema.safeParse(await readExpirationPayload(request));
    if (!body.success) return invalidExpiration();

    // Log only the validated, bounded setting pair; do not parse an unbounded request clone.
    setActivityContextIfAvailable({
      entityId: id,
      metadata: {
        expirationDuration: body.data.expirationDuration,
        expirationUnit: body.data.expirationUnit,
      },
    });
    const { data, error } = await supabase
      .from("item_categories")
      .update({
        expiration_duration: body.data.expirationDuration,
        expiration_unit: body.data.expirationUnit,
        updated_by: userId,
      })
      .eq("id", id)
      .eq("company_id", companyId)
      .is("deleted_at", null)
      .select(ITEM_CATEGORY_RESPONSE_COLUMNS)
      .returns<ItemCategoryResponseRow[]>()
      .maybeSingle();

    if (error) {
      if (error.code === "23514" || error.code === "42501") {
        console.error("Failed to update item category expiration", {
          companyId,
          categoryId: id,
          error,
        });
        return error.code === "23514"
          ? invalidExpiration()
          : expirationError(
              "CATEGORY_EXPIRATION_FORBIDDEN",
              "You cannot change category expiration settings. Ask an administrator for access.",
              403
            );
      }
      throw error;
    }
    if (!data) {
      return expirationError(
        "CATEGORY_EXPIRATION_NOT_FOUND",
        "This category is no longer available. Refresh the list and select it again.",
        404
      );
    }
    setActivityContextIfAvailable({ entityLabel: data.name });
    return NextResponse.json({ data: toItemCategoryResponse(data) });
  } catch (error) {
    console.error("Failed to update item category expiration", error);
    return expirationError(
      "CATEGORY_EXPIRATION_FAILED",
      "Could not save the expiration settings. Try again.",
      500
    );
  }
}

export const PATCH = withActivityLogging(PATCHHandler, {
  action: "update",
  resourceType: "item_categories",
  route: "/api/item-categories/[id]/expiration",
  captureRequestBody: false,
});
