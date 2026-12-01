BEGIN;

-- One item's quantity composition, using the same warehouse balances as Inventory Items.
-- Warehouse commitments and physical batch allocations are separate reservation layers.
-- Keep their difference explicit instead of assigning commitments to arbitrary batches.
CREATE FUNCTION public.get_item_quantity_composition(
  p_company_id UUID,
  p_item_id UUID,
  p_business_unit_id UUID DEFAULT NULL,
  p_warehouse_id UUID DEFAULT NULL,
  p_quantity_type TEXT DEFAULT 'on_hand',
  p_page INTEGER DEFAULT 1,
  p_limit INTEGER DEFAULT 20
) RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_unit_code TEXT;
  v_result JSONB;
  v_mismatch BOOLEAN;
BEGIN
  IF p_quantity_type IS NULL OR p_quantity_type NOT IN ('on_hand', 'available')
    OR p_page IS NULL OR p_page < 1 OR p_page > 1000000
    OR p_limit IS NULL OR p_limit < 1 OR p_limit > 50 THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Invalid item quantity composition query';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.users actor
    WHERE actor.id = (SELECT auth.uid()) AND actor.company_id = p_company_id
      AND actor.is_active IS TRUE AND actor.deleted_at IS NULL
  ) OR (p_business_unit_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.user_business_unit_access access_row
    JOIN public.business_units bu ON bu.id = access_row.business_unit_id
    WHERE access_row.user_id = (SELECT auth.uid())
      AND access_row.business_unit_id = p_business_unit_id AND bu.company_id = p_company_id
  )) THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Inventory quantity scope is not accessible';
  END IF;

  SELECT uom.code INTO v_unit_code
  FROM public.items item
  LEFT JOIN public.units_of_measure uom ON uom.id = item.uom_id
  WHERE item.id = p_item_id AND item.company_id = p_company_id AND item.deleted_at IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'INVENTORY_COMPOSITION_ITEM_NOT_FOUND';
  END IF;

  IF p_warehouse_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.warehouses warehouse
    WHERE warehouse.id = p_warehouse_id AND warehouse.company_id = p_company_id
      AND warehouse.deleted_at IS NULL
      AND (p_business_unit_id IS NULL OR warehouse.business_unit_id = p_business_unit_id)
      AND (warehouse.business_unit_id IS NULL OR warehouse.business_unit_id IN (
        SELECT access_row.business_unit_id FROM public.user_business_unit_access access_row
        WHERE access_row.user_id = (SELECT auth.uid())
      ))
  ) THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'INVENTORY_COMPOSITION_SCOPE_NOT_FOUND';
  END IF;

  WITH warehouse_scope AS MATERIALIZED (
    SELECT stock.warehouse_id, warehouse.warehouse_code, warehouse.warehouse_name,
      COALESCE(stock.current_stock, 0) AS on_hand,
      COALESCE(stock.reserved_stock, 0) AS reserved,
      COALESCE(stock.putaway_qty, 0) AS putaway,
      COALESCE(stock.available_stock, 0) AS available
    FROM public.item_warehouse stock
    JOIN public.warehouses warehouse ON warehouse.id = stock.warehouse_id
      AND warehouse.company_id = p_company_id AND warehouse.deleted_at IS NULL
    WHERE stock.company_id = p_company_id AND stock.item_id = p_item_id AND stock.deleted_at IS NULL
      AND (p_business_unit_id IS NULL OR warehouse.business_unit_id = p_business_unit_id)
      AND (p_warehouse_id IS NULL OR stock.warehouse_id = p_warehouse_id)
      AND (warehouse.business_unit_id IS NULL OR warehouse.business_unit_id IN (
        SELECT access_row.business_unit_id FROM public.user_business_unit_access access_row
        WHERE access_row.user_id = (SELECT auth.uid())
      ))
  ), batches AS MATERIALIZED (
    SELECT batch.id, batch.warehouse_id, batch.batch_code, batch.received_at,
      batch.expiration_date, batch.qty_on_hand, batch.qty_reserved, batch.qty_available
    FROM public.item_batches batch
    JOIN warehouse_scope scope ON scope.warehouse_id = batch.warehouse_id
    WHERE batch.company_id = p_company_id AND batch.item_id = p_item_id AND batch.deleted_at IS NULL
  ), location_stock AS MATERIALIZED (
    SELECT stock.id, stock.warehouse_id, stock.item_batch_id, stock.location_id,
      location.code, location.name, location.location_path,
      stock.qty_on_hand, stock.qty_reserved, stock.qty_available,
      batch.batch_code, batch.received_at, batch.expiration_date,
      batch.id IS NULL OR location.id IS NULL AS invalid_reference
    FROM public.item_batch_locations stock
    JOIN warehouse_scope scope ON scope.warehouse_id = stock.warehouse_id
    LEFT JOIN batches batch ON batch.id = stock.item_batch_id AND batch.warehouse_id = stock.warehouse_id
    LEFT JOIN public.warehouse_locations location ON location.id = stock.location_id
      AND location.company_id = p_company_id AND location.warehouse_id = stock.warehouse_id
      AND location.deleted_at IS NULL
    WHERE stock.company_id = p_company_id AND stock.item_id = p_item_id AND stock.deleted_at IS NULL
      AND (stock.qty_on_hand <> 0 OR stock.qty_reserved <> 0)
  ), location_totals AS MATERIALIZED (
    SELECT item_batch_id, SUM(qty_on_hand) AS on_hand,
      SUM(qty_reserved) AS reserved, SUM(qty_available) AS available
    FROM location_stock GROUP BY item_batch_id
  ), batch_totals AS MATERIALIZED (
    SELECT warehouse_id, SUM(qty_on_hand) AS on_hand, SUM(qty_reserved) AS reserved
    FROM batches GROUP BY warehouse_id
  ), composition AS MATERIALIZED (
    -- physical_quantity keeps fully reserved batch stock visible (at zero) in the Available view;
    -- reserved_quantity explains why a batch's available figure is lower than its on-hand figure.
    SELECT 'location:' || stock.id::TEXT AS id, 'batch'::TEXT AS row_type,
      stock.warehouse_id, stock.location_id, stock.code AS location_code,
      stock.name AS location_name, stock.location_path,
      stock.item_batch_id AS batch_id, stock.batch_code,
      CASE WHEN p_quantity_type = 'on_hand' THEN stock.qty_on_hand ELSE stock.qty_available END AS quantity,
      stock.qty_on_hand AS physical_quantity, stock.qty_reserved AS reserved_quantity,
      stock.received_at, stock.expiration_date
    FROM location_stock stock WHERE NOT stock.invalid_reference
    UNION ALL
    -- A batch may hold stock that has no location assignment. Preserve its real receipt/expiration.
    SELECT 'batch:' || batch.id::TEXT, 'batch', batch.warehouse_id,
      NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::TEXT, batch.id, batch.batch_code,
      CASE WHEN p_quantity_type = 'on_hand'
        THEN batch.qty_on_hand - COALESCE(locations.on_hand, 0)
        ELSE batch.qty_available - COALESCE(locations.available, 0) END,
      batch.qty_on_hand - COALESCE(locations.on_hand, 0),
      batch.qty_reserved - COALESCE(locations.reserved, 0),
      batch.received_at, batch.expiration_date
    FROM batches batch LEFT JOIN location_totals locations ON locations.item_batch_id = batch.id
    UNION ALL
    -- Warehouse-only balances have neither a batch identity nor dates to display.
    SELECT 'unassigned:' || scope.warehouse_id::TEXT, 'unassigned', scope.warehouse_id,
      NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::TEXT, NULL::UUID, NULL::TEXT,
      scope.on_hand - scope.putaway - COALESCE(totals.on_hand, 0),
      scope.on_hand - scope.putaway - COALESCE(totals.on_hand, 0), NULL::NUMERIC,
      NULL::TIMESTAMPTZ, NULL::DATE
    FROM warehouse_scope scope LEFT JOIN batch_totals totals ON totals.warehouse_id = scope.warehouse_id
    UNION ALL
    SELECT 'putaway:' || scope.warehouse_id::TEXT, 'pending_putaway', scope.warehouse_id,
      NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::TEXT, NULL::UUID, NULL::TEXT,
      scope.putaway, scope.putaway, NULL::NUMERIC, NULL::TIMESTAMPTZ, NULL::DATE
    FROM warehouse_scope scope WHERE p_quantity_type = 'on_hand'
    UNION ALL
    -- Unallocated commitments reduce warehouse availability but are not tied to a physical bin.
    SELECT 'reservations:' || scope.warehouse_id::TEXT, 'reservation_adjustment', scope.warehouse_id,
      NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::TEXT, NULL::UUID, NULL::TEXT,
      COALESCE(totals.reserved, 0) - scope.reserved, 0::NUMERIC, NULL::NUMERIC,
      NULL::TIMESTAMPTZ, NULL::DATE
    FROM warehouse_scope scope LEFT JOIN batch_totals totals ON totals.warehouse_id = scope.warehouse_id
    WHERE p_quantity_type = 'available'
  ), eligible AS MATERIALIZED (
    -- Subtotals are taken over every eligible row before paging, so a warehouse or location
    -- split across pages still reports its full quantity on each page that shows it.
    SELECT composition.id, composition.row_type, composition.warehouse_id,
      scope.warehouse_code, scope.warehouse_name, composition.location_id,
      composition.location_code, composition.location_name, composition.location_path,
      composition.batch_id, composition.batch_code, composition.quantity,
      composition.reserved_quantity, composition.received_at, composition.expiration_date,
      SUM(composition.quantity) OVER (PARTITION BY composition.warehouse_id) AS warehouse_quantity,
      SUM(composition.quantity) OVER (
        PARTITION BY composition.warehouse_id, composition.location_id
      ) AS location_quantity
    FROM composition JOIN warehouse_scope scope ON scope.warehouse_id = composition.warehouse_id
    WHERE composition.quantity <> 0
      OR (composition.row_type = 'batch' AND composition.physical_quantity <> 0)
  ), page AS MATERIALIZED (
    SELECT id, row_type, warehouse_id, warehouse_code, warehouse_name, location_id,
      location_code, location_name, location_path, batch_id, batch_code, quantity,
      reserved_quantity, received_at, expiration_date, warehouse_quantity, location_quantity
    FROM eligible
    ORDER BY warehouse_code, warehouse_id, location_path NULLS LAST, location_id NULLS LAST,
      received_at NULLS LAST, batch_code NULLS LAST, id
    LIMIT p_limit OFFSET (p_page - 1) * p_limit
  ), page_locations AS MATERIALIZED (
    SELECT DISTINCT page.location_id, page.warehouse_id
    FROM page WHERE page.location_id IS NOT NULL
  ), location_addresses AS MATERIALIZED (
    -- Resolve each visible location once, even when the page has several of its batches.
    -- The stored coded path still controls paging; display addresses contain actual names only.
    SELECT location.id,
      string_agg(NULLIF(btrim(ancestor.name), ''), ' / ' ORDER BY path.ordinality) AS name_path
    FROM page_locations selected
    JOIN public.warehouse_locations location ON location.id = selected.location_id
      AND location.company_id = p_company_id AND location.warehouse_id = selected.warehouse_id
      AND location.deleted_at IS NULL
    CROSS JOIN LATERAL unnest(location.path_ids) WITH ORDINALITY path(ancestor_id, ordinality)
    JOIN public.warehouse_locations ancestor ON ancestor.id = path.ancestor_id
      AND ancestor.company_id = p_company_id AND ancestor.warehouse_id = selected.warehouse_id
      AND ancestor.deleted_at IS NULL
    GROUP BY location.id
  )
  SELECT jsonb_build_object(
    'data', COALESCE((SELECT jsonb_agg(jsonb_build_object(
      'id', page.id, 'rowType', page.row_type, 'warehouseId', page.warehouse_id,
      'warehouseCode', page.warehouse_code, 'warehouseName', page.warehouse_name,
      'locationId', page.location_id, 'locationCode', page.location_code,
      'locationName', page.location_name, 'locationPath', address.name_path,
      'batchId', page.batch_id, 'batchCode', page.batch_code, 'quantity', page.quantity,
      'reservedQuantity', page.reserved_quantity,
      'warehouseQuantity', page.warehouse_quantity, 'locationQuantity', page.location_quantity,
      'receivedAt', page.received_at, 'expirationDate', page.expiration_date
    ) ORDER BY page.warehouse_code, page.warehouse_id, page.location_path NULLS LAST,
      page.location_id NULLS LAST, page.received_at NULLS LAST, page.batch_code NULLS LAST, page.id)
      FROM page LEFT JOIN location_addresses address ON address.id = page.location_id), '[]'::JSONB),
    'summary', jsonb_build_object(
      'totalQuantity', COALESCE((SELECT SUM(CASE WHEN p_quantity_type = 'on_hand'
        THEN scope.on_hand ELSE scope.available END) FROM warehouse_scope scope), 0),
      -- Available = On Hand - Reserved - Pending Putaway, the item_warehouse.available_stock rule.
      'onHandQuantity', COALESCE((SELECT SUM(scope.on_hand) FROM warehouse_scope scope), 0),
      'reservedQuantity', COALESCE((SELECT SUM(scope.reserved) FROM warehouse_scope scope), 0),
      'pendingPutawayQuantity', COALESCE((SELECT SUM(scope.putaway) FROM warehouse_scope scope), 0),
      'unitCode', COALESCE(v_unit_code, '')
    ),
    'pagination', jsonb_build_object('page', p_page, 'limit', p_limit,
      'total', (SELECT COUNT(*) FROM eligible),
      'totalPages', CEIL((SELECT COUNT(*) FROM eligible)::NUMERIC / p_limit))
  ),
  EXISTS (SELECT 1 FROM warehouse_scope scope
    LEFT JOIN batch_totals totals ON totals.warehouse_id = scope.warehouse_id
    WHERE scope.on_hand - scope.putaway < COALESCE(totals.on_hand, 0))
  OR EXISTS (SELECT 1 FROM batches batch
    LEFT JOIN location_totals locations ON locations.item_batch_id = batch.id
    WHERE batch.qty_on_hand < COALESCE(locations.on_hand, 0)
      OR batch.qty_reserved < COALESCE(locations.reserved, 0)
      OR batch.qty_available < COALESCE(locations.available, 0))
  OR EXISTS (SELECT 1 FROM location_stock WHERE invalid_reference)
  INTO v_result, v_mismatch;

  IF v_mismatch THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'INVENTORY_COMPOSITION_MISMATCH';
  END IF;
  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_item_quantity_composition(UUID, UUID, UUID, UUID, TEXT, INTEGER, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_item_quantity_composition(UUID, UUID, UUID, UUID, TEXT, INTEGER, INTEGER) TO authenticated;

COMMENT ON FUNCTION public.get_item_quantity_composition(UUID, UUID, UUID, UUID, TEXT, INTEGER, INTEGER) IS
  'Bounded Inventory Items quantity composition with full-scope warehouse and location subtotals, the On Hand/Reserved/Pending Putaway reconciliation, and per-batch reserved quantities; preserves warehouse-only stock, pending putaway, fully reserved batches, and unallocated reservation commitments explicitly.';

COMMIT;
