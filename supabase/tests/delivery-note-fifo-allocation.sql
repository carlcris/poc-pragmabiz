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
  context.prefix || '-' || source.kind || '-' || source.batch_key, source.received_at,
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
  gen_random_uuid() AS request_id, gen_random_uuid() AS line_id, sequence.number
FROM dn_fifo_cases fixture CROSS JOIN LATERAL generate_series(1, fixture.request_count) sequence(number);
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
  ) END
FROM dn_fifo_lines line JOIN public.item_unit_options unit_option ON unit_option.id = line.unit_option_id;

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
GRANT SELECT ON dn_fifo_context, dn_fifo_cases, dn_fifo_sources, dn_fifo_locations, dn_fifo_lines TO authenticated;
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
        IF jsonb_array_length(result -> 'deliveryNotes') <> (SELECT COUNT(*) FROM jsonb_object_keys(fixture.expected_warehouses)) THEN
          RAISE EXCEPTION 'Expected one delivery note per chosen warehouse, got %', result;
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
