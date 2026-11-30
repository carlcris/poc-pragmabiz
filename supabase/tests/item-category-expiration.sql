-- Run on a seeded database after the category-expiration migration. All writes roll back.
-- docker exec -i supabase_db_backend psql -X -U postgres -d CATEGORY_TEST_DB -v ON_ERROR_STOP=1 < supabase/tests/item-category-expiration.sql
BEGIN;
CREATE TEMP TABLE category_expiration_context ON COMMIT DROP AS
SELECT actor.id AS actor_id, actor.company_id, task.business_unit_id, task.item_id, item.uom_id,
  task.source_id AS grn_id, task.warehouse_id, location.id AS location_id,
  gen_random_uuid() AS category_id, gen_random_uuid() AS target_category_id, gen_random_uuid() AS foreign_company_id,
  gen_random_uuid() AS foreign_category_id, gen_random_uuid() AS destination_warehouse_id,
  gen_random_uuid() AS destination_location_id,
  'CATEGORY-EXPIRATION-' || gen_random_uuid()::TEXT AS batch_prefix
FROM public.users actor
JOIN public.user_business_unit_access access_row ON access_row.user_id = actor.id
JOIN public.putaway_tasks task ON task.company_id = actor.company_id
  AND task.business_unit_id = access_row.business_unit_id AND task.source_type = 'grn'
  AND task.deleted_at IS NULL AND task.warehouse_id IS NOT NULL
JOIN public.grns receipt ON receipt.id = task.source_id AND receipt.deleted_at IS NULL
JOIN public.items item ON item.id = task.item_id AND item.is_active AND item.is_stock_item
  AND item.deleted_at IS NULL
JOIN public.warehouse_locations location ON location.warehouse_id = task.warehouse_id
  AND location.company_id = actor.company_id AND location.is_active AND location.is_storable
  AND location.is_pickable AND location.deleted_at IS NULL
WHERE actor.is_active AND actor.deleted_at IS NULL
  AND public.user_has_permission(actor.id, 'stock_adjustments', 'create', task.business_unit_id)
  AND public.user_has_permission(actor.id, 'stock_adjustments', 'edit', task.business_unit_id)
  AND public.user_has_permission(actor.id, 'stock_transactions', 'create', task.business_unit_id)
  AND public.user_has_permission(actor.id, 'transfer_between_locations', 'create', task.business_unit_id)
ORDER BY actor.id, task.id, location.id LIMIT 1;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM category_expiration_context) THEN
    RAISE EXCEPTION 'Test needs an authorized actor, a GRN putaway task, and a storable pickable location';
  END IF;
END $$;

INSERT INTO public.item_categories(id, company_id, code, name, expiration_duration, expiration_unit)
SELECT category_id, company_id, left(batch_prefix, 50), 'Category expiration test', 1, 'years'
FROM category_expiration_context;
INSERT INTO public.item_categories(id, company_id, code, name, expiration_duration, expiration_unit)
SELECT target_category_id, company_id, 'TARGET-' || left(batch_prefix, 43), 'Target item expiration test', 3, 'months'
FROM category_expiration_context;
INSERT INTO public.companies(id, code, name)
SELECT foreign_company_id, 'FOREIGN-' || left(foreign_company_id::TEXT, 8), 'Foreign expiration test'
FROM category_expiration_context;
INSERT INTO public.item_categories(id, company_id, code, name, expiration_duration, expiration_unit)
SELECT foreign_category_id, foreign_company_id, left(batch_prefix, 50), 'Foreign category expiration test', 99, 'years'
FROM category_expiration_context;
UPDATE public.items item SET category_id = context.category_id
FROM category_expiration_context context WHERE item.id = context.item_id;
UPDATE public.grns receipt SET receiving_date = DATE '2026-11-27'
FROM category_expiration_context context WHERE receipt.id = context.grn_id;
INSERT INTO public.warehouses(id, company_id, business_unit_id, warehouse_code, warehouse_name,
  is_active, created_by, updated_by)
SELECT destination_warehouse_id, company_id, business_unit_id,
  'CATEGORY-' || left(destination_warehouse_id::TEXT, 8), 'Expiration destination', TRUE, actor_id, actor_id
FROM category_expiration_context;
INSERT INTO public.warehouse_locations(id, company_id, warehouse_id, code, location_type,
  is_active, is_storable, is_pickable, created_by, updated_by)
SELECT destination_location_id, company_id, destination_warehouse_id, 'EXPIRATION', 'rack',
  TRUE, TRUE, TRUE, actor_id, actor_id FROM category_expiration_context;
GRANT SELECT ON category_expiration_context TO authenticated;
SELECT set_config('request.jwt.claim.sub', actor_id::TEXT, TRUE),
  set_config('request.jwt.claim.role', 'authenticated', TRUE),
  set_config('request.jwt.claims', jsonb_build_object('sub', actor_id, 'role', 'authenticated',
    'current_business_unit_id', business_unit_id)::TEXT, TRUE)
FROM category_expiration_context;

CREATE FUNCTION pg_temp.create_expiration_task(p_suffix TEXT) RETURNS UUID
LANGUAGE plpgsql AS $$
DECLARE context RECORD; task_id UUID;
BEGIN
  SELECT actor_id, company_id, business_unit_id, item_id, uom_id, grn_id, warehouse_id, batch_prefix
  INTO STRICT context FROM category_expiration_context;
  INSERT INTO public.putaway_tasks(company_id, business_unit_id, warehouse_id, item_id, uom_id,
    source_type, source_id, source_line_id, source_reference, source_batch_code,
    source_unit_name, source_qty_per_unit, quantity, pending_quantity, posted_quantity,
    unit_cost, status, created_by, updated_by)
  VALUES(context.company_id, context.business_unit_id, context.warehouse_id, context.item_id,
    context.uom_id, 'grn', context.grn_id, gen_random_uuid(), 'Category expiration test',
    context.batch_prefix || p_suffix, 'base', 1, 2, 2, 0, 1, 'pending', context.actor_id, context.actor_id)
  RETURNING id INTO task_id;
  RETURN task_id;
END $$;
CREATE FUNCTION pg_temp.fail_expiration_putaway() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF current_setting('test.fail_expiration_putaway', TRUE) = 'on' THEN
    RAISE EXCEPTION 'FORCED_EXPIRATION_PUTAWAY_FAILURE';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER category_expiration_putaway_failure AFTER INSERT ON public.item_batch_locations
FOR EACH ROW EXECUTE FUNCTION pg_temp.fail_expiration_putaway();

-- Every duration has a unit, and bounds remain enforced at the database boundary.
DO $$
DECLARE context RECORD; invalid_setting RECORD;
BEGIN
  SELECT category_id INTO STRICT context FROM category_expiration_context;
  FOR invalid_setting IN SELECT setting.duration, setting.unit FROM (VALUES
    (NULL::INTEGER, 'years'::TEXT), (1, NULL), (0, 'days'), (-1, 'days'),
    (36501, 'days'), (1201, 'months'), (101, 'years'), (1, 'weeks')
  ) setting(duration, unit)
  LOOP
    BEGIN
      UPDATE public.item_categories SET expiration_duration = invalid_setting.duration,
        expiration_unit = invalid_setting.unit WHERE id = context.category_id;
      RAISE EXCEPTION 'Invalid category duration unexpectedly accepted';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
  END LOOP;
  UPDATE public.item_categories SET expiration_duration = 36500, expiration_unit = 'days' WHERE id = context.category_id;
  UPDATE public.item_categories SET expiration_duration = 1200, expiration_unit = 'months' WHERE id = context.category_id;
  UPDATE public.item_categories SET expiration_duration = 100, expiration_unit = 'years' WHERE id = context.category_id;
  UPDATE public.item_categories SET expiration_duration = 1, expiration_unit = 'years' WHERE id = context.category_id;
END $$;

SET LOCAL ROLE authenticated;
DO $$
DECLARE
  context RECORD; task_id UUID; saved_id UUID; source_batch_id UUID; source_location_id UUID;
  null_source_location_id UUID; line JSONB; old_headers BIGINT;
  other_item_id UUID; other_uom_id UUID; null_source_batch_id UUID;
  before_snapshot JSONB; after_snapshot JSONB;
BEGIN
  SELECT actor_id, company_id, business_unit_id, item_id, uom_id, grn_id, warehouse_id, location_id,
    category_id, target_category_id, foreign_category_id, destination_warehouse_id, destination_location_id, batch_prefix
  INTO STRICT context FROM category_expiration_context;
  IF public.calculate_category_expiration_date('2026-11-27', 1, 'years') <> DATE '2027-11-27'
    OR public.calculate_category_expiration_date('2024-02-29', 1, 'years') <> DATE '2025-02-28'
    OR public.calculate_category_expiration_date('2025-01-31', 1, 'months') <> DATE '2025-02-28'
    OR public.calculate_category_expiration_date('2024-01-31', 1, 'months') <> DATE '2024-02-29'
    OR public.calculate_category_expiration_date('2024-02-28', 2, 'days') <> DATE '2024-03-01'
    OR public.calculate_category_expiration_date('2026-11-27', NULL, NULL) IS NOT NULL THEN
    RAISE EXCEPTION 'Calendar date addition failed';
  END IF;

  task_id := pg_temp.create_expiration_task('-received');
  PERFORM transaction_id FROM public.post_putaway_task(task_id, context.location_id, 1, NULL, context.actor_id);
  SELECT batch.id, location.id INTO STRICT source_batch_id, source_location_id
  FROM public.item_batches batch JOIN public.item_batch_locations location ON location.item_batch_id = batch.id
  WHERE batch.company_id = context.company_id AND batch.batch_code = context.batch_prefix || '-received';
  IF NOT EXISTS (SELECT 1 FROM public.item_batches WHERE id = source_batch_id
    AND received_at::DATE = DATE '2026-11-27' AND expiration_date = DATE '2027-11-27') THEN
    RAISE EXCEPTION 'GRN category expiration must start on its recorded receipt date, not putaway day';
  END IF;
  UPDATE public.item_categories SET expiration_duration = 2 WHERE id = context.category_id;
  PERFORM transaction_id FROM public.post_putaway_task(task_id, context.location_id, 1, NULL, context.actor_id);
  IF NOT EXISTS (SELECT 1 FROM public.item_batches WHERE id = source_batch_id
    AND expiration_date = DATE '2027-11-27' AND qty_on_hand = 2) THEN
    RAISE EXCEPTION 'Category edits or partial putaway reset an existing expiration';
  END IF;

  -- No setting and mismatched company categories produce no automatic date.
  UPDATE public.item_categories SET expiration_duration = NULL, expiration_unit = NULL WHERE id = context.category_id;
  task_id := pg_temp.create_expiration_task('-disabled');
  PERFORM transaction_id FROM public.post_putaway_task(task_id, context.location_id, 2, NULL, context.actor_id);
  SELECT location.id INTO STRICT null_source_location_id
  FROM public.item_batches batch JOIN public.item_batch_locations location ON location.item_batch_id = batch.id
  WHERE batch.company_id = context.company_id AND batch.batch_code = context.batch_prefix || '-disabled'
    AND batch.expiration_date IS NULL;
  UPDATE public.items SET category_id = context.foreign_category_id WHERE id = context.item_id;
  task_id := pg_temp.create_expiration_task('-foreign');
  PERFORM transaction_id FROM public.post_putaway_task(task_id, context.location_id, 2, NULL, context.actor_id);
  IF NOT EXISTS (SELECT 1 FROM public.item_batches WHERE batch_code = context.batch_prefix || '-foreign'
    AND expiration_date IS NULL) THEN RAISE EXCEPTION 'Foreign company category affected receipt'; END IF;
  UPDATE public.items SET category_id = context.category_id WHERE id = context.item_id;
  UPDATE public.item_categories SET expiration_duration = 1, expiration_unit = 'years' WHERE id = context.category_id;

  -- Transfers preserve both an earlier category date and an explicit NULL after configuration changes.
  PERFORM public.move_stock_transactionally(context.business_unit_id, context.item_id,
    context.warehouse_id, context.destination_warehouse_id, context.location_id, context.destination_location_id,
    1, 'include', ARRAY[source_location_id], CURRENT_DATE);
  PERFORM public.move_stock_transactionally(context.business_unit_id, context.item_id,
    context.warehouse_id, context.destination_warehouse_id, context.location_id, context.destination_location_id,
    1, 'include', ARRAY[null_source_location_id], CURRENT_DATE);
  IF NOT EXISTS (SELECT 1 FROM public.item_batches WHERE warehouse_id = context.destination_warehouse_id
    AND batch_code = context.batch_prefix || '-received' AND expiration_date = DATE '2027-11-27'
    AND received_at::DATE = DATE '2026-11-27') OR NOT EXISTS (
    SELECT 1 FROM public.item_batches WHERE warehouse_id = context.destination_warehouse_id
      AND batch_code = context.batch_prefix || '-disabled' AND expiration_date IS NULL
  ) THEN RAISE EXCEPTION 'Warehouse movement reset an original expiration'; END IF;

  -- Adjustment omission derives a default; explicit NULL and a date remain deliberate overrides.
  line := jsonb_build_object('itemId', context.item_id, 'uomId', context.uom_id,
    'batchReceivedDate', '2024-02-29', 'currentQty', 0, 'adjustedQty', 1,
    'enteredQty', 1, 'enteredUnitOptionId', NULL, 'unitCost', 1);
  SELECT adjustment_id INTO saved_id FROM public.create_stock_adjustment(context.company_id,
    context.business_unit_id, context.actor_id, 'physical_count', CURRENT_DATE, context.warehouse_id,
    context.location_id, 'Category expiration test', NULL, jsonb_build_array(
      line || jsonb_build_object('batchCode', context.batch_prefix || '-default'),
      line || jsonb_build_object('batchCode', context.batch_prefix || '-null', 'batchExpirationDate', NULL),
      line || jsonb_build_object('batchCode', context.batch_prefix || '-manual', 'batchExpirationDate', '2030-01-15')));
  IF NOT EXISTS (SELECT 1 FROM public.item_batches WHERE batch_code = context.batch_prefix || '-default'
    AND expiration_date = DATE '2025-02-28') OR NOT EXISTS (
    SELECT 1 FROM public.item_batches WHERE batch_code = context.batch_prefix || '-null' AND expiration_date IS NULL
  ) OR NOT EXISTS (SELECT 1 FROM public.item_batches WHERE batch_code = context.batch_prefix || '-manual'
    AND expiration_date = DATE '2030-01-15') THEN RAISE EXCEPTION 'Adjustment expiration override contract failed'; END IF;

  -- A new item sharing a shipment code uses its own category, not the source item's duration.
  SELECT item.id, item.uom_id INTO STRICT other_item_id, other_uom_id
  FROM public.items item WHERE item.company_id = context.company_id AND item.id <> context.item_id
    AND item.deleted_at IS NULL AND item.is_active ORDER BY item.id LIMIT 1;
  UPDATE public.items SET category_id = context.target_category_id WHERE id = other_item_id;
  SELECT item_batch_id INTO STRICT null_source_batch_id FROM public.item_batch_locations
  WHERE id = null_source_location_id;
  PERFORM adjustment_id FROM public.create_stock_adjustment(context.company_id,
    context.business_unit_id, context.actor_id, 'physical_count', CURRENT_DATE, context.warehouse_id,
    context.location_id, 'Target item category expiration', NULL, jsonb_build_array(
      line || jsonb_build_object('itemId', other_item_id, 'uomId', other_uom_id, 'itemBatchId', source_batch_id)));
  IF NOT EXISTS (SELECT 1 FROM public.item_batches WHERE item_id = other_item_id
    AND warehouse_id = context.warehouse_id AND batch_code = context.batch_prefix || '-received'
    AND received_at::DATE = DATE '2026-11-27' AND expiration_date = DATE '2027-02-27') THEN
    RAISE EXCEPTION 'Cross-item shipment reuse did not apply the target category';
  END IF;
  UPDATE public.item_categories SET expiration_duration = NULL, expiration_unit = NULL WHERE id = context.target_category_id;
  PERFORM adjustment_id FROM public.create_stock_adjustment(context.company_id,
    context.business_unit_id, context.actor_id, 'physical_count', CURRENT_DATE, context.warehouse_id,
    context.location_id, 'Unconfigured target item expiration', NULL, jsonb_build_array(
      line || jsonb_build_object('itemId', other_item_id, 'uomId', other_uom_id, 'itemBatchId', null_source_batch_id)));
  IF NOT EXISTS (SELECT 1 FROM public.item_batches WHERE item_id = other_item_id
    AND warehouse_id = context.warehouse_id AND batch_code = context.batch_prefix || '-disabled'
    AND expiration_date IS NULL) THEN RAISE EXCEPTION 'Unconfigured target item gained an expiration'; END IF;
  UPDATE public.item_categories SET expiration_duration = 2, expiration_unit = 'years' WHERE id = context.target_category_id;
  PERFORM adjustment_id FROM public.create_stock_adjustment(context.company_id,
    context.business_unit_id, context.actor_id, 'physical_count', CURRENT_DATE, context.warehouse_id,
    context.location_id, 'Existing target expiration preservation', NULL, jsonb_build_array(
      line || jsonb_build_object('itemId', other_item_id, 'uomId', other_uom_id, 'itemBatchId', source_batch_id),
      line || jsonb_build_object('itemId', other_item_id, 'uomId', other_uom_id, 'itemBatchId', null_source_batch_id)));
  IF NOT EXISTS (SELECT 1 FROM public.item_batches WHERE item_id = other_item_id
    AND warehouse_id = context.warehouse_id AND batch_code = context.batch_prefix || '-received'
    AND expiration_date = DATE '2027-02-27') OR NOT EXISTS (
    SELECT 1 FROM public.item_batches WHERE item_id = other_item_id AND warehouse_id = context.warehouse_id
      AND batch_code = context.batch_prefix || '-disabled' AND expiration_date IS NULL
  ) THEN RAISE EXCEPTION 'Existing target-item batches changed when the category setting changed'; END IF;

  SELECT count(*) INTO old_headers FROM public.stock_adjustments;
  BEGIN
    PERFORM adjustment_id FROM public.create_stock_adjustment(context.company_id,
      context.business_unit_id, context.actor_id, 'physical_count', CURRENT_DATE, context.warehouse_id,
      context.location_id, 'Category rollback', NULL, jsonb_build_array(
        line || jsonb_build_object('batchCode', context.batch_prefix || '-adjustment-rollback'),
        line || jsonb_build_object('batchCode', context.batch_prefix || '-invalid', 'batchExpirationDate', '2025-02-29')));
    RAISE EXCEPTION 'Invalid adjustment unexpectedly succeeded';
  EXCEPTION WHEN SQLSTATE 'SA005' THEN NULL;
  END;
  IF EXISTS (SELECT 1 FROM public.item_batches WHERE batch_code = context.batch_prefix || '-adjustment-rollback')
    OR (SELECT count(*) FROM public.stock_adjustments) <> old_headers THEN
    RAISE EXCEPTION 'Failed adjustment retained an automatically dated batch or header';
  END IF;

  -- Force failure after warehouse stock and batch INSERTs and prove all previous writes roll back.
  task_id := pg_temp.create_expiration_task('-putaway-rollback');
  SELECT jsonb_build_object('warehouseStock', stock.current_stock,
    'taskPending', task.pending_quantity, 'taskPosted', task.posted_quantity, 'taskStatus', task.status,
    'transactions', (SELECT count(*) FROM public.stock_transactions WHERE company_id = context.company_id))
  INTO before_snapshot FROM public.item_warehouse stock CROSS JOIN public.putaway_tasks task
  WHERE stock.company_id = context.company_id AND stock.item_id = context.item_id
    AND stock.warehouse_id = context.warehouse_id AND task.id = task_id;
  PERFORM set_config('test.fail_expiration_putaway', 'on', TRUE);
  BEGIN
    PERFORM transaction_id FROM public.post_putaway_task(task_id, context.location_id, 1, NULL, context.actor_id);
    RAISE EXCEPTION 'Injected putaway failure did not occur';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'FORCED_EXPIRATION_PUTAWAY_FAILURE' THEN RAISE; END IF;
  END;
  PERFORM set_config('test.fail_expiration_putaway', 'off', TRUE);
  SELECT jsonb_build_object('warehouseStock', stock.current_stock,
    'taskPending', task.pending_quantity, 'taskPosted', task.posted_quantity, 'taskStatus', task.status,
    'transactions', (SELECT count(*) FROM public.stock_transactions WHERE company_id = context.company_id))
  INTO after_snapshot FROM public.item_warehouse stock CROSS JOIN public.putaway_tasks task
  WHERE stock.company_id = context.company_id AND stock.item_id = context.item_id
    AND stock.warehouse_id = context.warehouse_id AND task.id = task_id;
  IF before_snapshot IS DISTINCT FROM after_snapshot OR EXISTS (
    SELECT 1 FROM public.item_batches WHERE batch_code = context.batch_prefix || '-putaway-rollback'
  ) THEN RAISE EXCEPTION 'Failed putaway left partial stock, batch, transaction, or task changes'; END IF;
  -- Date overflow fails after the earlier warehouse upsert without leaving stock changes.
  task_id := pg_temp.create_expiration_task('-overflow');
  UPDATE public.grns SET receiving_date = DATE '9999-12-31' WHERE id = context.grn_id;
  SELECT jsonb_build_object('warehouseStock', stock.current_stock,
    'taskPending', task.pending_quantity, 'taskPosted', task.posted_quantity, 'taskStatus', task.status,
    'transactions', (SELECT count(*) FROM public.stock_transactions WHERE company_id = context.company_id))
  INTO before_snapshot FROM public.item_warehouse stock CROSS JOIN public.putaway_tasks task
  WHERE stock.company_id = context.company_id AND stock.item_id = context.item_id
    AND stock.warehouse_id = context.warehouse_id AND task.id = task_id;
  BEGIN
    PERFORM transaction_id FROM public.post_putaway_task(task_id, context.location_id, 1, NULL, context.actor_id);
    RAISE EXCEPTION 'Unsupported ISO expiration unexpectedly succeeded';
  EXCEPTION WHEN SQLSTATE 'SA005' THEN NULL;
  END;
  SELECT jsonb_build_object('warehouseStock', stock.current_stock,
    'taskPending', task.pending_quantity, 'taskPosted', task.posted_quantity, 'taskStatus', task.status,
    'transactions', (SELECT count(*) FROM public.stock_transactions WHERE company_id = context.company_id))
  INTO after_snapshot FROM public.item_warehouse stock CROSS JOIN public.putaway_tasks task
  WHERE stock.company_id = context.company_id AND stock.item_id = context.item_id
    AND stock.warehouse_id = context.warehouse_id AND task.id = task_id;
  IF before_snapshot IS DISTINCT FROM after_snapshot OR EXISTS (
    SELECT 1 FROM public.item_batches WHERE batch_code = context.batch_prefix || '-overflow'
  ) THEN RAISE EXCEPTION 'Expiration overflow left partial warehouse, batch, or task changes'; END IF;
  UPDATE public.grns SET receiving_date = DATE '2026-11-27' WHERE id = context.grn_id;

  task_id := pg_temp.create_expiration_task('-missing-source');
  UPDATE public.putaway_tasks SET source_id = gen_random_uuid() WHERE id = task_id;
  BEGIN
    PERFORM transaction_id FROM public.post_putaway_task(task_id, context.location_id, 1, NULL, context.actor_id);
    RAISE EXCEPTION 'Missing source receipt unexpectedly succeeded';
  EXCEPTION WHEN SQLSTATE 'PA001' THEN NULL;
  END;
  IF EXISTS (SELECT 1 FROM public.item_batches WHERE batch_code = context.batch_prefix || '-missing-source') THEN
    RAISE EXCEPTION 'Missing source receipt left a batch';
  END IF;
  RAISE NOTICE 'Passed category bounds, calendar/leap dates, receipt date, partial preservation, disabled/foreign category, transfer date/null, manual overrides, cross-item category derivation/existing preservation, overflow/missing-source errors, and transaction rollback';
END $$;
RESET ROLE;
-- Timestamp-derived cross-item shipment and transformation dates follow the receiving BU timezone.
DELETE FROM public.settings setting USING category_expiration_context context
WHERE setting.company_id = context.company_id AND setting.business_unit_id = context.business_unit_id
  AND setting.group_key = 'business_unit' AND setting.setting_key = 'timezone';
UPDATE public.item_categories category SET expiration_duration = 3, expiration_unit = 'months'
FROM category_expiration_context context WHERE category.id = context.target_category_id;
CREATE TEMP TABLE category_timezone_cases ON COMMIT DROP AS
SELECT test.suffix, test.received_at, test.expected_expiration, gen_random_uuid() AS source_batch_id,
  context.batch_prefix || test.suffix AS batch_code
FROM category_expiration_context context CROSS JOIN (VALUES
  ('-tz-manila', TIMESTAMPTZ '2026-11-27 16:30:00+00', DATE '2027-02-28'),
  ('-tz-newyork', TIMESTAMPTZ '2026-11-28 02:30:00+00', DATE '2027-02-27')
) test(suffix, received_at, expected_expiration);
INSERT INTO public.item_batches(id, company_id, item_id, warehouse_id, batch_code, received_at,
  expiration_date, qty_on_hand, qty_reserved, created_by, updated_by)
SELECT test.source_batch_id, context.company_id, context.item_id, context.warehouse_id,
  test.batch_code, test.received_at, DATE '2035-01-01', 0, 0, context.actor_id, context.actor_id
FROM category_expiration_context context CROSS JOIN category_timezone_cases test;
GRANT SELECT ON category_timezone_cases TO authenticated;
SET LOCAL ROLE authenticated;
DO $$
DECLARE context RECORD; test RECORD; target_item UUID; target_uom UUID;
BEGIN
  SELECT actor_id, company_id, business_unit_id, warehouse_id, location_id, target_category_id
  INTO STRICT context FROM category_expiration_context;
  SELECT item.id, item.uom_id INTO STRICT target_item, target_uom FROM public.items item
  WHERE item.category_id = context.target_category_id ORDER BY item.id LIMIT 1;
  SELECT source_batch_id, batch_code, expected_expiration INTO STRICT test FROM category_timezone_cases WHERE suffix = '-tz-manila';
  PERFORM adjustment_id FROM public.create_stock_adjustment(context.company_id, context.business_unit_id, context.actor_id,
    'physical_count', CURRENT_DATE, context.warehouse_id, context.location_id, 'Manila shipment timezone test', NULL,
    jsonb_build_array(jsonb_build_object('itemId', target_item, 'uomId', target_uom, 'itemBatchId', test.source_batch_id,
      'currentQty', 0, 'adjustedQty', 1, 'enteredQty', 1, 'enteredUnitOptionId', NULL, 'unitCost', 1)));
  IF NOT EXISTS (SELECT 1 FROM public.item_batches WHERE item_id = target_item AND warehouse_id = context.warehouse_id
    AND batch_code = test.batch_code AND expiration_date = test.expected_expiration) THEN
    RAISE EXCEPTION 'Cross-item category duration ignored default receiving business date';
  END IF;
END $$;
RESET ROLE;
INSERT INTO public.settings(company_id, business_unit_id, group_key, setting_key, value)
SELECT company_id, business_unit_id, 'business_unit', 'timezone', to_jsonb('America/New_York'::TEXT)
FROM category_expiration_context
ON CONFLICT (company_id, business_unit_id, group_key, setting_key) WHERE business_unit_id IS NOT NULL
DO UPDATE SET value = EXCLUDED.value;
SET LOCAL ROLE authenticated;
DO $$
DECLARE context RECORD; test RECORD; target_item UUID; target_uom UUID; task_id UUID;
BEGIN
  SELECT actor_id, company_id, business_unit_id, warehouse_id, location_id, target_category_id, item_id, uom_id, batch_prefix
  INTO STRICT context FROM category_expiration_context;
  SELECT item.id, item.uom_id INTO STRICT target_item, target_uom FROM public.items item
  WHERE item.category_id = context.target_category_id ORDER BY item.id LIMIT 1;
  SELECT source_batch_id, batch_code, expected_expiration INTO STRICT test FROM category_timezone_cases WHERE suffix = '-tz-newyork';
  PERFORM adjustment_id FROM public.create_stock_adjustment(context.company_id, context.business_unit_id, context.actor_id,
    'physical_count', CURRENT_DATE, context.warehouse_id, context.location_id, 'New York shipment timezone test', NULL,
    jsonb_build_array(jsonb_build_object('itemId', target_item, 'uomId', target_uom, 'itemBatchId', test.source_batch_id,
      'currentQty', 0, 'adjustedQty', 1, 'enteredQty', 1, 'enteredUnitOptionId', NULL, 'unitCost', 1)));
  IF NOT EXISTS (SELECT 1 FROM public.item_batches WHERE item_id = target_item AND warehouse_id = context.warehouse_id
    AND batch_code = test.batch_code AND expiration_date = test.expected_expiration) THEN
    RAISE EXCEPTION 'Cross-item category duration ignored configured receiving timezone';
  END IF;
  -- Calendar DATE input must not be interpreted as a midnight UTC timestamp in a negative-offset zone.
  PERFORM adjustment_id FROM public.create_stock_adjustment(context.company_id, context.business_unit_id, context.actor_id,
    'physical_count', CURRENT_DATE, context.warehouse_id, context.location_id, 'Date-only timezone preservation', NULL,
    jsonb_build_array(jsonb_build_object('itemId', context.item_id, 'uomId', context.uom_id,
      'batchCode', context.batch_prefix || '-tz-date-only', 'batchReceivedDate', '2026-11-27',
      'currentQty', 0, 'adjustedQty', 1, 'enteredQty', 1, 'enteredUnitOptionId', NULL, 'unitCost', 1)));
  IF NOT EXISTS (SELECT 1 FROM public.item_batches WHERE batch_code = context.batch_prefix || '-tz-date-only'
    AND expiration_date = DATE '2027-11-27') THEN RAISE EXCEPTION 'Manual DATE input shifted with business timezone'; END IF;
  task_id := pg_temp.create_expiration_task('-tz-grn-date-only');
  PERFORM transaction_id FROM public.post_putaway_task(task_id, context.location_id, 1, NULL, context.actor_id);
  IF NOT EXISTS (SELECT 1 FROM public.item_batches WHERE batch_code = context.batch_prefix || '-tz-grn-date-only'
    AND expiration_date = DATE '2027-11-27') THEN RAISE EXCEPTION 'GRN receiving DATE shifted with business timezone'; END IF;
END $$;
RESET ROLE;
-- Pick a configured timezone whose current business day differs from the database UTC day.
UPDATE public.settings setting SET value = to_jsonb(CASE
  WHEN (CURRENT_TIMESTAMP AT TIME ZONE 'Pacific/Kiritimati')::DATE <> CURRENT_TIMESTAMP::DATE
    THEN 'Pacific/Kiritimati' ELSE 'Pacific/Pago_Pago' END::TEXT)
FROM category_expiration_context context WHERE setting.company_id = context.company_id
  AND setting.business_unit_id = context.business_unit_id AND setting.group_key = 'business_unit' AND setting.setting_key = 'timezone';
SET LOCAL ROLE authenticated;
DO $$
DECLARE context RECORD; task_id UUID; business_timezone TEXT; expected_expiration DATE;
BEGIN
  SELECT actor_id, company_id, business_unit_id, warehouse_id, location_id, item_id, batch_prefix
  INTO STRICT context FROM category_expiration_context;
  SELECT setting.value #>> '{}' INTO STRICT business_timezone FROM public.settings setting
  WHERE setting.company_id = context.company_id AND setting.business_unit_id = context.business_unit_id
    AND setting.group_key = 'business_unit' AND setting.setting_key = 'timezone';
  expected_expiration := public.calculate_category_expiration_date((CURRENT_TIMESTAMP AT TIME ZONE business_timezone)::DATE, 1, 'years');
  task_id := pg_temp.create_expiration_task('-tz-transformation');
  -- The resolved warehouse supplies the business timezone for transformation stock.
  UPDATE public.putaway_tasks SET source_type = 'transformation_order', source_id = gen_random_uuid()
  WHERE id = task_id;
  UPDATE public.item_warehouse SET putaway_qty = COALESCE(putaway_qty, 0) + 2
  WHERE company_id = context.company_id AND item_id = context.item_id AND warehouse_id = context.warehouse_id;
  PERFORM transaction_id FROM public.post_putaway_task(task_id, context.location_id, 1, NULL, context.actor_id);
  IF NOT EXISTS (SELECT 1 FROM public.item_batches WHERE batch_code = context.batch_prefix || '-tz-transformation'
    AND expiration_date = expected_expiration AND received_at = CURRENT_TIMESTAMP) THEN
    RAISE EXCEPTION 'Transformation putaway ignored resolved warehouse business timezone';
  END IF;
  RAISE NOTICE 'Passed cross-item midnight/configured timezone, date-only GRN/adjustment preservation, and transformation warehouse timezone';
END $$;
RESET ROLE;
ROLLBACK;
