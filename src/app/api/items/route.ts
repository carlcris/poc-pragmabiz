import { withActivityLogging } from "@/lib/activity-logging/route-activity-logger";
import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requirePermission } from "@/lib/auth";
import { requireRequestContext } from "@/lib/auth/requestContext";
import { RESOURCES } from "@/constants/resources";
import { GRANULAR_CAPABILITIES } from "@/constants/granular-permissions";
import type { CreateItemRequest, Item, ItemPriceTier } from "@/types/item";
import type { InventoryPreviewUnit, ItemInventoryRow } from "@/types/item-inventory";
import type { Database } from "@/types/database.types";
import { insertItemUnitOptionWithRetry } from "@/lib/items/insertItemUnitOption";
import { DEFAULT_PRICE_TIER_CODE } from "@/lib/pricing/itemPriceTiers";
import { getCurrentPricingDate } from "@/lib/pricing/pricing-date";
import { getUserCapabilities, hasCapability } from "@/services/permissions/permissionResolver";
import {
  buildItemUnitOptionDisplayLabel,
  getPrimaryItemUnitOption,
  sortItemUnitOptions,
  transformItemUnitOptionRow,
  type DbItemUnitOptionRow,
} from "@/lib/items/itemUnitOptions";

export type ItemWithStock = {
  id: string;
  code: string;
  primaryBarcode?: string;
  supplierCode?: string | null;
  name: string;
  chineseName?: string;
  category: string;
  categoryId: string;
  supplier: string;
  supplierId: string | null;
  onHand: number;
  // Aggregated from item_warehouse.reserved_stock across the scoped warehouse set.
  allocated: number;
  // Aggregated from item_warehouse.available_stock across the scoped warehouse set.
  available: number;
  // Derived from open putaway tasks in the selected BU or warehouse scope.
  putawayQty: number;
  // Company-wide supplier shipments; null when transit was not requested.
  inTransitCompanyQty: number | null;
  inventoryPreviewUnit: InventoryPreviewUnit | null;
  reorderPoint: number;
  maxStockLevel: number;
  status: "normal" | "low_stock" | "out_of_stock" | "overstock" | "discontinued";
  uom: string;
  uomId: string;
  purchasePrice: number;
  importCost?: number | null;
  importCurrency?: string | null;
  listPrice: number;
  defaultPriceTier?: string | null;
  priceTiers?: ItemPriceTier[];
  itemType: string;
  customFields?: Record<string, unknown> | null;
  isActive: boolean;
  imageUrl?: string;
};

type ItemStatus = ItemWithStock["status"];

type DbItemInventoryUnitOptionRow = DbItemUnitOptionRow & {
  is_inventory_preview: boolean;
};

type ItemsRpcRow = {
  id: string;
  item_code: string;
  supplier_code: string | null;
  item_name: string;
  item_name_cn: string | null;
  category_id: string | null;
  category_name: string | null;
  uom_id: string | null;
  uom_code: string | null;
  purchase_price: number;
  import_cost: number | null;
  import_currency: string | null;
  sales_price: number;
  item_type: string;
  material: string | null;
  custom_fields: Record<string, unknown> | null;
  is_active: boolean | null;
  image_url: string | null;
  on_hand: number;
  allocated: number;
  available: number;
  putaway_qty: number;
  in_transit_company_qty: number | string | null;
  reorder_point: number;
  max_stock_level: number;
  status: ItemStatus;
  total_count: number;
};

type ItemsStatsRow = {
  total_available_value: number | string | null;
  low_stock_count: number | string | null;
  out_of_stock_count: number | string | null;
  total_count: number | string | null;
};

type DbItemPriceRow = {
  id: string;
  item_id: string;
  price_tier: string;
  price_tier_name: string;
  price: number | string;
  currency_code: string | null;
  effective_from: string;
  effective_to: string | null;
  is_active: boolean | null;
};

type ItemMasterCapabilities = {
  canViewTotalAvailableValue: boolean;
  canViewSop: boolean;
  canEditSop: boolean;
};

type DbItem = {
  id: string;
  company_id: string;
  item_code: string;
  supplier_code: string | null;
  sop: number | string | null;
  reorder_level: number | string | null;
  reorder_quantity: number | string | null;
  item_name: string;
  item_name_cn: string | null;
  description: string | null;
  dimensions: Item["dimensions"] | null;
  item_type: string;
  material: string | null;
  uom_id: string;
  purchase_price: number | string | null;
  import_cost: number | string | null;
  import_currency: string | null;
  sales_price: number | string | null;
  image_url: string | null;
  custom_fields: Record<string, unknown> | null;
  is_active: boolean | null;
  created_at: string;
  updated_at: string;
};

type DbItemCategory = {
  id: string;
  name: string;
  code: string;
};

type DbUoM = {
  id: string;
  code: string;
  name: string;
};

type ItemRow = DbItem & {
  item_categories: DbItemCategory | DbItemCategory[] | null;
  units_of_measure: DbUoM | DbUoM[] | null;
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;
const ITEM_EXPORT_ROW_LIMIT = 5000;
const ID_FILTER_CHUNK_SIZE = 100;

const parseItemsExportResult = (value: unknown): { rows: ItemsRpcRow[]; total: number } | null => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const { rows, total_count: total } = value as Record<string, unknown>;
  if (
    !Array.isArray(rows) ||
    typeof total !== "number" ||
    !Number.isSafeInteger(total) ||
    total < 0 ||
    rows.length !== (total > ITEM_EXPORT_ROW_LIMIT ? 0 : total) ||
    rows.some(
      (row: unknown) =>
        !row ||
        typeof row !== "object" ||
        Array.isArray(row) ||
        typeof (row as Record<string, unknown>).id !== "string"
    )
  ) {
    return null;
  }
  return { rows: rows as ItemsRpcRow[], total };
};

const parsePositiveInt = (raw: string | null, fallback: number) => {
  const parsed = Number.parseInt(raw || "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const parseOptionalBoolean = (raw: string | null): boolean | null => {
  if (raw === null) return null;
  if (raw === "true") return true;
  if (raw === "false") return false;
  return null;
};

const normalizeDimensions = (value: unknown): Item["dimensions"] | null => {
  if (!value || typeof value !== "object") return null;

  const candidate = value as Record<string, unknown>;
  const length = toNumber(candidate.length);
  const width = toNumber(candidate.width);
  const height = toNumber(candidate.height);
  const unit =
    typeof candidate.unit === "string" && candidate.unit.trim().length > 0
      ? candidate.unit.trim()
      : undefined;

  if (!length && !width && !height && !unit) {
    return null;
  }

  return {
    ...(length ? { length } : {}),
    ...(width ? { width } : {}),
    ...(height ? { height } : {}),
    ...(unit ? { unit } : {}),
  };
};

const toNumber = (value: unknown): number => {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const normalizeImportCurrency = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toUpperCase();
  return normalized.length > 0 ? normalized : null;
};

const normalizeImportCost = (value: unknown): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const normalizeSop = (value: unknown): number | null | undefined => {
  if (value === null || value === undefined || value === "") return null;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const normalizeOptionalText = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  return normalized.length > 0 ? normalized : null;
};

const validateImportCostFields = (importCost: number | null, importCurrency: string | null) => {
  if (importCost !== null && importCost < 0) {
    return "Import cost must be 0 or greater";
  }

  if (importCost !== null && !importCurrency) {
    return "Import currency is required when import cost is provided";
  }

  if (importCurrency && !/^[A-Z]{3}$/.test(importCurrency)) {
    return "Import currency must be a 3-letter currency code";
  }

  return null;
};

const isUuid = (value: string | null): value is string => !!value && UUID_REGEX.test(value);

const asStatus = (value: string | null): ItemStatus | null => {
  if (!value || value === "all") return null;
  if (
    value === "normal" ||
    value === "low_stock" ||
    value === "out_of_stock" ||
    value === "overstock" ||
    value === "discontinued"
  ) {
    return value;
  }
  return null;
};

const normalizeSearchTerm = (value: string | null) => value?.trim().toLowerCase() || "";

const normalizeSettingString = (value: unknown): string | null =>
  typeof value === "string" && value.trim().length > 0 ? value.trim().toLowerCase() : null;

const getDefaultPricingTier = async (
  supabase: SupabaseClient<Database>,
  companyId: string
): Promise<string> => {
  const { data, error } = await supabase
    .from("settings")
    .select("value")
    .eq("company_id", companyId)
    .is("business_unit_id", null)
    .eq("group_key", "inventory")
    .eq("setting_key", "default_pricing_tier")
    .maybeSingle();

  if (error) {
    console.error("Error loading default pricing tier:", error);
    return DEFAULT_PRICE_TIER_CODE;
  }

  return normalizeSettingString(data?.value) || DEFAULT_PRICE_TIER_CODE;
};

const transformItemPriceRow = (row: DbItemPriceRow): ItemPriceTier => ({
  id: row.id,
  priceTier: row.price_tier,
  priceTierName: row.price_tier_name,
  price: toNumber(row.price),
  currencyCode: row.currency_code || "PHP",
  effectiveFrom: row.effective_from,
  effectiveTo: row.effective_to,
  isActive: row.is_active ?? true,
});

const fetchCurrentPriceTiersByItemId = async (
  supabase: SupabaseClient<Database>,
  companyId: string,
  businessUnitId: string | null,
  itemIds: string[]
) => {
  const priceTiersByItemId = new Map<string, ItemPriceTier[]>();
  if (itemIds.length === 0) return priceTiersByItemId;

  const uniqueItemIds = [...new Set(itemIds)];
  const today = await getCurrentPricingDate(supabase, companyId, businessUnitId);

  for (let startIndex = 0; startIndex < uniqueItemIds.length; startIndex += ID_FILTER_CHUNK_SIZE) {
    const itemIdChunk = uniqueItemIds.slice(startIndex, startIndex + ID_FILTER_CHUNK_SIZE);
    const { data, error } = await supabase
      .from("item_prices")
      .select(
        "id, item_id, price_tier, price_tier_name, price, currency_code, effective_from, effective_to, is_active"
      )
      .eq("company_id", companyId)
      .in("item_id", itemIdChunk)
      .eq("is_active", true)
      .lte("effective_from", today)
      .or(`effective_to.is.null,effective_to.gte.${today}`)
      .is("deleted_at", null)
      .order("price_tier", { ascending: true })
      .order("effective_from", { ascending: false });

    if (error) {
      console.error("Error loading item price tiers:", error);
      return priceTiersByItemId;
    }

    for (const row of (data || []) as DbItemPriceRow[]) {
      const rows = priceTiersByItemId.get(row.item_id) || [];
      if (!rows.some((priceTier) => priceTier.priceTier === row.price_tier)) {
        rows.push(transformItemPriceRow(row));
      }
      priceTiersByItemId.set(row.item_id, rows);
    }
  }

  return priceTiersByItemId;
};

const resolveDefaultListPrice = (
  fallbackListPrice: number,
  priceTiers: ItemPriceTier[],
  defaultPricingTier: string
) => {
  const matchingTier = priceTiers.find((priceTier) => priceTier.priceTier === defaultPricingTier);
  return matchingTier?.price ?? fallbackListPrice;
};

const scoreSearchField = (
  fieldValue: string | null | undefined,
  search: string,
  baseScore: number
) => {
  const normalizedField = fieldValue?.trim().toLowerCase() || "";
  if (!normalizedField || !search) return 0;
  if (normalizedField === search) return baseScore + 300;
  if (normalizedField.startsWith(search)) return baseScore + 200;
  if (normalizedField.split(/\s+/).some((part) => part.startsWith(search))) return baseScore + 120;
  if (normalizedField.includes(search)) return baseScore;
  return 0;
};

const scoreItemSearchMatch = (
  search: string,
  item: {
    code: string;
    supplierCode?: string | null;
    name: string;
    chineseName?: string;
    description?: string;
  }
) =>
  Math.max(
    scoreSearchField(item.code, search, 500),
    scoreSearchField(item.supplierCode, search, 475),
    scoreSearchField(item.name, search, 450),
    scoreSearchField(item.chineseName, search, 400),
    scoreSearchField(item.description, search, 300)
  );

const rankItemsBySearch = <
  T extends {
    code: string;
    supplierCode?: string | null;
    name: string;
    chineseName?: string;
    description?: string;
  },
>(
  items: T[],
  rawSearch: string | null
) => {
  const normalizedSearch = normalizeSearchTerm(rawSearch);
  if (!normalizedSearch) return items;

  return [...items].sort((left, right) => {
    const scoreDifference =
      scoreItemSearchMatch(normalizedSearch, right) - scoreItemSearchMatch(normalizedSearch, left);
    if (scoreDifference !== 0) return scoreDifference;

    const nameOrder = left.name.localeCompare(right.name);
    if (nameOrder !== 0) return nameOrder;

    return left.code.localeCompare(right.code);
  });
};

const fetchInventoryPreviewOptions = (
  supabase: SupabaseClient<Database>,
  companyId: string,
  itemIds: string[]
) =>
  supabase
    .from("item_unit_options")
    .select("item_id, option_label, qty_per_unit, units_of_measure!inner(code)")
    .eq("company_id", companyId)
    .in("item_id", itemIds)
    .eq("is_inventory_preview", true)
    .eq("is_active", true)
    .eq("is_base", false)
    .is("deleted_at", null);

const fetchItemUnitOptionsByItemId = async (
  supabase: SupabaseClient<Database>,
  companyId: string,
  itemIds: string[]
) => {
  const emptyMap = new Map<string, DbItemInventoryUnitOptionRow[]>();
  if (itemIds.length === 0) return emptyMap;
  const uniqueItemIds = [...new Set(itemIds)];
  const rowsByItemId = new Map<string, DbItemInventoryUnitOptionRow[]>();

  for (let startIndex = 0; startIndex < uniqueItemIds.length; startIndex += ID_FILTER_CHUNK_SIZE) {
    const itemIdChunk = uniqueItemIds.slice(startIndex, startIndex + ID_FILTER_CHUNK_SIZE);
    const { data, error } = await supabase
      .from("item_unit_options")
      .select(
        `
        id,
        item_id,
        uom_id,
        option_label,
        qty_per_unit,
        barcode,
        is_base,
        is_default,
        is_active,
        is_inventory_preview,
        sort_order,
        units_of_measure (
          id,
          code,
          name,
          symbol
        )
      `
      )
      .eq("company_id", companyId)
      .in("item_id", itemIdChunk)
      .is("deleted_at", null);

    if (error) {
      throw new Error(error.message);
    }

    for (const row of (data || []) as DbItemInventoryUnitOptionRow[]) {
      const existingRows = rowsByItemId.get(row.item_id) || [];
      existingRows.push(row);
      rowsByItemId.set(row.item_id, existingRows);
    }
  }

  return rowsByItemId;
};

const transformDbItem = (
  dbItem: ItemRow,
  unitOptionRows: DbItemUnitOptionRow[] = [],
  priceTiers: ItemPriceTier[] = [],
  defaultPricingTier: string = DEFAULT_PRICE_TIER_CODE,
  canViewSop = false
): Item => {
  const category = Array.isArray(dbItem.item_categories)
    ? dbItem.item_categories[0]
    : dbItem.item_categories;
  const uom = Array.isArray(dbItem.units_of_measure)
    ? dbItem.units_of_measure[0]
    : dbItem.units_of_measure;
  const unitOptions = sortItemUnitOptions(
    unitOptionRows.map((row) => transformItemUnitOptionRow(row, uom?.code || ""))
  );
  const primaryUnitOption = getPrimaryItemUnitOption(unitOptions);

  return {
    id: dbItem.id,
    companyId: dbItem.company_id,
    code: dbItem.item_code,
    supplierCode: dbItem.supplier_code,
    sop: canViewSop && dbItem.sop != null ? Number(dbItem.sop) : null,
    primaryBarcode: primaryUnitOption?.barcode,
    primaryBarcodeUnitOptionId: primaryUnitOption?.id,
    unitOptions,
    name: dbItem.item_name,
    chineseName: dbItem.item_name_cn || undefined,
    description: dbItem.description || "",
    dimensions: dbItem.dimensions || null,
    itemType: dbItem.item_type as Item["itemType"],
    material: (dbItem.material as Item["material"]) ?? null,
    customFields: dbItem.custom_fields || null,
    uom: uom?.code || "",
    uomId: dbItem.uom_id,
    category: category?.name || "",
    purchasePrice: Number(dbItem.purchase_price) || 0,
    importCost: dbItem.import_cost == null ? null : Number(dbItem.import_cost),
    importCurrency: dbItem.import_currency,
    listPrice: resolveDefaultListPrice(
      Number(dbItem.sales_price) || 0,
      priceTiers,
      defaultPricingTier
    ),
    defaultPriceTier: defaultPricingTier,
    priceTiers,
    reorderLevel: Number(dbItem.reorder_level) || 0,
    reorderQty: Number(dbItem.reorder_quantity) || 0,
    maxStockLevel: 0,
    imageUrl: dbItem.image_url || undefined,
    isActive: dbItem.is_active ?? true,
    createdAt: dbItem.created_at,
    updatedAt: dbItem.updated_at,
  };
};

async function GETHandler(request: NextRequest) {
  try {
    const context = await requireRequestContext();
    if ("status" in context) return context;
    const { supabase, companyId, currentBusinessUnitId, userId } = context;

    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get("search")?.trim() || null;
    const rawCategory = searchParams.get("category");
    const rawWarehouseId = searchParams.get("warehouseId");
    const stockStatus = asStatus(searchParams.get("status"));
    const itemType = searchParams.get("itemType")?.trim() || null;
    const isActive = parseOptionalBoolean(searchParams.get("isActive"));
    const includeStock = searchParams.get("includeStock") !== "false";
    const includeStats = searchParams.get("includeStats") === "true";
    const statsOnly = searchParams.get("statsOnly") === "true";
    const exportMode = searchParams.get("exportMode");
    if (exportMode !== null && !["csv", "xlsx", "pdf"].includes(exportMode)) {
      return NextResponse.json({ error: "Invalid item export format" }, { status: 400 });
    }
    if (exportMode && (!includeStock || statsOnly)) {
      return NextResponse.json({ error: "Invalid item export options" }, { status: 400 });
    }
    const page = parsePositiveInt(searchParams.get("page"), 1);
    const limit = exportMode
      ? ITEM_EXPORT_ROW_LIMIT
      : Math.min(parsePositiveInt(searchParams.get("limit"), DEFAULT_PAGE_SIZE), MAX_PAGE_SIZE);
    const view = searchParams.get("view");
    if (view !== null && view !== "inventory") {
      return NextResponse.json({ error: "Invalid item view" }, { status: 400 });
    }
    const inventoryView = view === "inventory";
    if (inventoryView && (!includeStock || includeStats || statsOnly || exportMode)) {
      return NextResponse.json({ error: "Invalid inventory view options" }, { status: 400 });
    }
    const includeTransit = inventoryView || exportMode !== null;
    if (includeTransit) {
      const unauthorized = await requirePermission(RESOURCES.ITEMS, "view");
      if (unauthorized) return unauthorized;
    }
    const capabilities = inventoryView
      ? {}
      : await getUserCapabilities(userId, currentBusinessUnitId);
    const itemMasterCapabilities: ItemMasterCapabilities = {
      canViewTotalAvailableValue: hasCapability(
        capabilities,
        GRANULAR_CAPABILITIES.ITEM_MASTER_TOTAL_AVAILABLE_VALUE
      ),
      canViewSop: hasCapability(capabilities, GRANULAR_CAPABILITIES.ITEM_SOP_VIEW),
      canEditSop: hasCapability(capabilities, GRANULAR_CAPABILITIES.ITEM_SOP_EDIT, "edit"),
    };

    if (!includeStock) {
      const defaultPricingTier = await getDefaultPricingTier(supabase, companyId);
      let query = supabase
        .from("items")
        .select(
          `
id,
          company_id,
          item_code,
          item_name,
          item_name_cn,
          description,
          category_id,
          uom_id,
          item_type,
          purchase_price,
          sales_price,
          is_stock_item,
          track_serial,
          track_batch,
          weight,
          weight_uom,
          dimensions,
          default_warehouse,
          is_active,
          created_at,
          created_by,
          updated_at,
          updated_by,
          deleted_at,
          version,
          custom_fields,
          image_url,
          import_cost,
          import_currency,
          supplier_code,
          sop,
          reorder_level,
          reorder_quantity,
          material,
          item_categories (
            id,
            name,
            code
          ),
          units_of_measure (
            id,
            code,
            name
          )
        `,
          { count: "exact" }
        )
        .eq("company_id", companyId)
        .is("deleted_at", null);

      if (search) {
        query = query.or(
          `item_code.ilike.%${search}%,supplier_code.ilike.%${search}%,item_name.ilike.%${search}%,item_name_cn.ilike.%${search}%,description.ilike.%${search}%`
        );
      }

      if (rawCategory) {
        if (isUuid(rawCategory)) {
          query = query.eq("category_id", rawCategory);
        } else {
          query = query.eq("item_categories.name", rawCategory);
        }
      }

      if (itemType) {
        query = query.eq("item_type", itemType);
      }

      if (isActive !== null) {
        query = query.eq("is_active", isActive);
      }

      const candidateLimit = search && page === 1 ? Math.max(limit, 100) : limit;
      const from = (page - 1) * candidateLimit;
      const to = from + candidateLimit - 1;
      query = query.range(from, to).order("item_name", { ascending: true });

      const { data, error, count } = await query;

      if (error) {
        console.error("Failed to fetch items:", error);
        return NextResponse.json({ error: "Failed to fetch items" }, { status: 500 });
      }

      const fetchedItems = (data || []) as ItemRow[];
      const priceTiersByItemId = await fetchCurrentPriceTiersByItemId(
        supabase,
        companyId,
        currentBusinessUnitId,
        fetchedItems.map((item) => item.id)
      );
      const unitOptionRowsByItemId = await fetchItemUnitOptionsByItemId(
        supabase,
        companyId,
        fetchedItems.map((item) => item.id)
      );
      const items = fetchedItems.map((item) =>
        transformDbItem(
          item,
          unitOptionRowsByItemId.get(item.id) || [],
          priceTiersByItemId.get(item.id) || [],
          defaultPricingTier,
          itemMasterCapabilities.canViewSop
        )
      );
      const rankedItems = search && page === 1 ? rankItemsBySearch(items, search) : items;
      const total = count || 0;
      const totalPages = Math.ceil(total / limit);

      return NextResponse.json({
        data: search && page === 1 ? rankedItems.slice(0, limit) : rankedItems,
        pagination: {
          page,
          limit,
          total,
          totalPages,
        },
      });
    }

    if (rawCategory && !isUuid(rawCategory)) {
      return NextResponse.json({ error: "Invalid category filter" }, { status: 400 });
    }

    if (rawWarehouseId && !isUuid(rawWarehouseId)) {
      return NextResponse.json({ error: "Invalid warehouse filter" }, { status: 400 });
    }

    // "All Warehouses" aggregates across the current business unit. A specific
    // warehouse still remains scoped by the same business unit context.
    const effectiveBusinessUnitId: string | null = currentBusinessUnitId;

    const statsRpcPayload = {
      p_company_id: companyId,
      p_is_active: isActive,
      p_search: search,
      p_category_id: rawCategory,
      p_warehouse_id: rawWarehouseId,
      p_item_type: itemType,
      p_status: stockStatus,
      p_business_unit_id: effectiveBusinessUnitId,
    };

    if (statsOnly) {
      const { data: statsRows, error: statsError } = await supabase.rpc(
        "get_items_enhanced_stats",
        statsRpcPayload
      );

      if (statsError) {
        console.error("Failed to fetch item statistics:", statsError);
        return NextResponse.json({ error: "Failed to fetch item statistics" }, { status: 500 });
      }

      const statsRow = ((statsRows || [])[0] || null) as ItemsStatsRow | null;

      return NextResponse.json({
        statistics: {
          totalAvailableValue: itemMasterCapabilities.canViewTotalAvailableValue
            ? toNumber(statsRow?.total_available_value)
            : null,
          lowStockCount: toNumber(statsRow?.low_stock_count),
          outOfStockCount: toNumber(statsRow?.out_of_stock_count),
          totalCount: toNumber(statsRow?.total_count),
        },
        capabilities: itemMasterCapabilities,
      });
    }

    const exportPage = exportMode ? 1 : page;
    const candidateLimit = exportMode ? limit : search && page === 1 ? Math.max(limit, 100) : limit;

    const rpcPayload = {
      ...statsRpcPayload,
      p_page: exportPage,
      p_limit: candidateLimit,
      p_include_transit: includeTransit,
    };

    const statsRpcPromise = includeStats
      ? supabase.rpc("get_items_enhanced_stats", statsRpcPayload)
      : null;

    const { data: rpcData, error: rpcError } = exportMode
      ? await supabase.rpc("get_items_enhanced_export", statsRpcPayload)
      : await supabase.rpc("get_items_enhanced_page", rpcPayload);

    if (rpcError) {
      console.error("Failed to fetch items via enhanced inventory RPC:", rpcError);
      return NextResponse.json({ error: "Failed to fetch items" }, { status: 500 });
    }

    const exportResult = exportMode ? parseItemsExportResult(rpcData) : null;
    if (exportMode && !exportResult) {
      console.error("Inventory export RPC returned an invalid result envelope");
      return NextResponse.json({ error: "Failed to fetch items" }, { status: 500 });
    }
    const rows = exportResult ? exportResult.rows : ((rpcData || []) as ItemsRpcRow[]);
    if (
      includeTransit &&
      rows.some(
        (row) =>
          row.in_transit_company_qty == null || !Number.isFinite(Number(row.in_transit_company_qty))
      )
    ) {
      console.error("Inventory RPC returned an invalid requested in-transit quantity");
      return NextResponse.json({ error: "Failed to fetch items" }, { status: 500 });
    }
    const total = exportResult
      ? exportResult.total
      : rows.length > 0
        ? toNumber(rows[0].total_count)
        : 0;
    if (exportMode && total > ITEM_EXPORT_ROW_LIMIT) {
      return NextResponse.json(
        {
          error: "Item export is too large. Narrow the filters and try again.",
        },
        { status: 413 }
      );
    }

    if (inventoryView) {
      const items = rows.map((row) => ({
        id: row.id,
        code: row.item_code,
        supplierCode: row.supplier_code,
        name: row.item_name,
        chineseName: row.item_name_cn || undefined,
        category: row.category_name || "",
        baseUnitCode: row.uom_code || "",
        onHand: row.on_hand,
        allocated: row.allocated,
        available: row.available,
        putawayQty: row.putaway_qty,
        inTransitCompanyQty: Number(row.in_transit_company_qty),
        reorderPoint: row.reorder_point,
        status: row.status,
        imageUrl: row.image_url || undefined,
      }));

      const pageItems =
        search && page === 1 ? rankItemsBySearch(items, search).slice(0, limit) : items;
      const pagination = { page, limit, total, totalPages: Math.ceil(total / limit) };
      if (pageItems.length === 0) return NextResponse.json({ data: [], pagination });

      const { data: previewOptions, error: previewError } = await fetchInventoryPreviewOptions(
        supabase,
        companyId,
        pageItems.map((item) => item.id)
      );

      if (previewError) {
        console.error("Failed to fetch inventory preview units:", previewError);
        return NextResponse.json({ error: "Failed to fetch items" }, { status: 500 });
      }

      const previewOptionsByItemId = new Map(
        previewOptions.map((option) => [option.item_id, option])
      );
      return NextResponse.json({
        data: pageItems.map((item): ItemInventoryRow => {
          const option = previewOptionsByItemId.get(item.id);
          return {
            ...item,
            inventoryPreviewUnit: option
              ? {
                  displayLabel: buildItemUnitOptionDisplayLabel(
                    option.units_of_measure.code,
                    option.qty_per_unit,
                    item.baseUnitCode,
                    option.option_label
                  ),
                  qtyPerUnit: option.qty_per_unit,
                }
              : null,
          };
        }),
        pagination,
      });
    }

    const defaultPricingTier = rows.length
      ? await getDefaultPricingTier(supabase, companyId)
      : DEFAULT_PRICE_TIER_CODE;
    const priceTiersByItemId = await fetchCurrentPriceTiersByItemId(
      supabase,
      companyId,
      currentBusinessUnitId,
      rows.map((row) => row.id)
    );
    const unitOptionRowsByItemId = await fetchItemUnitOptionsByItemId(
      supabase,
      companyId,
      rows.map((row) => row.id)
    );
    const itemsWithStock: ItemWithStock[] = rows.map((row) => {
      const priceTiers = priceTiersByItemId.get(row.id) || [];
      const unitOptionRows = unitOptionRowsByItemId.get(row.id) || [];
      const unitOptions = sortItemUnitOptions(
        unitOptionRows.map((unitOptionRow) =>
          transformItemUnitOptionRow(unitOptionRow, row.uom_code || "")
        )
      );
      const previewOptionRow = unitOptionRows.find(
        (option) => option.is_inventory_preview && option.is_active && !option.is_base
      );
      const previewOption = previewOptionRow
        ? unitOptions.find((option) => option.id === previewOptionRow.id)
        : null;
      return {
        id: row.id,
        code: row.item_code,
        supplierCode: row.supplier_code,
        primaryBarcode: getPrimaryItemUnitOption(unitOptions)?.barcode,
        name: row.item_name,
        chineseName: row.item_name_cn || undefined,
        category: row.category_name || "",
        categoryId: row.category_id || "",
        supplier: "",
        supplierId: null,
        onHand: row.on_hand,
        allocated: row.allocated,
        available: row.available,
        putawayQty: row.putaway_qty,
        inTransitCompanyQty: includeTransit ? Number(row.in_transit_company_qty) : null,
        inventoryPreviewUnit: previewOption
          ? { displayLabel: previewOption.displayLabel, qtyPerUnit: previewOption.qtyPerUnit }
          : null,
        reorderPoint: row.reorder_point,
        maxStockLevel: row.max_stock_level,
        status: row.status,
        uom: row.uom_code || "",
        uomId: row.uom_id || "",
        purchasePrice: row.purchase_price,
        importCost: row.import_cost == null ? null : Number(row.import_cost),
        importCurrency: row.import_currency,
        listPrice: resolveDefaultListPrice(row.sales_price, priceTiers, defaultPricingTier),
        defaultPriceTier: defaultPricingTier,
        priceTiers,
        itemType: row.item_type,
        customFields: row.custom_fields || null,
        isActive: row.is_active ?? true,
        imageUrl: row.image_url || undefined,
      };
    });
    const rankedItemsWithStock =
      search && page === 1 ? rankItemsBySearch(itemsWithStock, search) : itemsWithStock;

    const responseLimit = exportMode ? ITEM_EXPORT_ROW_LIMIT : limit;
    const totalPages = total > 0 ? Math.ceil(total / responseLimit) : 0;

    if (!includeStats) {
      return NextResponse.json({
        data:
          search && page === 1 && !exportMode
            ? rankedItemsWithStock.slice(0, limit)
            : rankedItemsWithStock,
        pagination: {
          page: exportPage,
          limit: responseLimit,
          total,
          totalPages,
        },
      });
    }

    const { data: statsRows, error: statsError } = await statsRpcPromise!;

    if (statsError) {
      console.error("Failed to fetch item statistics:", statsError);
      return NextResponse.json({ error: "Failed to fetch item statistics" }, { status: 500 });
    }

    const statsRow = ((statsRows || [])[0] || null) as ItemsStatsRow | null;

    return NextResponse.json({
      data:
        search && page === 1 && !exportMode
          ? rankedItemsWithStock.slice(0, limit)
          : rankedItemsWithStock,
      pagination: {
        page: exportPage,
        limit: responseLimit,
        total,
        totalPages,
      },
      statistics: {
        totalAvailableValue: itemMasterCapabilities.canViewTotalAvailableValue
          ? toNumber(statsRow?.total_available_value)
          : null,
        lowStockCount: toNumber(statsRow?.low_stock_count),
        outOfStockCount: toNumber(statsRow?.out_of_stock_count),
        totalCount: toNumber(statsRow?.total_count),
      },
      capabilities: itemMasterCapabilities,
    });
  } catch (error) {
    console.error("Failed to fetch items:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

async function POSTHandler(request: NextRequest) {
  try {
    const unauthorized = await requirePermission(RESOURCES.ITEMS, "create");
    if (unauthorized) return unauthorized;

    const context = await requireRequestContext();
    if ("status" in context) return context;
    const { supabase, companyId, userId } = context;

    const body: CreateItemRequest = await request.json();
    const capabilities = await getUserCapabilities(userId, context.currentBusinessUnitId);
    const canViewSop = hasCapability(capabilities, GRANULAR_CAPABILITIES.ITEM_SOP_VIEW);
    const canEditSop = hasCapability(capabilities, GRANULAR_CAPABILITIES.ITEM_SOP_EDIT, "edit");
    const defaultPricingTier = await getDefaultPricingTier(supabase, companyId);
    const importCost = normalizeImportCost(body.importCost);
    const importCurrency = normalizeImportCurrency(body.importCurrency);
    const hasSopSubmission = Object.prototype.hasOwnProperty.call(body, "sop");
    const sop = normalizeSop(body.sop);
    const reorderLevel = toNumber(body.reorderLevel);
    const reorderQty = toNumber(body.reorderQty);
    const importValidationError = validateImportCostFields(importCost, importCurrency);

    if (importValidationError) {
      return NextResponse.json({ error: importValidationError }, { status: 400 });
    }

    if (hasSopSubmission && (sop === undefined || (sop !== null && sop < 0))) {
      return NextResponse.json({ error: "SOP must be 0 or greater" }, { status: 400 });
    }

    if (reorderLevel < 0 || reorderQty < 0) {
      return NextResponse.json(
        { error: "Reorder level and reorder quantity must be 0 or greater" },
        { status: 400 }
      );
    }

    if (hasSopSubmission) {
      if (!canEditSop) {
        return NextResponse.json(
          { error: "You do not have permission to edit SOP" },
          { status: 403 }
        );
      }
    }

    if (!body.code || !body.name || !body.itemType || !body.uom) {
      return NextResponse.json(
        {
          error: "Missing required fields",
          details: "code, name, itemType, and uom are required",
        },
        { status: 400 }
      );
    }

    const { data: existingCode } = await supabase
      .from("items")
      .select("id")
      .eq("company_id", companyId)
      .eq("item_code", body.code)
      .is("deleted_at", null)
      .maybeSingle();

    if (existingCode) {
      return NextResponse.json(
        {
          error: "Item code already exists",
          details: `Item code "${body.code}" is already in use`,
        },
        { status: 409 }
      );
    }

    const { data: uomData } = await supabase
      .from("units_of_measure")
      .select("id")
      .eq("company_id", companyId)
      .eq("code", body.uom)
      .is("deleted_at", null)
      .maybeSingle();

    if (!uomData) {
      return NextResponse.json(
        { error: "Invalid unit of measure", details: `UoM "${body.uom}" not found` },
        { status: 400 }
      );
    }

    let categoryId: string | null = null;
    if (body.category) {
      const { data: categoryData } = await supabase
        .from("item_categories")
        .select("id")
        .eq("company_id", companyId)
        .eq("name", body.category)
        .is("deleted_at", null)
        .maybeSingle();

      if (!categoryData) {
        return NextResponse.json(
          { error: "Invalid category", details: `Category "${body.category}" not found` },
          { status: 400 }
        );
      }
      categoryId = categoryData.id;
    }

    const insertPayloadBase = {
      company_id: companyId,
      item_code: body.code,
      supplier_code: normalizeOptionalText(body.supplierCode),
      ...(hasSopSubmission ? { sop: sop ?? null } : {}),
      item_name: body.name,
      item_name_cn: body.chineseName || null,
      description: body.description || null,
      dimensions: normalizeDimensions(body.dimensions),
      item_type: body.itemType,
      uom_id: uomData.id,
      category_id: categoryId,
      reorder_level: reorderLevel,
      reorder_quantity: reorderQty,
      sales_price: body.listPrice?.toString(),
      purchase_price: body.purchasePrice?.toString(),
      import_cost: importCost,
      import_currency: importCost === null ? null : importCurrency,
      image_url: body.imageUrl || null,
      is_stock_item: body.itemType !== "service",
      is_active: body.isActive ?? true,
      created_by: userId,
      updated_by: userId,
    };

    let newItem: ItemRow | null = null;
    let insertError: { message: string; code?: string } | null = null;
    const { data, error } = await supabase
      .from("items")
      .insert(insertPayloadBase)
      .select(
        `
id,
        company_id,
        item_code,
        item_name,
        item_name_cn,
        description,
        category_id,
        uom_id,
        item_type,
        purchase_price,
        sales_price,
        is_stock_item,
        track_serial,
        track_batch,
        weight,
        weight_uom,
        dimensions,
        default_warehouse,
        is_active,
        created_at,
        created_by,
        updated_at,
        updated_by,
        deleted_at,
        version,
        custom_fields,
        image_url,
        import_cost,
        import_currency,
        supplier_code,
        sop,
        reorder_level,
        reorder_quantity,
        material,
        item_categories (
          id,
          name,
          code
        ),
        units_of_measure (
          id,
          code,
          name
        )
      `
      )
      .single();

    newItem = data as ItemRow | null;
    insertError = error;

    if (insertError) {
      return NextResponse.json(
        { error: "Failed to create item", details: insertError.message },
        { status: 500 }
      );
    }

    const { error: unitOptionInsertError } = await insertItemUnitOptionWithRetry({
      supabase,
      payload: {
        company_id: companyId,
        item_id: (newItem as ItemRow).id,
        uom_id: uomData.id,
        qty_per_unit: 1,
        is_base: true,
        is_default: true,
        is_active: true,
        sort_order: 0,
        created_by: userId,
        updated_by: userId,
      },
    });

    if (unitOptionInsertError) {
      await supabase
        .from("items")
        .delete()
        .eq("id", (newItem as ItemRow).id)
        .eq("company_id", companyId);
      return NextResponse.json(
        { error: "Failed to create item base barcode", details: unitOptionInsertError.message },
        { status: 500 }
      );
    }

    const unitOptionRowsByItemId = await fetchItemUnitOptionsByItemId(supabase, companyId, [
      (newItem as ItemRow).id,
    ]);
    const priceTiersByItemId = await fetchCurrentPriceTiersByItemId(
      supabase,
      companyId,
      context.currentBusinessUnitId,
      [(newItem as ItemRow).id]
    );

    return NextResponse.json(
      {
        data: transformDbItem(
          newItem as ItemRow,
          unitOptionRowsByItemId.get((newItem as ItemRow).id) || [],
          priceTiersByItemId.get((newItem as ItemRow).id) || [],
          defaultPricingTier,
          canViewSop
        ),
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export const GET = withActivityLogging(GETHandler, {
  action: "list",
  resourceType: "items",
  route: "/api/items",
});
export const POST = withActivityLogging(POSTHandler, {
  action: "create",
  resourceType: "items",
  route: "/api/items",
});
