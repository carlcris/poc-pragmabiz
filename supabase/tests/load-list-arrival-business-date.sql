-- Authenticated arrival business-date regression. All fixtures and writes roll back.
BEGIN;
CREATE TEMP TABLE arrival_business_date_context ON COMMIT DROP AS
SELECT actor.id AS actor_id, actor.company_id, destination.id AS destination_business_unit_id,
  source.id AS source_business_unit_id, warehouse.id AS warehouse_id, location.id AS location_id,
  unit.id AS uom_id, supplier.id AS supplier_id, gen_random_uuid() AS category_id,
  gen_random_uuid() AS item_id, gen_random_uuid() AS unit_option_id,
  'ARRIVAL-DATE-' || gen_random_uuid()::TEXT AS prefix
FROM public.users actor
JOIN public.user_business_unit_access access_row ON access_row.user_id = actor.id
JOIN public.business_units destination ON destination.id = access_row.business_unit_id
  AND destination.company_id = actor.company_id AND destination.is_active IS TRUE
JOIN LATERAL (SELECT other.id FROM public.business_units other WHERE other.company_id = actor.company_id
  AND other.id <> destination.id AND other.is_active IS TRUE ORDER BY other.id LIMIT 1) source ON TRUE
JOIN public.warehouses warehouse ON warehouse.business_unit_id = destination.id
  AND warehouse.company_id = actor.company_id AND warehouse.is_active IS TRUE AND warehouse.deleted_at IS NULL
JOIN public.warehouse_locations location ON location.warehouse_id = warehouse.id
  AND location.company_id = actor.company_id AND location.is_active IS TRUE
  AND location.is_storable IS TRUE AND location.deleted_at IS NULL
JOIN public.units_of_measure unit ON unit.company_id = actor.company_id AND unit.deleted_at IS NULL
JOIN public.suppliers supplier ON supplier.company_id = actor.company_id AND supplier.status = 'active' AND supplier.deleted_at IS NULL
WHERE actor.is_active IS TRUE AND actor.deleted_at IS NULL
  AND public.user_has_permission(actor.id, 'load_lists', 'view', destination.id)
  AND public.user_has_permission(actor.id, 'load_lists.operation.mark_arrived.edit', 'edit', destination.id)
  AND public.user_has_permission(actor.id, 'goods_receipt_notes', 'view', destination.id)
  AND public.user_has_permission(actor.id, 'goods_receipt_notes.operation.start_receiving.edit', 'edit', destination.id)
  AND public.user_has_permission(actor.id, 'goods_receipt_notes.operation.save_receiving.edit', 'edit', destination.id)
  AND public.user_has_permission(actor.id, 'goods_receipt_notes.operation.submit_receiving.edit', 'edit', destination.id)
  AND public.user_has_permission(actor.id, 'goods_receipt_notes.operation.confirm_receiving.edit', 'edit', destination.id)
ORDER BY actor.id, destination.id, warehouse.id, location.id, unit.id, supplier.id LIMIT 1;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM arrival_business_date_context) THEN
    RAISE EXCEPTION 'Test requires an authorized receiver, supplier, unit, storage location, and two company business units';
  END IF;
END $$;
CREATE TEMP TABLE arrival_business_date_cases ON COMMIT DROP AS
SELECT test.label, gen_random_uuid() AS load_list_id, context.prefix || '-' || test.label AS batch_code
FROM arrival_business_date_context context CROSS JOIN (VALUES
  ('missing'), ('blank'), ('configured-east'), ('configured-west'), ('explicit'),
  ('stored-arrival'), ('existing-grn'), ('rollback'), ('invalid-zone'), ('source-denied'), ('actor-denied')
) test(label);
INSERT INTO public.item_categories(id, company_id, code, name, expiration_duration, expiration_unit)
SELECT category_id, company_id, left(prefix, 50), 'Arrival date test category', 18, 'months' FROM arrival_business_date_context;
INSERT INTO public.items(id, company_id, item_code, item_name, category_id, uom_id, item_type,
  is_stock_item, is_active, purchase_price, created_by, updated_by)
SELECT item_id, company_id, 'ARD' || left(replace(item_id::TEXT, '-', ''), 10), 'Arrival business date test',
  category_id, uom_id, 'raw_material', TRUE, TRUE, 1, actor_id, actor_id FROM arrival_business_date_context;
INSERT INTO public.item_unit_options(id, company_id, item_id, uom_id, qty_per_unit, is_base, is_default, created_by, updated_by)
SELECT unit_option_id, company_id, item_id, uom_id, 1, TRUE, TRUE, actor_id, actor_id FROM arrival_business_date_context;
INSERT INTO public.load_lists(id, company_id, business_unit_id, destination_business_unit_id,
  supplier_id, batch_number, status, created_by, updated_by)
SELECT test.load_list_id, context.company_id, context.source_business_unit_id, context.destination_business_unit_id,
  context.supplier_id, test.batch_code, 'in_transit', context.actor_id, context.actor_id
FROM arrival_business_date_context context CROSS JOIN arrival_business_date_cases test;
INSERT INTO public.load_list_items(load_list_id, item_id, item_unit_option_id, uom_id, unit_name, qty_per_unit, load_list_qty, unit_price)
SELECT test.load_list_id, context.item_id, context.unit_option_id, context.uom_id, 'Base', 1, 1, 1
FROM arrival_business_date_context context CROSS JOIN arrival_business_date_cases test;
DELETE FROM public.settings setting USING arrival_business_date_context context
WHERE setting.company_id = context.company_id AND setting.group_key = 'business_unit' AND setting.setting_key = 'timezone'
  AND (setting.business_unit_id IS NULL OR setting.business_unit_id IN (context.source_business_unit_id, context.destination_business_unit_id));
-- Neither a source-BU setting nor a company-wide setting overrides the destination's missing value.
INSERT INTO public.settings(company_id, business_unit_id, group_key, setting_key, value)
SELECT company_id, NULL, 'business_unit', 'timezone', to_jsonb('UTC'::TEXT) FROM arrival_business_date_context;
INSERT INTO public.settings(company_id, business_unit_id, group_key, setting_key, value)
SELECT company_id, source_business_unit_id, 'business_unit', 'timezone', to_jsonb('UTC'::TEXT) FROM arrival_business_date_context;
GRANT SELECT ON arrival_business_date_context, arrival_business_date_cases TO authenticated;
SELECT set_config('request.jwt.claim.sub', actor_id::TEXT, TRUE),
  set_config('request.jwt.claims', jsonb_build_object('sub', actor_id, 'role', 'authenticated',
    'current_business_unit_id', destination_business_unit_id)::TEXT, TRUE)
FROM arrival_business_date_context;

CREATE FUNCTION pg_temp.assert_business_arrival(p_label TEXT, p_timezone TEXT, p_explicit_date DATE DEFAULT NULL, p_stored_date DATE DEFAULT NULL)
RETURNS UUID LANGUAGE plpgsql AS $$
DECLARE context RECORD; test RECORD; receipt RECORD; actual_date DATE;
  business_today DATE := (transaction_timestamp() AT TIME ZONE p_timezone)::DATE;
BEGIN
  SELECT actor_id, company_id, destination_business_unit_id INTO STRICT context FROM arrival_business_date_context;
  SELECT load_list_id INTO STRICT test FROM arrival_business_date_cases WHERE label = p_label;
  PERFORM public.mark_load_list_arrived(context.company_id, context.destination_business_unit_id, context.actor_id, test.load_list_id, p_explicit_date);
  SELECT id, receiving_date, delivery_date, status INTO STRICT receipt FROM public.grns WHERE load_list_id = test.load_list_id;
  SELECT actual_arrival_date INTO STRICT actual_date FROM public.load_lists WHERE id = test.load_list_id AND status = 'arrived';
  IF actual_date IS DISTINCT FROM COALESCE(p_explicit_date, p_stored_date, business_today)
    OR receipt.receiving_date IS DISTINCT FROM business_today OR receipt.delivery_date IS DISTINCT FROM actual_date
    OR receipt.status <> 'draft' THEN
    RAISE EXCEPTION 'Arrival and new GRN calendar dates did not match destination timezone or explicit/stored DATE';
  END IF;
  RETURN receipt.id;
END $$;
SET LOCAL ROLE authenticated;
DO $$
DECLARE context RECORD; receipt_id UUID; line_id UUID; task_id UUID; expected_expiration DATE;
BEGIN
  SELECT actor_id, company_id, destination_business_unit_id, item_id, warehouse_id, location_id
  INTO STRICT context FROM arrival_business_date_context;
  receipt_id := pg_temp.assert_business_arrival('missing', 'Asia/Manila');
  SELECT id INTO STRICT line_id FROM public.grn_items WHERE grn_id = receipt_id;
  PERFORM public.start_grn_receiving(context.company_id, context.actor_id, receipt_id);
  PERFORM public.save_grn_receiving(context.company_id, context.actor_id, receipt_id,
    jsonb_build_object('items', jsonb_build_array(jsonb_build_object('id', line_id, 'receivedQty', 1, 'damagedQty', 0, 'numBoxes', 1))));
  PERFORM public.submit_grn_receiving_transaction(context.company_id, context.actor_id, receipt_id, NULL, NULL);
  PERFORM public.confirm_grn_with_putaway(context.company_id, context.actor_id, receipt_id, NULL);
  SELECT id INTO STRICT task_id FROM public.putaway_tasks WHERE source_type = 'grn' AND source_id = receipt_id AND item_id = context.item_id;
  PERFORM transaction_id FROM public.post_putaway_task(task_id, context.location_id, 1, NULL, context.actor_id);
  expected_expiration := (((transaction_timestamp() AT TIME ZONE 'Asia/Manila')::DATE) + INTERVAL '18 months')::DATE;
  IF NOT EXISTS (SELECT 1 FROM public.item_batches batch JOIN public.putaway_tasks task ON task.id = task_id
    WHERE batch.company_id = context.company_id AND batch.item_id = context.item_id AND batch.warehouse_id = context.warehouse_id
      AND batch.batch_code = task.source_batch_code AND batch.expiration_date = expected_expiration AND batch.qty_on_hand = 1) THEN
    RAISE EXCEPTION 'Business-date GRN did not produce an 18-calendar-month expiration on real putaway';
  END IF;
END $$;
RESET ROLE;
INSERT INTO public.settings(company_id, business_unit_id, group_key, setting_key, value)
SELECT company_id, destination_business_unit_id, 'business_unit', 'timezone', to_jsonb('   '::TEXT) FROM arrival_business_date_context;
SET LOCAL ROLE authenticated;
SELECT pg_temp.assert_business_arrival('blank', 'Asia/Manila');
RESET ROLE;
UPDATE public.settings setting SET value = to_jsonb('Pacific/Kiritimati'::TEXT)
FROM arrival_business_date_context context WHERE setting.company_id = context.company_id AND setting.business_unit_id = context.destination_business_unit_id
  AND setting.group_key = 'business_unit' AND setting.setting_key = 'timezone';
SET LOCAL ROLE authenticated;
SELECT pg_temp.assert_business_arrival('configured-east', 'Pacific/Kiritimati');
RESET ROLE;
UPDATE public.settings setting SET value = to_jsonb('Etc/GMT+12'::TEXT)
FROM arrival_business_date_context context WHERE setting.company_id = context.company_id AND setting.business_unit_id = context.destination_business_unit_id
  AND setting.group_key = 'business_unit' AND setting.setting_key = 'timezone';
SET LOCAL ROLE authenticated;
SELECT pg_temp.assert_business_arrival('configured-west', 'Etc/GMT+12');
DO $$ BEGIN
  IF (transaction_timestamp() AT TIME ZONE 'Pacific/Kiritimati')::DATE = (transaction_timestamp() AT TIME ZONE 'UTC')::DATE
    AND (transaction_timestamp() AT TIME ZONE 'Etc/GMT+12')::DATE = (transaction_timestamp() AT TIME ZONE 'UTC')::DATE THEN
    RAISE EXCEPTION 'Configured timezone test did not exercise a different business day from UTC';
  END IF;
END $$;
RESET ROLE;
UPDATE public.settings setting SET value = to_jsonb('Asia/Manila'::TEXT)
FROM arrival_business_date_context context WHERE setting.company_id = context.company_id AND setting.business_unit_id = context.destination_business_unit_id
  AND setting.group_key = 'business_unit' AND setting.setting_key = 'timezone';
UPDATE public.load_lists SET actual_arrival_date = DATE '2019-08-09'
WHERE id = (SELECT load_list_id FROM arrival_business_date_cases WHERE label = 'stored-arrival');
UPDATE public.load_lists SET actual_arrival_date = DATE '2018-01-31'
WHERE id = (SELECT load_list_id FROM arrival_business_date_cases WHERE label = 'existing-grn');
INSERT INTO public.grns(load_list_id, company_id, business_unit_id, receiving_date, delivery_date, created_by, updated_by)
SELECT test.load_list_id, context.company_id, context.destination_business_unit_id, DATE '2017-02-28', DATE '2016-12-30', context.actor_id, context.actor_id
FROM arrival_business_date_context context CROSS JOIN arrival_business_date_cases test WHERE test.label = 'existing-grn';
SET LOCAL ROLE authenticated;
SELECT pg_temp.assert_business_arrival('explicit', 'Asia/Manila', DATE '2020-02-29');
SELECT pg_temp.assert_business_arrival('stored-arrival', 'Asia/Manila', NULL, DATE '2019-08-09');
DO $$
DECLARE context RECORD; shipment UUID;
BEGIN
  SELECT actor_id, company_id, destination_business_unit_id INTO STRICT context FROM arrival_business_date_context;
  SELECT load_list_id INTO STRICT shipment FROM arrival_business_date_cases WHERE label = 'existing-grn';
  PERFORM public.mark_load_list_arrived(context.company_id, context.destination_business_unit_id, context.actor_id, shipment, NULL);
  IF NOT EXISTS (SELECT 1 FROM public.grns WHERE load_list_id = shipment AND receiving_date = DATE '2017-02-28' AND delivery_date = DATE '2016-12-30')
    OR NOT EXISTS (SELECT 1 FROM public.load_lists WHERE id = shipment AND actual_arrival_date = DATE '2018-01-31') THEN
    RAISE EXCEPTION 'Existing GRN or arrival dates were rewritten';
  END IF;
END $$;
RESET ROLE;
CREATE FUNCTION pg_temp.fail_arrival_business_date() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF current_setting('test.fail_arrival_business_date', TRUE) = 'on' THEN
    IF NOT EXISTS (SELECT 1 FROM public.grns receipt JOIN public.load_lists shipment ON shipment.id = receipt.load_list_id
      WHERE receipt.id = NEW.grn_id AND shipment.status = 'arrived' AND receipt.receiving_date = (transaction_timestamp() AT TIME ZONE 'Asia/Manila')::DATE) THEN
      RAISE EXCEPTION 'Failure happened before the earlier business-date writes';
    END IF;
    RAISE EXCEPTION 'FORCED_ARRIVAL_BUSINESS_DATE_FAILURE';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER arrival_business_date_failure BEFORE INSERT ON public.grn_items
FOR EACH ROW EXECUTE FUNCTION pg_temp.fail_arrival_business_date();
SET LOCAL ROLE authenticated;
DO $$
DECLARE context RECORD; test RECORD;
BEGIN
  SELECT actor_id, company_id, destination_business_unit_id, source_business_unit_id INTO STRICT context FROM arrival_business_date_context;
  SELECT load_list_id INTO STRICT test FROM arrival_business_date_cases WHERE label = 'rollback';
  PERFORM set_config('test.fail_arrival_business_date', 'on', TRUE);
  BEGIN
    PERFORM public.mark_load_list_arrived(context.company_id, context.destination_business_unit_id, context.actor_id, test.load_list_id, NULL);
    RAISE EXCEPTION 'Injected late arrival failure did not occur';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'FORCED_ARRIVAL_BUSINESS_DATE_FAILURE' THEN RAISE; END IF;
  END;
  PERFORM set_config('test.fail_arrival_business_date', 'off', TRUE);
  IF EXISTS (SELECT 1 FROM public.grns WHERE load_list_id = test.load_list_id)
    OR NOT EXISTS (SELECT 1 FROM public.load_lists WHERE id = test.load_list_id AND status = 'in_transit' AND actual_arrival_date IS NULL) THEN
    RAISE EXCEPTION 'Failed arrival retained load-list or GRN writes';
  END IF;
  SELECT load_list_id INTO STRICT test FROM arrival_business_date_cases WHERE label = 'source-denied';
  BEGIN
    PERFORM public.mark_load_list_arrived(context.company_id, context.source_business_unit_id, context.actor_id, test.load_list_id, NULL);
    RAISE EXCEPTION 'Source business unit unexpectedly marked arrival';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Only the destination business unit can mark the load list arrived' THEN RAISE; END IF;
  END;
  SELECT load_list_id INTO STRICT test FROM arrival_business_date_cases WHERE label = 'actor-denied';
  BEGIN
    PERFORM public.mark_load_list_arrived(context.company_id, context.destination_business_unit_id, gen_random_uuid(), test.load_list_id, NULL);
    RAISE EXCEPTION 'Forged actor unexpectedly marked arrival';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Unauthorized' THEN RAISE; END IF;
  END;
END $$;
RESET ROLE;
UPDATE public.settings setting SET value = to_jsonb('Not/A_Real_Zone'::TEXT)
FROM arrival_business_date_context context WHERE setting.company_id = context.company_id AND setting.business_unit_id = context.destination_business_unit_id
  AND setting.group_key = 'business_unit' AND setting.setting_key = 'timezone';
SET LOCAL ROLE authenticated;
DO $$
DECLARE context RECORD; shipment UUID;
BEGIN
  SELECT actor_id, company_id, destination_business_unit_id INTO STRICT context FROM arrival_business_date_context;
  SELECT load_list_id INTO STRICT shipment FROM arrival_business_date_cases WHERE label = 'invalid-zone';
  BEGIN
    PERFORM public.mark_load_list_arrived(context.company_id, context.destination_business_unit_id, context.actor_id, shipment, NULL);
    RAISE EXCEPTION 'Invalid timezone silently fell back';
  EXCEPTION WHEN invalid_parameter_value THEN NULL;
  END;
  IF EXISTS (SELECT 1 FROM public.grns WHERE load_list_id = shipment)
    OR NOT EXISTS (SELECT 1 FROM public.load_lists WHERE id = shipment AND status = 'in_transit' AND actual_arrival_date IS NULL) THEN
    RAISE EXCEPTION 'Invalid timezone retained partial arrival writes';
  END IF;
  RAISE NOTICE 'Passed missing/blank Manila default, configured destination zones, explicit/existing DATE preservation, real18month putaway, authorization, invalid timezone, and late rollback';
END $$;
RESET ROLE;
ROLLBACK;
