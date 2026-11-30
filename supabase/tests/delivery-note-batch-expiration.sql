-- Run against seeded data after item-category expiration migrations. All writes roll back.
-- docker exec -i supabase_db_backend psql -X -U postgres -d CATEGORY_TEST_DB -v ON_ERROR_STOP=1 < supabase/tests/delivery-note-batch-expiration.sql
BEGIN;
CREATE TEMP TABLE dn_expiration_context ON COMMIT DROP AS
SELECT actor.id AS actor_id, actor.company_id, source.business_unit_id,
  line.item_id, item.uom_id, line.sr_id, line.sr_item_id, pick.pick_list_id,
  pick.source_warehouse_id, pick.picked_location_id AS source_location_id,
  gen_random_uuid() AS destination_warehouse_id, gen_random_uuid() AS destination_location_id,
  gen_random_uuid() AS category_id, gen_random_uuid() AS empty_warehouse_id, 'DN-EXP-' || gen_random_uuid()::TEXT AS batch_prefix
FROM public.delivery_note_item_picks pick
JOIN public.delivery_note_items line ON line.id = pick.delivery_note_item_id
JOIN public.items item ON item.id = line.item_id AND item.deleted_at IS NULL
JOIN public.warehouses source ON source.id = pick.source_warehouse_id AND source.deleted_at IS NULL
JOIN public.users actor ON actor.company_id = line.company_id AND actor.is_active AND actor.deleted_at IS NULL
JOIN public.user_business_unit_access access_row ON access_row.user_id = actor.id
  AND access_row.business_unit_id = source.business_unit_id
WHERE public.user_has_permission(actor.id, 'delivery_notes', 'edit', source.business_unit_id)
ORDER BY actor.id, pick.id LIMIT 1;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM dn_expiration_context) THEN
    RAISE EXCEPTION 'Test needs a delivery-note pick and an authorized receiver in its warehouse business unit';
  END IF;
END $$;
-- Reserve capacity for these temporary receipts without depending on the seed line's remaining quantity.
UPDATE public.stock_request_items request_line
SET requested_qty = GREATEST(request_line.requested_qty, request_line.received_qty + 20),
  dispatch_qty = GREATEST(COALESCE(request_line.dispatch_qty, 0), request_line.received_qty + 20)
FROM dn_expiration_context context WHERE request_line.id = context.sr_item_id;
CREATE TEMP TABLE dn_expiration_cases ON COMMIT DROP AS
SELECT test.suffix, test.expiration_date, gen_random_uuid() AS source_batch_id,
  gen_random_uuid() AS dn_id, gen_random_uuid() AS line_id, gen_random_uuid() AS pick_id,
  gen_random_uuid() AS destination_batch_id,
  context.batch_prefix || test.suffix AS batch_code
FROM dn_expiration_context context CROSS JOIN (VALUES
  ('-date', DATE '2030-05-17'), ('-null', NULL::DATE), ('-rollback', DATE '2031-03-15'),
  ('-existing-date', DATE '2030-05-17'), ('-existing-null', NULL::DATE),
  ('-conflict-date', DATE '2030-05-17'), ('-conflict-null', NULL::DATE),
  ('-default-location', DATE '2030-05-17'), ('-generated-location', DATE '2030-05-17'),
  ('-invalid-location', DATE '2030-05-17')
) test(suffix, expiration_date);
INSERT INTO public.item_categories(id, company_id, code, name, expiration_duration, expiration_unit)
SELECT category_id, company_id, left(batch_prefix, 50), 'Delivery expiration test', 10, 'years'
FROM dn_expiration_context;
UPDATE public.items item SET category_id = context.category_id
FROM dn_expiration_context context WHERE item.id = context.item_id;
INSERT INTO public.warehouses(id, company_id, business_unit_id, warehouse_code, warehouse_name,
  is_active, created_by, updated_by)
SELECT warehouse.id, context.company_id, context.business_unit_id,
  'DN-EXP-' || left(warehouse.id::TEXT, 8), 'Delivery expiration destination', TRUE, context.actor_id, context.actor_id
FROM dn_expiration_context context CROSS JOIN LATERAL (VALUES
  (context.destination_warehouse_id), (context.empty_warehouse_id)
) warehouse(id);
INSERT INTO public.warehouse_locations(id, company_id, warehouse_id, code, location_type,
  is_active, is_storable, is_pickable, created_by, updated_by)
SELECT destination_location_id, company_id, destination_warehouse_id, 'EXPIRATION', 'rack',
  TRUE, TRUE, TRUE, actor_id, actor_id FROM dn_expiration_context;
INSERT INTO public.item_batches(id, company_id, item_id, warehouse_id, batch_code, received_at,
  expiration_date, qty_on_hand, qty_reserved, created_by, updated_by)
SELECT test.source_batch_id, context.company_id, context.item_id, context.source_warehouse_id,
  test.batch_code, TIMESTAMPTZ '2020-03-15 00:00:00+00', test.expiration_date, 0, 0,
  context.actor_id, context.actor_id
FROM dn_expiration_context context CROSS JOIN dn_expiration_cases test;
INSERT INTO public.item_batches(id, company_id, item_id, warehouse_id, batch_code, received_at,
  expiration_date, qty_on_hand, qty_reserved, created_by, updated_by)
SELECT test.destination_batch_id, context.company_id, context.item_id, context.destination_warehouse_id,
  test.batch_code, TIMESTAMPTZ '2020-03-15 00:00:00+00', CASE test.suffix
    WHEN '-conflict-date' THEN NULL WHEN '-conflict-null' THEN DATE '2030-05-17'
    ELSE test.expiration_date END, 0, 0, context.actor_id, context.actor_id
FROM dn_expiration_context context CROSS JOIN dn_expiration_cases test
WHERE test.suffix IN ('-existing-date', '-existing-null', '-conflict-date', '-conflict-null');
INSERT INTO public.delivery_notes(id, company_id, business_unit_id, status,
  requesting_warehouse_id, fulfilling_warehouse_id, requesting_business_unit_id, fulfilling_business_unit_id,
  fulfillment_mode, created_by, updated_by)
SELECT test.dn_id, context.company_id, context.business_unit_id, 'dispatched',
  CASE WHEN test.suffix = '-generated-location' THEN context.empty_warehouse_id ELSE context.destination_warehouse_id END,
  context.source_warehouse_id, context.business_unit_id, context.business_unit_id,
  'transfer_to_store', context.actor_id, context.actor_id
FROM dn_expiration_context context CROSS JOIN dn_expiration_cases test;
INSERT INTO public.delivery_note_items(id, company_id, dn_id, sr_id, sr_item_id, item_id, uom_id,
  allocated_qty, picked_qty, short_qty, dispatched_qty, received_qty,
  requesting_warehouse_id, fulfilling_warehouse_id)
SELECT test.line_id, context.company_id, test.dn_id, context.sr_id, context.sr_item_id,
  context.item_id, context.uom_id, 1, 1, 0, 1, 0,
  CASE WHEN test.suffix = '-generated-location' THEN context.empty_warehouse_id ELSE context.destination_warehouse_id END,
  context.source_warehouse_id
FROM dn_expiration_context context CROSS JOIN dn_expiration_cases test;
INSERT INTO public.delivery_note_item_picks(id, company_id, dn_id, delivery_note_item_id, pick_list_id,
  item_id, source_warehouse_id, picked_location_id, picked_batch_code, picked_batch_received_at,
  picked_qty, dispatched_qty, received_qty, picker_user_id, created_by, updated_by)
SELECT test.pick_id, context.company_id, test.dn_id, test.line_id, context.pick_list_id,
  context.item_id, context.source_warehouse_id, context.source_location_id, test.batch_code,
  TIMESTAMPTZ '2020-03-15 00:00:00+00', 1, 1, 0, context.actor_id, context.actor_id, context.actor_id
FROM dn_expiration_context context CROSS JOIN dn_expiration_cases test;
CREATE FUNCTION pg_temp.fail_dn_expiration() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF current_setting('test.fail_dn_expiration', TRUE) = 'on' AND NEW.status = 'received' THEN
    RAISE EXCEPTION 'FORCED_DN_EXPIRATION_FAILURE';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER dn_expiration_receipt_failure BEFORE UPDATE ON public.delivery_notes
FOR EACH ROW EXECUTE FUNCTION pg_temp.fail_dn_expiration();
GRANT SELECT ON dn_expiration_context, dn_expiration_cases TO authenticated;
SELECT set_config('request.jwt.claim.sub', actor_id::TEXT, TRUE),
  set_config('request.jwt.claim.role', 'authenticated', TRUE),
  set_config('request.jwt.claims', jsonb_build_object('sub', actor_id, 'role', 'authenticated',
    'current_business_unit_id', business_unit_id)::TEXT, TRUE)
FROM dn_expiration_context;
SET LOCAL ROLE authenticated;
DO $$
DECLARE context RECORD; test RECORD; rollback_case RECORD; before_snapshot JSONB; after_snapshot JSONB;
  old_locations BIGINT;
BEGIN
  SELECT actor_id, company_id, business_unit_id, item_id, destination_warehouse_id, destination_location_id,
    source_location_id, empty_warehouse_id
  INTO STRICT context FROM dn_expiration_context;
  FOR test IN SELECT dn_id, line_id, batch_code, expiration_date, suffix, destination_batch_id
    FROM dn_expiration_cases WHERE suffix IN ('-date', '-null', '-existing-date', '-existing-null') ORDER BY suffix
  LOOP
    PERFORM public.post_delivery_note_receive(context.company_id, context.actor_id, test.dn_id,
      context.business_unit_id, CURRENT_DATE, NULL, jsonb_build_array(jsonb_build_object(
        'deliveryNoteItemId', test.line_id, 'receivedQty', 1, 'locationId', context.destination_location_id)));
    IF NOT EXISTS (
      SELECT 1 FROM public.item_batches batch WHERE batch.company_id = context.company_id
        AND batch.item_id = context.item_id AND batch.warehouse_id = context.destination_warehouse_id
        AND batch.batch_code = test.batch_code AND batch.received_at = TIMESTAMPTZ '2020-03-15 00:00:00+00'
        AND batch.expiration_date IS NOT DISTINCT FROM test.expiration_date AND batch.qty_on_hand = 1
        AND (test.suffix NOT LIKE '-existing-%' OR batch.id = test.destination_batch_id)
    ) OR NOT EXISTS (SELECT 1 FROM public.delivery_notes WHERE id = test.dn_id AND status = 'received') THEN
      RAISE EXCEPTION 'Delivery receipt did not preserve its source batch expiration/date';
    END IF;
  END LOOP;

  -- Existing nullable expiration mismatches abort the whole receipt without replacing either value.
  FOR test IN SELECT dn_id, line_id, pick_id, batch_code, destination_batch_id
    FROM dn_expiration_cases WHERE suffix IN ('-conflict-date', '-conflict-null') ORDER BY suffix
  LOOP
    SELECT jsonb_build_object('stock', stock.current_stock, 'batchQty', batch.qty_on_hand,
      'expiration', batch.expiration_date, 'pickReceived', pick.received_qty, 'noteStatus', note.status,
      'transactions', (SELECT count(*) FROM public.stock_transactions WHERE company_id = context.company_id))
    INTO before_snapshot FROM public.item_warehouse stock CROSS JOIN public.item_batches batch
      CROSS JOIN public.delivery_note_item_picks pick CROSS JOIN public.delivery_notes note
    WHERE stock.company_id = context.company_id AND stock.item_id = context.item_id
      AND stock.warehouse_id = context.destination_warehouse_id AND batch.id = test.destination_batch_id
      AND pick.id = test.pick_id AND note.id = test.dn_id;
    BEGIN
      PERFORM public.post_delivery_note_receive(context.company_id, context.actor_id, test.dn_id,
        context.business_unit_id, CURRENT_DATE, NULL, jsonb_build_array(jsonb_build_object(
          'deliveryNoteItemId', test.line_id, 'receivedQty', 1, 'locationId', context.destination_location_id)));
      RAISE EXCEPTION 'Mismatched nullable expiration unexpectedly merged';
    EXCEPTION WHEN SQLSTATE 'DN005' THEN NULL;
    END;
    SELECT jsonb_build_object('stock', stock.current_stock, 'batchQty', batch.qty_on_hand,
      'expiration', batch.expiration_date, 'pickReceived', pick.received_qty, 'noteStatus', note.status,
      'transactions', (SELECT count(*) FROM public.stock_transactions WHERE company_id = context.company_id))
    INTO after_snapshot FROM public.item_warehouse stock CROSS JOIN public.item_batches batch
      CROSS JOIN public.delivery_note_item_picks pick CROSS JOIN public.delivery_notes note
    WHERE stock.company_id = context.company_id AND stock.item_id = context.item_id
      AND stock.warehouse_id = context.destination_warehouse_id AND batch.id = test.destination_batch_id
      AND pick.id = test.pick_id AND note.id = test.dn_id;
    IF before_snapshot IS DISTINCT FROM after_snapshot THEN
      RAISE EXCEPTION 'Expiration conflict retained partial stock, batch, pick, note, or transaction writes';
    END IF;
  END LOOP;

  SELECT count(*) INTO old_locations FROM public.warehouse_locations WHERE warehouse_id = context.destination_warehouse_id;
  SELECT dn_id, line_id, batch_code INTO STRICT test FROM dn_expiration_cases WHERE suffix = '-default-location';
  PERFORM public.post_delivery_note_receive(context.company_id, context.actor_id, test.dn_id,
    context.business_unit_id, CURRENT_DATE, NULL, jsonb_build_array(jsonb_build_object(
      'deliveryNoteItemId', test.line_id, 'receivedQty', 1)));
  IF (SELECT count(*) FROM public.warehouse_locations WHERE warehouse_id = context.destination_warehouse_id) <> old_locations
    OR NOT EXISTS (SELECT 1 FROM public.item_batch_locations location JOIN public.item_batches batch
      ON batch.id = location.item_batch_id WHERE batch.batch_code = test.batch_code
        AND location.warehouse_id = context.destination_warehouse_id AND location.location_id = context.destination_location_id) THEN
    RAISE EXCEPTION 'Omitted location did not reuse the valid item default';
  END IF;
  SELECT dn_id, line_id, batch_code INTO STRICT test FROM dn_expiration_cases WHERE suffix = '-generated-location';
  PERFORM public.post_delivery_note_receive(context.company_id, context.actor_id, test.dn_id,
    context.business_unit_id, CURRENT_DATE, NULL, jsonb_build_array(jsonb_build_object(
      'deliveryNoteItemId', test.line_id, 'receivedQty', 1)));
  IF NOT EXISTS (SELECT 1 FROM public.item_batch_locations stock JOIN public.item_batches batch ON batch.id = stock.item_batch_id
    JOIN public.warehouse_locations location ON location.id = stock.location_id
    WHERE batch.batch_code = test.batch_code AND stock.warehouse_id = context.empty_warehouse_id
      AND location.is_active AND location.is_storable AND location.code ~ '^B[0-9]+$') THEN
    RAISE EXCEPTION 'Empty receiving warehouse did not use a database-generated fallback location';
  END IF;
  SELECT dn_id, line_id, batch_code INTO STRICT test FROM dn_expiration_cases WHERE suffix = '-invalid-location';
  BEGIN
    PERFORM public.post_delivery_note_receive(context.company_id, context.actor_id, test.dn_id,
      context.business_unit_id, CURRENT_DATE, NULL, jsonb_build_array(jsonb_build_object(
        'deliveryNoteItemId', test.line_id, 'receivedQty', 1, 'locationId', context.source_location_id)));
    RAISE EXCEPTION 'Wrong-warehouse receiving location unexpectedly accepted';
  EXCEPTION WHEN SQLSTATE 'DN006' THEN NULL;
  END;
  IF EXISTS (SELECT 1 FROM public.item_batches WHERE warehouse_id = context.destination_warehouse_id
    AND batch_code = test.batch_code) THEN RAISE EXCEPTION 'Invalid location left a destination batch'; END IF;

  SELECT dn_id, line_id, pick_id, batch_code INTO STRICT rollback_case
  FROM dn_expiration_cases WHERE suffix = '-rollback';
  SELECT jsonb_build_object('warehouseStock', stock.current_stock,
    'pickReceived', pick.received_qty, 'noteStatus', note.status,
    'transactions', (SELECT count(*) FROM public.stock_transactions WHERE company_id = context.company_id),
    'requestReceived', request_line.received_qty)
  INTO before_snapshot FROM public.item_warehouse stock CROSS JOIN public.delivery_note_item_picks pick
    CROSS JOIN public.delivery_notes note CROSS JOIN public.stock_request_items request_line
  WHERE stock.company_id = context.company_id AND stock.item_id = context.item_id
    AND stock.warehouse_id = context.destination_warehouse_id AND pick.id = rollback_case.pick_id
    AND note.id = rollback_case.dn_id
    AND request_line.id = (SELECT sr_item_id FROM public.delivery_note_items WHERE id = rollback_case.line_id);
  PERFORM set_config('test.fail_dn_expiration', 'on', TRUE);
  BEGIN
    PERFORM public.post_delivery_note_receive(context.company_id, context.actor_id, rollback_case.dn_id,
      context.business_unit_id, CURRENT_DATE, NULL, jsonb_build_array(jsonb_build_object(
        'deliveryNoteItemId', rollback_case.line_id, 'receivedQty', 1, 'locationId', context.destination_location_id)));
    RAISE EXCEPTION 'Injected delivery-note failure did not occur';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'FORCED_DN_EXPIRATION_FAILURE' THEN RAISE; END IF;
  END;
  PERFORM set_config('test.fail_dn_expiration', 'off', TRUE);
  SELECT jsonb_build_object('warehouseStock', stock.current_stock,
    'pickReceived', pick.received_qty, 'noteStatus', note.status,
    'transactions', (SELECT count(*) FROM public.stock_transactions WHERE company_id = context.company_id),
    'requestReceived', request_line.received_qty)
  INTO after_snapshot FROM public.item_warehouse stock CROSS JOIN public.delivery_note_item_picks pick
    CROSS JOIN public.delivery_notes note CROSS JOIN public.stock_request_items request_line
  WHERE stock.company_id = context.company_id AND stock.item_id = context.item_id
    AND stock.warehouse_id = context.destination_warehouse_id AND pick.id = rollback_case.pick_id
    AND note.id = rollback_case.dn_id
    AND request_line.id = (SELECT sr_item_id FROM public.delivery_note_items WHERE id = rollback_case.line_id);
  IF before_snapshot IS DISTINCT FROM after_snapshot OR EXISTS (
    SELECT 1 FROM public.item_batches WHERE warehouse_id = context.destination_warehouse_id
      AND batch_code = rollback_case.batch_code
  ) THEN RAISE EXCEPTION 'Failed delivery receipt retained stock, batch, pick, request, status, or transaction writes'; END IF;
  RAISE NOTICE 'Passed authenticated delivery receipt new/existing expiration/date and NULL preservation, nullable conflict rollback, valid/default/generated locations, and final-transition rollback';
END $$;
RESET ROLE;
ROLLBACK;
