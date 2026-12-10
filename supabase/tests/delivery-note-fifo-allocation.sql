-- LOCAL seeded Supabase only. Requires the PM301MR000 FIFO seed fixture.
-- The persistent seed contains stock only; requests, delivery notes, reservations,
-- failure hooks and all other records made by this test roll back.
-- docker exec -i supabase_db_backend psql -X -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/tests/delivery-note-fifo-allocation.sql
\set ON_ERROR_STOP on
BEGIN;

CREATE TEMP TABLE dn_fifo_context ON COMMIT DROP AS
SELECT actor.id AS actor_id, first_warehouse.company_id,
  first_warehouse.business_unit_id, requesting.id AS requesting_business_unit_id,
  first_warehouse.id AS first_warehouse_id, second_warehouse.id AS second_warehouse_id,
  foreign_warehouse.id AS foreign_warehouse_id, seed_item.id AS seed_item_id,
  seed_item.uom_id, seed_unit.id AS seed_unit_option_id,
  gen_random_uuid() AS first_location_id, gen_random_uuid() AS second_location_id,
  gen_random_uuid() AS foreign_location_id,
  'DN-FIFO-' || left(gen_random_uuid()::TEXT, 8) AS prefix
FROM public.warehouses first_warehouse
JOIN public.warehouses second_warehouse
  ON second_warehouse.company_id = first_warehouse.company_id
 AND second_warehouse.business_unit_id = first_warehouse.business_unit_id
 AND second_warehouse.warehouse_code = 'WH-BU02'
 AND second_warehouse.is_active IS TRUE AND second_warehouse.deleted_at IS NULL
JOIN public.items seed_item ON seed_item.company_id = first_warehouse.company_id
 AND seed_item.item_code = 'PM301MR000' AND seed_item.is_active IS TRUE
 AND seed_item.deleted_at IS NULL
JOIN public.item_unit_options seed_unit ON seed_unit.item_id = seed_item.id
 AND seed_unit.company_id = seed_item.company_id AND seed_unit.qty_per_unit = 72
 AND seed_unit.is_active IS TRUE AND seed_unit.deleted_at IS NULL
JOIN public.users actor ON actor.company_id = first_warehouse.company_id
 AND actor.is_active IS TRUE AND actor.deleted_at IS NULL
JOIN public.user_business_unit_access access_row ON access_row.user_id = actor.id
 AND access_row.business_unit_id = first_warehouse.business_unit_id
JOIN public.business_units requesting ON requesting.company_id = first_warehouse.company_id
 AND requesting.id <> first_warehouse.business_unit_id AND requesting.is_active IS TRUE
JOIN public.warehouses foreign_warehouse ON foreign_warehouse.company_id = first_warehouse.company_id
 AND foreign_warehouse.business_unit_id = requesting.id
 AND foreign_warehouse.is_active IS TRUE AND foreign_warehouse.deleted_at IS NULL
WHERE first_warehouse.warehouse_code = 'WH-BU01' AND first_warehouse.is_active IS TRUE
  AND first_warehouse.deleted_at IS NULL
  AND public.user_has_permission(actor.id, 'stock_requests', 'edit', first_warehouse.business_unit_id)
ORDER BY actor.id, requesting.id, foreign_warehouse.id, seed_unit.id LIMIT 1;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM dn_fifo_context) THEN
    RAISE EXCEPTION 'FIFO test requires the local PM301MR000 box fixture, WH-BU01/02, a second BU warehouse and an authorized user';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.item_batches batch JOIN dn_fifo_context context
      ON batch.item_id = context.seed_item_id AND batch.warehouse_id = context.second_warehouse_id
    JOIN public.item_batch_locations location ON location.item_batch_id = batch.id
    WHERE batch.batch_code = 'Z551' AND batch.qty_on_hand = 0
      AND location.qty_on_hand = 0 AND location.deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'FIFO test requires the seeded zero-stock Z551 batch and its location row';
  END IF;
END $$;

CREATE TEMP TABLE dn_fifo_cases (
  kind TEXT PRIMARY KEY, item_id UUID NOT NULL, unit_option_id UUID NOT NULL,
  requested_qty NUMERIC(20,2) NOT NULL, request_count INTEGER NOT NULL DEFAULT 1,
  expected_warehouses JSONB NOT NULL
) ON COMMIT DROP;
INSERT INTO dn_fifo_cases(kind, item_id, unit_option_id, requested_qty, request_count, expected_warehouses)
SELECT 'seeded_reproduction', seed_item_id, seed_unit_option_id, 1, 1,
  '{"WH-BU01":1}'::JSONB FROM dn_fifo_context;
INSERT INTO dn_fifo_cases(kind, item_id, unit_option_id, requested_qty, request_count, expected_warehouses)
SELECT fixture.kind, gen_random_uuid(), gen_random_uuid(), fixture.requested_qty,
  fixture.request_count, fixture.expected_warehouses::JSONB
FROM (VALUES
  ('depleted_old_source', 1, 1, '{"WH-BU01":1}'),
  ('reserved_old_source', 1, 1, '{"WH-BU01":1}'),
  ('partial_box_old_source', 1, 1, '{"WH-BU01":1}'),
  ('interleaved_dates', 2, 1, '{"WH-BU01":1,"WH-BU02":1}'),
  ('same_warehouse_sources', 2, 1, '{"WH-BU01":2}'),
  ('warehouse_capacity', 2, 1, '{"WH-BU01":1,"WH-BU02":1}'),
  ('selected_batch', 1, 1, '{"WH-BU02":1}'),
  ('foreign_business_unit', 1, 1, '{"WH-BU01":1}'),
  ('same_item_two_requests', 1, 2, '{"WH-BU01":1,"WH-BU02":1}'),
  ('mixed_auto_before_pin', 1, 2, '{"WH-BU01":1,"WH-BU02":1}'),
  ('mixed_pin_before_auto', 1, 2, '{"WH-BU01":1,"WH-BU02":1}'),
  ('duplicate_batch_identity', 1, 2, '{"WH-BU01":1,"WH-BU02":1}'),
  ('combined_short_pick', 3, 1, '{"WH-BU01":2,"WH-BU02":1}'),
  ('rollback_after_writes', 1, 1, '{}')
) fixture(kind, requested_qty, request_count, expected_warehouses);

CREATE TEMP TABLE dn_fifo_sources (
  kind TEXT NOT NULL, warehouse_key TEXT NOT NULL, batch_key TEXT NOT NULL,
  received_at TIMESTAMPTZ NOT NULL, on_hand NUMERIC(20,2) NOT NULL,
  reserved NUMERIC(20,2) NOT NULL DEFAULT 0, batch_id UUID NOT NULL DEFAULT gen_random_uuid(),
  PRIMARY KEY (kind, batch_key)
) ON COMMIT DROP;
INSERT INTO dn_fifo_sources(kind, warehouse_key, batch_key, received_at, on_hand, reserved) VALUES
  ('depleted_old_source', 'second', 'zero-old', '2020-01-01', 0, 0),
  ('depleted_old_source', 'first', 'usable-old', '2021-03-01', 144, 0),
  ('depleted_old_source', 'second', 'usable-new', '2021-04-01', 144, 0),
  ('reserved_old_source', 'second', 'reserved-old', '2020-01-01', 72, 72),
  ('reserved_old_source', 'first', 'usable-old', '2021-03-01', 144, 0),
  ('reserved_old_source', 'second', 'usable-new', '2021-04-01', 144, 0),
  ('partial_box_old_source', 'second', 'partial-old', '2020-01-01', 71, 0),
  ('partial_box_old_source', 'first', 'usable-old', '2021-03-01', 144, 0),
  ('partial_box_old_source', 'second', 'usable-new', '2021-04-01', 144, 0),
  ('interleaved_dates', 'first', 'january', '2021-01-01', 72, 0),
  ('interleaved_dates', 'first', 'december', '2021-12-01', 648, 0),
  ('interleaved_dates', 'second', 'february', '2021-02-01', 648, 0),
  ('same_warehouse_sources', 'first', 'january', '2021-01-01', 72, 0),
  ('same_warehouse_sources', 'first', 'february', '2021-02-01', 72, 0),
  ('same_warehouse_sources', 'second', 'march', '2021-03-01', 144, 0),
  ('warehouse_capacity', 'first', 'january', '2021-01-01', 144, 0),
  ('warehouse_capacity', 'second', 'february', '2021-02-01', 144, 0),
  ('mixed_auto_before_pin', 'first', 'january', '2021-01-01', 72, 0),
  ('mixed_auto_before_pin', 'second', 'february', '2021-02-01', 72, 0),
  ('mixed_pin_before_auto', 'first', 'january', '2021-01-01', 72, 0),
  ('mixed_pin_before_auto', 'second', 'february', '2021-02-01', 72, 0),
  ('duplicate_batch_identity', 'first', 'january', '2021-01-01', 72, 0),
  ('duplicate_batch_identity', 'second', 'february', '2021-02-01', 72, 0),
  ('combined_short_pick', 'first', 'january', '2021-01-01', 144, 0),
  ('combined_short_pick', 'second', 'february', '2021-02-01', 72, 0),
  ('selected_batch', 'first', 'january', '2021-01-01', 144, 0),
  ('selected_batch', 'second', 'selected-april', '2021-04-01', 144, 0),
  ('foreign_business_unit', 'foreign', 'foreign-old', '2020-01-01', 720, 0),
  ('foreign_business_unit', 'first', 'usable-old', '2021-03-01', 144, 0),
  ('foreign_business_unit', 'second', 'usable-new', '2021-04-01', 144, 0),
  ('same_item_two_requests', 'first', 'january', '2021-01-01', 72, 0),
  ('same_item_two_requests', 'first', 'december', '2021-12-01', 648, 0),
  ('same_item_two_requests', 'second', 'february', '2021-02-01', 648, 0),
  ('rollback_after_writes', 'first', 'january', '2021-01-01', 144, 0),
  ('rollback_after_writes', 'second', 'february', '2021-02-01', 144, 0);

CREATE TEMP TABLE dn_fifo_locations ON COMMIT DROP AS
SELECT location.warehouse_key, location.warehouse_id, location.location_id
FROM dn_fifo_context context CROSS JOIN LATERAL (VALUES
  ('first', context.first_warehouse_id, context.first_location_id),
  ('second', context.second_warehouse_id, context.second_location_id),
  ('foreign', context.foreign_warehouse_id, context.foreign_location_id)
) location(warehouse_key, warehouse_id, location_id);

INSERT INTO public.items(id, company_id, item_code, item_name, item_type, uom_id,
  is_active, created_by, updated_by)
SELECT fixture.item_id, context.company_id, context.prefix || '-' || fixture.kind,
  'Delivery FIFO ' || fixture.kind, 'product', context.uom_id, TRUE, context.actor_id, context.actor_id
FROM dn_fifo_cases fixture CROSS JOIN dn_fifo_context context WHERE fixture.kind <> 'seeded_reproduction';
INSERT INTO public.item_unit_options(id, company_id, item_id, uom_id, qty_per_unit, created_by, updated_by)
SELECT fixture.unit_option_id, context.company_id, fixture.item_id, context.uom_id, 72,
  context.actor_id, context.actor_id
FROM dn_fifo_cases fixture CROSS JOIN dn_fifo_context context WHERE fixture.kind <> 'seeded_reproduction';
INSERT INTO public.warehouse_locations(id, company_id, warehouse_id, name, location_type,
  is_active, is_storable, is_pickable, created_by, updated_by)
SELECT location.location_id, context.company_id, location.warehouse_id,
  context.prefix || '-' || location.warehouse_key, 'bin', TRUE, TRUE, TRUE, context.actor_id, context.actor_id
FROM dn_fifo_locations location CROSS JOIN dn_fifo_context context;
INSERT INTO public.item_warehouse(company_id, item_id, warehouse_id, current_stock, reserved_stock)
SELECT context.company_id, fixture.item_id, location.warehouse_id, SUM(source.on_hand),
  SUM(source.reserved) + CASE WHEN fixture.kind = 'warehouse_capacity' AND source.warehouse_key = 'first'
    THEN 72 ELSE 0 END
FROM dn_fifo_sources source JOIN dn_fifo_cases fixture ON fixture.kind = source.kind
JOIN dn_fifo_locations location ON location.warehouse_key = source.warehouse_key
CROSS JOIN dn_fifo_context context
GROUP BY context.company_id, fixture.item_id, location.warehouse_id, fixture.kind, source.warehouse_key;
INSERT INTO public.item_batches(id, company_id, item_id, warehouse_id, batch_code, received_at,
  qty_on_hand, qty_reserved, created_by, updated_by)
SELECT source.batch_id, context.company_id, fixture.item_id, location.warehouse_id,
  context.prefix || '-' || source.kind || '-' || CASE WHEN source.kind = 'duplicate_batch_identity' THEN 'SAME' ELSE source.batch_key END, source.received_at,
  source.on_hand, source.reserved, context.actor_id, context.actor_id
FROM dn_fifo_sources source JOIN dn_fifo_cases fixture ON fixture.kind = source.kind
JOIN dn_fifo_locations location ON location.warehouse_key = source.warehouse_key CROSS JOIN dn_fifo_context context;
INSERT INTO public.item_batch_locations(company_id, item_id, warehouse_id, item_batch_id,
  location_id, qty_on_hand, qty_reserved)
SELECT context.company_id, fixture.item_id, location.warehouse_id, source.batch_id,
  location.location_id, source.on_hand, source.reserved
FROM dn_fifo_sources source JOIN dn_fifo_cases fixture ON fixture.kind = source.kind
JOIN dn_fifo_locations location ON location.warehouse_key = source.warehouse_key CROSS JOIN dn_fifo_context context;

CREATE TEMP TABLE dn_fifo_lines ON COMMIT DROP AS
SELECT fixture.kind, fixture.item_id, fixture.unit_option_id, fixture.requested_qty,
  gen_random_uuid() AS request_id, (left(fixture.item_id::TEXT, 24) || lpad(sequence.number::TEXT, 12, '0'))::UUID AS line_id, sequence.number
FROM dn_fifo_cases fixture CROSS JOIN LATERAL generate_series(1, fixture.request_count) sequence(number);
INSERT INTO dn_fifo_lines(kind, item_id, unit_option_id, requested_qty, request_id, line_id, number)
SELECT 'same_warehouse_sources_add', item_id, unit_option_id, 1, gen_random_uuid(), gen_random_uuid(), 1
FROM dn_fifo_cases WHERE kind = 'same_warehouse_sources';
INSERT INTO public.stock_requests(id, company_id, business_unit_id, fulfilling_business_unit_id,
  required_date, status, requested_by_user_id, created_by, updated_by)
SELECT line.request_id, context.company_id, context.requesting_business_unit_id,
  context.business_unit_id, CURRENT_DATE, 'approved', context.actor_id, context.actor_id, context.actor_id
FROM dn_fifo_lines line CROSS JOIN dn_fifo_context context;
INSERT INTO public.stock_request_items(id, stock_request_id, item_id, requested_qty,
  uom_id, item_unit_option_id, selected_item_batch_id)
SELECT line.line_id, line.request_id, line.item_id, line.requested_qty,
  unit_option.uom_id, line.unit_option_id,
  CASE WHEN line.kind = 'selected_batch' THEN (
    SELECT source.batch_id FROM dn_fifo_sources source
    WHERE source.kind = line.kind AND source.batch_key = 'selected-april'
  ) WHEN (line.kind = 'mixed_auto_before_pin' AND line.number = 2)
      OR (line.kind = 'mixed_pin_before_auto' AND line.number = 1) THEN (
    SELECT source.batch_id FROM dn_fifo_sources source
    WHERE source.kind = line.kind AND source.batch_key = 'january'
  ) END
FROM dn_fifo_lines line JOIN public.item_unit_options unit_option ON unit_option.id = line.unit_option_id;

CREATE TEMP TABLE dn_fifo_empty_scope ON COMMIT DROP AS
SELECT gen_random_uuid() AS location_id, second_warehouse_id AS warehouse_id FROM dn_fifo_context;
INSERT INTO public.warehouse_locations(id, company_id, warehouse_id, name, location_type, is_active, is_storable, is_pickable)
SELECT scope.location_id, context.company_id, scope.warehouse_id, context.prefix || '-empty', 'bin', TRUE, TRUE, TRUE
FROM dn_fifo_empty_scope scope CROSS JOIN dn_fifo_context context;

CREATE FUNCTION pg_temp.fail_combined_receiving_scan() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF current_setting('test.fail_combined_scan', TRUE) = 'on' THEN
    RAISE EXCEPTION 'FORCED_COMBINED_SCAN_FAILURE';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER dn_fifo_receiving_failure AFTER INSERT ON public.delivery_note_item_receiving_scans
FOR EACH ROW EXECUTE FUNCTION pg_temp.fail_combined_receiving_scan();

CREATE FUNCTION pg_temp.dn_fifo_snapshot(p_item_id UUID) RETURNS JSONB LANGUAGE sql AS $$
SELECT jsonb_build_object(
  'requests', (SELECT jsonb_agg(jsonb_build_array(request.id, request.status, request.updated_at) ORDER BY request.id)
    FROM public.stock_requests request JOIN dn_fifo_lines fixture ON fixture.request_id = request.id
    WHERE fixture.item_id = p_item_id),
  'notes', (SELECT jsonb_agg(jsonb_build_array(note.id, note.status, note.updated_at) ORDER BY note.id)
    FROM public.delivery_notes note JOIN public.delivery_note_items line ON line.dn_id = note.id
    WHERE line.item_id = p_item_id),
  'sources', (SELECT jsonb_agg(jsonb_build_array(source.dn_id, source.sr_id) ORDER BY source.dn_id, source.sr_id)
    FROM public.delivery_note_sources source JOIN dn_fifo_lines fixture ON fixture.request_id = source.sr_id
    WHERE fixture.item_id = p_item_id),
  'lines', (SELECT jsonb_agg(jsonb_build_array(line.id, line.dn_id, line.allocated_qty) ORDER BY line.id)
    FROM public.delivery_note_items line WHERE line.item_id = p_item_id),
  'stock', (SELECT jsonb_agg(jsonb_build_array(stock.id, stock.current_stock, stock.reserved_stock, stock.updated_at) ORDER BY stock.id)
    FROM public.item_warehouse stock WHERE stock.item_id = p_item_id),
  'reservations', (SELECT jsonb_agg(jsonb_build_array(reservation.id, reservation.quantity, reservation.status) ORDER BY reservation.id)
    FROM public.inventory_reservations reservation WHERE reservation.item_id = p_item_id)
);
$$;
CREATE FUNCTION pg_temp.fail_dn_fifo_after_writes() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF current_setting('test.fail_dn_fifo', TRUE) = 'on'
    AND NEW.item_id IN (SELECT item_id FROM dn_fifo_cases WHERE kind = 'rollback_after_writes')
    AND NEW.reserved_stock > OLD.reserved_stock THEN
    IF NOT EXISTS (SELECT 1 FROM public.delivery_note_items line WHERE line.item_id = NEW.item_id)
      OR NOT EXISTS (SELECT 1 FROM public.inventory_reservations reservation WHERE reservation.item_id = NEW.item_id) THEN
      RAISE EXCEPTION 'FIFO failure hook ran before delivery line and reservation writes';
    END IF;
    RAISE EXCEPTION 'FORCED_DN_FIFO_FAILURE';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER dn_fifo_failure AFTER UPDATE ON public.item_warehouse
FOR EACH ROW EXECUTE FUNCTION pg_temp.fail_dn_fifo_after_writes();
CREATE TEMP TABLE dn_fifo_results(case_name TEXT PRIMARY KEY, passed BOOLEAN NOT NULL, detail TEXT NOT NULL)
ON COMMIT DROP;
GRANT SELECT ON dn_fifo_context, dn_fifo_cases, dn_fifo_sources, dn_fifo_locations, dn_fifo_lines, dn_fifo_empty_scope TO authenticated;
GRANT SELECT, INSERT ON dn_fifo_results TO authenticated;
SELECT set_config('request.jwt.claim.sub', actor_id::TEXT, TRUE),
  set_config('request.jwt.claim.role', 'authenticated', TRUE),
  set_config('request.jwt.claims', jsonb_build_object('sub', actor_id, 'role', 'authenticated',
    'current_business_unit_id', business_unit_id)::TEXT, TRUE)
FROM dn_fifo_context;
SET LOCAL ROLE authenticated;

DO $$
DECLARE context RECORD; fixture RECORD; payload JSONB; result JSONB;
  actual_warehouses JSONB; before_snapshot JSONB; expected_total NUMERIC; actual_total NUMERIC;
BEGIN
  SELECT actor_id, company_id, business_unit_id, prefix INTO STRICT context FROM dn_fifo_context;
  FOR fixture IN SELECT kind, item_id, requested_qty, request_count, expected_warehouses
    FROM dn_fifo_cases ORDER BY kind
  LOOP
    BEGIN
      SELECT jsonb_agg(jsonb_build_object('sr_item_id', line_id, 'allocated_qty', requested_qty) ORDER BY line_id)
      INTO payload FROM dn_fifo_lines WHERE kind = fixture.kind;
      IF fixture.kind = 'rollback_after_writes' THEN
        before_snapshot := pg_temp.dn_fifo_snapshot(fixture.item_id);
        PERFORM set_config('test.fail_dn_fifo', 'on', TRUE);
        BEGIN
          PERFORM public.create_delivery_notes_transactionally(context.company_id, context.actor_id,
            context.business_unit_id, 'transfer_to_store', context.prefix || '-' || fixture.kind, NULL, payload);
          RAISE EXCEPTION 'Expected forced FIFO failure was not raised';
        EXCEPTION WHEN raise_exception THEN
          IF SQLERRM <> 'FORCED_DN_FIFO_FAILURE' THEN RAISE; END IF;
        END;
        PERFORM set_config('test.fail_dn_fifo', 'off', TRUE);
        IF pg_temp.dn_fifo_snapshot(fixture.item_id) IS DISTINCT FROM before_snapshot THEN
          RAISE EXCEPTION 'Forced failure left workflow or reservation changes';
        END IF;
      ELSE
        result := public.create_delivery_notes_transactionally(context.company_id, context.actor_id,
          context.business_unit_id, 'transfer_to_store', context.prefix || '-' || fixture.kind, NULL, payload);
        SELECT COALESCE(jsonb_object_agg(allocated.warehouse_code, allocated.quantity), '{}'::JSONB)
        INTO actual_warehouses
        FROM (
          SELECT warehouse.warehouse_code, SUM(line.allocated_qty) AS quantity
          FROM public.delivery_note_items line
          JOIN public.warehouses warehouse ON warehouse.id = line.fulfilling_warehouse_id
          JOIN dn_fifo_lines request_line ON request_line.line_id = line.sr_item_id
          WHERE request_line.kind = fixture.kind GROUP BY warehouse.warehouse_code
        ) allocated;
        IF actual_warehouses IS DISTINCT FROM fixture.expected_warehouses THEN
          RAISE EXCEPTION 'Expected warehouses %, got %', fixture.expected_warehouses, actual_warehouses;
        END IF;
        IF jsonb_array_length(result -> 'deliveryNotes') <> 1 THEN
          RAISE EXCEPTION 'Expected one delivery note across chosen warehouses, got %', result;
        END IF;
        IF (SELECT COUNT(*) FROM public.delivery_note_sources source
            WHERE source.dn_id = (result -> 'deliveryNotes' -> 0 ->> 'deliveryNoteId')::UUID)
           <> fixture.request_count THEN
          RAISE EXCEPTION 'Combined DN must retain every selected SR source';
        END IF;
        IF (SELECT fulfilling_warehouse_id IS NOT NULL FROM public.delivery_notes
            WHERE id = (result -> 'deliveryNotes' -> 0 ->> 'deliveryNoteId')::UUID)
           AND (SELECT COUNT(*) FROM jsonb_object_keys(fixture.expected_warehouses)) > 1 THEN
          RAISE EXCEPTION 'Combined DN must not claim one source warehouse';
        END IF;
        IF fixture.kind = 'same_warehouse_sources' AND (
          SELECT COUNT(*) FROM public.delivery_note_items line
          JOIN dn_fifo_lines request_line ON request_line.line_id = line.sr_item_id
          WHERE request_line.kind = fixture.kind
        ) <> 1 THEN
          RAISE EXCEPTION 'Two chosen sources in one warehouse must aggregate into one delivery-note item';
        END IF;
        expected_total := fixture.requested_qty * fixture.request_count * 72;
        SELECT COALESCE(SUM(reservation.quantity), 0) INTO actual_total
        FROM public.inventory_reservations reservation
        JOIN public.delivery_note_items line ON line.id = reservation.delivery_note_item_id
        JOIN dn_fifo_lines request_line ON request_line.line_id = line.sr_item_id
        WHERE request_line.kind = fixture.kind;
        IF actual_total <> expected_total THEN
          RAISE EXCEPTION 'Expected reservation base quantity %, got %', expected_total, actual_total;
        END IF;
      END IF;
      INSERT INTO dn_fifo_results VALUES(fixture.kind, TRUE, 'PASS');
    EXCEPTION WHEN OTHERS THEN
      INSERT INTO dn_fifo_results VALUES(fixture.kind, FALSE, SQLSTATE || ': ' || SQLERRM);
    END;
  END LOOP;
END $$;
SELECT case_name, passed, detail FROM dn_fifo_results ORDER BY case_name;
-- This lookup is intentionally service-role-only; its API validates the caller first.
RESET ROLE;
GRANT SELECT ON dn_fifo_context, dn_fifo_cases TO service_role;
GRANT INSERT ON dn_fifo_results TO service_role;
SET LOCAL ROLE service_role;
DO $$
DECLARE context RECORD; fixture RECORD;
BEGIN
  SELECT company_id, business_unit_id, first_warehouse_id INTO STRICT context FROM dn_fifo_context;
  SELECT item_id INTO STRICT fixture FROM dn_fifo_cases WHERE kind = 'warehouse_capacity';
  IF NOT EXISTS (SELECT 1 FROM public.item_batches
       WHERE item_id = fixture.item_id AND warehouse_id = context.first_warehouse_id
         AND qty_available > 0)
     OR (SELECT available_stock FROM public.item_warehouse
       WHERE item_id = fixture.item_id AND warehouse_id = context.first_warehouse_id) <> 0 THEN
    RAISE EXCEPTION 'Selector test requires free batch stock but no unreserved warehouse capacity';
  END IF;
  IF EXISTS (SELECT 1 FROM public.search_stock_request_fulfillment_batches(
       context.company_id, context.business_unit_id, fixture.item_id, NULL, 1, 5) choice
       WHERE choice.warehouse_id = context.first_warehouse_id) THEN
    RAISE EXCEPTION 'SR batch selector offered stock already committed by draft DNs';
  END IF;
END $$;
RESET ROLE;
SET LOCAL ROLE authenticated;
DO $$
DECLARE
  context RECORD; fixture RECORD; target RECORD; pick_line RECORD; source RECORD;
  v_dn UUID; v_pick UUID; v_result JSONB; v_items JSONB; v_before NUMERIC;
  v_empty UUID; v_scopes JSONB; v_scan JSONB; v_first BOOLEAN := TRUE;
  v_add_line UUID; v_add_item UUID; v_existing_dn_no TEXT; v_before_snapshot JSONB;
BEGIN
  SELECT actor_id, company_id, business_unit_id, requesting_business_unit_id,
    first_warehouse_id, second_warehouse_id, foreign_warehouse_id, prefix
  INTO STRICT context FROM dn_fifo_context;
  IF has_function_privilege('anon', 'public.create_pick_list_with_allocation(uuid,uuid,uuid,uuid[],text,uuid,text,jsonb)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.record_delivery_note_receiving_scan(uuid,uuid,uuid,uuid,text,text,uuid,numeric,numeric,uuid,text,text,text,uuid,uuid)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.allocate_delivery_note_request_lines(uuid,uuid,uuid,text,text,text,jsonb,uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Transactional RPC/helper privilege boundary widened';
  END IF;
  SELECT kind, item_id, unit_option_id INTO STRICT fixture FROM dn_fifo_cases WHERE kind = 'rollback_after_writes';
  v_before_snapshot := pg_temp.dn_fifo_snapshot(fixture.item_id);
  BEGIN
    PERFORM public.create_delivery_notes_transactionally(context.company_id, context.actor_id,
      context.business_unit_id, 'transfer_to_store', 'fraction rejection', NULL,
      (SELECT jsonb_agg(jsonb_build_object('sr_item_id', line_id, 'allocated_qty', 0.5))
        FROM dn_fifo_lines WHERE kind = fixture.kind));
    RAISE EXCEPTION 'Fractional BOX allocation was accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'DELIVERY_NOTE_WHOLE_UNIT_REQUIRED' THEN RAISE; END IF;
  END;
  IF pg_temp.dn_fifo_snapshot(fixture.item_id) IS DISTINCT FROM v_before_snapshot THEN
    RAISE EXCEPTION 'Fractional BOX rejection changed inventory';
  END IF;
  INSERT INTO dn_fifo_results VALUES('whole_box_and_rpc_privileges', TRUE, 'PASS');
  SELECT kind, item_id, unit_option_id INTO STRICT fixture
    FROM dn_fifo_cases WHERE kind = 'mixed_auto_before_pin';
  SELECT note.id INTO STRICT v_dn FROM public.delivery_notes note
    WHERE note.notes = context.prefix || '-' || fixture.kind;
  UPDATE public.delivery_notes SET status = 'confirmed' WHERE id = v_dn;
  BEGIN
    PERFORM public.create_pick_list_with_allocation(context.company_id, gen_random_uuid(),
      v_dn, ARRAY[context.actor_id], NULL, context.business_unit_id, 'split');
    RAISE EXCEPTION 'Wrong authenticated actor was accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'PICK_LIST_UNAUTHORIZED' THEN RAISE; END IF;
  END;
  BEGIN
    PERFORM public.create_pick_list_with_allocation(context.company_id, context.actor_id,
      v_dn, ARRAY[context.actor_id], NULL, context.requesting_business_unit_id, 'split');
    RAISE EXCEPTION 'Wrong picking business unit was accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'PICK_LIST_UNAUTHORIZED' THEN RAISE; END IF;
  END;
  SELECT location_id INTO v_empty FROM dn_fifo_empty_scope;

  -- The JAN-pinned source allocates first; the empty FEB scope fails after header,
  -- assignee and exact JAN reservation writes. The entire PL operation must roll back.
  SELECT jsonb_agg(jsonb_build_object('warehouseId', location.warehouse_id,
    'locationId', CASE WHEN location.warehouse_key = 'second' THEN v_empty ELSE location.location_id END))
    INTO v_scopes FROM dn_fifo_locations location WHERE location.warehouse_key IN ('first','second');
  BEGIN
    PERFORM public.create_pick_list_with_allocation(context.company_id, context.actor_id,
      v_dn, ARRAY[context.actor_id], 'forced second-warehouse shortage', context.business_unit_id,
      'split', v_scopes);
    RAISE EXCEPTION 'Combined pick list shortage was not rejected';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'PICK_ALLOCATION_INSUFFICIENT_BATCH_QUANTITY' THEN RAISE; END IF;
  END;
  IF EXISTS (SELECT 1 FROM public.pick_lists WHERE dn_id = v_dn)
     OR EXISTS (SELECT 1 FROM public.item_batch_locations
       WHERE item_id = fixture.item_id AND qty_reserved <> 0)
     OR EXISTS (SELECT 1 FROM public.inventory_reservation_allocations
       WHERE item_id = fixture.item_id AND active_quantity_base <> 0) THEN
    RAISE EXCEPTION 'Combined pick-list failure left partial writes';
  END IF;
  INSERT INTO dn_fifo_results VALUES('combined_pick_second_source_rollback', TRUE, 'PASS');

  SELECT jsonb_agg(jsonb_build_object('warehouseId', location.warehouse_id, 'locationId', location.location_id))
    INTO v_scopes FROM dn_fifo_locations location WHERE location.warehouse_key IN ('first','second');
  v_result := public.create_pick_list_with_allocation(context.company_id, context.actor_id,
    v_dn, ARRAY[context.actor_id], 'combined full lifecycle', context.business_unit_id, 'split', v_scopes);
  v_pick := (v_result ->> 'pickListId')::UUID;
  IF (SELECT COUNT(*) FROM public.pick_lists WHERE dn_id = v_dn) <> 1
     OR (SELECT COUNT(DISTINCT location.warehouse_id) FROM public.pick_list_items line
         JOIN public.warehouse_locations location ON location.id = line.suggested_pick_location_id
         WHERE line.pick_list_id = v_pick) <> 2
     OR (SELECT SUM(active_quantity_base) FROM public.inventory_reservation_allocations
         WHERE pick_list_id = v_pick) <> 144 THEN
    RAISE EXCEPTION 'Combined pick list did not reserve both source warehouses';
  END IF;
  UPDATE public.pick_lists SET status = 'in_progress' WHERE id = v_pick;
  FOR pick_line IN SELECT id, allocated_qty, suggested_batch_location_sku
      FROM public.pick_list_items WHERE pick_list_id = v_pick ORDER BY id
  LOOP
    PERFORM public.claim_pick_list_item(context.company_id, context.actor_id, v_pick, pick_line.id);
    PERFORM public.record_pick_list_item_progress(context.company_id, context.actor_id,
      v_pick, pick_line.id, gen_random_uuid(), pick_line.allocated_qty, pick_line.suggested_batch_location_sku);
  END LOOP;
  PERFORM public.complete_pick_list_transaction(context.company_id, context.actor_id, v_pick);
  SELECT jsonb_agg(jsonb_build_object('deliveryNoteItemId', id, 'dispatchQty', picked_qty))
    INTO v_items FROM public.delivery_note_items WHERE dn_id = v_dn;
  PERFORM public.post_delivery_note_dispatch(context.company_id, context.actor_id, v_dn,
    context.business_unit_id, CURRENT_DATE, 'combined rollback-only dispatch', 'TEST DRIVER',
    'TEST SIGNATURE', v_items, 'TEST HELPER', NULL::TIME, 'LOCAL-TEST');
  IF (SELECT COUNT(*) FROM public.stock_transaction_items line
      JOIN public.stock_transactions tx ON tx.id = line.transaction_id
      WHERE tx.reference_id = v_dn AND tx.transaction_type = 'out') <> 2
     OR EXISTS (SELECT 1 FROM public.item_warehouse WHERE item_id = fixture.item_id
       AND warehouse_id IN (context.first_warehouse_id, context.second_warehouse_id)
       AND (current_stock <> 0 OR reserved_stock <> 0)) THEN
    RAISE EXCEPTION 'Combined dispatch did not consume both source warehouses exactly';
  END IF;

  PERFORM set_config('request.jwt.claims', jsonb_build_object('sub', context.actor_id,
    'role', 'authenticated', 'current_business_unit_id', context.requesting_business_unit_id)::TEXT, TRUE);
  PERFORM public.start_delivery_note_receiving_transactionally(context.company_id, context.actor_id,
    context.requesting_business_unit_id, v_dn, context.foreign_warehouse_id);
  BEGIN
    PERFORM public.record_delivery_note_receiving_scan(context.company_id, context.business_unit_id,
      context.actor_id, v_dn, '{}', 'FORBIDDEN-TEST', fixture.item_id, 72);
    RAISE EXCEPTION 'Wrong receiving business unit was accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  INSERT INTO dn_fifo_results VALUES('authenticated_actor_and_business_unit_scope', TRUE, 'PASS');
  BEGIN
    PERFORM public.record_delivery_note_receiving_scan(context.company_id, context.requesting_business_unit_id,
      context.actor_id, v_dn, '{}', 'AMBIGUOUS-TEST', fixture.item_id, 72,
      p_item_unit_option_id => fixture.unit_option_id);
    RAISE EXCEPTION 'Ambiguous same-item receiving was accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'DELIVERY_NOTE_RECEIVING_LINE_AMBIGUOUS' THEN RAISE; END IF;
  END;
  FOR source IN SELECT line.id, pick.picked_batch_code, pick.picked_batch_received_at
    FROM public.delivery_note_items line JOIN public.delivery_note_item_picks pick
      ON pick.delivery_note_item_id = line.id AND pick.deleted_at IS NULL
    WHERE line.dn_id = v_dn ORDER BY line.id
  LOOP
    IF v_first THEN
      PERFORM set_config('test.fail_combined_scan', 'on', TRUE);
      BEGIN
        PERFORM public.record_delivery_note_receiving_scan(context.company_id, context.requesting_business_unit_id,
          context.actor_id, v_dn, '{}', 'FORCED-SCAN-ROLLBACK', fixture.item_id, 72,
          p_item_unit_option_id => fixture.unit_option_id, p_batch_number => source.picked_batch_code);
        RAISE EXCEPTION 'Forced receiving failure did not occur';
      EXCEPTION WHEN raise_exception THEN
        IF SQLERRM <> 'FORCED_COMBINED_SCAN_FAILURE' THEN RAISE; END IF;
      END;
      PERFORM set_config('test.fail_combined_scan', 'off', TRUE);
      IF EXISTS (SELECT 1 FROM public.delivery_note_item_receiving_scans WHERE dn_id = v_dn) THEN
        RAISE EXCEPTION 'Failed receiving scan left partial writes';
      END IF;
      v_first := FALSE;
    END IF;
    v_scan := public.record_delivery_note_receiving_scan(context.company_id, context.requesting_business_unit_id,
      context.actor_id, v_dn, '{}', 'COMBINED-' || source.id, fixture.item_id, 72,
      p_item_unit_option_id => fixture.unit_option_id, p_batch_number => source.picked_batch_code);
    IF (v_scan ->> 'deliveryNoteItemId')::UUID <> source.id THEN
      RAISE EXCEPTION 'Receiving scan matched the wrong SR/warehouse slice';
    END IF;
  END LOOP;
  PERFORM public.submit_delivery_note_receiving(context.company_id, context.requesting_business_unit_id,
    context.actor_id, v_dn, CURRENT_DATE, 'combined rollback-only receiving', FALSE, NULL);
  IF (SELECT status FROM public.delivery_notes WHERE id = v_dn) <> 'received'
     OR (SELECT current_stock FROM public.item_warehouse WHERE item_id = fixture.item_id
       AND warehouse_id = context.foreign_warehouse_id) <> 144
     OR EXISTS (SELECT 1 FROM public.stock_requests request
       JOIN dn_fifo_lines test ON test.request_id = request.id
       WHERE test.kind = fixture.kind AND request.status <> 'fulfilled')
     OR EXISTS (SELECT 1 FROM public.delivery_note_item_picks pick
       JOIN public.item_batches destination ON destination.item_id = pick.item_id
         AND destination.warehouse_id = context.foreign_warehouse_id
         AND destination.batch_code = pick.picked_batch_code AND destination.deleted_at IS NULL
       WHERE pick.dn_id = v_dn AND destination.received_at <> pick.picked_batch_received_at) THEN
    RAISE EXCEPTION 'Combined receiving stock, batch identity or SR totals did not reconcile';
  END IF;
  INSERT INTO dn_fifo_results VALUES('combined_pick_dispatch_receive_same_item', TRUE, 'PASS');
  INSERT INTO dn_fifo_results VALUES('combined_receiving_ambiguity_and_rollback', TRUE, 'PASS');
  v_result := public.get_delivery_performance_report(context.company_id, context.actor_id,
    context.business_unit_id, CURRENT_DATE - 1, CURRENT_DATE + 1, 'all', 'all',
    (SELECT dn_no FROM public.delivery_notes WHERE id = v_dn), 1, 10);
  IF jsonb_array_length(v_result -> 'data') <> 1
     OR (v_result -> 'summary' ->> 'totalDeliveries')::INTEGER <> 1
     OR (v_result -> 'data' -> 0 ->> 'sourceWarehouseCode') NOT LIKE '%WH-BU01%'
     OR (v_result -> 'data' -> 0 ->> 'sourceWarehouseCode') NOT LIKE '%WH-BU02%'
     OR (v_result -> 'summary' ->> 'totalDispatchedQty')::NUMERIC <> 2 THEN
    RAISE EXCEPTION 'Combined delivery report omitted or double-counted a source/DN';
  END IF;
  INSERT INTO dn_fifo_results VALUES('combined_delivery_report_one_dn_all_sources', TRUE, 'PASS');


  PERFORM set_config('request.jwt.claims', jsonb_build_object('sub', context.actor_id,
    'role', 'authenticated', 'current_business_unit_id', context.business_unit_id)::TEXT, TRUE);
  SELECT kind, item_id, unit_option_id INTO STRICT fixture FROM dn_fifo_cases WHERE kind = 'duplicate_batch_identity';
  SELECT note.id INTO STRICT v_dn FROM public.delivery_notes note
    WHERE note.notes = context.prefix || '-' || fixture.kind;
  UPDATE public.delivery_notes SET status = 'confirmed' WHERE id = v_dn;
  v_result := public.create_pick_list_with_allocation(context.company_id, context.actor_id,
    v_dn, ARRAY[context.actor_id], 'duplicate code source identity', context.business_unit_id, 'split');
  v_pick := (v_result ->> 'pickListId')::UUID;
  UPDATE public.pick_lists SET status = 'in_progress' WHERE id = v_pick;
  FOR pick_line IN SELECT id, allocated_qty, suggested_batch_location_sku
    FROM public.pick_list_items WHERE pick_list_id = v_pick ORDER BY id
  LOOP
    PERFORM public.claim_pick_list_item(context.company_id, context.actor_id, v_pick, pick_line.id);
    PERFORM public.record_pick_list_item_progress(context.company_id, context.actor_id, v_pick,
      pick_line.id, gen_random_uuid(), pick_line.allocated_qty, pick_line.suggested_batch_location_sku);
  END LOOP;
  PERFORM public.complete_pick_list_transaction(context.company_id, context.actor_id, v_pick);
  SELECT jsonb_agg(jsonb_build_object('deliveryNoteItemId', id, 'dispatchQty', picked_qty))
    INTO v_items FROM public.delivery_note_items WHERE dn_id = v_dn;
  PERFORM public.post_delivery_note_dispatch(context.company_id, context.actor_id, v_dn,
    context.business_unit_id, CURRENT_DATE, 'duplicate code dispatch', 'TEST DRIVER', 'TEST SIGNATURE',
    v_items, NULL, NULL::TIME, NULL);
  PERFORM set_config('request.jwt.claims', jsonb_build_object('sub', context.actor_id,
    'role', 'authenticated', 'current_business_unit_id', context.requesting_business_unit_id)::TEXT, TRUE);
  PERFORM public.start_delivery_note_receiving_transactionally(context.company_id, context.actor_id,
    context.requesting_business_unit_id, v_dn, context.foreign_warehouse_id);
  BEGIN
    PERFORM public.record_delivery_note_receiving_scan(context.company_id, context.requesting_business_unit_id,
      context.actor_id, v_dn, '{}', 'DUPLICATE-CODE-AMBIGUOUS', fixture.item_id, 72,
      p_item_unit_option_id => fixture.unit_option_id,
      p_batch_number => context.prefix || '-duplicate_batch_identity-SAME');
    RAISE EXCEPTION 'Same code with different original dates was silently matched';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'DELIVERY_NOTE_RECEIVING_LINE_AMBIGUOUS' THEN RAISE; END IF;
  END;
  FOR source IN SELECT line.id FROM public.delivery_note_items line WHERE line.dn_id = v_dn ORDER BY line.id
  LOOP
    v_scan := public.record_delivery_note_receiving_scan(context.company_id, context.requesting_business_unit_id,
      context.actor_id, v_dn, '{}', 'EXPLICIT-' || source.id, fixture.item_id, 72,
      p_item_unit_option_id => fixture.unit_option_id,
      p_batch_number => context.prefix || '-duplicate_batch_identity-SAME',
      p_delivery_note_item_id => source.id);
    IF (v_scan ->> 'deliveryNoteItemId')::UUID <> source.id THEN
      RAISE EXCEPTION 'Explicit receiving line ignored source identity';
    END IF;
  END LOOP;
  BEGIN
    PERFORM public.submit_delivery_note_receiving(context.company_id, context.requesting_business_unit_id,
      context.actor_id, v_dn, CURRENT_DATE, 'identity conflict test', FALSE, NULL);
    RAISE EXCEPTION 'Conflicting source batch receipt dates were silently merged';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE 'Batch % receipt date mismatch on destination warehouse%' THEN RAISE; END IF;
  END;
  IF EXISTS (SELECT 1 FROM public.item_warehouse WHERE item_id = fixture.item_id
      AND warehouse_id = context.foreign_warehouse_id)
     OR (SELECT status FROM public.delivery_notes WHERE id = v_dn) <> 'dispatched'
     OR EXISTS (SELECT 1 FROM public.delivery_note_item_picks WHERE dn_id = v_dn AND received_qty > 0) THEN
    RAISE EXCEPTION 'Conflicting receipt failed to roll back all inventory writes';
  END IF;
  INSERT INTO dn_fifo_results VALUES('duplicate_code_source_identity_and_receipt_rollback', TRUE, 'PASS');
  PERFORM set_config('request.jwt.claims', jsonb_build_object('sub', context.actor_id,
    'role', 'authenticated', 'current_business_unit_id', context.business_unit_id)::TEXT, TRUE);
  SELECT kind, item_id, unit_option_id INTO STRICT fixture FROM dn_fifo_cases WHERE kind = 'same_warehouse_sources';
  SELECT note.id, note.dn_no INTO STRICT v_dn, v_existing_dn_no FROM public.delivery_notes note
    WHERE note.notes = context.prefix || '-' || fixture.kind;
  SELECT line_id INTO v_add_line FROM dn_fifo_lines WHERE kind = 'same_warehouse_sources_add';
  UPDATE public.delivery_notes SET status = 'confirmed', fulfillment_mode = 'customer_pickup_from_warehouse' WHERE id = v_dn;
  v_result := public.create_pick_list_with_allocation(context.company_id, context.actor_id,
    v_dn, ARRAY[context.actor_id], 'pre-add pickup', context.business_unit_id, 'split');
  v_pick := (v_result ->> 'pickListId')::UUID;
  UPDATE public.pick_lists SET status = 'in_progress' WHERE id = v_pick;
  FOR pick_line IN SELECT id, allocated_qty, suggested_batch_location_sku FROM public.pick_list_items
    WHERE pick_list_id = v_pick ORDER BY id
  LOOP
    PERFORM public.claim_pick_list_item(context.company_id, context.actor_id, v_pick, pick_line.id);
    PERFORM public.record_pick_list_item_progress(context.company_id, context.actor_id, v_pick,
      pick_line.id, gen_random_uuid(), pick_line.allocated_qty, pick_line.suggested_batch_location_sku);
  END LOOP;
  PERFORM public.complete_pick_list_transaction(context.company_id, context.actor_id, v_pick);
  SELECT jsonb_agg(jsonb_build_object('deliveryNoteItemId', id, 'dispatchQty', picked_qty))
    INTO v_items FROM public.delivery_note_items WHERE dn_id = v_dn;
  PERFORM public.post_delivery_note_dispatch(context.company_id, context.actor_id, v_dn,
    context.business_unit_id, CURRENT_DATE, 'first pickup dispatch', 'TEST DRIVER', 'TEST SIGNATURE',
    v_items, NULL, NULL::TIME, NULL);
  v_result := public.add_delivery_note_items_transactionally(context.company_id, context.actor_id,
    context.business_unit_id, v_dn, ARRAY[context.actor_id], 'second warehouse add',
    jsonb_build_array(jsonb_build_object('sr_item_id', v_add_line, 'allocated_qty', 1)));
  v_pick := (v_result -> 'pickList' ->> 'pickListId')::UUID;
  SELECT id INTO v_add_item FROM public.delivery_note_items WHERE dn_id = v_dn AND sr_item_id = v_add_line;
  IF (SELECT dn_no FROM public.delivery_notes WHERE id = v_dn) <> v_existing_dn_no
     OR (SELECT fulfilling_warehouse_id FROM public.delivery_notes WHERE id = v_dn) IS NOT NULL
     OR (SELECT COUNT(*) FROM public.delivery_note_sources WHERE dn_id = v_dn) <> 2
     OR (SELECT COUNT(*) FROM public.pick_lists WHERE dn_id = v_dn AND status = 'pending') <> 1
     OR (SELECT fulfilling_warehouse_id FROM public.delivery_note_items WHERE id = v_add_item) <> context.second_warehouse_id THEN
    RAISE EXCEPTION 'Add-after-dispatch did not retain one DN with a new warehouse slice';
  END IF;
  UPDATE public.pick_lists SET status = 'in_progress' WHERE id = v_pick;
  FOR pick_line IN SELECT id, allocated_qty, suggested_batch_location_sku FROM public.pick_list_items
    WHERE pick_list_id = v_pick ORDER BY id
  LOOP
    PERFORM public.claim_pick_list_item(context.company_id, context.actor_id, v_pick, pick_line.id);
    PERFORM public.record_pick_list_item_progress(context.company_id, context.actor_id, v_pick,
      pick_line.id, gen_random_uuid(), pick_line.allocated_qty, pick_line.suggested_batch_location_sku);
  END LOOP;
  PERFORM public.complete_pick_list_transaction(context.company_id, context.actor_id, v_pick);
  PERFORM public.post_delivery_note_dispatch(context.company_id, context.actor_id, v_dn,
    context.business_unit_id, CURRENT_DATE, 'second pickup dispatch', 'TEST DRIVER', 'TEST SIGNATURE',
    jsonb_build_array(jsonb_build_object('deliveryNoteItemId', v_add_item, 'dispatchQty', 1)), NULL, NULL::TIME, NULL);
  SELECT jsonb_agg(jsonb_build_object('deliveryNoteItemId', id, 'receivedQty', dispatched_qty))
    INTO v_items FROM public.delivery_note_items WHERE dn_id = v_dn;
  PERFORM public.complete_delivery_note_direct_customer_pickup(context.company_id, context.actor_id,
    v_dn, CURRENT_DATE, 'completed combined pickup', v_items);
  IF (SELECT status FROM public.delivery_notes WHERE id = v_dn) <> 'received'
     OR (SELECT SUM(current_stock) FROM public.item_warehouse WHERE item_id = fixture.item_id) <> 72
     OR EXISTS (SELECT 1 FROM public.inventory_reservations WHERE item_id = fixture.item_id AND active_quantity_base <> 0)
     OR EXISTS (SELECT 1 FROM public.stock_requests request JOIN public.delivery_note_sources request_source ON request_source.sr_id = request.id
       WHERE request_source.dn_id = v_dn AND request.status <> 'fulfilled') THEN
    RAISE EXCEPTION 'Combined add/direct-pickup stock or SR reconciliation failed';
  END IF;
  INSERT INTO dn_fifo_results VALUES('combined_add_after_dispatch_and_direct_pickup', TRUE, 'PASS');
  SELECT kind, item_id, unit_option_id INTO STRICT fixture FROM dn_fifo_cases WHERE kind = 'combined_short_pick';
  SELECT note.id INTO STRICT v_dn FROM public.delivery_notes note
    WHERE note.notes = context.prefix || '-' || fixture.kind;
  UPDATE public.delivery_notes SET status = 'confirmed' WHERE id = v_dn;
  v_result := public.create_pick_list_with_allocation(context.company_id, context.actor_id,
    v_dn, ARRAY[context.actor_id], 'combined short pick', context.business_unit_id, 'split');
  v_pick := (v_result ->> 'pickListId')::UUID;
  UPDATE public.pick_lists SET status = 'in_progress' WHERE id = v_pick;
  FOR pick_line IN SELECT id, suggested_batch_location_sku FROM public.pick_list_items
    WHERE pick_list_id = v_pick ORDER BY id
  LOOP
    PERFORM public.claim_pick_list_item(context.company_id, context.actor_id, v_pick, pick_line.id);
    PERFORM public.record_pick_list_item_progress(context.company_id, context.actor_id, v_pick,
      pick_line.id, gen_random_uuid(), 1, pick_line.suggested_batch_location_sku);
  END LOOP;
  PERFORM public.complete_pick_list_transaction(context.company_id, context.actor_id, v_pick);
  IF (SELECT SUM(short_qty) FROM public.delivery_note_items WHERE dn_id = v_dn) <> 1 THEN
    RAISE EXCEPTION 'Combined short pick did not retain outstanding quantity';
  END IF;
  SELECT jsonb_agg(jsonb_build_object('deliveryNoteItemId', id, 'dispatchQty', picked_qty))
    INTO v_items FROM public.delivery_note_items WHERE dn_id = v_dn;
  PERFORM public.post_delivery_note_dispatch(context.company_id, context.actor_id, v_dn,
    context.business_unit_id, CURRENT_DATE, 'short pick dispatch', 'TEST DRIVER', 'TEST SIGNATURE',
    v_items, NULL, NULL::TIME, NULL);
  IF (SELECT SUM(current_stock) FROM public.item_warehouse WHERE item_id = fixture.item_id) <> 72
     OR EXISTS (SELECT 1 FROM public.item_warehouse WHERE item_id = fixture.item_id AND reserved_stock <> 0)
     OR EXISTS (SELECT 1 FROM public.item_batch_locations WHERE item_id = fixture.item_id AND qty_reserved <> 0)
     OR EXISTS (SELECT 1 FROM public.inventory_reservations WHERE item_id = fixture.item_id AND active_quantity_base <> 0) THEN
    RAISE EXCEPTION 'Short dispatch failed to release the undelivered reservation';
  END IF;
  PERFORM set_config('request.jwt.claims', jsonb_build_object('sub', context.actor_id,
    'role', 'authenticated', 'current_business_unit_id', context.requesting_business_unit_id)::TEXT, TRUE);
  PERFORM public.start_delivery_note_receiving_transactionally(context.company_id, context.actor_id,
    context.requesting_business_unit_id, v_dn, context.foreign_warehouse_id);
  FOR source IN SELECT line.id, pick.picked_batch_code FROM public.delivery_note_items line
    JOIN public.delivery_note_item_picks pick ON pick.delivery_note_item_id = line.id AND pick.deleted_at IS NULL
    WHERE line.dn_id = v_dn ORDER BY line.id
  LOOP
    PERFORM public.record_delivery_note_receiving_scan(context.company_id, context.requesting_business_unit_id,
      context.actor_id, v_dn, '{}', 'SHORT-' || source.id, fixture.item_id, 72,
      p_item_unit_option_id => fixture.unit_option_id, p_batch_number => source.picked_batch_code);
  END LOOP;
  PERFORM public.submit_delivery_note_receiving(context.company_id, context.requesting_business_unit_id,
    context.actor_id, v_dn, CURRENT_DATE, 'short pick receipt', FALSE, NULL);
  IF (SELECT current_stock FROM public.item_warehouse WHERE item_id = fixture.item_id
      AND warehouse_id = context.foreign_warehouse_id) <> 144
     OR (SELECT status FROM public.stock_requests WHERE id = (
       SELECT request_id FROM dn_fifo_lines WHERE kind = fixture.kind)) <> 'partially_fulfilled' THEN
    RAISE EXCEPTION 'Short receipt did not retain the remaining SR demand';
  END IF;
  INSERT INTO dn_fifo_results VALUES('combined_short_pick_dispatch_receive', TRUE, 'PASS');
  PERFORM set_config('request.jwt.claims', jsonb_build_object('sub', context.actor_id,
    'role', 'authenticated', 'current_business_unit_id', context.business_unit_id)::TEXT, TRUE);
  SELECT kind, item_id, unit_option_id INTO STRICT fixture FROM dn_fifo_cases WHERE kind = 'warehouse_capacity';
  SELECT note.id INTO STRICT v_dn FROM public.delivery_notes note
    WHERE note.notes = context.prefix || '-' || fixture.kind;
  SELECT SUM(current_stock) INTO v_before FROM public.item_warehouse WHERE item_id = fixture.item_id;
  UPDATE public.delivery_notes SET status = 'confirmed' WHERE id = v_dn;
  v_result := public.create_pick_list_with_allocation(context.company_id, context.actor_id,
    v_dn, ARRAY[context.actor_id], 'combined cancellation', context.business_unit_id, 'split');
  v_pick := (v_result ->> 'pickListId')::UUID;
  UPDATE public.pick_lists SET status = 'in_progress' WHERE id = v_pick;
  SELECT id, suggested_batch_location_sku INTO STRICT pick_line FROM public.pick_list_items
    WHERE pick_list_id = v_pick ORDER BY id LIMIT 1;
  PERFORM public.claim_pick_list_item(context.company_id, context.actor_id, v_pick, pick_line.id);
  PERFORM public.record_pick_list_item_progress(context.company_id, context.actor_id,
    v_pick, pick_line.id, gen_random_uuid(), 1, pick_line.suggested_batch_location_sku);
  PERFORM public.cancel_pick_list_reset_progress(context.company_id, context.actor_id, v_pick, 'test cancellation');
  PERFORM public.void_delivery_note_pre_dispatch(context.company_id, context.actor_id, v_dn, 'test combined void');
  IF EXISTS (SELECT 1 FROM public.item_warehouse WHERE item_id = fixture.item_id
       AND reserved_stock <> CASE WHEN warehouse_id = context.first_warehouse_id THEN 72 ELSE 0 END)
     OR EXISTS (SELECT 1 FROM public.item_batch_locations WHERE item_id = fixture.item_id AND qty_reserved <> 0)
     OR EXISTS (SELECT 1 FROM public.inventory_reservation_allocations
       WHERE item_id = fixture.item_id AND active_quantity_base <> 0)
     OR (SELECT SUM(current_stock) FROM public.item_warehouse WHERE item_id = fixture.item_id) <> v_before THEN
    RAISE EXCEPTION 'Combined cancel/void leaked reservations or changed on-hand: stocks %, batches %, allocations %, before %',
      (SELECT jsonb_agg(jsonb_build_array(warehouse_id,current_stock,reserved_stock)) FROM public.item_warehouse WHERE item_id=fixture.item_id),
      (SELECT jsonb_agg(jsonb_build_array(warehouse_id,qty_on_hand,qty_reserved)) FROM public.item_batch_locations WHERE item_id=fixture.item_id),
      (SELECT jsonb_agg(jsonb_build_array(status,active_quantity_base)) FROM public.inventory_reservation_allocations WHERE item_id=fixture.item_id), v_before;
  END IF;
  INSERT INTO dn_fifo_results VALUES('combined_cancel_void_both_warehouses', TRUE, 'PASS');
END $$;
RESET ROLE;
SET LOCAL ROLE service_role;
DO $$
DECLARE context RECORD; fixture RECORD;
BEGIN
  SELECT company_id, business_unit_id, first_warehouse_id INTO STRICT context FROM dn_fifo_context;
  SELECT item_id INTO STRICT fixture FROM dn_fifo_cases WHERE kind = 'warehouse_capacity';
  IF NOT EXISTS (SELECT 1 FROM public.search_stock_request_fulfillment_batches(
       context.company_id, context.business_unit_id, fixture.item_id, NULL, 1, 5) choice
       WHERE choice.warehouse_id = context.first_warehouse_id AND choice.available_base_qty = 72) THEN
    RAISE EXCEPTION 'SR batch selector did not restore the capacity released by DN void';
  END IF;
  INSERT INTO dn_fifo_results VALUES('batch_selector_warehouse_reservation_and_void_release', TRUE, 'PASS');
END $$;
RESET ROLE;
SET CONSTRAINTS ALL IMMEDIATE;
SELECT case_name, CASE WHEN passed THEN 'PASS' ELSE 'FAIL' END AS result, detail
FROM dn_fifo_results ORDER BY case_name;
DO $$
DECLARE failed_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO failed_count FROM dn_fifo_results WHERE NOT passed;
  IF failed_count > 0 THEN
    RAISE EXCEPTION 'FIFO_REGRESSION_FAILURE: % of % cases failed', failed_count, (SELECT COUNT(*) FROM dn_fifo_results);
  END IF;
  RAISE NOTICE 'PASS: FIFO warehouse selection, whole units, source constraints, repeat-item planning, reservation totals and forced rollback';
END $$;
ROLLBACK;
