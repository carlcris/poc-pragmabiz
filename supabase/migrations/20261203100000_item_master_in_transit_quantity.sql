BEGIN;

-- Keep transit quantities derived from supplier shipments and out of warehouse balances.
DROP FUNCTION public.get_items_enhanced_page(UUID, TEXT, UUID, UUID, TEXT, TEXT, UUID, INTEGER, INTEGER);

CREATE FUNCTION public.get_items_enhanced_page(
  p_company_id UUID,
  p_search TEXT DEFAULT NULL,
  p_category_id UUID DEFAULT NULL,
  p_warehouse_id UUID DEFAULT NULL,
  p_item_type TEXT DEFAULT NULL,
  p_status TEXT DEFAULT NULL,
  p_business_unit_id UUID DEFAULT NULL,
  p_page INTEGER DEFAULT 1,
  p_limit INTEGER DEFAULT 10,
  p_include_transit BOOLEAN DEFAULT FALSE
)
RETURNS TABLE (
  id UUID,
  item_code TEXT,
  supplier_code TEXT,
  item_name TEXT,
  item_name_cn TEXT,
  category_id UUID,
  category_name TEXT,
  uom_id UUID,
  uom_code TEXT,
  purchase_price NUMERIC,
  import_cost NUMERIC,
  import_currency TEXT,
  sales_price NUMERIC,
  item_type TEXT,
  custom_fields JSONB,
  is_active BOOLEAN,
  image_url TEXT,
  on_hand NUMERIC,
  allocated NUMERIC,
  available NUMERIC,
  putaway_qty NUMERIC,
  reorder_point NUMERIC,
  max_stock_level NUMERIC,
  status TEXT,
  total_count BIGINT,
  in_transit_company_qty NUMERIC
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
WITH filtered_items AS (
  SELECT
    items.id,
    items.item_code,
    items.supplier_code,
    items.item_name,
    items.item_name_cn,
    items.category_id,
    item_categories.name AS category_name,
    items.uom_id,
    units_of_measure.code AS uom_code,
    items.purchase_price,
    items.import_cost,
    items.import_currency,
    items.sales_price,
    items.item_type,
    items.custom_fields,
    COALESCE(items.is_active, TRUE) AS is_active,
    items.image_url,
    COALESCE(items.reorder_level, 0) AS reorder_point
  FROM public.items
  LEFT JOIN public.item_categories
    ON item_categories.id = items.category_id
  LEFT JOIN public.units_of_measure
    ON units_of_measure.id = items.uom_id
  WHERE items.company_id = p_company_id
    AND items.deleted_at IS NULL
    AND (
      p_search IS NULL
      OR p_search = ''
      OR items.item_code ILIKE ('%' || p_search || '%')
      OR COALESCE(items.supplier_code, '') ILIKE ('%' || p_search || '%')
      OR items.item_name ILIKE ('%' || p_search || '%')
      OR COALESCE(items.item_name_cn, '') ILIKE ('%' || p_search || '%')
      OR EXISTS (
        SELECT 1
        FROM public.item_unit_options
        WHERE item_unit_options.company_id = items.company_id
          AND item_unit_options.item_id = items.id
          AND item_unit_options.deleted_at IS NULL
          AND COALESCE(item_unit_options.barcode, '') ILIKE ('%' || p_search || '%')
      )
    )
    AND (p_category_id IS NULL OR items.category_id = p_category_id)
    AND (p_item_type IS NULL OR items.item_type = p_item_type)
),
warehouse_scope AS (
  SELECT
    item_warehouse.item_id,
    item_warehouse.current_stock,
    item_warehouse.reserved_stock,
    item_warehouse.available_stock AS available,
    item_warehouse.max_quantity
  FROM public.item_warehouse
  INNER JOIN public.warehouses
    ON warehouses.id = item_warehouse.warehouse_id
  WHERE item_warehouse.company_id = p_company_id
    AND item_warehouse.deleted_at IS NULL
    AND warehouses.deleted_at IS NULL
    AND (p_warehouse_id IS NULL OR item_warehouse.warehouse_id = p_warehouse_id)
    AND (
      p_business_unit_id IS NULL
      OR warehouses.business_unit_id = p_business_unit_id
    )
),
stock_agg AS (
  SELECT
    warehouse_scope.item_id,
    SUM(COALESCE(warehouse_scope.current_stock, 0)) AS on_hand,
    SUM(COALESCE(warehouse_scope.reserved_stock, 0)) AS allocated,
    SUM(COALESCE(warehouse_scope.available, 0)) AS available,
    SUM(COALESCE(warehouse_scope.max_quantity, 0)) AS max_stock_level
  FROM warehouse_scope
  GROUP BY warehouse_scope.item_id
),
putaway_agg AS (
  SELECT
    putaway_tasks.item_id,
    SUM(COALESCE(putaway_tasks.pending_quantity, 0)) AS putaway_qty
  FROM public.putaway_tasks
  LEFT JOIN public.warehouses
    ON warehouses.id = putaway_tasks.warehouse_id
  WHERE putaway_tasks.company_id = p_company_id
    AND putaway_tasks.deleted_at IS NULL
    AND putaway_tasks.status IN ('pending', 'partial')
    AND COALESCE(putaway_tasks.pending_quantity, 0) > 0
    AND (
      (
        p_warehouse_id IS NULL
        AND (
          p_business_unit_id IS NULL
          OR putaway_tasks.business_unit_id = p_business_unit_id
        )
      )
      OR (
        p_warehouse_id IS NOT NULL
        AND putaway_tasks.warehouse_id = p_warehouse_id
        AND (
          p_business_unit_id IS NULL
          OR warehouses.business_unit_id = p_business_unit_id
        )
      )
    )
  GROUP BY putaway_tasks.item_id
),
enriched AS (
  SELECT
    filtered_items.id,
    filtered_items.item_code,
    filtered_items.supplier_code,
    filtered_items.item_name,
    filtered_items.item_name_cn,
    filtered_items.category_id,
    filtered_items.category_name,
    filtered_items.uom_id,
    filtered_items.uom_code,
    filtered_items.purchase_price,
    filtered_items.import_cost,
    filtered_items.import_currency,
    filtered_items.sales_price,
    filtered_items.item_type,
    filtered_items.custom_fields,
    filtered_items.is_active,
    filtered_items.image_url,
    COALESCE(stock_agg.on_hand, 0) AS on_hand,
    COALESCE(stock_agg.allocated, 0) AS allocated,
    COALESCE(stock_agg.available, 0) AS available,
    COALESCE(putaway_agg.putaway_qty, 0) AS putaway_qty,
    COALESCE(filtered_items.reorder_point, 0) AS reorder_point,
    COALESCE(stock_agg.max_stock_level, 0) AS max_stock_level,
    CASE
      WHEN NOT filtered_items.is_active THEN 'discontinued'
      WHEN COALESCE(stock_agg.available, 0) <= 0 THEN 'out_of_stock'
      WHEN COALESCE(filtered_items.reorder_point, 0) > 0
        AND COALESCE(stock_agg.available, 0) <= COALESCE(filtered_items.reorder_point, 0)
        THEN 'low_stock'
      WHEN COALESCE(stock_agg.max_stock_level, 0) > 0
        AND COALESCE(stock_agg.available, 0) > COALESCE(stock_agg.max_stock_level, 0)
        THEN 'overstock'
      ELSE 'normal'
    END AS status
  FROM filtered_items
  LEFT JOIN stock_agg
    ON stock_agg.item_id = filtered_items.id
  LEFT JOIN putaway_agg
    ON putaway_agg.item_id = filtered_items.id
),
status_filtered AS (
  SELECT
    enriched.id,
    enriched.item_code,
    enriched.supplier_code,
    enriched.item_name,
    enriched.item_name_cn,
    enriched.category_id,
    enriched.category_name,
    enriched.uom_id,
    enriched.uom_code,
    enriched.purchase_price,
    enriched.import_cost,
    enriched.import_currency,
    enriched.sales_price,
    enriched.item_type,
    enriched.custom_fields,
    enriched.is_active,
    enriched.image_url,
    enriched.on_hand,
    enriched.allocated,
    enriched.available,
    enriched.putaway_qty,
    enriched.reorder_point,
    enriched.max_stock_level,
    enriched.status
  FROM enriched
  WHERE p_status IS NULL
    OR p_status = ''
    OR p_status = 'all'
    OR enriched.status = p_status
),
paged_items AS MATERIALIZED (
SELECT
  status_filtered.id,
  status_filtered.item_code,
  status_filtered.supplier_code,
  status_filtered.item_name,
  status_filtered.item_name_cn,
  status_filtered.category_id,
  status_filtered.category_name,
  status_filtered.uom_id,
  status_filtered.uom_code,
  status_filtered.purchase_price,
  status_filtered.import_cost,
  status_filtered.import_currency,
  status_filtered.sales_price,
  status_filtered.item_type,
  status_filtered.custom_fields,
  status_filtered.is_active,
  status_filtered.image_url,
  status_filtered.on_hand,
  status_filtered.allocated,
  status_filtered.available,
  status_filtered.putaway_qty,
  status_filtered.reorder_point,
  status_filtered.max_stock_level,
  status_filtered.status,
  COUNT(*) OVER() AS total_count
FROM status_filtered
ORDER BY status_filtered.item_name ASC, status_filtered.id ASC
OFFSET (GREATEST(p_page, 1)::BIGINT - 1) * LEAST(GREATEST(p_limit, 1), 5000)
LIMIT LEAST(GREATEST(p_limit, 1), 5000)
),
transit_totals AS (
  SELECT
    load_list_items.item_id,
    SUM(load_list_items.load_list_qty * load_list_items.qty_per_unit) AS quantity
  FROM paged_items
  INNER JOIN public.load_list_items ON load_list_items.item_id = paged_items.id
  INNER JOIN public.load_lists
    ON load_lists.id = load_list_items.load_list_id
   AND load_lists.company_id = p_company_id
  INNER JOIN public.suppliers
    ON suppliers.id = load_lists.supplier_id
   AND suppliers.company_id = load_lists.company_id
   AND suppliers.deleted_at IS NULL
  INNER JOIN public.business_units AS source_business_unit
    ON source_business_unit.id = load_lists.business_unit_id
   AND source_business_unit.company_id = load_lists.company_id
   AND source_business_unit.is_active IS TRUE
  WHERE p_include_transit IS TRUE
    AND load_lists.status = 'in_transit'
    AND load_lists.deleted_at IS NULL
  GROUP BY load_list_items.item_id
)
SELECT
  paged_items.id,
  paged_items.item_code,
  paged_items.supplier_code,
  paged_items.item_name,
  paged_items.item_name_cn,
  paged_items.category_id,
  paged_items.category_name,
  paged_items.uom_id,
  paged_items.uom_code,
  paged_items.purchase_price,
  paged_items.import_cost,
  paged_items.import_currency,
  paged_items.sales_price,
  paged_items.item_type,
  paged_items.custom_fields,
  paged_items.is_active,
  paged_items.image_url,
  paged_items.on_hand,
  paged_items.allocated,
  paged_items.available,
  paged_items.putaway_qty,
  paged_items.reorder_point,
  paged_items.max_stock_level,
  paged_items.status,
  paged_items.total_count,
  CASE WHEN p_include_transit IS TRUE THEN COALESCE(transit_totals.quantity, 0)
    ELSE NULL::NUMERIC END AS in_transit_company_qty
FROM paged_items
LEFT JOIN transit_totals ON transit_totals.item_id = paged_items.id
ORDER BY paged_items.item_name ASC, paged_items.id ASC;
$$;

REVOKE ALL ON FUNCTION public.get_items_enhanced_page(UUID, TEXT, UUID, UUID, TEXT, TEXT, UUID, INTEGER, INTEGER, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_items_enhanced_page(UUID, TEXT, UUID, UUID, TEXT, TEXT, UUID, INTEGER, INTEGER, BOOLEAN) TO authenticated;
COMMENT ON FUNCTION public.get_items_enhanced_page(UUID, TEXT, UUID, UUID, TEXT, TEXT, UUID, INTEGER, INTEGER, BOOLEAN) IS
  'Returns bounded warehouse inventory with optional company-wide supplier in-transit quantity, aggregated only for the selected page. Transit uses saved line conversions, ignores warehouse scope, and ends at arrival. Unrequested transit is NULL; requested absent transit is zero. Exports are capped at 5,000 items.';

-- Scalar JSON avoids the REST row ceiling while preserving the bounded export contract.
CREATE FUNCTION public.get_items_enhanced_export(
  p_company_id UUID,
  p_search TEXT DEFAULT NULL,
  p_category_id UUID DEFAULT NULL,
  p_warehouse_id UUID DEFAULT NULL,
  p_item_type TEXT DEFAULT NULL,
  p_status TEXT DEFAULT NULL,
  p_business_unit_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
WITH export_rows AS MATERIALIZED (
  SELECT
    inventory.id,
    inventory.item_code,
    inventory.supplier_code,
    inventory.item_name,
    inventory.item_name_cn,
    inventory.category_id,
    inventory.category_name,
    inventory.uom_id,
    inventory.uom_code,
    inventory.purchase_price,
    inventory.import_cost,
    inventory.import_currency,
    inventory.sales_price,
    inventory.item_type,
    inventory.custom_fields,
    inventory.is_active,
    inventory.image_url,
    inventory.on_hand,
    inventory.allocated,
    inventory.available,
    inventory.putaway_qty,
    inventory.reorder_point,
    inventory.max_stock_level,
    inventory.status,
    inventory.total_count,
    inventory.in_transit_company_qty
  FROM public.get_items_enhanced_page(
    p_company_id, p_search, p_category_id, p_warehouse_id, p_item_type,
    p_status, p_business_unit_id, 1, 5000, TRUE
  ) AS inventory
)
SELECT jsonb_build_object(
  'total_count', COALESCE(MAX(export_rows.total_count), 0),
  'rows', CASE WHEN MAX(export_rows.total_count) > 5000 THEN '[]'::JSONB
    ELSE COALESCE(jsonb_agg(jsonb_build_object(
      'id', export_rows.id,
      'item_code', export_rows.item_code,
      'supplier_code', export_rows.supplier_code,
      'item_name', export_rows.item_name,
      'item_name_cn', export_rows.item_name_cn,
      'category_id', export_rows.category_id,
      'category_name', export_rows.category_name,
      'uom_id', export_rows.uom_id,
      'uom_code', export_rows.uom_code,
      'purchase_price', export_rows.purchase_price,
      'import_cost', export_rows.import_cost,
      'import_currency', export_rows.import_currency,
      'sales_price', export_rows.sales_price,
      'item_type', export_rows.item_type,
      'custom_fields', export_rows.custom_fields,
      'is_active', export_rows.is_active,
      'image_url', export_rows.image_url,
      'on_hand', export_rows.on_hand,
      'allocated', export_rows.allocated,
      'available', export_rows.available,
      'putaway_qty', export_rows.putaway_qty,
      'reorder_point', export_rows.reorder_point,
      'max_stock_level', export_rows.max_stock_level,
      'status', export_rows.status,
      'total_count', export_rows.total_count,
      'in_transit_company_qty', export_rows.in_transit_company_qty
    ) ORDER BY export_rows.item_name ASC, export_rows.id ASC), '[]'::JSONB) END
)
FROM export_rows;
$$;

REVOKE ALL ON FUNCTION public.get_items_enhanced_export(UUID, TEXT, UUID, UUID, TEXT, TEXT, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_items_enhanced_export(UUID, TEXT, UUID, UUID, TEXT, TEXT, UUID) TO authenticated;
COMMENT ON FUNCTION public.get_items_enhanced_export(UUID, TEXT, UUID, UUID, TEXT, TEXT, UUID) IS
  'Returns one JSON object containing up to 5,000 explicitly projected inventory rows with company-wide transit quantities and the full filtered total_count. Over-limit results contain no rows so callers can reject the export.';

COMMIT;
