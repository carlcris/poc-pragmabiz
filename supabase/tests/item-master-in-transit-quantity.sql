-- Rollback-only fixtures; all inventory reads run as authenticated with RLS applied.
-- docker exec -i supabase_db_backend psql -X -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/tests/item-master-in-transit-quantity.sql
BEGIN;

CREATE TEMP TABLE transit_summary_context ON COMMIT DROP AS
SELECT actor.id AS actor_id, actor.company_id, business_unit.id AS business_unit_id,
  supplier.id AS supplier_id, unit.id AS uom_id, unit.name AS unit_name,
  'TRANSIT-SUMMARY-' || gen_random_uuid()::TEXT AS prefix,
  gen_random_uuid() AS other_business_unit_id,
  gen_random_uuid() AS other_company_id,
  gen_random_uuid() AS other_company_business_unit_id,
  gen_random_uuid() AS other_company_supplier_id,
  gen_random_uuid() AS other_company_uom_id,
  gen_random_uuid() AS other_company_item_id,
  gen_random_uuid() AS other_company_load_list_id
FROM public.users actor
JOIN public.user_business_unit_access access_row ON access_row.user_id = actor.id
JOIN public.business_units business_unit ON business_unit.id = access_row.business_unit_id
  AND business_unit.company_id = actor.company_id AND business_unit.is_active IS TRUE
JOIN public.suppliers supplier ON supplier.company_id = actor.company_id AND supplier.deleted_at IS NULL
JOIN public.units_of_measure unit ON unit.company_id = actor.company_id AND unit.deleted_at IS NULL
WHERE actor.is_active IS TRUE AND actor.deleted_at IS NULL
ORDER BY actor.id, business_unit.id, supplier.id, unit.id
LIMIT 1;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM transit_summary_context) THEN
    RAISE EXCEPTION 'Test needs an active user with business-unit access, supplier, and base unit';
  END IF;
END $$;

GRANT SELECT ON transit_summary_context TO authenticated;
SELECT set_config('request.jwt.claim.sub', actor_id::TEXT, TRUE),
  set_config('request.jwt.claims', jsonb_build_object('sub', actor_id,
    'role', 'authenticated', 'current_business_unit_id', business_unit_id)::TEXT, TRUE)
FROM transit_summary_context;

INSERT INTO public.business_units (id, company_id, code, name)
SELECT other_business_unit_id, company_id, 'TRANSIT-' || LEFT(other_business_unit_id::TEXT, 8),
  'Transit summary other destination'
FROM transit_summary_context;

CREATE TEMP TABLE transit_summary_items (ordinal INTEGER, item_id UUID) ON COMMIT DROP;
INSERT INTO transit_summary_items SELECT ordinal, gen_random_uuid() FROM generate_series(1, 4) ordinal;
GRANT SELECT ON transit_summary_items TO authenticated;

INSERT INTO public.items (id, company_id, item_code, item_name, uom_id, item_type)
SELECT fixture.item_id, context.company_id, context.prefix || '-' || fixture.ordinal,
  context.prefix || ' Item ' || fixture.ordinal, context.uom_id, 'product'
FROM transit_summary_context context CROSS JOIN transit_summary_items fixture;

CREATE TEMP TABLE transit_summary_shipments (ordinal INTEGER, load_list_id UUID) ON COMMIT DROP;
INSERT INTO transit_summary_shipments SELECT ordinal, gen_random_uuid() FROM generate_series(1, 5) ordinal;
GRANT SELECT ON transit_summary_shipments TO authenticated;

INSERT INTO public.load_lists (id, company_id, business_unit_id, destination_business_unit_id,
  supplier_id, created_by, status, estimated_arrival_date, deleted_at)
SELECT fixture.load_list_id, context.company_id,
  CASE WHEN fixture.ordinal = 2 THEN context.other_business_unit_id ELSE context.business_unit_id END,
  CASE WHEN fixture.ordinal = 2 THEN context.other_business_unit_id ELSE context.business_unit_id END,
  context.supplier_id, context.actor_id,
  CASE fixture.ordinal WHEN 3 THEN 'confirmed' WHEN 4 THEN 'arrived' ELSE 'in_transit' END,
  DATE '2026-11-27',
  CASE WHEN fixture.ordinal = 5 THEN now() ELSE NULL END
FROM transit_summary_context context CROSS JOIN transit_summary_shipments fixture;

-- Item 1 is split across two shipments and three lines, with mixed saved conversions.
-- The expected totals are item 1 = 400, item 2 = 100, item 3 = 500.
INSERT INTO public.load_list_items (load_list_id, item_id, uom_id, load_list_qty, unit_name, qty_per_unit)
SELECT shipment.load_list_id, item.item_id, context.uom_id, line.quantity, line.unit_name, line.conversion
FROM transit_summary_context context
CROSS JOIN (VALUES
  (1, 1, 100, 'Each', 1), (1, 1, 2, 'Carton', 50),
  (1, 2, 100, 'Each', 1), (2, 1, 4, 'Box', 50), (2, 3, 500, 'Each', 1),
  (3, 1, 900, 'Each', 1), (4, 1, 800, 'Each', 1), (5, 1, 700, 'Each', 1)
) line(shipment_ordinal, item_ordinal, quantity, unit_name, conversion)
JOIN transit_summary_shipments shipment ON shipment.ordinal = line.shipment_ordinal
JOIN transit_summary_items item ON item.ordinal = line.item_ordinal;

-- A complete second-company shipment proves isolation against real matching data.
INSERT INTO public.companies (id, code, name)
SELECT other_company_id, 'TS-' || LEFT(other_company_id::TEXT, 12), 'Transit summary other company'
FROM transit_summary_context;
INSERT INTO public.business_units (id, company_id, code, name)
SELECT other_company_business_unit_id, other_company_id, 'OTHER', 'Transit other company destination'
FROM transit_summary_context;
INSERT INTO public.units_of_measure (id, company_id, code, name)
SELECT other_company_uom_id, other_company_id, 'EA', 'Each' FROM transit_summary_context;
INSERT INTO public.suppliers (id, company_id, supplier_code, supplier_name, contact_person,
  email, phone, billing_address_line1, billing_city, billing_state, billing_country, billing_postal_code)
SELECT other_company_supplier_id, other_company_id, 'TRANSIT-OTHER', 'Transit other supplier',
  'Test', 'transit@example.test', '000', 'Test', 'Test', 'Test', 'PH', '0000'
FROM transit_summary_context;
INSERT INTO public.items (id, company_id, item_code, item_name, uom_id, item_type)
SELECT other_company_item_id, other_company_id, prefix || '-other-company',
  prefix || ' other company item', other_company_uom_id, 'product'
FROM transit_summary_context;
-- The generator allocates per company while ll_number is globally unique.
-- Reserve an unused test suffix for the second company within this rollback-only transaction.
INSERT INTO public.document_code_sequences (company_id, code_prefix, last_number)
SELECT context.other_company_id, 'LL', COALESCE(MAX(substring(load_list.ll_number FROM '[0-9]+$')::BIGINT), 0) + 1000
FROM transit_summary_context context
LEFT JOIN public.load_lists load_list ON load_list.ll_number ~ '^LL-[0-9]+$'
GROUP BY context.other_company_id;

INSERT INTO public.load_lists (id, company_id, business_unit_id, destination_business_unit_id,
  supplier_id, created_by, status)
SELECT other_company_load_list_id, other_company_id, other_company_business_unit_id,
  other_company_business_unit_id, other_company_supplier_id, actor_id, 'in_transit'
FROM transit_summary_context;
INSERT INTO public.load_list_items (load_list_id, item_id, uom_id, load_list_qty, unit_name, qty_per_unit)
SELECT other_company_load_list_id, other_company_item_id, other_company_uom_id, 999, 'Each', 1
FROM transit_summary_context;

-- Physical stock must not be multiplied by the three incoming shipment lines.
INSERT INTO public.item_warehouse (company_id, item_id, warehouse_id, current_stock, reserved_stock)
SELECT context.company_id, item.item_id, warehouse.id, 12, 2
FROM transit_summary_context context
JOIN transit_summary_items item ON item.ordinal = 1
JOIN LATERAL (SELECT id FROM public.warehouses
  WHERE company_id = context.company_id AND business_unit_id = context.business_unit_id
    AND deleted_at IS NULL ORDER BY id LIMIT 1) warehouse ON TRUE;

SET LOCAL ROLE authenticated;
DO $$
DECLARE context RECORD; result RECORD; first_item UUID;
BEGIN
  SELECT actor_id, company_id, business_unit_id, prefix, other_business_unit_id, other_company_id
    INTO STRICT context FROM transit_summary_context;
  SELECT item_id INTO STRICT first_item FROM transit_summary_items WHERE ordinal = 1;

  IF (SELECT COUNT(*) FROM public.get_items_enhanced_page(
    p_company_id => context.company_id, p_search => context.prefix, p_include_transit => TRUE)) <> 4 THEN
    RAISE EXCEPTION 'Expected four inventory items including zero-transit item';
  END IF;
  FOR result IN SELECT inventory.id, inventory.in_transit_company_qty, fixture.ordinal
    FROM public.get_items_enhanced_page(p_company_id => context.company_id,
      p_search => context.prefix, p_business_unit_id => context.business_unit_id,
      p_include_transit => TRUE) inventory
    JOIN transit_summary_items fixture ON fixture.item_id = inventory.id
  LOOP
    IF result.in_transit_company_qty IS DISTINCT FROM
      (CASE result.ordinal WHEN 1 THEN 400 WHEN 2 THEN 100 WHEN 3 THEN 500 ELSE 0 END)::NUMERIC THEN
      RAISE EXCEPTION 'Wrong saved-conversion transit total for item %: %', result.ordinal, result.in_transit_company_qty;
    END IF;
  END LOOP;
  IF EXISTS (SELECT 1 FROM public.get_items_enhanced_page(p_company_id => context.company_id,
    p_search => context.prefix) query_row WHERE query_row.in_transit_company_qty IS NOT NULL) THEN
    RAISE EXCEPTION 'Unrequested transit must be NULL';
  END IF;
  IF EXISTS (SELECT 1 FROM public.get_items_enhanced_page(p_company_id => context.company_id,
    p_search => context.prefix, p_include_transit => FALSE) query_row WHERE query_row.in_transit_company_qty IS NOT NULL) THEN
    RAISE EXCEPTION 'Explicit disabled transit must be NULL';
  END IF;
  SELECT inventory.on_hand, inventory.allocated, inventory.available INTO STRICT result
  FROM public.get_items_enhanced_page(p_company_id => context.company_id, p_search => context.prefix,
    p_business_unit_id => context.business_unit_id, p_include_transit => TRUE) inventory WHERE inventory.id = first_item;
  IF result.on_hand <> 12 OR result.allocated <> 2 OR result.available <> 10 THEN
    RAISE EXCEPTION 'Shipment lines multiplied warehouse stock or fixture warehouse unavailable: %', result;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.get_items_enhanced_page(p_company_id => context.company_id,
    p_search => context.prefix, p_business_unit_id => context.other_business_unit_id,
    p_warehouse_id => gen_random_uuid(), p_include_transit => TRUE) query_row
    WHERE query_row.id = first_item AND query_row.in_transit_company_qty = 400 AND query_row.on_hand = 0) THEN
    RAISE EXCEPTION 'Warehouse or BU filter altered company transit';
  END IF;
  SELECT inventory.id, inventory.total_count, inventory.in_transit_company_qty INTO STRICT result
  FROM public.get_items_enhanced_page(p_company_id => context.company_id, p_search => context.prefix,
    p_page => 2, p_limit => 1, p_include_transit => TRUE) inventory;
  IF result.id IS DISTINCT FROM (SELECT item_id FROM transit_summary_items WHERE ordinal = 2)
    OR result.total_count <> 4 OR result.in_transit_company_qty <> 100 THEN
    RAISE EXCEPTION 'Page boundary changed item count, ordering, or aggregate';
  END IF;
  IF EXISTS (SELECT 1 FROM public.get_items_enhanced_page(p_company_id => context.other_company_id,
      p_include_transit => TRUE) query_row WHERE query_row.in_transit_company_qty <> 0)
    OR EXISTS (SELECT 1 FROM public.get_items_enhanced_page(p_company_id => context.company_id,
      p_search => context.prefix || '-missing', p_include_transit => TRUE)) THEN
    RAISE EXCEPTION 'Company isolation or empty search failed';
  END IF;
  -- Parity with the existing company transit screen, including saved unit conversions.
  IF EXISTS (SELECT 1 FROM public.get_items_enhanced_page(p_company_id => context.company_id,
      p_search => context.prefix, p_include_transit => TRUE) inventory
    JOIN public.get_stock_in_transit_item_summary_page(context.company_id, CURRENT_DATE, context.prefix, 1, 25) transit
      ON transit.item_id = inventory.id
    WHERE inventory.in_transit_company_qty IS DISTINCT FROM transit.total_base_quantity) THEN
    RAISE EXCEPTION 'Inventory and dedicated transit page disagree';
  END IF;
END $$;
RESET ROLE;

-- All source eligibility checks remain aligned with the existing transit screen.
UPDATE public.business_units SET is_active = FALSE
WHERE id = (SELECT other_business_unit_id FROM transit_summary_context);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM transit_summary_context context
    CROSS JOIN LATERAL public.get_items_enhanced_page(p_company_id => context.company_id,
      p_search => context.prefix, p_include_transit => TRUE) inventory
    JOIN transit_summary_items fixture ON fixture.item_id = inventory.id
    WHERE fixture.ordinal = 1 AND inventory.in_transit_company_qty = 200) THEN
    RAISE EXCEPTION 'Inactive source business unit must be excluded';
  END IF;
END $$;
RESET ROLE;
UPDATE public.business_units SET is_active = TRUE
WHERE id = (SELECT other_business_unit_id FROM transit_summary_context);
UPDATE public.suppliers SET deleted_at = now()
WHERE id = (SELECT supplier_id FROM transit_summary_context);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM transit_summary_context context
    CROSS JOIN LATERAL public.get_items_enhanced_page(p_company_id => context.company_id,
      p_search => context.prefix, p_include_transit => TRUE) inventory
    WHERE inventory.in_transit_company_qty <> 0) THEN
    RAISE EXCEPTION 'Deleted supplier must be excluded';
  END IF;
END $$;
RESET ROLE;

-- A scalar JSON result preserves all export rows through PostgREST's table-row ceiling.
INSERT INTO public.items (id, company_id, item_code, item_name, uom_id, item_type)
SELECT gen_random_uuid(), context.company_id, context.prefix || '-export-' || ordinal,
  context.prefix || ' export ' || ordinal, context.uom_id, 'product'
FROM transit_summary_context context CROSS JOIN generate_series(1, 5001) ordinal;
SET LOCAL ROLE authenticated;
DO $$
DECLARE context RECORD; envelope JSONB;
BEGIN
  SELECT company_id, prefix INTO STRICT context FROM transit_summary_context;
  IF (SELECT COUNT(*) FROM public.get_items_enhanced_page(p_company_id => context.company_id,
    p_search => context.prefix || '-export-', p_limit => 5001, p_include_transit => TRUE)) <> 5000 THEN
    RAISE EXCEPTION 'Export SQL cap must be exactly 5000';
  END IF;
  envelope := public.get_items_enhanced_export(context.company_id, context.prefix || '-export-');
  IF (envelope ->> 'total_count')::INTEGER <> 5001 OR jsonb_array_length(envelope -> 'rows') <> 0 THEN
    RAISE EXCEPTION 'Over-limit scalar export must report full count and no rows';
  END IF;
  envelope := public.get_items_enhanced_export(context.company_id, context.prefix || '-missing');
  IF envelope <> '{"rows": [], "total_count": 0}'::JSONB THEN
    RAISE EXCEPTION 'Empty scalar export contract failed';
  END IF;
END $$;
RESET ROLE;
DELETE FROM public.items WHERE item_code = (SELECT prefix || '-export-5001' FROM transit_summary_context);
SET LOCAL ROLE authenticated;
DO $$
DECLARE context RECORD; envelope JSONB;
BEGIN
  SELECT company_id, prefix INTO STRICT context FROM transit_summary_context;
  envelope := public.get_items_enhanced_export(context.company_id, context.prefix || '-export-');
  IF (envelope ->> 'total_count')::INTEGER <> 5000 OR jsonb_array_length(envelope -> 'rows') <> 5000 THEN
    RAISE EXCEPTION 'Scalar export must retain all 5000 rows';
  END IF;
END $$;
RESET ROLE;
ROLLBACK;
