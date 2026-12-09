-- Rollback-only fixtures. Selection guards and item reads run as authenticated
-- with ordinary RLS; owner access is limited to fixture setup and failure hooks.
-- docker exec -i supabase_db_backend psql -X -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/tests/active-transaction-item-selections.sql
BEGIN;

CREATE TEMP TABLE active_selection_context ON COMMIT DROP AS
SELECT actor.id AS actor_id, actor.company_id, business_unit.id AS business_unit_id,
  customer.id AS customer_id, unit.id AS uom_id, warehouse.id AS warehouse_id,
  'TAI-' || left(gen_random_uuid()::TEXT, 8) AS prefix
FROM public.users actor
JOIN public.user_business_unit_access access_row ON access_row.user_id = actor.id
JOIN public.business_units business_unit ON business_unit.id = access_row.business_unit_id
  AND business_unit.company_id = actor.company_id AND business_unit.is_active IS TRUE
JOIN public.customers customer ON customer.company_id = actor.company_id AND customer.deleted_at IS NULL
JOIN public.units_of_measure unit ON unit.company_id = actor.company_id AND unit.deleted_at IS NULL
JOIN public.warehouses warehouse ON warehouse.company_id = actor.company_id
  AND warehouse.business_unit_id = business_unit.id AND warehouse.deleted_at IS NULL
WHERE actor.is_active IS TRUE AND actor.deleted_at IS NULL
  AND public.user_has_permission(actor.id, 'sales_quotations', 'create', business_unit.id)
  AND public.user_has_permission(actor.id, 'items', 'view', business_unit.id)
  AND public.user_has_permission(actor.id, 'stock_transformations', 'create', business_unit.id)
ORDER BY actor.id, business_unit.id, customer.id, unit.id, warehouse.id
LIMIT 1;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM active_selection_context) THEN
    RAISE EXCEPTION 'Test requires an active item/quotation user, customer, unit and warehouse';
  END IF;
END $$;
CREATE TEMP TABLE active_selection_items (ordinal INTEGER PRIMARY KEY, item_id UUID) ON COMMIT DROP;
INSERT INTO active_selection_items SELECT ordinal, gen_random_uuid() FROM generate_series(1, 4) ordinal;
GRANT SELECT ON active_selection_context, active_selection_items TO authenticated;
SELECT set_config('request.jwt.claim.sub', actor_id::TEXT, TRUE),
  set_config('request.jwt.claim.role', 'authenticated', TRUE),
  set_config('request.jwt.claims', jsonb_build_object('sub', actor_id, 'role', 'authenticated',
    'current_business_unit_id', business_unit_id)::TEXT, TRUE)
FROM active_selection_context;
INSERT INTO public.items(id, company_id, item_code, item_name, uom_id, item_type, is_active,
  deleted_at, created_by, updated_by)
SELECT fixture.item_id, context.company_id, context.prefix || fixture.ordinal,
  context.prefix || CASE fixture.ordinal WHEN 1 THEN ' B active' WHEN 2 THEN ' A inactive'
    WHEN 3 THEN ' C active' ELSE ' D deleted' END,
  context.uom_id, 'product', fixture.ordinal <> 2,
  CASE WHEN fixture.ordinal = 4 THEN now() END, context.actor_id, context.actor_id
FROM active_selection_context context CROSS JOIN active_selection_items fixture;
INSERT INTO public.item_warehouse(company_id, item_id, warehouse_id, current_stock, reserved_stock)
SELECT context.company_id, fixture.item_id, context.warehouse_id, 12, 2
FROM active_selection_context context JOIN active_selection_items fixture ON fixture.ordinal = 2;

-- Scope failures must precede material checks in SECURITY DEFINER creation.
CREATE TEMP TABLE active_selection_templates(kind TEXT PRIMARY KEY, template_id UUID) ON COMMIT DROP;
CREATE TEMP TABLE active_selection_foreign ON COMMIT DROP AS
SELECT gen_random_uuid() AS company_id, gen_random_uuid() AS business_unit_id,
  gen_random_uuid() AS uom_id, gen_random_uuid() AS item_id, gen_random_uuid() AS other_business_unit_id;
INSERT INTO public.companies(id, code, name)
SELECT company_id, 'TAI-' || left(company_id::TEXT, 8), 'Active selection foreign scope'
FROM active_selection_foreign;
INSERT INTO public.business_units(id, company_id, code, name)
SELECT business_unit_id, company_id, 'FOREIGN', 'Foreign selection business unit' FROM active_selection_foreign
UNION ALL SELECT foreign_scope.other_business_unit_id, context.company_id,
  'TAI-' || left(foreign_scope.other_business_unit_id::TEXT, 8), 'Other selection business unit'
FROM active_selection_foreign foreign_scope CROSS JOIN active_selection_context context;
INSERT INTO public.units_of_measure(id, company_id, code, name)
SELECT uom_id, company_id, 'EA', 'Each' FROM active_selection_foreign;
INSERT INTO public.items(id, company_id, item_code, item_name, uom_id, item_type, is_active)
SELECT item_id, company_id, 'TAI-FOREIGN', 'Foreign inactive selection', uom_id, 'product', FALSE
FROM active_selection_foreign;
INSERT INTO active_selection_templates(kind, template_id)
SELECT kind, gen_random_uuid() FROM (VALUES ('foreign'), ('other_business_unit'), ('inactive'), ('allowed')) fixture(kind);
INSERT INTO public.transformation_templates(id, company_id, business_unit_id, template_code,
  template_name, is_active, created_by, updated_by)
SELECT fixture.template_id,
  CASE WHEN fixture.kind = 'foreign' THEN foreign_scope.company_id ELSE context.company_id END,
  CASE fixture.kind WHEN 'foreign' THEN foreign_scope.business_unit_id
    WHEN 'other_business_unit' THEN foreign_scope.other_business_unit_id ELSE context.business_unit_id END,
  context.prefix || '-' || fixture.kind, 'Active selection ' || fixture.kind,
  fixture.kind <> 'inactive', context.actor_id, context.actor_id
FROM active_selection_templates fixture CROSS JOIN active_selection_context context CROSS JOIN active_selection_foreign foreign_scope;
INSERT INTO public.transformation_template_inputs(template_id, item_id, quantity, uom_id, sequence, created_by, updated_by)
SELECT fixture.template_id,
  CASE WHEN fixture.kind = 'foreign' THEN foreign_scope.item_id ELSE item.item_id END,
  1, CASE WHEN fixture.kind = 'foreign' THEN foreign_scope.uom_id ELSE context.uom_id END, 1, context.actor_id, context.actor_id
FROM active_selection_templates fixture CROSS JOIN active_selection_context context CROSS JOIN active_selection_foreign foreign_scope
JOIN active_selection_items item ON item.ordinal = 2;
GRANT SELECT ON active_selection_templates TO authenticated;

CREATE FUNCTION pg_temp.fail_active_selection_line() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF current_setting('test.fail_active_selection_line', TRUE) = 'on' THEN
    RAISE EXCEPTION 'FORCED_ACTIVE_SELECTION_FAILURE';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER active_selection_forced_failure AFTER INSERT ON public.sales_quotation_items
FOR EACH ROW EXECUTE FUNCTION pg_temp.fail_active_selection_line();

SET LOCAL ROLE authenticated;
DO $$
DECLARE context RECORD; active_id UUID; inactive_id UUID; deleted_id UUID; ids UUID[];
BEGIN
  SELECT actor_id, company_id, business_unit_id, prefix INTO STRICT context FROM active_selection_context;
  SELECT item_id INTO active_id FROM active_selection_items WHERE ordinal = 1;
  SELECT item_id INTO inactive_id FROM active_selection_items WHERE ordinal = 2;
  SELECT item_id INTO deleted_id FROM active_selection_items WHERE ordinal = 4;
  PERFORM public.assert_active_transaction_items(context.company_id, ARRAY[active_id, active_id]);
  PERFORM public.assert_active_transaction_items(context.company_id, ARRAY[]::UUID[]);
  BEGIN
    PERFORM public.assert_active_transaction_items(context.company_id, ARRAY[active_id, inactive_id]);
    RAISE EXCEPTION 'Inactive selection unexpectedly accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'TRANSACTION_ITEM_INACTIVE' THEN RAISE; END IF;
  END;
  BEGIN
    PERFORM public.assert_active_transaction_items(gen_random_uuid(), ARRAY[active_id]);
    RAISE EXCEPTION 'Other-company selection unexpectedly accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'TRANSACTION_ITEM_UNAVAILABLE' THEN RAISE; END IF;
  END;
  FOREACH ids SLICE 1 IN ARRAY ARRAY[ARRAY[deleted_id], ARRAY[gen_random_uuid()], ARRAY[NULL::UUID]] LOOP
    BEGIN
      PERFORM public.assert_active_transaction_items(context.company_id, ids);
      RAISE EXCEPTION 'Unavailable selection unexpectedly accepted';
    EXCEPTION WHEN raise_exception THEN
      IF SQLERRM <> 'TRANSACTION_ITEM_UNAVAILABLE' THEN RAISE; END IF;
    END;
  END LOOP;
  BEGIN
    PERFORM public.assert_active_transaction_items(context.company_id, array_fill(active_id, ARRAY[10001]));
    RAISE EXCEPTION 'Oversized selection unexpectedly accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'TRANSACTION_ITEM_UNAVAILABLE' THEN RAISE; END IF;
  END;

  -- Glass/backing/hardware are submitted as frameComponents[].itemId. Moulding
  -- and mat layers also have explicit item keys inside every selected frame size.
  ids := public.transaction_payload_item_ids(jsonb_build_array(jsonb_build_object(
    'itemId', active_id, 'frameSizes', jsonb_build_array(jsonb_build_object(
      'frameConfiguration', jsonb_build_object('moldingItemId', active_id),
      'frameComponents', jsonb_build_array(jsonb_build_object('itemId', inactive_id, 'componentType', 'glazing'),
        jsonb_build_object('itemId', inactive_id, 'componentType', 'backing')),
      'matLayers', jsonb_build_array(jsonb_build_object('matBoardItemId', inactive_id))
    )))));
  IF cardinality(ids) <> 2 OR NOT ids @> ARRAY[active_id, inactive_id] THEN
    RAISE EXCEPTION 'Nested frame material extraction failed';
  END IF;
END $$;

DO $$
DECLARE context RECORD; active_id UUID; inactive_id UUID; quote_id UUID; payload JSONB; count_before BIGINT;
BEGIN
  SELECT actor_id, company_id, business_unit_id, customer_id, uom_id, prefix
  INTO STRICT context FROM active_selection_context;
  SELECT item_id INTO active_id FROM active_selection_items WHERE ordinal = 1;
  SELECT item_id INTO inactive_id FROM active_selection_items WHERE ordinal = 2;
  payload := jsonb_build_array(jsonb_build_object('itemId', active_id, 'description', context.prefix,
    'quantity', 2, 'uomId', context.uom_id, 'rate', 10, 'lineTotal', 20));
  quote_id := public.create_sales_quotation_transaction(context.customer_id, CURRENT_DATE,
    CURRENT_DATE + 7, NULL, NULL, context.prefix, context.business_unit_id, payload);
  IF NOT EXISTS (SELECT 1 FROM public.sales_quotation_items line WHERE line.quotation_id = quote_id
    AND line.item_id = active_id AND line.quantity = 2) THEN
    RAISE EXCEPTION 'Active transaction success path did not persist its line';
  END IF;
  SELECT COUNT(*) INTO count_before FROM public.sales_quotations quote WHERE quote.notes = context.prefix;
  BEGIN
    PERFORM public.create_sales_quotation_transaction(context.customer_id, CURRENT_DATE,
      CURRENT_DATE + 7, NULL, NULL, context.prefix, context.business_unit_id,
      jsonb_build_array(jsonb_build_object('itemId', active_id, 'quantity', 1, 'uomId', context.uom_id,
        'rate', 10, 'frameComponents', jsonb_build_array(jsonb_build_object('itemId', inactive_id)))));
    RAISE EXCEPTION 'Stale inactive component unexpectedly accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'TRANSACTION_ITEM_INACTIVE' THEN RAISE; END IF;
  END;
  IF (SELECT COUNT(*) FROM public.sales_quotations quote WHERE quote.notes = context.prefix) <> count_before THEN
    RAISE EXCEPTION 'Rejected selection left a transaction header';
  END IF;

  PERFORM set_config('test.fail_active_selection_line', 'on', TRUE);
  BEGIN
    PERFORM public.create_sales_quotation_transaction(context.customer_id, CURRENT_DATE,
      CURRENT_DATE + 7, NULL, NULL, context.prefix, context.business_unit_id, payload);
    RAISE EXCEPTION 'Forced post-header failure unexpectedly succeeded';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'FORCED_ACTIVE_SELECTION_FAILURE' THEN RAISE; END IF;
  END;
  PERFORM set_config('test.fail_active_selection_line', 'off', TRUE);
  IF (SELECT COUNT(*) FROM public.sales_quotations quote WHERE quote.notes = context.prefix) <> count_before
    OR (SELECT COUNT(*) FROM public.sales_quotation_items line WHERE line.quotation_id = quote_id) <> 1 THEN
    RAISE EXCEPTION 'Forced failure left partial transaction data';
  END IF;
END $$;

-- Deactivation keeps previously saved transaction rows readable. A full draft
-- line replacement still revalidates every submitted selection and rolls back.
RESET ROLE;
UPDATE public.items SET is_active = FALSE WHERE id = (
  SELECT item_id FROM active_selection_items WHERE ordinal = 1
);
SET LOCAL ROLE authenticated;
DO $$
DECLARE context RECORD; active_id UUID; quote_id UUID; line_id UUID;
BEGIN
  SELECT company_id, prefix, uom_id INTO STRICT context FROM active_selection_context;
  SELECT item_id INTO active_id FROM active_selection_items WHERE ordinal = 1;
  SELECT quote.id, line.id INTO quote_id, line_id
  FROM public.sales_quotations quote
  JOIN public.sales_quotation_items line ON line.quotation_id = quote.id
  WHERE quote.notes = context.prefix AND line.item_id = active_id;
  IF quote_id IS NULL OR line_id IS NULL THEN
    RAISE EXCEPTION 'Deactivation hid existing transaction history';
  END IF;
  BEGIN
    PERFORM public.update_sales_quotation_transaction(quote_id, CURRENT_DATE,
      CURRENT_DATE + 7, NULL, context.prefix,
      jsonb_build_array(jsonb_build_object('itemId', active_id, 'quantity', 2,
        'uomId', context.uom_id, 'rate', 10)));
    RAISE EXCEPTION 'Inactive draft replacement unexpectedly accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'TRANSACTION_ITEM_INACTIVE' THEN RAISE; END IF;
  END;
  IF NOT EXISTS (SELECT 1 FROM public.sales_quotation_items line WHERE line.id = line_id
    AND line.deleted_at IS NULL AND line.quantity = 2) THEN
    RAISE EXCEPTION 'Rejected inactive replacement changed saved history';
  END IF;
END $$;
RESET ROLE;
UPDATE public.items SET is_active = TRUE WHERE id = (
  SELECT item_id FROM active_selection_items WHERE ordinal = 1
);
SET LOCAL ROLE authenticated;

-- Active filtering must happen before pagination/counts, with inclusive defaults
-- for Item Master and stock/history inspection.
DO $$
DECLARE context RECORD; row_count INTEGER; filtered_total BIGINT; exported JSONB; inactive_id UUID;
BEGIN
  SELECT company_id, business_unit_id, prefix INTO STRICT context FROM active_selection_context;
  SELECT item_id INTO inactive_id FROM active_selection_items WHERE ordinal = 2;
  SELECT COUNT(*), MAX(item.total_count) INTO row_count, filtered_total
  FROM public.get_items_enhanced_page(context.company_id, context.prefix,
    p_business_unit_id => context.business_unit_id, p_page => 1, p_limit => 1, p_is_active => TRUE) item;
  IF row_count <> 1 OR filtered_total <> 2 THEN RAISE EXCEPTION 'Active filter/count/pagination failed'; END IF;
  IF EXISTS (SELECT 1 FROM public.get_items_enhanced_page(context.company_id, context.prefix,
    p_business_unit_id => context.business_unit_id, p_page => 1, p_limit => 1, p_is_active => TRUE) item
    WHERE item.is_active IS NOT TRUE) THEN RAISE EXCEPTION 'Inactive item occupied an active option page'; END IF;
  SELECT COUNT(*) INTO row_count FROM public.get_items_enhanced_page(context.company_id, context.prefix,
    p_business_unit_id => context.business_unit_id, p_limit => 10) item;
  IF row_count <> 3 THEN RAISE EXCEPTION 'Inclusive master read hid inactive items'; END IF;
  SELECT item.total_count INTO filtered_total FROM public.get_items_enhanced_stats(context.company_id,
    context.prefix, p_business_unit_id => context.business_unit_id, p_is_active => TRUE) item;
  IF filtered_total <> 2 THEN RAISE EXCEPTION 'Active statistics filter failed'; END IF;
  exported := public.get_items_enhanced_export(context.company_id, context.prefix,
    p_business_unit_id => context.business_unit_id, p_is_active => TRUE);
  IF (exported ->> 'total_count')::INTEGER <> 2 OR jsonb_array_length(exported -> 'rows') <> 2 THEN
    RAISE EXCEPTION 'Active export filter failed';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.get_items_enhanced_page(context.company_id, context.prefix,
    p_business_unit_id => context.business_unit_id, p_is_active => FALSE) item
    WHERE item.id = inactive_id AND item.on_hand = 12 AND item.allocated = 2) THEN
    RAISE EXCEPTION 'Inactive stock visibility or quantities changed';
  END IF;
END $$;

DO $$
DECLARE context RECORD; fixture RECORD; orders_before BIGINT;
BEGIN
  SELECT warehouse_id, prefix INTO STRICT context FROM active_selection_context;
  SELECT COUNT(*) INTO orders_before FROM public.transformation_orders;
  FOR fixture IN SELECT kind, template_id FROM active_selection_templates LOOP
    BEGIN
      PERFORM public.create_transformation_order_transaction(fixture.template_id,
        context.warehouse_id, 1, p_notes => context.prefix);
      RAISE EXCEPTION 'Invalid transformation selection unexpectedly accepted';
    EXCEPTION WHEN raise_exception THEN
      IF SQLERRM IS DISTINCT FROM (CASE WHEN fixture.kind = 'allowed'
        THEN 'TRANSACTION_ITEM_INACTIVE' ELSE 'Template not found' END) THEN RAISE; END IF;
    END;
  END LOOP;
  IF (SELECT COUNT(*) FROM public.transformation_orders) <> orders_before THEN
    RAISE EXCEPTION 'Rejected transformation scope left a workflow row';
  END IF;
END $$;

-- A representative authenticated, bounded assertion: one distinct item despite
-- 1,000 duplicate selections, and no caller-invariant work per duplicate.
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF)
SELECT public.assert_active_transaction_items(context.company_id,
  array_fill(item.item_id, ARRAY[1000]))
FROM active_selection_context context JOIN active_selection_items item ON item.ordinal = 1;
RESET ROLE;
ROLLBACK;
