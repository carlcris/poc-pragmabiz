-- LOCAL Supabase only. All fixtures, postings, and failure hooks roll back.
-- Tests unexpected-item acceptance against a NULL-header, two-source DN.
\set ON_ERROR_STOP on
BEGIN;

CREATE TEMP TABLE multi_source_exception_context ON COMMIT DROP AS
SELECT actor.id AS actor_id, actor.company_id, source.business_unit_id,
  line.item_id AS expected_item_id, item.uom_id, line.sr_id, line.sr_item_id,
  source.id AS first_warehouse_id, gen_random_uuid() AS second_warehouse_id,
  gen_random_uuid() AS destination_warehouse_id,
  'DN-MULTI-EX-' || left(gen_random_uuid()::TEXT, 8) AS prefix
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
  IF NOT EXISTS (SELECT 1 FROM multi_source_exception_context) THEN
    RAISE EXCEPTION 'Test requires an existing pick and an authorized receiving reviewer';
  END IF;
END $$;

CREATE TEMP TABLE multi_source_exception_cases ON COMMIT DROP AS
SELECT fixture.kind, gen_random_uuid() AS item_id, gen_random_uuid() AS dn_id,
  gen_random_uuid() AS exception_id, gen_random_uuid() AS first_line_id,
  gen_random_uuid() AS second_line_id, context.prefix || '-' || fixture.kind AS batch_code
FROM multi_source_exception_context context CROSS JOIN (VALUES
  ('second-source-only'), ('same-identity'), ('conflicting-identity'), ('late-rollback')
) fixture(kind);

INSERT INTO public.warehouses(id, company_id, business_unit_id, warehouse_code, warehouse_name,
  is_active, created_by, updated_by)
SELECT location.id, context.company_id, context.business_unit_id,
  context.prefix || '-' || location.suffix, 'Multi-source exception ' || location.suffix,
  TRUE, context.actor_id, context.actor_id
FROM multi_source_exception_context context CROSS JOIN LATERAL (VALUES
  (context.second_warehouse_id, 'second'), (context.destination_warehouse_id, 'destination')
) location(id, suffix);
-- No destination location/aggregate exists initially. Failed reviews must undo their creation.
INSERT INTO public.items(id, company_id, item_code, item_name, item_type, uom_id,
  is_active, is_stock_item, track_batch, created_by, updated_by)
SELECT fixture.item_id, context.company_id, context.prefix || '-' || fixture.kind,
  'Unexpected multi-source ' || fixture.kind, 'product', context.uom_id,
  TRUE, TRUE, TRUE, context.actor_id, context.actor_id
FROM multi_source_exception_cases fixture CROSS JOIN multi_source_exception_context context;
INSERT INTO public.item_batches(company_id, item_id, warehouse_id, batch_code, received_at,
  expiration_date, qty_on_hand, qty_reserved, created_by, updated_by)
SELECT context.company_id, fixture.item_id, context.second_warehouse_id, fixture.batch_code,
  TIMESTAMPTZ '2020-02-29 11:00:00+00', DATE '2030-05-17', 10, 0,
  context.actor_id, context.actor_id
FROM multi_source_exception_cases fixture CROSS JOIN multi_source_exception_context context;
INSERT INTO public.item_batches(company_id, item_id, warehouse_id, batch_code, received_at,
  expiration_date, qty_on_hand, qty_reserved, created_by, updated_by)
SELECT context.company_id, fixture.item_id, context.first_warehouse_id, fixture.batch_code,
  CASE WHEN fixture.kind = 'conflicting-identity' THEN TIMESTAMPTZ '2020-03-01 11:00:00+00'
    ELSE TIMESTAMPTZ '2020-02-29 11:00:00+00' END,
  DATE '2030-05-17', 10, 0, context.actor_id, context.actor_id
FROM multi_source_exception_cases fixture CROSS JOIN multi_source_exception_context context
WHERE fixture.kind IN ('same-identity', 'conflicting-identity');
INSERT INTO public.delivery_notes(id, company_id, business_unit_id, status,
  requesting_warehouse_id, fulfilling_warehouse_id, requesting_business_unit_id,
  fulfilling_business_unit_id, fulfillment_mode, receiving_completed_at, created_by, updated_by)
SELECT fixture.dn_id, context.company_id, context.business_unit_id, 'received',
  context.destination_warehouse_id, NULL, context.business_unit_id, context.business_unit_id,
  'transfer_to_store', TIMESTAMPTZ '2026-11-27 19:00:00+00', context.actor_id, context.actor_id
FROM multi_source_exception_cases fixture CROSS JOIN multi_source_exception_context context;
INSERT INTO public.delivery_note_items(id, company_id, dn_id, sr_id, sr_item_id, item_id, uom_id,
  allocated_qty, picked_qty, dispatched_qty, received_qty, requesting_warehouse_id, fulfilling_warehouse_id)
SELECT source.line_id, context.company_id, fixture.dn_id, context.sr_id, context.sr_item_id,
  context.expected_item_id, context.uom_id, 1, 1, 1, 1,
  context.destination_warehouse_id, source.warehouse_id
FROM multi_source_exception_cases fixture CROSS JOIN multi_source_exception_context context
CROSS JOIN LATERAL (VALUES
  (fixture.first_line_id, context.first_warehouse_id),
  (fixture.second_line_id, context.second_warehouse_id)
) source(line_id, warehouse_id);
INSERT INTO public.delivery_note_receiving_exceptions(id, company_id, business_unit_id, dn_id,
  item_id, uom_id, box_id, qr_code, qr_qty, accepted_qty, batch_number, status, scanned_by, scanned_at)
SELECT fixture.exception_id, context.company_id, context.business_unit_id, fixture.dn_id,
  fixture.item_id, context.uom_id, fixture.batch_code, 'MULTI-SOURCE-EXCEPTION-QR', 1, 1,
  fixture.batch_code, 'pending_review', context.actor_id, TIMESTAMPTZ '2026-11-27 09:00:00+00'
FROM multi_source_exception_cases fixture CROSS JOIN multi_source_exception_context context;

CREATE FUNCTION pg_temp.multi_source_exception_snapshot(p_item_id UUID) RETURNS JSONB
LANGUAGE sql AS $$
SELECT jsonb_build_object(
  'aggregate', (SELECT jsonb_agg(jsonb_build_array(stock.id, stock.current_stock, stock.reserved_stock,
      stock.default_location_id, stock.updated_at) ORDER BY stock.id)
    FROM public.item_warehouse stock WHERE stock.item_id = p_item_id),
  'batches', (SELECT jsonb_agg(jsonb_build_array(batch.id, batch.warehouse_id, batch.batch_code,
      batch.received_at, batch.expiration_date, batch.qty_on_hand, batch.qty_reserved, batch.updated_at) ORDER BY batch.id)
    FROM public.item_batches batch WHERE batch.item_id = p_item_id),
  'placements', (SELECT jsonb_agg(jsonb_build_array(placement.id, placement.location_id,
      placement.item_batch_id, placement.qty_on_hand, placement.qty_reserved, placement.updated_at) ORDER BY placement.id)
    FROM public.item_batch_locations placement WHERE placement.item_id = p_item_id),
  'destinationLocations', (SELECT jsonb_agg(jsonb_build_array(location.id, location.code, location.name,
      location.updated_at) ORDER BY location.id) FROM public.warehouse_locations location
    WHERE location.warehouse_id = context.destination_warehouse_id),
  'tasks', (SELECT jsonb_agg(jsonb_build_array(task.id, task.status, task.quantity,
      task.pending_quantity, task.posted_quantity, task.updated_at) ORDER BY task.id)
    FROM public.putaway_tasks task WHERE task.item_id = p_item_id),
  'transactions', (SELECT jsonb_agg(jsonb_build_array(transaction.id, transaction.status,
      transaction.reference_id) ORDER BY transaction.id) FROM public.stock_transactions transaction
    WHERE transaction.reference_id = fixture.exception_id),
  'transactionLines', (SELECT jsonb_agg(jsonb_build_array(line.id, line.transaction_id, line.quantity,
      line.qty_before, line.qty_after) ORDER BY line.id)
    FROM public.stock_transaction_items line WHERE line.item_id = p_item_id),
  'review', (SELECT jsonb_build_array(exception.status, exception.reviewed_by,
      exception.reviewed_at, exception.updated_at, exception.notes)
    FROM public.delivery_note_receiving_exceptions exception WHERE exception.id = fixture.exception_id),
  'numberingCounters', (SELECT jsonb_agg(jsonb_build_array(sequence.code_prefix, sequence.last_number)
      ORDER BY sequence.code_prefix) FROM public.document_code_sequences sequence
    WHERE sequence.company_id = context.company_id
      AND (sequence.code_prefix = 'ST'
        OR sequence.code_prefix LIKE 'warehouse-location:' || context.destination_warehouse_id::TEXT || ':%'))
)
FROM multi_source_exception_context context
JOIN multi_source_exception_cases fixture ON fixture.item_id = p_item_id;
$$;
CREATE FUNCTION pg_temp.fail_multi_source_exception_review() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  IF current_setting('test.fail_multi_source_exception', TRUE) = 'on' THEN
    IF NOT EXISTS (SELECT 1 FROM public.stock_transactions WHERE reference_id = NEW.id)
       OR NOT EXISTS (SELECT 1 FROM public.item_batch_locations placement
         JOIN public.delivery_notes note ON note.requesting_warehouse_id = placement.warehouse_id
         WHERE note.id = NEW.dn_id AND placement.item_id = NEW.item_id AND placement.qty_on_hand > 0) THEN
      RAISE EXCEPTION 'Failure hook must run after transaction and destination stock writes';
    END IF;
    RAISE EXCEPTION 'FORCED_MULTI_SOURCE_EXCEPTION_FAILURE';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER multi_source_exception_failure BEFORE UPDATE ON public.delivery_note_receiving_exceptions
FOR EACH ROW EXECUTE FUNCTION pg_temp.fail_multi_source_exception_review();
GRANT SELECT ON multi_source_exception_context, multi_source_exception_cases TO authenticated;
SELECT set_config('request.jwt.claim.sub', actor_id::TEXT, TRUE),
  set_config('request.jwt.claim.role', 'authenticated', TRUE),
  set_config('request.jwt.claims', jsonb_build_object('sub', actor_id, 'role', 'authenticated',
    'current_business_unit_id', business_unit_id)::TEXT, TRUE)
FROM multi_source_exception_context;
SET LOCAL ROLE authenticated;
DO $$
DECLARE context RECORD; fixture RECORD; before_snapshot JSONB; source_quantity NUMERIC;
BEGIN
  SELECT actor_id, company_id, business_unit_id, first_warehouse_id, second_warehouse_id,
    destination_warehouse_id INTO STRICT context FROM multi_source_exception_context;
  -- Check failures first: destination aggregate and fallback location are still absent.
  FOR fixture IN SELECT kind, item_id, dn_id, exception_id FROM multi_source_exception_cases
    WHERE kind IN ('conflicting-identity', 'late-rollback') ORDER BY kind
  LOOP
    before_snapshot := pg_temp.multi_source_exception_snapshot(fixture.item_id);
    PERFORM set_config('test.fail_multi_source_exception',
      CASE WHEN fixture.kind = 'late-rollback' THEN 'on' ELSE 'off' END, TRUE);
    BEGIN
      PERFORM public.accept_delivery_note_receiving_exception(context.company_id,
        context.business_unit_id, context.actor_id, fixture.dn_id, fixture.exception_id, NULL);
      RAISE EXCEPTION 'Expected multi-source acceptance failure did not occur';
    EXCEPTION WHEN raise_exception THEN
      IF SQLERRM <> (CASE WHEN fixture.kind = 'conflicting-identity'
        THEN 'DELIVERY_NOTE_RECEIVING_LINE_AMBIGUOUS' ELSE 'FORCED_MULTI_SOURCE_EXCEPTION_FAILURE' END)
      THEN RAISE; END IF;
    END;
    PERFORM set_config('test.fail_multi_source_exception', 'off', TRUE);
    IF before_snapshot IS DISTINCT FROM pg_temp.multi_source_exception_snapshot(fixture.item_id) THEN
      RAISE EXCEPTION 'Failed % acceptance left stock, location, task, posting or review writes', fixture.kind;
    END IF;
    RAISE NOTICE 'PASS: multi-source exception % leaves full snapshot unchanged', fixture.kind;
  END LOOP;
  FOR fixture IN SELECT kind, item_id, dn_id, exception_id, batch_code FROM multi_source_exception_cases
    WHERE kind IN ('second-source-only', 'same-identity') ORDER BY kind
  LOOP
    SELECT SUM(qty_on_hand) INTO source_quantity FROM public.item_batches
    WHERE item_id = fixture.item_id AND warehouse_id IN (context.first_warehouse_id, context.second_warehouse_id);
    PERFORM public.accept_delivery_note_receiving_exception(context.company_id,
      context.business_unit_id, context.actor_id, fixture.dn_id, fixture.exception_id, 'test accepted');
    IF NOT EXISTS (SELECT 1 FROM public.item_batches batch
      WHERE batch.item_id = fixture.item_id AND batch.warehouse_id = context.destination_warehouse_id
        AND batch.batch_code = fixture.batch_code AND batch.qty_on_hand = 1
        AND batch.received_at = TIMESTAMPTZ '2020-02-29 11:00:00+00'
        AND batch.expiration_date = DATE '2030-05-17')
      OR (SELECT current_stock FROM public.item_warehouse WHERE item_id = fixture.item_id
          AND warehouse_id = context.destination_warehouse_id) IS DISTINCT FROM 1::NUMERIC
      OR (SELECT status FROM public.delivery_note_receiving_exceptions WHERE id = fixture.exception_id) <> 'accepted'
      OR (SELECT COUNT(*) FROM public.stock_transactions WHERE reference_id = fixture.exception_id) <> 1
      OR (SELECT SUM(qty_on_hand) FROM public.item_batches WHERE item_id = fixture.item_id
          AND warehouse_id IN (context.first_warehouse_id, context.second_warehouse_id)) <> source_quantity THEN
      RAISE EXCEPTION 'Multi-source % failed original batch identity, one-posting or review invariant', fixture.kind;
    END IF;
    RAISE NOTICE 'PASS: multi-source exception % preserves original identity and posts once', fixture.kind;
  END LOOP;
END $$;
RESET ROLE;
SET CONSTRAINTS ALL IMMEDIATE;
ROLLBACK;
