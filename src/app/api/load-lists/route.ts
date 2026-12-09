import { knownTransactionEntryErrorResponse } from "@/lib/server/transaction-entry-errors";
import { withActivityLogging } from "@/lib/activity-logging/route-activity-logger";
import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { requireRequestContext } from "@/lib/auth/requestContext";
import { RESOURCES } from "@/constants/resources";
import { requireLoadListReceivingView } from "@/lib/receiving/permissions";
import {
  LoadListLineValidationError,
  resolveLoadListLineUnitOptions,
} from "./line-item-unit-options";
import { resolveLoadListCapabilities } from "@/lib/load-lists/permissions";
import {
  emptyLoadListStatusSummary,
  mapLoadListStatusSummary,
} from "@/lib/load-lists/status-summary";
import {
  LOAD_LIST_ARRIVED_STATUSES,
  LOAD_LIST_PRE_ARRIVAL_STATUSES,
  parseLoadListScheduleGroupLimits,
} from "@/lib/load-lists/schedule-groups";
import { formatPricingDate, getCurrentPricingDate } from "@/lib/pricing/pricing-date";
import {
  LOAD_LIST_SCHEDULE_GROUPS,
  type LoadListScheduleGroupKey,
  type LoadListScheduleGroupLimits,
} from "@/types/load-list";

const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;

const normalizeOptionalDate = (value: unknown) => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const normalizeCurrency = (value: unknown) => {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toUpperCase();
  return /^[A-Z]{3}$/.test(normalized) ? normalized : null;
};

const resolveRequestCurrency = (value: unknown) => {
  if (value == null || value === "") return "PHP";
  const normalized = normalizeCurrency(value);
  if (!normalized) return null;
  return normalized;
};

type LoadListItemSummaryRow = {
  load_list_qty: number | string | null;
  unit_price: number | string | null;
  qty_per_unit: number | string;
};

const toNumber = (value: number | string | null | undefined) => {
  if (value == null) return 0;
  const parsed = typeof value === "number" ? value : Number.parseFloat(String(value));
  return Number.isFinite(parsed) ? parsed : 0;
};

const LOAD_LIST_LIST_COLUMNS = `
  id,
  ll_number,
  supplier_ll_number,
  company_id,
  business_unit_id,
  destination_business_unit_id,
  supplier_id,
  container_number,
  seal_number,
  batch_number,
  liner_name,
  estimated_arrival_date,
  actual_arrival_date,
  load_date,
  status,
  currency,
  created_by,
  received_by,
  approved_by,
  received_date,
  approved_date,
  notes,
  created_at,
  updated_at,
  supplier:suppliers(id, supplier_name, supplier_code),
  source_business_unit:business_units!load_lists_business_unit_id_fkey(id, name, code),
  destination_business_unit:business_units!load_lists_destination_business_unit_id_fkey(id, name, code),
  created_by_user:users!load_lists_created_by_fkey(id, email, first_name, last_name),
  received_by_user:users!load_lists_received_by_fkey(id, email, first_name, last_name),
  approved_by_user:users!load_lists_approved_by_fkey(id, email, first_name, last_name),
  items:load_list_items(
    load_list_qty,
    unit_price,
    qty_per_unit
  )
`;

const emptyScheduleGroups = (groupLimits: LoadListScheduleGroupLimits) =>
  Object.fromEntries(
    LOAD_LIST_SCHEDULE_GROUPS.map((group) => [
      group,
      { data: [], total: 0, limit: groupLimits[group] },
    ])
  );

// GET /api/load-lists
// `view=schedule` returns the arrival groups of the Load Lists schedule, each
// capped at its own limit, instead of one created-date page.
async function GETHandler(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const receivingOnly = searchParams.get("receivingOnly") === "true";
    const isScheduleView = searchParams.get("view") === "schedule";
    const includeStatusSummary =
      isScheduleView || (!receivingOnly && searchParams.get("includeStatusSummary") === "true");
    if (receivingOnly && isScheduleView) {
      return NextResponse.json(
        { error: "The schedule view is not available for receiving" },
        { status: 400 }
      );
    }
    const unauthorized = receivingOnly
      ? await requireLoadListReceivingView()
      : await requirePermission(RESOURCES.LOAD_LISTS, "view");
    if (unauthorized) return unauthorized;
    const context = await requireRequestContext();
    if ("status" in context) return context;
    const { supabase, userId, companyId, currentBusinessUnitId } = context;
    const capabilities = await resolveLoadListCapabilities(userId, currentBusinessUnitId);
    const groupLimits = parseLoadListScheduleGroupLimits(searchParams);
    if (!currentBusinessUnitId) {
      const statusSummary = emptyLoadListStatusSummary(formatPricingDate(new Date()));
      if (isScheduleView) {
        return NextResponse.json({
          groups: emptyScheduleGroups(groupLimits),
          capabilities,
          statusSummary,
        });
      }
      return NextResponse.json({
        data: [],
        capabilities,
        ...(includeStatusSummary ? { statusSummary } : {}),
        pagination: {
          total: 0,
          page: 1,
          limit: DEFAULT_PAGE_SIZE,
          totalPages: 0,
        },
      });
    }

    const status = searchParams.get("status");
    const supplierId = searchParams.get("supplierId");
    const destinationBusinessUnitId = searchParams.get("destinationBusinessUnitId");
    const search = searchParams.get("search");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    // Every list and schedule group shares the scope and filters; callers add
    // their own status, ordering, and range.
    const buildLoadListQuery = () => {
      let query = supabase
        .from("load_lists")
        .select(LOAD_LIST_LIST_COLUMNS, { count: "exact" })
        .eq("company_id", companyId)
        .is("deleted_at", null)
        .or(
          `business_unit_id.eq.${currentBusinessUnitId},destination_business_unit_id.eq.${currentBusinessUnitId}`
        );

      if (receivingOnly) {
        query = query.eq("destination_business_unit_id", currentBusinessUnitId);
      }
      if (receivingOnly && status === "pending_receipts") {
        query = query.in("status", ["arrived", "receiving"]);
      } else if (status && status !== "all") {
        query = query.eq("status", status);
      }
      if (supplierId) {
        query = query.eq("supplier_id", supplierId);
      }
      if (!receivingOnly && destinationBusinessUnitId) {
        query = query.eq("destination_business_unit_id", destinationBusinessUnitId);
      }
      if (search) {
        query = query.or(
          `ll_number.ilike.%${search}%,supplier_ll_number.ilike.%${search}%,container_number.ilike.%${search}%,seal_number.ilike.%${search}%,batch_number.ilike.%${search}%`
        );
      }
      if (startDate) {
        query = query.gte("estimated_arrival_date", startDate);
      }
      if (endDate) {
        query = query.lte("estimated_arrival_date", endDate);
      }
      return query;
    };

    type LoadListListRow = NonNullable<
      Awaited<ReturnType<typeof buildLoadListQuery>>["data"]
    >[number];

    const formatLoadList = (ll: LoadListListRow) => {
      const sourceBusinessUnit = Array.isArray(ll.source_business_unit)
        ? ll.source_business_unit[0]
        : (ll.source_business_unit ?? null);
      const destinationBusinessUnit = Array.isArray(ll.destination_business_unit)
        ? ll.destination_business_unit[0]
        : (ll.destination_business_unit ?? null);
      const supplier = Array.isArray(ll.supplier) ? ll.supplier[0] : (ll.supplier ?? null);
      const createdByUser = Array.isArray(ll.created_by_user)
        ? ll.created_by_user[0]
        : (ll.created_by_user ?? null);
      const receivedByUser = Array.isArray(ll.received_by_user)
        ? ll.received_by_user[0]
        : (ll.received_by_user ?? null);
      const approvedByUser = Array.isArray(ll.approved_by_user)
        ? ll.approved_by_user[0]
        : (ll.approved_by_user ?? null);
      const totalAmount = ((ll.items as LoadListItemSummaryRow[] | null) ?? []).reduce(
        (sum, item) => {
          return (
            sum +
            toNumber(item.load_list_qty) * toNumber(item.qty_per_unit) * toNumber(item.unit_price)
          );
        },
        0
      );

      return {
        id: ll.id,
        llNumber: ll.ll_number,
        supplierLlNumber: ll.supplier_ll_number,
        companyId: ll.company_id,
        sourceBusinessUnitId: ll.business_unit_id,
        sourceBusinessUnit: sourceBusinessUnit
          ? {
              id: sourceBusinessUnit.id,
              name: sourceBusinessUnit.name,
              code: sourceBusinessUnit.code,
            }
          : null,
        destinationBusinessUnitId: ll.destination_business_unit_id,
        destinationBusinessUnit: destinationBusinessUnit
          ? {
              id: destinationBusinessUnit.id,
              name: destinationBusinessUnit.name,
              code: destinationBusinessUnit.code,
            }
          : null,
        supplierId: ll.supplier_id,
        supplier: supplier
          ? {
              id: supplier.id,
              name: supplier.supplier_name,
              code: supplier.supplier_code,
            }
          : null,
        isSourceBusinessUnit: ll.business_unit_id === currentBusinessUnitId,
        isTargetBusinessUnit: ll.destination_business_unit_id === currentBusinessUnitId,
        containerNumber: ll.container_number,
        sealNumber: ll.seal_number,
        batchNumber: ll.batch_number,
        linerName: ll.liner_name,
        estimatedArrivalDate: ll.estimated_arrival_date,
        actualArrivalDate: ll.actual_arrival_date,
        loadDate: ll.load_date,
        status: ll.status,
        currency: normalizeCurrency(ll.currency) ?? "PHP",
        totalAmount,
        capabilities,
        createdBy: ll.created_by,
        createdByUser: createdByUser
          ? {
              id: createdByUser.id,
              email: createdByUser.email,
              firstName: createdByUser.first_name,
              lastName: createdByUser.last_name,
            }
          : null,
        receivedBy: ll.received_by,
        receivedByUser: receivedByUser
          ? {
              id: receivedByUser.id,
              email: receivedByUser.email,
              firstName: receivedByUser.first_name,
              lastName: receivedByUser.last_name,
            }
          : null,
        approvedBy: ll.approved_by,
        approvedByUser: approvedByUser
          ? {
              id: approvedByUser.id,
              email: approvedByUser.email,
              firstName: approvedByUser.first_name,
              lastName: approvedByUser.last_name,
            }
          : null,
        receivedDate: ll.received_date,
        approvedDate: ll.approved_date,
        notes: ll.notes,
        createdAt: ll.created_at,
        updatedAt: ll.updated_at,
      };
    };

    const asOfDatePromise = includeStatusSummary
      ? getCurrentPricingDate(supabase, companyId, currentBusinessUnitId)
      : null;

    // Counts ignore the status filter but share every other list filter.
    const loadStatusSummary = (summaryAsOfDate: string) =>
      supabase.rpc("get_load_list_status_summary", {
        p_company_id: companyId,
        p_business_unit_id: currentBusinessUnitId,
        p_as_of_date: summaryAsOfDate,
        p_supplier_id: supplierId || undefined,
        p_destination_business_unit_id: destinationBusinessUnitId || undefined,
        p_search: search || undefined,
        p_start_date: startDate || undefined,
        p_end_date: endDate || undefined,
      });

    if (isScheduleView && asOfDatePromise) {
      // Group boundaries depend on the business date, so it resolves first.
      const asOfDate = await asOfDatePromise;
      const groupRange = (group: LoadListScheduleGroupKey) => [0, groupLimits[group] - 1] as const;
      const scheduleGroupQuery = (group: LoadListScheduleGroupKey) => {
        const query = buildLoadListQuery();
        switch (group) {
          case "past_eta":
            return query
              .eq("status", "in_transit")
              .lt("estimated_arrival_date", asOfDate)
              .order("estimated_arrival_date", { ascending: true })
              .order("created_at", { ascending: false })
              .range(...groupRange(group));
          case "unscheduled":
            return query
              .in("status", [...LOAD_LIST_PRE_ARRIVAL_STATUSES])
              .is("estimated_arrival_date", null)
              .order("created_at", { ascending: false })
              .range(...groupRange(group));
          case "upcoming":
            return query
              .in("status", [...LOAD_LIST_PRE_ARRIVAL_STATUSES])
              .not("estimated_arrival_date", "is", null)
              .or(`status.neq.in_transit,estimated_arrival_date.gte.${asOfDate}`)
              .order("estimated_arrival_date", { ascending: true })
              .order("created_at", { ascending: false })
              .range(...groupRange(group));
          case "arrived":
            return query
              .in("status", [...LOAD_LIST_ARRIVED_STATUSES])
              .order("actual_arrival_date", { ascending: false, nullsFirst: false })
              .order("created_at", { ascending: false })
              .range(...groupRange(group));
        }
      };

      const [statusSummaryResult, ...groupResults] = await Promise.all([
        loadStatusSummary(asOfDate),
        ...LOAD_LIST_SCHEDULE_GROUPS.map(scheduleGroupQuery),
      ]);

      const failedGroup = groupResults.find((result) => result.error);
      if (failedGroup?.error) {
        console.error("Error fetching load list schedule:", failedGroup.error);
        return NextResponse.json({ error: "Failed to fetch load lists" }, { status: 500 });
      }
      if (statusSummaryResult.error) {
        console.error("Error fetching load list status summary:", statusSummaryResult.error);
        return NextResponse.json({ error: "Failed to fetch load lists" }, { status: 500 });
      }

      return NextResponse.json({
        groups: Object.fromEntries(
          LOAD_LIST_SCHEDULE_GROUPS.map((group, index) => {
            const result = groupResults[index];
            return [
              group,
              {
                data: (result.data ?? []).map(formatLoadList),
                total: result.count ?? 0,
                limit: groupLimits[group],
              },
            ];
          })
        ),
        capabilities,
        statusSummary: mapLoadListStatusSummary(statusSummaryResult.data ?? [], asOfDate),
      });
    }

    // Pagination
    const parsedPage = Number.parseInt(searchParams.get("page") || "1", 10);
    const parsedLimit = Number.parseInt(searchParams.get("limit") || `${DEFAULT_PAGE_SIZE}`, 10);
    const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const limit =
      Number.isFinite(parsedLimit) && parsedLimit > 0
        ? Math.min(parsedLimit, MAX_PAGE_SIZE)
        : DEFAULT_PAGE_SIZE;
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const [{ data: loadLists, error, count }, statusSummaryResult] = await Promise.all([
      buildLoadListQuery().range(from, to).order("created_at", { ascending: false }),
      asOfDatePromise
        ? asOfDatePromise.then(async (asOfDate) => ({
            asOfDate,
            result: await loadStatusSummary(asOfDate),
          }))
        : null,
    ]);

    if (error) {
      console.error("Error fetching load lists:", error);
      return NextResponse.json({ error: "Failed to fetch load lists" }, { status: 500 });
    }

    if (statusSummaryResult?.result.error) {
      console.error("Error fetching load list status summary:", statusSummaryResult.result.error);
      return NextResponse.json({ error: "Failed to fetch load lists" }, { status: 500 });
    }

    return NextResponse.json({
      data: (loadLists ?? []).map(formatLoadList),
      capabilities,
      ...(statusSummaryResult
        ? {
            statusSummary: mapLoadListStatusSummary(
              statusSummaryResult.result.data ?? [],
              statusSummaryResult.asOfDate
            ),
          }
        : {}),
      pagination: {
        total: count || 0,
        page,
        limit,
        totalPages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (error) {
    console.error("Internal server error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST /api/load-lists
async function POSTHandler(request: NextRequest) {
  try {
    const unauthorized = await requirePermission(RESOURCES.LOAD_LISTS, "create");
    if (unauthorized) return unauthorized;
    const context = await requireRequestContext();
    if ("status" in context) return context;
    const { supabase, userId, companyId, currentBusinessUnitId } = context;
    const body = await request.json();

    if (!currentBusinessUnitId) {
      return NextResponse.json({ error: "Business unit context required" }, { status: 400 });
    }

    // Validate required fields
    if (!body.supplierId) {
      return NextResponse.json({ error: "Supplier is required" }, { status: 400 });
    }

    if (!body.destinationBusinessUnitId) {
      return NextResponse.json({ error: "Destination business unit is required" }, { status: 400 });
    }

    if (!body.items || body.items.length === 0) {
      return NextResponse.json({ error: "At least one item is required" }, { status: 400 });
    }

    if (body.items.some((item: { unitPrice?: unknown }) => item.unitPrice == null)) {
      return NextResponse.json(
        { error: "Unit price is required for each load list line" },
        { status: 400 }
      );
    }

    const currency = resolveRequestCurrency(body.currency);
    if (!currency) {
      return NextResponse.json(
        { error: "Currency must be a 3-letter currency code" },
        { status: 400 }
      );
    }

    let resolvedLineItems;
    try {
      resolvedLineItems = await resolveLoadListLineUnitOptions(supabase, companyId, body.items);
    } catch (error) {
      if (error instanceof LoadListLineValidationError) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      throw error;
    }

    const loadDate = normalizeOptionalDate(body.loadDate);

    const rpcItems = resolvedLineItems.map((item) => ({
      item_id: item.itemId,
      item_unit_option_id: item.item_unit_option_id,
      load_list_qty: item.loadListQty,
      unit_price: Number(item.unitPrice),
      notes: item.notes ?? null,
    }));

    const { data: createdRows, error: createError } = await supabase.rpc("create_load_list", {
      p_company_id: companyId,
      p_source_business_unit_id: currentBusinessUnitId,
      p_destination_business_unit_id: body.destinationBusinessUnitId,
      p_user_id: userId,
      p_supplier_id: body.supplierId,
      p_supplier_ll_number: body.supplierLlNumber ?? null,
      p_container_number: body.containerNumber ?? null,
      p_seal_number: body.sealNumber ?? null,
      p_batch_number: body.batchNumber ?? null,
      // Liner and ETA are captured when the load list is marked in transit.
      p_liner_name: null,
      p_estimated_arrival_date: null,
      p_load_date: loadDate,
      p_currency: currency,
      p_notes: body.notes ?? null,
      p_items: rpcItems,
    });
    const transactionEntryFailure = knownTransactionEntryErrorResponse(createError);
    if (transactionEntryFailure) return transactionEntryFailure;

    if (createError) {
      console.error("Error creating load list:", createError);
      const safeMessages = new Set([
        "Destination business unit not found",
        "Source business unit not found",
        "Supplier not found",
        "Load list items must contain between 1 and 500 lines",
        "Load list contains an invalid line",
      ]);
      const status = createError.message === "Unauthorized" ? 403 : 400;
      const error = safeMessages.has(createError.message)
        ? createError.message
        : "Failed to create load list";
      return NextResponse.json({ error }, { status });
    }

    const ll = createdRows?.[0];
    if (!ll) {
      return NextResponse.json({ error: "Failed to create load list" }, { status: 500 });
    }
    return NextResponse.json(
      {
        id: ll.id,
        llNumber: ll.ll_number,
        status: ll.status,
        currency: ll.currency,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Internal server error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export const GET = withActivityLogging(GETHandler, {
  action: "list",
  resourceType: "load_lists",
  route: "/api/load-lists",
});
export const POST = withActivityLogging(POSTHandler, {
  action: "create",
  resourceType: "load_lists",
  route: "/api/load-lists",
});
