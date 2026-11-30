-- Authenticated receiving acceptance coverage. Every fixture, permission change, and write rolls back.
BEGIN;
CREATE TEMP TABLE acceptance_expiration_context ON COMMIT DROP AS
SELECT actor.id AS actor_id, actor.company_id, source.business_unit_id,
  line.item_id, item.uom_id, line.sr_id, line.sr_item_id, pick.pick_list_id,
  pick.source_warehouse_id, pick.picked_location_id AS source_location_id,
  gen_random_uuid() AS destination_warehouse_id, gen_random_uuid() AS destination_location_id,
  gen_random_uuid() AS category_id, 'ACCEPT-EXP-' || gen_random_uuid()::TEXT AS batch_prefix
FROM public.delivery_note_item_picks pick
JOIN public.delivery_note_items line ON line.id = pick.delivery_note_item_id
JOIN public.items item ON item.id = line.item_id AND item.deleted_at IS NULL
JOIN public.warehouses source ON source.id = pick.source_warehouse_id AND source.deleted_at IS NULL
JOIN public.users actor ON actor.company_id = line.company_id AND actor.is_active AND actor.deleted_at IS NULL
JOIN public.user_business_unit_access access_row ON access_row.user_id = actor.id
  AND access_row.business_unit_id = source.business_unit_id
WHERE public.user_has_permission(actor.id, 'delivery_notes', 'edit', source.business_unit_id)
  AND public.user_has_permission(actor.id, 'delivery_notes.operation.receive_delivery_notes.edit', 'edit', source.business_unit_id)
ORDER BY actor.id, pick.id LIMIT 1;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM acceptance_expiration_context) THEN
    RAISE EXCEPTION 'Test needs a delivery-note pick and an authorized receiving reviewer';
  END IF;
END $$;
CREATE TEMP TABLE acceptance_expiration_cases ON COMMIT DROP AS
SELECT test.suffix, test.kind, test.has_source, test.source_expiration, test.destination_exists,
  test.destination_expiration, gen_random_uuid() AS source_batch_id, gen_random_uuid() AS destination_batch_id,
  gen_random_uuid() AS dn_id, gen_random_uuid() AS line_id, gen_random_uuid() AS exception_id,
  context.batch_prefix || test.suffix AS batch_code
FROM acceptance_expiration_context context CROSS JOIN (VALUES
  ('-new', 'exception', FALSE, NULL::DATE, FALSE, NULL::DATE),
  ('-source-date', 'exception', TRUE, DATE '2030-05-17', FALSE, NULL::DATE),
  ('-source-null', 'exception', TRUE, NULL::DATE, FALSE, NULL::DATE),
  ('-existing', 'exception', FALSE, NULL::DATE, TRUE, DATE '2019-07-01'),
  ('-conflict', 'exception', TRUE, DATE '2030-05-17', TRUE, NULL::DATE),
  ('-exception-rollback', 'exception', FALSE, NULL::DATE, FALSE, NULL::DATE),
  ('-overage-new', 'overage', FALSE, NULL::DATE, FALSE, NULL::DATE),
  ('-overage-received-date', 'overage', FALSE, NULL::DATE, FALSE, NULL::DATE),
  ('-overage-existing', 'overage', FALSE, NULL::DATE, TRUE, NULL::DATE),
  ('-overage-rollback', 'overage', FALSE, NULL::DATE, FALSE, NULL::DATE),
  ('-overage-disabled', 'overage', FALSE, NULL::DATE, FALSE, NULL::DATE),
  ('-parent-only', 'normal', TRUE, DATE '2030-05-17', FALSE, NULL::DATE),
  ('-denied-exception', 'exception', FALSE, NULL::DATE, FALSE, NULL::DATE),
  ('-denied-overage', 'overage', FALSE, NULL::DATE, FALSE, NULL::DATE),
  ('-midnight-exception', 'exception', FALSE, NULL::DATE, FALSE, NULL::DATE),
  ('-newyork-exception', 'exception', FALSE, NULL::DATE, FALSE, NULL::DATE),
  ('-midnight-overage', 'overage', FALSE, NULL::DATE, FALSE, NULL::DATE),
  ('-newyork-overage', 'overage', FALSE, NULL::DATE, FALSE, NULL::DATE)
) test(suffix, kind, has_source, source_expiration, destination_exists, destination_expiration);
DELETE FROM public.settings setting USING acceptance_expiration_context context
WHERE setting.company_id = context.company_id AND setting.business_unit_id = context.business_unit_id
  AND setting.group_key = 'business_unit' AND setting.setting_key = 'timezone';
UPDATE acceptance_expiration_cases SET batch_code = 'DN-OVERAGE-' || SUBSTRING(REPLACE(line_id::TEXT, '-', ''), 1, 12)
WHERE kind = 'overage';
INSERT INTO public.item_categories(id, company_id, code, name, expiration_duration, expiration_unit)
SELECT category_id, company_id, left(batch_prefix, 50), 'Accepted receipt expiration test', 1, 'years'
FROM acceptance_expiration_context;
UPDATE public.items item SET category_id = context.category_id
FROM acceptance_expiration_context context WHERE item.id = context.item_id;
INSERT INTO public.warehouses(id, company_id, business_unit_id, warehouse_code, warehouse_name,
  is_active, created_by, updated_by)
SELECT destination_warehouse_id, company_id, business_unit_id,
  'ACCEPT-' || left(destination_warehouse_id::TEXT, 8), 'Acceptance expiration destination', TRUE, actor_id, actor_id
FROM acceptance_expiration_context;
INSERT INTO public.warehouse_locations(id, company_id, warehouse_id, code, location_type,
  is_active, is_storable, is_pickable, created_by, updated_by)
SELECT destination_location_id, company_id, destination_warehouse_id, 'EXPIRATION', 'rack',
  TRUE, TRUE, TRUE, actor_id, actor_id FROM acceptance_expiration_context;
INSERT INTO public.item_batches(id, company_id, item_id, warehouse_id, batch_code, received_at,
  expiration_date, qty_on_hand, qty_reserved, created_by, updated_by)
SELECT test.source_batch_id, context.company_id, context.item_id, context.source_warehouse_id,
  test.batch_code, TIMESTAMPTZ '2020-02-29 11:00:00+00', test.source_expiration, 0, 0,
  context.actor_id, context.actor_id
FROM acceptance_expiration_context context CROSS JOIN acceptance_expiration_cases test WHERE test.has_source;
INSERT INTO public.item_batches(id, company_id, item_id, warehouse_id, batch_code, received_at,
  expiration_date, qty_on_hand, qty_reserved, created_by, updated_by)
SELECT test.destination_batch_id, context.company_id, context.item_id, context.destination_warehouse_id,
  test.batch_code, CASE WHEN test.has_source THEN TIMESTAMPTZ '2020-02-29 11:00:00+00'
    ELSE TIMESTAMPTZ '2018-07-01 08:00:00+00' END, test.destination_expiration, 0, 0,
  context.actor_id, context.actor_id
FROM acceptance_expiration_context context CROSS JOIN acceptance_expiration_cases test WHERE test.destination_exists;
INSERT INTO public.delivery_notes(id, company_id, business_unit_id, status,
  requesting_warehouse_id, fulfilling_warehouse_id, requesting_business_unit_id, fulfilling_business_unit_id,
  fulfillment_mode, received_at, receiving_completed_at, created_by, updated_by)
SELECT test.dn_id, context.company_id, context.business_unit_id,
  CASE WHEN test.kind = 'normal' THEN 'dispatched' ELSE 'received' END::public.delivery_note_status,
  context.destination_warehouse_id, context.source_warehouse_id, context.business_unit_id, context.business_unit_id,
  'transfer_to_store', CASE test.suffix WHEN '-overage-received-date' THEN TIMESTAMPTZ '2024-02-29 07:00:00+00'
    WHEN '-midnight-overage' THEN TIMESTAMPTZ '2026-11-27 16:30:00+00'
    WHEN '-newyork-overage' THEN TIMESTAMPTZ '2026-11-28 02:30:00+00' ELSE NULL END,
  TIMESTAMPTZ '2026-11-27 19:00:00+00', context.actor_id, context.actor_id
FROM acceptance_expiration_context context CROSS JOIN acceptance_expiration_cases test;
INSERT INTO public.delivery_note_items(id, company_id, dn_id, sr_id, sr_item_id, item_id, uom_id,
  allocated_qty, picked_qty, short_qty, dispatched_qty, received_qty,
  requesting_warehouse_id, fulfilling_warehouse_id, receiving_overage_review_status, receiving_overage_posted_qty)
SELECT test.line_id, context.company_id, test.dn_id, context.sr_id, context.sr_item_id,
  context.item_id, context.uom_id, 1, 1, 0, 1, CASE WHEN test.kind = 'overage' THEN 2 ELSE 0 END,
  context.destination_warehouse_id, context.source_warehouse_id,
  CASE WHEN test.kind = 'overage' THEN 'pending_review' ELSE NULL END, 0
FROM acceptance_expiration_context context CROSS JOIN acceptance_expiration_cases test;
INSERT INTO public.delivery_note_receiving_exceptions(id, company_id, business_unit_id, dn_id,
  item_id, uom_id, box_id, qr_code, qr_qty, accepted_qty, batch_number, location_id, status, scanned_by, scanned_at)
SELECT test.exception_id, context.company_id, context.business_unit_id, test.dn_id,
  context.item_id, context.uom_id, test.batch_code, 'TEST-QR', 1, 1, test.batch_code,
  context.destination_location_id, 'pending_review', context.actor_id,
  CASE test.suffix WHEN '-midnight-exception' THEN TIMESTAMPTZ '2026-11-27 16:30:00+00'
    WHEN '-newyork-exception' THEN TIMESTAMPTZ '2026-11-28 02:30:00+00'
    ELSE TIMESTAMPTZ '2026-11-27 09:00:00+00' END
FROM acceptance_expiration_context context CROSS JOIN acceptance_expiration_cases test WHERE test.kind = 'exception';
INSERT INTO public.delivery_note_item_picks(company_id, dn_id, delivery_note_item_id, pick_list_id,
  item_id, source_warehouse_id, picked_location_id, picked_batch_code, picked_batch_received_at,
  picked_qty, dispatched_qty, received_qty, picker_user_id, created_by, updated_by)
SELECT context.company_id, test.dn_id, test.line_id, context.pick_list_id,
  context.item_id, context.source_warehouse_id, context.source_location_id, test.batch_code,
  TIMESTAMPTZ '2020-02-29 11:00:00+00', 1, 1, 0, context.actor_id, context.actor_id, context.actor_id
FROM acceptance_expiration_context context CROSS JOIN acceptance_expiration_cases test WHERE test.kind = 'normal';
UPDATE public.stock_request_items request_line SET
  requested_qty = GREATEST(request_line.requested_qty, request_line.received_qty + 2),
  dispatch_qty = GREATEST(COALESCE(request_line.dispatch_qty, 0), request_line.received_qty + 2)
FROM acceptance_expiration_context context WHERE request_line.id = context.sr_item_id;
CREATE TEMP TABLE acceptance_child_permissions ON COMMIT DROP AS
SELECT grant_row.role_id, grant_row.permission_id
FROM public.role_permissions grant_row JOIN public.permissions permission ON permission.id = grant_row.permission_id
JOIN public.user_roles assignment ON assignment.role_id = grant_row.role_id AND assignment.deleted_at IS NULL
JOIN acceptance_expiration_context context ON context.actor_id = assignment.user_id
WHERE permission.resource = 'delivery_notes.operation.receive_delivery_notes.edit';
GRANT SELECT ON acceptance_expiration_context, acceptance_expiration_cases TO authenticated;
SELECT set_config('request.jwt.claim.sub', actor_id::TEXT, TRUE),
  set_config('request.jwt.claim.role', 'authenticated', TRUE),
  set_config('request.jwt.claims', jsonb_build_object('sub', actor_id, 'role', 'authenticated',
    'current_business_unit_id', business_unit_id)::TEXT, TRUE)
FROM acceptance_expiration_context;
CREATE FUNCTION pg_temp.acceptance_snapshot(p_suffix TEXT) RETURNS JSONB LANGUAGE sql AS $$
  SELECT jsonb_build_object('warehouseStock', (SELECT stock.current_stock FROM public.item_warehouse stock
      WHERE stock.company_id = context.company_id AND stock.item_id = context.item_id
        AND stock.warehouse_id = context.destination_warehouse_id),
    'batch', (SELECT jsonb_build_array(batch.id, batch.received_at, batch.expiration_date, batch.qty_on_hand)
      FROM public.item_batches batch WHERE batch.company_id = context.company_id AND batch.item_id = context.item_id
        AND batch.warehouse_id = context.destination_warehouse_id AND batch.batch_code = test.batch_code),
    'transactions', (SELECT count(*) FROM public.stock_transactions WHERE company_id = context.company_id),
    'exceptionStatus', (SELECT status FROM public.delivery_note_receiving_exceptions WHERE id = test.exception_id),
    'overage', (SELECT jsonb_build_array(receiving_overage_review_status, receiving_overage_posted_qty)
      FROM public.delivery_note_items WHERE id = test.line_id))
  FROM acceptance_expiration_context context CROSS JOIN acceptance_expiration_cases test WHERE test.suffix = p_suffix;
$$;
CREATE FUNCTION pg_temp.fail_acceptance_expiration() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF current_setting('test.fail_acceptance_expiration', TRUE) = 'on' THEN
    RAISE EXCEPTION 'FORCED_ACCEPTANCE_EXPIRATION_FAILURE';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER acceptance_exception_failure BEFORE UPDATE ON public.delivery_note_receiving_exceptions
FOR EACH ROW EXECUTE FUNCTION pg_temp.fail_acceptance_expiration();
CREATE TRIGGER acceptance_overage_failure BEFORE UPDATE ON public.delivery_note_items
FOR EACH ROW EXECUTE FUNCTION pg_temp.fail_acceptance_expiration();
SET LOCAL ROLE authenticated;
DO $$
DECLARE context RECORD; test RECORD; before_snapshot JSONB;
BEGIN
  SELECT actor_id, company_id, business_unit_id, item_id, destination_warehouse_id, destination_location_id, category_id
  INTO STRICT context FROM acceptance_expiration_context;
  FOR test IN SELECT suffix, dn_id, exception_id, batch_code, has_source, source_expiration, destination_exists,
      destination_expiration FROM acceptance_expiration_cases
    WHERE kind = 'exception' AND suffix NOT IN ('-conflict', '-exception-rollback', '-denied-exception', '-newyork-exception') ORDER BY suffix
  LOOP
    PERFORM public.accept_delivery_note_receiving_exception(context.company_id, context.business_unit_id,
      context.actor_id, test.dn_id, test.exception_id, NULL);
    IF NOT EXISTS (SELECT 1 FROM public.item_batches batch WHERE batch.company_id = context.company_id
      AND batch.item_id = context.item_id AND batch.warehouse_id = context.destination_warehouse_id
      AND batch.batch_code = test.batch_code AND batch.qty_on_hand = 1
      AND batch.received_at = CASE WHEN test.has_source THEN TIMESTAMPTZ '2020-02-29 11:00:00+00'
        WHEN test.destination_exists THEN TIMESTAMPTZ '2018-07-01 08:00:00+00'
        WHEN test.suffix = '-midnight-exception' THEN TIMESTAMPTZ '2026-11-27 16:30:00+00'
        ELSE TIMESTAMPTZ '2026-11-27 09:00:00+00' END
      AND batch.expiration_date IS NOT DISTINCT FROM CASE WHEN test.has_source THEN test.source_expiration
        WHEN test.destination_exists THEN test.destination_expiration
        WHEN test.suffix = '-midnight-exception' THEN DATE '2027-11-28' ELSE DATE '2027-11-27' END) THEN
      RAISE EXCEPTION 'Accepted exception did not preserve source/existing dates or derive the scan-date category expiration';
    END IF;
  END LOOP;
  SELECT dn_id, exception_id INTO STRICT test FROM acceptance_expiration_cases WHERE suffix = '-conflict';
  before_snapshot := pg_temp.acceptance_snapshot('-conflict');
  BEGIN
    PERFORM public.accept_delivery_note_receiving_exception(context.company_id, context.business_unit_id,
      context.actor_id, test.dn_id, test.exception_id, NULL);
    RAISE EXCEPTION 'Conflicting source expiry unexpectedly accepted';
  EXCEPTION WHEN SQLSTATE 'DN005' THEN NULL;
  END;
  IF before_snapshot IS DISTINCT FROM pg_temp.acceptance_snapshot('-conflict') THEN
    RAISE EXCEPTION 'Accepted-exception conflict left partial inventory or workflow writes';
  END IF;
  FOR test IN SELECT suffix, dn_id, line_id, batch_code, destination_exists FROM acceptance_expiration_cases
    WHERE kind = 'overage' AND suffix NOT IN ('-overage-rollback', '-overage-disabled', '-denied-overage', '-newyork-overage') ORDER BY suffix
  LOOP
    PERFORM public.accept_delivery_note_receiving_overage(context.company_id, context.business_unit_id,
      context.actor_id, test.dn_id, test.line_id, NULL);
    IF NOT EXISTS (SELECT 1 FROM public.item_batches batch WHERE batch.company_id = context.company_id
      AND batch.item_id = context.item_id AND batch.warehouse_id = context.destination_warehouse_id
      AND batch.batch_code = test.batch_code AND batch.qty_on_hand = 1
      AND batch.received_at = CASE WHEN test.destination_exists THEN TIMESTAMPTZ '2018-07-01 08:00:00+00'
        WHEN test.suffix = '-overage-received-date' THEN TIMESTAMPTZ '2024-02-29 07:00:00+00'
        WHEN test.suffix = '-midnight-overage' THEN TIMESTAMPTZ '2026-11-27 16:30:00+00'
        ELSE TIMESTAMPTZ '2026-11-27 19:00:00+00' END
      AND batch.expiration_date IS NOT DISTINCT FROM CASE WHEN test.destination_exists THEN NULL::DATE
        WHEN test.suffix = '-overage-received-date' THEN DATE '2025-02-28' ELSE DATE '2027-11-28' END) THEN
      RAISE EXCEPTION 'Accepted overage did not use recorded receiving date/category or preserve existing NULL expiry';
    END IF;
  END LOOP;
  FOR test IN SELECT suffix, kind, dn_id, line_id, exception_id FROM acceptance_expiration_cases
    WHERE suffix IN ('-exception-rollback', '-overage-rollback') ORDER BY suffix
  LOOP
    before_snapshot := pg_temp.acceptance_snapshot(test.suffix);
    PERFORM set_config('test.fail_acceptance_expiration', 'on', TRUE);
    BEGIN
      IF test.kind = 'exception' THEN
        PERFORM public.accept_delivery_note_receiving_exception(context.company_id, context.business_unit_id,
          context.actor_id, test.dn_id, test.exception_id, NULL);
      ELSE
        PERFORM public.accept_delivery_note_receiving_overage(context.company_id, context.business_unit_id,
          context.actor_id, test.dn_id, test.line_id, NULL);
      END IF;
      RAISE EXCEPTION 'Injected acceptance failure did not occur';
    EXCEPTION WHEN raise_exception THEN
      IF SQLERRM <> 'FORCED_ACCEPTANCE_EXPIRATION_FAILURE' THEN RAISE; END IF;
    END;
    PERFORM set_config('test.fail_acceptance_expiration', 'off', TRUE);
    IF before_snapshot IS DISTINCT FROM pg_temp.acceptance_snapshot(test.suffix) THEN
      RAISE EXCEPTION 'Failed acceptance retained stock, batch, transaction, or review changes';
    END IF;
  END LOOP;
  UPDATE public.item_categories SET expiration_duration = NULL, expiration_unit = NULL WHERE id = context.category_id;
  SELECT dn_id, line_id, batch_code INTO STRICT test FROM acceptance_expiration_cases WHERE suffix = '-overage-disabled';
  PERFORM public.accept_delivery_note_receiving_overage(context.company_id, context.business_unit_id,
    context.actor_id, test.dn_id, test.line_id, NULL);
  IF NOT EXISTS (SELECT 1 FROM public.item_batches WHERE batch_code = test.batch_code AND expiration_date IS NULL) THEN
    RAISE EXCEPTION 'Unconfigured receiving overage unexpectedly gained an expiration';
  END IF;
  -- Definer entry points reject forged actor, company, and business-unit inputs before writes.
  SELECT dn_id, exception_id INTO STRICT test FROM acceptance_expiration_cases WHERE suffix = '-denied-exception';
  BEGIN
    PERFORM public.accept_delivery_note_receiving_exception(context.company_id, context.business_unit_id,
      gen_random_uuid(), test.dn_id, test.exception_id, NULL);
    RAISE EXCEPTION 'Forged review actor was accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM public.accept_delivery_note_receiving_exception(gen_random_uuid(), context.business_unit_id,
      context.actor_id, test.dn_id, test.exception_id, NULL);
    RAISE EXCEPTION 'Foreign review company was accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  SELECT dn_id, line_id INTO STRICT test FROM acceptance_expiration_cases WHERE suffix = '-denied-overage';
  BEGIN
    PERFORM public.accept_delivery_note_receiving_overage(context.company_id, gen_random_uuid(),
      context.actor_id, test.dn_id, test.line_id, NULL);
    RAISE EXCEPTION 'Foreign review business unit was accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM public.post_delivery_note_receiving_batch(context.company_id, context.item_id, context.destination_warehouse_id,
      context.destination_location_id, 'UNAUTHORIZED-PRIVATE-HELPER', NOW(), NULL, 1, context.actor_id, FALSE);
    RAISE EXCEPTION 'Private receiving stock helper was directly callable';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;
-- The configured receiving timezone overrides the established Asia/Manila default.
INSERT INTO public.settings(company_id, business_unit_id, group_key, setting_key, value)
SELECT company_id, business_unit_id, 'business_unit', 'timezone', to_jsonb('America/New_York'::TEXT)
FROM acceptance_expiration_context
ON CONFLICT (company_id, business_unit_id, group_key, setting_key) WHERE business_unit_id IS NOT NULL
DO UPDATE SET value = EXCLUDED.value;
UPDATE public.item_categories category SET expiration_duration = 1, expiration_unit = 'years'
FROM acceptance_expiration_context context WHERE category.id = context.category_id;
SET LOCAL ROLE authenticated;
DO $$
DECLARE context RECORD; test RECORD;
BEGIN
  SELECT actor_id, company_id, business_unit_id, item_id, destination_warehouse_id
  INTO STRICT context FROM acceptance_expiration_context;
  FOR test IN SELECT suffix, kind, dn_id, line_id, exception_id, batch_code FROM acceptance_expiration_cases
    WHERE suffix IN ('-newyork-exception', '-newyork-overage') ORDER BY suffix
  LOOP
    IF test.kind = 'exception' THEN
      PERFORM public.accept_delivery_note_receiving_exception(context.company_id, context.business_unit_id,
        context.actor_id, test.dn_id, test.exception_id, NULL);
    ELSE
      PERFORM public.accept_delivery_note_receiving_overage(context.company_id, context.business_unit_id,
        context.actor_id, test.dn_id, test.line_id, NULL);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.item_batches batch WHERE batch.company_id = context.company_id
      AND batch.item_id = context.item_id AND batch.warehouse_id = context.destination_warehouse_id
      AND batch.batch_code = test.batch_code AND batch.received_at = TIMESTAMPTZ '2026-11-28 02:30:00+00'
      AND batch.expiration_date = DATE '2027-11-27') THEN
      RAISE EXCEPTION 'Configured receiving timezone was ignored at the local date boundary';
    END IF;
  END LOOP;
  RAISE NOTICE 'Passed default Asia/Manila 16:30Z midnight boundary and configured America/New_York receiving dates';
END $$;
RESET ROLE;
-- A parent-only operator can use ordinary receiving but cannot accept reviewed exceptions/overages.
UPDATE public.role_permissions permission_row SET can_edit = FALSE
FROM acceptance_child_permissions child WHERE permission_row.role_id = child.role_id
  AND permission_row.permission_id = child.permission_id;
SET LOCAL ROLE authenticated;
DO $$
DECLARE context RECORD; test RECORD;
BEGIN
  SELECT actor_id, company_id, business_unit_id, item_id, destination_warehouse_id, destination_location_id
  INTO STRICT context FROM acceptance_expiration_context;
  IF NOT public.user_has_permission(context.actor_id, 'delivery_notes', 'edit', context.business_unit_id)
    OR public.user_has_permission(context.actor_id, 'delivery_notes.operation.receive_delivery_notes.edit', 'edit', context.business_unit_id) THEN
    RAISE EXCEPTION 'Parent-only permission fixture was not established';
  END IF;
  SELECT dn_id, line_id INTO STRICT test FROM acceptance_expiration_cases WHERE suffix = '-parent-only';
  PERFORM public.post_delivery_note_receive(context.company_id, context.actor_id, test.dn_id, context.business_unit_id,
    CURRENT_DATE, NULL, jsonb_build_array(jsonb_build_object('deliveryNoteItemId', test.line_id,
      'receivedQty', 1, 'locationId', context.destination_location_id)));
  IF NOT EXISTS (SELECT 1 FROM public.delivery_notes WHERE id = test.dn_id AND status = 'received') THEN
    RAISE EXCEPTION 'Parent-only ordinary receipt was denied';
  END IF;
  FOR test IN SELECT suffix, kind, dn_id, line_id, exception_id, batch_code FROM acceptance_expiration_cases
    WHERE suffix IN ('-denied-exception', '-denied-overage') ORDER BY suffix
  LOOP
    BEGIN
      IF test.kind = 'exception' THEN
        PERFORM public.accept_delivery_note_receiving_exception(context.company_id, context.business_unit_id,
          context.actor_id, test.dn_id, test.exception_id, NULL);
      ELSE
        PERFORM public.accept_delivery_note_receiving_overage(context.company_id, context.business_unit_id,
          context.actor_id, test.dn_id, test.line_id, NULL);
      END IF;
      RAISE EXCEPTION 'Operation-denied acceptance unexpectedly succeeded';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    IF EXISTS (SELECT 1 FROM public.item_batches WHERE warehouse_id = context.destination_warehouse_id
      AND batch_code = test.batch_code) THEN RAISE EXCEPTION 'Operation-denied acceptance left inventory'; END IF;
  END LOOP;
  RAISE NOTICE 'Passed authenticated exception/overage category defaults, recorded dates, source date/NULL, existing preservation, conflict/late rollback, private helper, and parent-only versus child-gated receiving';
END $$;
RESET ROLE;
DO $$ BEGIN
  IF has_function_privilege('anon', 'public.accept_delivery_note_receiving_exception(uuid,uuid,uuid,uuid,uuid,text)', 'EXECUTE')
    OR has_function_privilege('anon', 'public.accept_delivery_note_receiving_overage(uuid,uuid,uuid,uuid,uuid,text)', 'EXECUTE')
    OR has_function_privilege('authenticated', 'public.post_delivery_note_receiving_batch(uuid,uuid,uuid,uuid,text,timestamptz,date,numeric,uuid,boolean)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Receiving entry-point or private writer execution grants are too broad';
  END IF;
END $$;
ROLLBACK;
