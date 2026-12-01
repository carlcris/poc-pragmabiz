-- Run against seeded local Supabase after 20261201110000. Every fixture write rolls back.
-- docker exec -i supabase_db_backend psql -X -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/tests/item-quantity-composition.sql
BEGIN;
CREATE TEMP TABLE quantity_composition_context ON COMMIT DROP AS
SELECT actor.id AS actor_id, actor.company_id, item.uom_id,
  gen_random_uuid() AS item_id, gen_random_uuid() AS zero_item_id,
  gen_random_uuid() AS business_unit_id, gen_random_uuid() AS other_business_unit_id,
  gen_random_uuid() AS forbidden_business_unit_id,
  gen_random_uuid() AS warehouse_id, gen_random_uuid() AS second_warehouse_id,
  gen_random_uuid() AS other_warehouse_id, gen_random_uuid() AS null_bu_warehouse_id,
  gen_random_uuid() AS forbidden_warehouse_id, gen_random_uuid() AS deleted_warehouse_id,
  gen_random_uuid() AS zone_location_id, gen_random_uuid() AS rack_location_id,
  gen_random_uuid() AS first_location_id, gen_random_uuid() AS second_location_id,
  'QTY-' || left(gen_random_uuid()::TEXT, 8) AS prefix
FROM public.users actor
JOIN public.items item ON item.company_id = actor.company_id AND item.deleted_at IS NULL
WHERE actor.is_active IS TRUE AND actor.deleted_at IS NULL
ORDER BY actor.id, item.id LIMIT 1;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM quantity_composition_context) THEN
    RAISE EXCEPTION 'Quantity composition test requires an active user and an item with a base unit';
  END IF;
END $$;

INSERT INTO public.business_units(id, company_id, code, name)
SELECT fixture.id, context.company_id, context.prefix || fixture.suffix, 'Quantity composition ' || fixture.suffix
FROM quantity_composition_context context
CROSS JOIN LATERAL (VALUES
  (context.business_unit_id, '-A'), (context.other_business_unit_id, '-B'),
  (context.forbidden_business_unit_id, '-C')
) fixture(id, suffix);
INSERT INTO public.user_business_unit_access(user_id, business_unit_id)
SELECT context.actor_id, fixture.id FROM quantity_composition_context context
CROSS JOIN LATERAL (VALUES (context.business_unit_id), (context.other_business_unit_id)) fixture(id);
INSERT INTO public.items(id, company_id, item_code, item_name, uom_id, item_type, is_stock_item, is_active)
SELECT fixture.id, context.company_id, context.prefix || fixture.suffix,
  'Quantity composition ' || fixture.suffix, context.uom_id, 'finished_good', TRUE, TRUE
FROM quantity_composition_context context
CROSS JOIN LATERAL (VALUES (context.item_id, '-STOCK'), (context.zero_item_id, '-ZERO')) fixture(id, suffix);
INSERT INTO public.warehouses(id, company_id, business_unit_id, warehouse_code, warehouse_name, deleted_at)
SELECT fixture.id, context.company_id, fixture.bu_id, context.prefix || fixture.suffix,
  'Quantity composition ' || fixture.suffix, fixture.deleted_at
FROM quantity_composition_context context
CROSS JOIN LATERAL (VALUES
  (context.warehouse_id, context.business_unit_id, '-A', NULL::TIMESTAMPTZ),
  (context.second_warehouse_id, context.business_unit_id, '-B', NULL::TIMESTAMPTZ),
  (context.other_warehouse_id, context.other_business_unit_id, '-C', NULL::TIMESTAMPTZ),
  (context.null_bu_warehouse_id, NULL::UUID, '-D', NULL::TIMESTAMPTZ),
  (context.forbidden_warehouse_id, context.forbidden_business_unit_id, '-E', NULL::TIMESTAMPTZ),
  (context.deleted_warehouse_id, context.business_unit_id, '-F', NOW())
) fixture(id, bu_id, suffix, deleted_at);
INSERT INTO public.warehouse_locations(id, company_id, warehouse_id, code, name,
  location_type, is_active, is_storable, is_pickable)
SELECT zone_location_id, company_id, warehouse_id, 'A-ZONE-CODE', 'Zone 1',
  'zone', TRUE, FALSE, FALSE FROM quantity_composition_context;
INSERT INTO public.warehouse_locations(id, company_id, warehouse_id, parent_id, code, name,
  location_type, is_active, is_storable, is_pickable)
SELECT rack_location_id, company_id, warehouse_id, zone_location_id, 'A-RACK-CODE', 'Rack A',
  'rack', TRUE, FALSE, FALSE FROM quantity_composition_context;
INSERT INTO public.warehouse_locations(id, company_id, warehouse_id, parent_id, code, name,
  location_type, is_active, is_storable, is_pickable)
SELECT fixture.id, context.company_id, context.warehouse_id, fixture.parent_id,
  fixture.code, fixture.name, 'bin', TRUE, TRUE, TRUE
FROM quantity_composition_context context
CROSS JOIN LATERAL (VALUES
  (context.first_location_id, context.rack_location_id, 'A-BIN-CODE', 'Bin 1'),
  (context.second_location_id, NULL::UUID, 'Z-LEAF-CODE', 'Leaf only')
) fixture(id, parent_id, code, name);
INSERT INTO public.item_warehouse(company_id, item_id, warehouse_id, current_stock,
  reserved_stock, putaway_qty, created_by, updated_by)
SELECT context.company_id, context.item_id, fixture.id, fixture.on_hand,
  fixture.reserved, fixture.putaway, context.actor_id, context.actor_id
FROM quantity_composition_context context
CROSS JOIN LATERAL (VALUES
  (context.warehouse_id, 125, 15, 10), (context.second_warehouse_id, 7, 0, 0),
  (context.other_warehouse_id, 9, 0, 0), (context.null_bu_warehouse_id, 11, 0, 0),
  (context.forbidden_warehouse_id, 13, 0, 0), (context.deleted_warehouse_id, 17, 0, 0)
) fixture(id, on_hand, reserved, putaway);

CREATE TEMP TABLE quantity_composition_batches ON COMMIT DROP AS
SELECT gen_random_uuid() AS id, series.number FROM generate_series(1,55) series(number);
INSERT INTO public.item_batches(id, company_id, item_id, warehouse_id, batch_code,
  received_at, expiration_date, qty_on_hand, qty_reserved)
SELECT fixture.id, context.company_id, context.item_id, context.warehouse_id,
  context.prefix || '-' || lpad(fixture.number::TEXT, 3, '0'),
  TIMESTAMPTZ '2026-11-01 16:30:00+00' + (fixture.number - 1) * INTERVAL '1 day',
  CASE WHEN fixture.number = 1 THEN DATE '2027-11-02' ELSE NULL END,
  2, CASE WHEN fixture.number = 1 THEN 1 ELSE 0 END
FROM quantity_composition_batches fixture CROSS JOIN quantity_composition_context context;
INSERT INTO public.item_batch_locations(company_id, item_id, warehouse_id, location_id,
  item_batch_id, qty_on_hand, qty_reserved)
SELECT context.company_id, context.item_id, context.warehouse_id,
  CASE WHEN fixture.number <= 30 THEN context.first_location_id ELSE context.second_location_id END,
  fixture.id, 2, CASE WHEN fixture.number = 1 THEN 1 ELSE 0 END
FROM quantity_composition_batches fixture CROSS JOIN quantity_composition_context context
WHERE fixture.number < 55;

GRANT SELECT ON quantity_composition_context, quantity_composition_batches TO authenticated;
SELECT set_config('request.jwt.claim.sub', actor_id::TEXT, TRUE),
  set_config('request.jwt.claim.role', 'authenticated', TRUE),
  set_config('request.jwt.claims', jsonb_build_object('sub', actor_id, 'role', 'authenticated',
    'current_business_unit_id', business_unit_id)::TEXT, TRUE)
FROM quantity_composition_context;
SET LOCAL ROLE authenticated;

DO $$
DECLARE
  context RECORD; first_page JSONB; second_page JSONB; last_page JSONB; result JSONB;
  all_rows JSONB; row_count INTEGER; composed_quantity NUMERIC;
BEGIN
  SELECT company_id, item_id, zero_item_id, business_unit_id, other_business_unit_id,
    forbidden_business_unit_id, warehouse_id, second_warehouse_id, other_warehouse_id,
    null_bu_warehouse_id, forbidden_warehouse_id, first_location_id, second_location_id, prefix
  INTO STRICT context FROM quantity_composition_context;

  first_page := public.get_item_quantity_composition(context.company_id, context.item_id,
    context.business_unit_id, context.warehouse_id, 'on_hand', 1, 20);
  second_page := public.get_item_quantity_composition(context.company_id, context.item_id,
    context.business_unit_id, context.warehouse_id, 'on_hand', 2, 20);
  last_page := public.get_item_quantity_composition(context.company_id, context.item_id,
    context.business_unit_id, context.warehouse_id, 'on_hand', 3, 20);
  IF jsonb_array_length(first_page->'data') <> 20 OR jsonb_array_length(second_page->'data') <> 20
    OR jsonb_array_length(last_page->'data') <> 17
    OR (first_page#>>'{pagination,total}')::INTEGER <> 57
    OR (first_page#>>'{pagination,totalPages}')::INTEGER <> 3
    OR (first_page#>>'{summary,totalQuantity}')::NUMERIC <> 125
    OR (last_page#>>'{summary,totalQuantity}')::NUMERIC <> 125 THEN
    RAISE EXCEPTION 'Bounded pages or full footer total are incorrect';
  END IF;
  all_rows := (first_page->'data') || (second_page->'data') || (last_page->'data');
  IF first_page#>>'{data,0,locationPath}' <> 'Zone 1 / Rack A / Bin 1'
    OR EXISTS (SELECT 1 FROM jsonb_array_elements(all_rows) row_data
      WHERE row_data->>'locationId' = context.first_location_id::TEXT
        AND row_data->>'locationPath' IS DISTINCT FROM 'Zone 1 / Rack A / Bin 1')
    OR EXISTS (SELECT 1 FROM jsonb_array_elements(all_rows) row_data
      WHERE row_data->>'locationId' = context.second_location_id::TEXT
        AND row_data->>'locationPath' IS DISTINCT FROM 'Leaf only') THEN
    RAISE EXCEPTION 'Location addresses must contain actual names once, without hierarchy codes';
  END IF;
  SELECT COUNT(DISTINCT row_data->>'id'), SUM((row_data->>'quantity')::NUMERIC)
    INTO row_count, composed_quantity FROM jsonb_array_elements(all_rows) row_data;
  IF row_count <> 57 OR composed_quantity <> 125 THEN
    RAISE EXCEPTION 'Pages overlap or composition does not sum to total';
  END IF;
  -- Bin 1 holds batches 1-30 (60), so it spans pages 1 and 2; both pages report its full subtotal.
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(all_rows) row_data
      WHERE (row_data->>'warehouseQuantity')::NUMERIC <> 125)
    OR EXISTS (SELECT 1 FROM jsonb_array_elements(all_rows) row_data
      WHERE row_data->>'locationId' = context.first_location_id::TEXT
        AND (row_data->>'locationQuantity')::NUMERIC <> 60)
    OR NOT EXISTS (SELECT 1 FROM jsonb_array_elements(second_page->'data') row_data
      WHERE row_data->>'locationId' = context.first_location_id::TEXT)
    OR EXISTS (SELECT 1 FROM jsonb_array_elements(all_rows) row_data
      WHERE row_data->>'locationId' = context.second_location_id::TEXT
        AND (row_data->>'locationQuantity')::NUMERIC <> 48)
    OR EXISTS (SELECT 1 FROM jsonb_array_elements(all_rows) row_data
      WHERE row_data->>'locationId' IS NULL
        AND (row_data->>'locationQuantity')::NUMERIC <> 17) THEN
    RAISE EXCEPTION 'Warehouse or location subtotals do not cover rows on other pages';
  END IF;
  IF (first_page#>>'{summary,onHandQuantity}')::NUMERIC <> 125
    OR (first_page#>>'{summary,reservedQuantity}')::NUMERIC <> 15
    OR (first_page#>>'{summary,pendingPutawayQuantity}')::NUMERIC <> 10
    OR (first_page#>>'{data,0,reservedQuantity}')::NUMERIC <> 1
    OR EXISTS (SELECT 1 FROM jsonb_array_elements(all_rows) row_data
      WHERE row_data->>'rowType' <> 'batch' AND row_data->'reservedQuantity' <> 'null'::JSONB) THEN
    RAISE EXCEPTION 'Reconciliation summary or per-batch reserved quantity is incorrect';
  END IF;
  IF first_page <> public.get_item_quantity_composition(context.company_id, context.item_id,
    context.business_unit_id, context.warehouse_id, 'on_hand', 1, 20) THEN
    RAISE EXCEPTION 'Page ordering is not deterministic';
  END IF;
  IF first_page#>>'{data,0,batchCode}' <> context.prefix || '-001'
    OR first_page#>>'{data,0,receivedAt}' <> '2026-11-01T16:30:00+00:00'
    OR first_page#>>'{data,0,expirationDate}' <> '2027-11-02'
    OR first_page#>>'{data,1,expirationDate}' IS NOT NULL THEN
    RAISE EXCEPTION 'Batch identity, receipt timestamp, or nullable expiration changed';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements(last_page->'data') row_data
    WHERE row_data->>'rowType' = 'batch' AND row_data->>'locationId' IS NULL
      AND row_data->>'batchCode' = context.prefix || '-055'
      AND (row_data->>'quantity')::NUMERIC = 2)
    OR NOT EXISTS (SELECT 1 FROM jsonb_array_elements(last_page->'data') row_data
      WHERE row_data->>'rowType' = 'unassigned' AND (row_data->>'quantity')::NUMERIC = 5
        AND row_data->>'batchId' IS NULL AND row_data->>'receivedAt' IS NULL)
    OR NOT EXISTS (SELECT 1 FROM jsonb_array_elements(last_page->'data') row_data
      WHERE row_data->>'rowType' = 'pending_putaway' AND (row_data->>'quantity')::NUMERIC = 10) THEN
    RAISE EXCEPTION 'Batch-only, warehouse-only, or pending-putaway composition is incorrect';
  END IF;

  result := public.get_item_quantity_composition(context.company_id, context.item_id,
    context.business_unit_id, context.warehouse_id, 'available', 1, 50);
  all_rows := (result->'data') || (public.get_item_quantity_composition(context.company_id,
    context.item_id, context.business_unit_id, context.warehouse_id, 'available', 2, 50)->'data');
  SELECT SUM((row_data->>'quantity')::NUMERIC) INTO composed_quantity
    FROM jsonb_array_elements(all_rows) row_data;
  IF jsonb_array_length(result->'data') <> 50
    OR (result#>>'{summary,totalQuantity}')::NUMERIC <> 100 OR composed_quantity <> 100
    OR (result#>>'{data,0,quantity}')::NUMERIC <> 1
    OR EXISTS (SELECT 1 FROM jsonb_array_elements(all_rows) row_data
      WHERE row_data->>'rowType' = 'pending_putaway')
    OR NOT EXISTS (SELECT 1 FROM jsonb_array_elements(all_rows) row_data
      WHERE row_data->>'rowType' = 'reservation_adjustment'
        AND (row_data->>'quantity')::NUMERIC = -14) THEN
    RAISE EXCEPTION 'Available composition does not exclude putaway and warehouse-only commitments';
  END IF;

  result := public.get_item_quantity_composition(context.company_id, context.item_id,
    context.business_unit_id, NULL, 'on_hand', 1, 20);
  IF (result#>>'{summary,totalQuantity}')::NUMERIC <> 132 THEN
    RAISE EXCEPTION 'All warehouses total did not retain the selected BU scope';
  END IF;
  result := public.get_item_quantity_composition(context.company_id, context.item_id,
    NULL, NULL, 'on_hand', 1, 20);
  IF (result#>>'{summary,totalQuantity}')::NUMERIC <> 152 THEN
    RAISE EXCEPTION 'Null BU scope did not preserve accessible and null-BU warehouses';
  END IF;
  result := public.get_item_quantity_composition(context.company_id, context.item_id,
    context.other_business_unit_id, context.other_warehouse_id, 'on_hand', 1, 20);
  IF (result#>>'{summary,totalQuantity}')::NUMERIC <> 9 THEN
    RAISE EXCEPTION 'Explicit second BU did not filter stock';
  END IF;

  result := public.get_item_quantity_composition(context.company_id, context.zero_item_id,
    context.business_unit_id, NULL, 'available', 1, 20);
  IF result->'data' <> '[]'::JSONB OR (result#>>'{summary,totalQuantity}')::NUMERIC <> 0
    OR (result#>>'{pagination,total}')::INTEGER <> 0 THEN
    RAISE EXCEPTION 'Zero stock did not return an empty zero-total composition';
  END IF;
  result := public.get_item_quantity_composition(context.company_id, context.item_id,
    context.business_unit_id, context.warehouse_id, 'on_hand', 99, 20);
  IF result->'data' <> '[]'::JSONB OR (result#>>'{summary,totalQuantity}')::NUMERIC <> 125 THEN
    RAISE EXCEPTION 'Out-of-range page lost its full total';
  END IF;

  BEGIN
    PERFORM public.get_item_quantity_composition(context.company_id, context.item_id,
      context.business_unit_id, context.other_warehouse_id, 'on_hand', 1, 20);
    RAISE EXCEPTION 'Warehouse outside selected BU was accepted';
  EXCEPTION WHEN SQLSTATE 'P0001' THEN
    IF SQLERRM <> 'INVENTORY_COMPOSITION_SCOPE_NOT_FOUND' THEN RAISE; END IF;
  END;
  BEGIN
    PERFORM public.get_item_quantity_composition(context.company_id, context.item_id,
      context.forbidden_business_unit_id, NULL, 'on_hand', 1, 20);
    RAISE EXCEPTION 'Inaccessible business unit was accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM public.get_item_quantity_composition(gen_random_uuid(), context.item_id,
      NULL, NULL, 'on_hand', 1, 20);
    RAISE EXCEPTION 'Foreign company was accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM public.get_item_quantity_composition(context.company_id, gen_random_uuid(),
      context.business_unit_id, NULL, 'on_hand', 1, 20);
    RAISE EXCEPTION 'Missing item was accepted';
  EXCEPTION WHEN SQLSTATE 'P0001' THEN
    IF SQLERRM <> 'INVENTORY_COMPOSITION_ITEM_NOT_FOUND' THEN RAISE; END IF;
  END;
  BEGIN
    PERFORM public.get_item_quantity_composition(context.company_id, context.item_id,
      context.business_unit_id, NULL, 'allocated', 1, 20);
    RAISE EXCEPTION 'Invalid metric was accepted';
  EXCEPTION WHEN invalid_parameter_value THEN NULL;
  END;
  BEGIN
    PERFORM public.get_item_quantity_composition(context.company_id, context.item_id,
      context.business_unit_id, NULL, 'on_hand', 1, 51);
    RAISE EXCEPTION 'Unbounded page size was accepted';
  EXCEPTION WHEN invalid_parameter_value THEN NULL;
  END;
END $$;

RESET ROLE;
-- Blank name segments are skipped; neither an unnamed parent nor a leaf falls back to its code.
UPDATE public.warehouse_locations location SET name = ' '
FROM quantity_composition_context context WHERE location.id = context.rack_location_id;
UPDATE public.warehouse_locations location SET name = NULL
FROM quantity_composition_context context WHERE location.id = context.second_location_id;
SET LOCAL ROLE authenticated;
DO $$
DECLARE context RECORD; result JSONB;
BEGIN
  SELECT company_id, item_id, business_unit_id, warehouse_id, first_location_id,
    second_location_id INTO STRICT context FROM quantity_composition_context;
  result := public.get_item_quantity_composition(context.company_id, context.item_id,
    context.business_unit_id, context.warehouse_id, 'on_hand', 1, 50);
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(result->'data') row_data
    WHERE row_data->>'locationId' = context.first_location_id::TEXT
      AND row_data->>'locationPath' IS DISTINCT FROM 'Zone 1 / Bin 1')
    OR EXISTS (SELECT 1 FROM jsonb_array_elements(result->'data') row_data
      WHERE row_data->>'locationId' = context.second_location_id::TEXT
        AND row_data->>'locationPath' IS NOT NULL) THEN
    RAISE EXCEPTION 'Blank location names were not skipped or an unnamed location exposed its code';
  END IF;
END $$;
RESET ROLE;
-- A fully allocated batch remains visible On Hand and shows at zero in Available with its reservation.
UPDATE public.item_batches batch SET qty_reserved = 2
FROM quantity_composition_batches fixture
WHERE batch.id = fixture.id AND fixture.number = 1;
UPDATE public.item_batch_locations stock SET qty_reserved = 2
FROM quantity_composition_batches fixture
WHERE stock.item_batch_id = fixture.id AND fixture.number = 1;
-- Warehouse commitments can leave negative availability; retain its sign and exact composition.
UPDATE public.item_warehouse stock SET reserved_stock = 130
FROM quantity_composition_context context
WHERE stock.item_id = context.item_id AND stock.warehouse_id = context.warehouse_id;
SET LOCAL ROLE authenticated;
DO $$
DECLARE context RECORD; result JSONB; last_page JSONB; composed_quantity NUMERIC;
BEGIN
  SELECT company_id, item_id, business_unit_id, warehouse_id, prefix INTO STRICT context
  FROM quantity_composition_context;
  result := public.get_item_quantity_composition(context.company_id, context.item_id,
    context.business_unit_id, context.warehouse_id, 'available', 1, 50);
  last_page := public.get_item_quantity_composition(context.company_id, context.item_id,
    context.business_unit_id, context.warehouse_id, 'available', 2, 50);
  SELECT SUM((row_data->>'quantity')::NUMERIC) INTO composed_quantity
  FROM jsonb_array_elements((result->'data') || (last_page->'data')) row_data;
  IF (result#>>'{summary,totalQuantity}')::NUMERIC <> -15 OR composed_quantity <> -15
    OR NOT EXISTS (SELECT 1 FROM jsonb_array_elements(result->'data') row_data
      WHERE row_data->>'batchCode' = context.prefix || '-001'
        AND (row_data->>'quantity')::NUMERIC = 0
        AND (row_data->>'reservedQuantity')::NUMERIC = 2)
    OR EXISTS (SELECT 1 FROM jsonb_array_elements(result->'data') row_data
      WHERE (row_data->>'warehouseQuantity')::NUMERIC <> -15)
    OR (result#>>'{summary,reservedQuantity}')::NUMERIC <> 130 THEN
    RAISE EXCEPTION 'Negative available total or fully reserved batch visibility is incorrect';
  END IF;
  result := public.get_item_quantity_composition(context.company_id, context.item_id,
    context.business_unit_id, context.warehouse_id, 'on_hand', 1, 50);
  IF result#>>'{data,0,batchCode}' <> context.prefix || '-001'
    OR (result#>>'{data,0,quantity}')::NUMERIC <> 2 THEN
    RAISE EXCEPTION 'Fully reserved batch was hidden from On Hand';
  END IF;
END $$;
RESET ROLE;
-- A negative physical remainder is a reconciliation defect, never an invented adjustment row.
UPDATE public.item_warehouse stock SET current_stock = 100
FROM quantity_composition_context context
WHERE stock.item_id = context.item_id AND stock.warehouse_id = context.warehouse_id;
SET LOCAL ROLE authenticated;
DO $$
DECLARE context RECORD;
BEGIN
  SELECT company_id, item_id, business_unit_id, warehouse_id INTO STRICT context
  FROM quantity_composition_context;
  BEGIN
    PERFORM public.get_item_quantity_composition(context.company_id, context.item_id,
      context.business_unit_id, context.warehouse_id, 'on_hand', 1, 20);
    RAISE EXCEPTION 'Inconsistent physical stock was silently accepted';
  EXCEPTION WHEN SQLSTATE 'P0001' THEN
    IF SQLERRM <> 'INVENTORY_COMPOSITION_MISMATCH' THEN RAISE; END IF;
  END;
END $$;
RESET ROLE;
ROLLBACK;
