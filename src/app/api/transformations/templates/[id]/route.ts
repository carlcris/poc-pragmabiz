import { knownTransactionEntryErrorResponse } from "@/lib/server/transaction-entry-errors";
import { withActivityLogging } from "@/lib/activity-logging/route-activity-logger";
import { createServerClientWithBU } from "@/lib/supabase/server-with-bu";
import { NextRequest, NextResponse } from "next/server";
import { updateTransformationTemplateSchema } from "@/lib/validations/transformation-template";
import { requirePermission } from "@/lib/auth";
import { RESOURCES } from "@/constants/resources";
import { signAdditionalOutputImages } from "@/services/transformation-output-image-service";

const TEMPLATE_DETAIL_SELECT = `
  id,
  company_id,
  business_unit_id,
  template_code,
  template_name,
  description,
  image_url,
  template_kind,
  sheet_width,
  sheet_height,
  sheet_unit,
  layout_json,
  is_active,
  usage_count,
  copied_from_template_id,
  copied_from_business_unit_id,
  copied_at,
  created_by,
  created_at,
  updated_by,
  updated_at,
  deleted_at,
  inputs:transformation_template_inputs(
    id,
    item_id,
    quantity,
    uom_id,
    sequence,
    notes,
    items:items(id, item_code, item_name),
    uom:units_of_measure(id, code, name)
  ),
  outputs:transformation_template_outputs(
    id,
    item_id,
    quantity,
    uom_id,
    sequence,
    is_scrap,
    notes,
    items:items(id, item_code, item_name),
    uom:units_of_measure(id, code, name)
  ),
  additional_outputs:transformation_template_additional_outputs(
    id,
    item_id,
    quantity,
    sequence,
    notes,
    image_path,
    items:items(
      id,
      item_code,
      item_name,
      uom_id,
      uom:units_of_measure(id, code, name)
    )
  )
`;

// GET /api/transformations/templates/[id] - Get template by ID
async function GETHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const unauthorized = await requirePermission(RESOURCES.STOCK_TRANSFORMATIONS, "view");
    if (unauthorized) return unauthorized;

    const { supabase } = await createServerClientWithBU();
    const { id } = await params;

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get user's company
    const { data: userData } = await supabase
      .from("users")
      .select("company_id")
      .eq("id", user.id)
      .single();

    if (!userData?.company_id) {
      return NextResponse.json({ error: "User company not found" }, { status: 400 });
    }

    // Fetch template with inputs and outputs
    const { data: template, error } = await supabase
      .from("transformation_templates")
      .select(TEMPLATE_DETAIL_SELECT)
      .eq("id", id)
      .eq("company_id", userData.company_id)
      .is("deleted_at", null)
      .single();

    if (error || !template) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    return NextResponse.json({
      data: {
        ...template,
        additional_outputs: await signAdditionalOutputImages(
          template.additional_outputs ?? [],
          userData.company_id
        ),
      },
    });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PATCH /api/transformations/templates/[id] - Update template (limited fields)
async function PATCHHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const unauthorized = await requirePermission(RESOURCES.STOCK_TRANSFORMATIONS, "edit");
    if (unauthorized) return unauthorized;

    const { supabase } = await createServerClientWithBU();
    const { id } = await params;

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get user's company
    const { data: userData } = await supabase
      .from("users")
      .select("company_id")
      .eq("id", user.id)
      .single();

    if (!userData?.company_id) {
      return NextResponse.json({ error: "User company not found" }, { status: 400 });
    }

    // Check if template exists and lock status (used for early UX-friendly erroring)
    const { data: existingTemplate } = await supabase
      .from("transformation_templates")
      .select("id, usage_count")
      .eq("id", id)
      .eq("company_id", userData.company_id)
      .is("deleted_at", null)
      .single();

    if (!existingTemplate) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    // Parse and validate request body
    const rawBody = (await request.json()) as Record<string, unknown>;
    const validationResult = updateTransformationTemplateSchema.safeParse(rawBody);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: "Validation failed", details: validationResult.error.issues },
        { status: 400 }
      );
    }

    const data = validationResult.data;

    const hasStructuralChanges = data.inputs !== undefined || data.outputs !== undefined;

    // Check if template is locked (usage_count > 0)
    // Only allow isActive updates if locked, block name/description/image/structure changes
    if (existingTemplate.usage_count > 0) {
      if (
        data.templateName ||
        data.description ||
        data.imageUrl !== undefined ||
        hasStructuralChanges
      ) {
        return NextResponse.json(
          {
            error: `Template is locked because it is used by ${existingTemplate.usage_count} order(s). Only status changes are allowed.`,
          },
          { status: 400 }
        );
      }
    }

    const { data: updatedTemplate, error: rpcError } = await supabase.rpc(
      "update_transformation_template",
      {
        p_template_id: id,
        p_company_id: userData.company_id,
        p_user_id: user.id,
        p_template_name_provided: Object.prototype.hasOwnProperty.call(rawBody, "templateName"),
        p_template_name: data.templateName ?? null,
        p_description_provided: Object.prototype.hasOwnProperty.call(rawBody, "description"),
        p_description: data.description ?? null,
        p_image_url_provided: Object.prototype.hasOwnProperty.call(rawBody, "imageUrl"),
        p_image_url: data.imageUrl ?? null,
        p_is_active_provided: Object.prototype.hasOwnProperty.call(rawBody, "isActive"),
        p_is_active: data.isActive ?? null,
        p_inputs: data.inputs !== undefined ? JSON.parse(JSON.stringify(data.inputs)) : null,
        p_outputs: data.outputs !== undefined ? JSON.parse(JSON.stringify(data.outputs)) : null,
      }
    );
    const transactionEntryFailure = knownTransactionEntryErrorResponse(rpcError);
    if (transactionEntryFailure) return transactionEntryFailure;

    if (rpcError) {
      if (rpcError.code === "23505") {
        const errorText = [rpcError.message, rpcError.details, rpcError.hint]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        let message: string;
        if (errorText.includes("uq_template_output_item")) {
          message = "Duplicate items in outputs are not allowed";
        } else if (errorText.includes("uq_template_input_item")) {
          message = "Duplicate items in inputs are not allowed";
        } else {
          // Surface the actual unique constraint context instead of mislabeling it.
          message = "A template item already exists";
        }
        return NextResponse.json({ error: message }, { status: 400 });
      }
      if (rpcError.code === "P0001") {
        return NextResponse.json({ error: "Template update is not allowed" }, { status: 400 });
      }
      if (rpcError.code === "P0002") {
        return NextResponse.json({ error: "Template not found" }, { status: 404 });
      }
      console.error("Failed to update transformation template", {
        templateId: id,
        code: rpcError.code,
        message: rpcError.message,
      });
      return NextResponse.json(
        { error: "Failed to update transformation template" },
        { status: 500 }
      );
    }
    const { data: completeTemplate, error: refetchError } = await supabase
      .from("transformation_templates")
      .select(TEMPLATE_DETAIL_SELECT)
      .eq("id", id)
      .single();

    if (refetchError) {
      return NextResponse.json({ data: updatedTemplate });
    }

    return NextResponse.json({ data: completeTemplate });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE /api/transformations/templates/[id] - Soft delete template
async function DELETEHandler(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const unauthorized = await requirePermission(RESOURCES.STOCK_TRANSFORMATIONS, "delete");
    if (unauthorized) return unauthorized;

    const { supabase } = await createServerClientWithBU();
    const { id } = await params;

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get user's company
    const { data: userData } = await supabase
      .from("users")
      .select("company_id")
      .eq("id", user.id)
      .single();

    if (!userData?.company_id) {
      return NextResponse.json({ error: "User company not found" }, { status: 400 });
    }

    // Check if template exists and is not locked
    const { data: template } = await supabase
      .from("transformation_templates")
      .select("id, usage_count, template_code")
      .eq("id", id)
      .eq("company_id", userData.company_id)
      .is("deleted_at", null)
      .single();

    if (!template) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    if (template.usage_count > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete template ${template.template_code} because it is used by ${template.usage_count} order(s)`,
        },
        { status: 400 }
      );
    }

    // Soft delete template
    const { error: deleteError } = await supabase
      .from("transformation_templates")
      .update({
        deleted_at: new Date().toISOString(),
        updated_by: user.id,
      })
      .eq("id", id);

    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 500 });
    }

    return NextResponse.json({ message: "Template deleted successfully" });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export const GET = withActivityLogging(GETHandler, {
  action: "view",
  resourceType: "transformations",
  route: "/api/transformations/templates/[id]",
});
export const PATCH = withActivityLogging(PATCHHandler, {
  action: "update",
  resourceType: "transformations",
  route: "/api/transformations/templates/[id]",
});
export const DELETE = withActivityLogging(DELETEHandler, {
  action: "delete",
  resourceType: "transformations",
  route: "/api/transformations/templates/[id]",
});
