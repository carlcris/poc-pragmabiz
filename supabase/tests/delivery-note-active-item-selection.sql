-- Run after 20261209100000. Requires a seeded active user with stock_requests
-- edit permission and access to an active warehouse BU, a second company BU,
-- and a unit of measure. Fixtures, failure hooks and every write roll back.
-- docker exec -i supabase_db_backend psql -X -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/tests/delivery-note-active-item-selection.sql
BEGIN;

CREATE TEMP TABLE dn_selection_context ON COMMIT DROP AS
SELECT actor.id AS actor_id, actor.company_id, warehouse.id AS warehouse_id,
  warehouse.business_unit_id, requesting.id AS requesting_business_unit_id, unit.id AS uom_id,
  gen_random_uuid() AS location_id, gen_random_uuid() AS foreign_company_id,
  gen_random_uuid() AS foreign_requesting_bu_id, gen_random_uuid() AS foreign_fulfilling_bu_id,
  gen_random_uuid() AS foreign_uom_id, 'DN-ACT-' || left(gen_random_uuid()::TEXT, 8) AS prefix
FROM public.users actor
JOIN public.user_business_unit_access access_row ON access_row.user_id = actor.id
JOIN public.warehouses warehouse ON warehouse.business_unit_id = access_row.business_unit_id
  AND warehouse.company_id = actor.company_id AND warehouse.is_active IS TRUE AND warehouse.deleted_at IS NULL
JOIN public.business_units requesting ON requesting.company_id = actor.company_id
  AND requesting.id <> warehouse.business_unit_id AND requesting.is_active IS TRUE
JOIN public.units_of_measure unit ON unit.company_id = actor.company_id AND unit.deleted_at IS NULL
WHERE actor.is_active IS TRUE AND actor.deleted_at IS NULL
  AND public.user_has_permission(actor.id, 'stock_requests', 'edit', warehouse.business_unit_id)
ORDER BY actor.id, warehouse.id, requesting.id, unit.id LIMIT 1;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM dn_selection_context) THEN
    RAISE EXCEPTION 'Test requires an authorized stock-request user, warehouse, second business unit and unit';
  END IF;
END $$;
CREATE TEMP TABLE dn_selection_cases ON COMMIT DROP AS
SELECT fixture.kind, gen_random_uuid() AS item_id, gen_random_uuid() AS request_id,
  gen_random_uuid() AS line_id, gen_random_uuid() AS batch_id, gen_random_uuid() AS note_id
FROM (VALUES ('active_create'), ('active_add'), ('inactive'), ('deleted_parent'),
  ('foreign_parent'), ('rollback_create'), ('rollback_add')) fixture(kind);

INSERT INTO public.companies(id, code, name)
SELECT foreign_company_id, prefix, 'Delivery active-item foreign scope' FROM dn_selection_context;
INSERT INTO public.business_units(id, company_id, code, name)
SELECT business_unit.id, context.foreign_company_id, business_unit.code, 'Delivery selection foreign BU'
FROM dn_selection_context context CROSS JOIN LATERAL (VALUES
  (context.foreign_requesting_bu_id, 'REQUEST'), (context.foreign_fulfilling_bu_id, 'FULFILL')
) business_unit(id, code);
INSERT INTO public.units_of_measure(id, company_id, code, name)
SELECT foreign_uom_id, foreign_company_id, 'EA', 'Each' FROM dn_selection_context;
INSERT INTO public.items(id, company_id, item_code, item_name, item_type, uom_id, is_active, created_by, updated_by)
SELECT fixture.item_id,
  CASE WHEN fixture.kind = 'foreign_parent' THEN context.foreign_company_id ELSE context.company_id END,
  context.prefix || '-' || fixture.kind, 'Delivery active selection ' || fixture.kind, 'product',
  CASE WHEN fixture.kind = 'foreign_parent' THEN context.foreign_uom_id ELSE context.uom_id END,
  fixture.kind NOT IN ('inactive', 'deleted_parent', 'foreign_parent'), context.actor_id, context.actor_id
FROM dn_selection_cases fixture CROSS JOIN dn_selection_context context;
INSERT INTO public.warehouse_locations(id, company_id, warehouse_id, code, location_type,
  is_active, is_storable, is_pickable, created_by, updated_by)
SELECT location_id, company_id, warehouse_id, prefix, 'rack', TRUE, TRUE, TRUE, actor_id, actor_id
FROM dn_selection_context;
INSERT INTO public.item_warehouse(company_id, item_id, warehouse_id, current_stock, reserved_stock)
SELECT context.company_id, fixture.item_id, context.warehouse_id, 20, 0
FROM dn_selection_cases fixture CROSS JOIN dn_selection_context context WHERE fixture.kind <> 'foreign_parent';
INSERT INTO public.item_batches(id, company_id, item_id, warehouse_id, batch_code, received_at,
  qty_on_hand, qty_reserved, created_by, updated_by)
SELECT fixture.batch_id, context.company_id, fixture.item_id, context.warehouse_id,
  context.prefix || '-' || fixture.kind, TIMESTAMPTZ '2020-01-01 00:00:00+00', 20, 0, context.actor_id, context.actor_id
FROM dn_selection_cases fixture CROSS JOIN dn_selection_context context WHERE fixture.kind <> 'foreign_parent';
INSERT INTO public.item_batch_locations(company_id, item_id, warehouse_id, item_batch_id,
  location_id, qty_on_hand, qty_reserved)
SELECT context.company_id, fixture.item_id, context.warehouse_id, fixture.batch_id, context.location_id, 20, 0
FROM dn_selection_cases fixture CROSS JOIN dn_selection_context context WHERE fixture.kind <> 'foreign_parent';
INSERT INTO public.stock_requests(id, company_id, business_unit_id, fulfilling_business_unit_id,
  required_date, status, requested_by_user_id, created_by, updated_by, deleted_at)
SELECT fixture.request_id,
  CASE WHEN fixture.kind = 'foreign_parent' THEN context.foreign_company_id ELSE context.company_id END,
  CASE WHEN fixture.kind = 'foreign_parent' THEN context.foreign_requesting_bu_id ELSE context.requesting_business_unit_id END,
  CASE WHEN fixture.kind = 'foreign_parent' THEN context.foreign_fulfilling_bu_id ELSE context.business_unit_id END,
  CURRENT_DATE, 'approved', context.actor_id, context.actor_id, context.actor_id,
  CASE WHEN fixture.kind = 'deleted_parent' THEN now() END
FROM dn_selection_cases fixture CROSS JOIN dn_selection_context context;
INSERT INTO public.stock_request_items(id, stock_request_id, item_id, requested_qty, uom_id)
SELECT fixture.line_id, fixture.request_id, fixture.item_id, 10,
  CASE WHEN fixture.kind = 'foreign_parent' THEN context.foreign_uom_id ELSE context.uom_id END
FROM dn_selection_cases fixture CROSS JOIN dn_selection_context context;
-- Each add-items case has its own dispatched target, so successful picking in
-- one case cannot hide failures behind another case's active pick list.
INSERT INTO public.delivery_notes(id, company_id, business_unit_id, requesting_business_unit_id,
  fulfilling_business_unit_id, fulfilling_warehouse_id, status, fulfillment_mode, notes, created_by, updated_by)
SELECT fixture.note_id, context.company_id, context.business_unit_id, context.requesting_business_unit_id,
  context.business_unit_id, context.warehouse_id, 'dispatched', 'transfer_to_store',
  context.prefix || '-' || fixture.kind, context.actor_id, context.actor_id
FROM dn_selection_cases fixture CROSS JOIN dn_selection_context context;

-- Snapshots are restricted to these fixture items and notes, including all
-- workflow ownership rows and stock totals that either RPC can change.
CREATE FUNCTION pg_temp.dn_selection_snapshot() RETURNS JSONB LANGUAGE sql AS $$
SELECT jsonb_build_object(
  'notes', (SELECT jsonb_agg(jsonb_build_array(note.id, note.status, note.updated_at) ORDER BY note.id)
    FROM public.delivery_notes note JOIN dn_selection_context context
      ON note.company_id = context.company_id AND note.notes LIKE context.prefix || '%'),
  'sources', (SELECT jsonb_agg(jsonb_build_array(source.dn_id, source.sr_id) ORDER BY source.dn_id, source.sr_id)
    FROM public.delivery_note_sources source JOIN dn_selection_cases fixture ON fixture.request_id = source.sr_id),
  'lines', (SELECT jsonb_agg(jsonb_build_array(line.id, line.dn_id, line.allocated_qty, line.picked_qty) ORDER BY line.id)
    FROM public.delivery_note_items line JOIN dn_selection_cases fixture ON fixture.line_id = line.sr_item_id),
  'requests', (SELECT jsonb_agg(jsonb_build_array(request.id, request.status, request.updated_at) ORDER BY request.id)
    FROM public.stock_requests request JOIN dn_selection_cases fixture ON fixture.request_id = request.id),
  'stock', (SELECT jsonb_agg(jsonb_build_array(stock.id, stock.current_stock, stock.reserved_stock, stock.updated_at) ORDER BY stock.id)
    FROM public.item_warehouse stock JOIN dn_selection_cases fixture ON fixture.item_id = stock.item_id),
  'batches', (SELECT jsonb_agg(jsonb_build_array(batch.id, batch.qty_on_hand, batch.qty_reserved) ORDER BY batch.id)
    FROM public.item_batches batch JOIN dn_selection_cases fixture ON fixture.item_id = batch.item_id),
  'locations', (SELECT jsonb_agg(jsonb_build_array(location.id, location.qty_on_hand, location.qty_reserved) ORDER BY location.id)
    FROM public.item_batch_locations location JOIN dn_selection_cases fixture ON fixture.item_id = location.item_id),
  'reservations', (SELECT jsonb_agg(jsonb_build_array(reservation.id, reservation.quantity, reservation.status) ORDER BY reservation.id)
    FROM public.inventory_reservations reservation JOIN dn_selection_cases fixture ON fixture.item_id = reservation.item_id),
  'allocations', (SELECT jsonb_agg(jsonb_build_array(allocation.id, allocation.active_quantity_base, allocation.status) ORDER BY allocation.id)
    FROM public.inventory_reservation_allocations allocation JOIN public.inventory_reservations reservation
      ON reservation.id = allocation.reservation_id JOIN dn_selection_cases fixture ON fixture.item_id = reservation.item_id),
  'picks', (SELECT jsonb_agg(jsonb_build_array(pick.id, pick.status) ORDER BY pick.id)
    FROM public.pick_lists pick JOIN dn_selection_cases fixture ON fixture.note_id = pick.dn_id),
  'pickLines', (SELECT jsonb_agg(jsonb_build_array(line.id, line.allocated_qty) ORDER BY line.id)
    FROM public.pick_list_items line JOIN dn_selection_cases fixture ON fixture.line_id = line.sr_item_id),
  'assignees', (SELECT jsonb_agg(jsonb_build_array(assignee.pick_list_id, assignee.user_id) ORDER BY assignee.pick_list_id, assignee.user_id)
    FROM public.pick_list_assignees assignee JOIN public.pick_lists pick ON pick.id = assignee.pick_list_id
      JOIN dn_selection_cases fixture ON fixture.note_id = pick.dn_id)
);
$$;
CREATE FUNCTION pg_temp.fail_dn_selection_create() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF current_setting('test.fail_dn_selection_create', TRUE) = 'on' AND NEW.reserved_stock > OLD.reserved_stock THEN
    IF NOT EXISTS (SELECT 1 FROM public.delivery_note_items line WHERE line.item_id = NEW.item_id)
      OR NOT EXISTS (SELECT 1 FROM public.inventory_reservations reservation WHERE reservation.item_id = NEW.item_id) THEN
      RAISE EXCEPTION 'Create failure hook ran before delivery line and reservation writes';
    END IF;
    RAISE EXCEPTION 'FORCED_DN_SELECTION_CREATE_FAILURE';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER dn_selection_create_failure BEFORE UPDATE ON public.item_warehouse
FOR EACH ROW EXECUTE FUNCTION pg_temp.fail_dn_selection_create();
CREATE FUNCTION pg_temp.fail_dn_selection_add() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF current_setting('test.fail_dn_selection_add', TRUE) = 'on' THEN
    IF NOT EXISTS (SELECT 1 FROM public.item_warehouse stock WHERE stock.item_id = NEW.item_id AND stock.reserved_stock > 0) THEN
      RAISE EXCEPTION 'Add failure hook ran before stock reservation';
    END IF;
    RAISE EXCEPTION 'FORCED_DN_SELECTION_ADD_FAILURE';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER dn_selection_add_failure AFTER INSERT ON public.pick_list_items
FOR EACH ROW EXECUTE FUNCTION pg_temp.fail_dn_selection_add();
GRANT SELECT ON dn_selection_context, dn_selection_cases TO authenticated;
SELECT set_config('request.jwt.claim.sub', actor_id::TEXT, TRUE),
  set_config('request.jwt.claim.role', 'authenticated', TRUE),
  set_config('request.jwt.claims', jsonb_build_object('sub', actor_id, 'role', 'authenticated',
    'current_business_unit_id', business_unit_id)::TEXT, TRUE)
FROM dn_selection_context;
SET LOCAL ROLE authenticated;

DO $$
DECLARE context RECORD; fixture RECORD; operation TEXT; expected_error TEXT; selected_line UUID;
  payload JSONB; result JSONB; created_note_id UUID; before_snapshot JSONB;
BEGIN
  SELECT actor_id, company_id, business_unit_id, warehouse_id, prefix INTO STRICT context FROM dn_selection_context;

  -- Active items succeed through both RPCs as an ordinary authenticated caller.
  SELECT item_id, request_id, line_id, note_id INTO STRICT fixture FROM dn_selection_cases WHERE kind = 'active_create';
  result := public.create_delivery_notes_transactionally(context.company_id, context.actor_id,
    context.business_unit_id, 'transfer_to_store', context.prefix || '-created', NULL,
    jsonb_build_array(jsonb_build_object('sr_item_id', fixture.line_id, 'allocated_qty', 2)));
  IF jsonb_array_length(result -> 'deliveryNotes') <> 1 THEN RAISE EXCEPTION 'Active create response changed'; END IF;
  created_note_id := (result -> 'deliveryNotes' -> 0 ->> 'deliveryNoteId')::UUID;
  IF NOT EXISTS (SELECT 1 FROM public.delivery_note_items line WHERE line.dn_id = created_note_id
    AND line.sr_item_id = fixture.line_id AND line.allocated_qty = 2)
    OR NOT EXISTS (SELECT 1 FROM public.item_warehouse stock WHERE stock.item_id = fixture.item_id
      AND stock.warehouse_id = context.warehouse_id AND stock.reserved_stock = 2) THEN
    RAISE EXCEPTION 'Active create did not persist its line and stock reservation';
  END IF;
  SELECT item_id, request_id, line_id, note_id INTO STRICT fixture FROM dn_selection_cases WHERE kind = 'active_add';
  result := public.add_delivery_note_items_transactionally(context.company_id, context.actor_id,
    context.business_unit_id, fixture.note_id, ARRAY[context.actor_id], context.prefix,
    jsonb_build_array(jsonb_build_object('sr_item_id', fixture.line_id, 'allocated_qty', 2)));
  IF jsonb_array_length(result -> 'deliveryNoteItemIds') <> 1 OR result -> 'pickList' ->> 'pickListId' IS NULL
    OR NOT EXISTS (SELECT 1 FROM public.pick_list_items line WHERE line.sr_item_id = fixture.line_id AND line.allocated_qty = 2)
    OR NOT EXISTS (SELECT 1 FROM public.item_warehouse stock WHERE stock.item_id = fixture.item_id
      AND stock.warehouse_id = context.warehouse_id AND stock.reserved_stock = 2) THEN
    RAISE EXCEPTION 'Active add did not persist its line, pick and stock reservation';
  END IF;

  -- Inactive owned items must still reject; inactive foreign/deleted-parent
  -- items must reach normal invalid-source handling without leaking item state.
  FOR fixture IN SELECT kind, line_id, note_id FROM dn_selection_cases
    WHERE kind IN ('inactive', 'deleted_parent', 'foreign_parent')
    UNION ALL SELECT 'missing', gen_random_uuid(), note_id FROM dn_selection_cases WHERE kind = 'inactive'
  LOOP
    selected_line := fixture.line_id;
    expected_error := CASE WHEN fixture.kind = 'inactive' THEN 'TRANSACTION_ITEM_INACTIVE'
      ELSE 'DELIVERY_NOTE_INVALID_STOCK_REQUEST_ITEM' END;
    FOREACH operation IN ARRAY ARRAY['create', 'add'] LOOP
      before_snapshot := pg_temp.dn_selection_snapshot();
      payload := jsonb_build_array(jsonb_build_object('sr_item_id', selected_line, 'allocated_qty', 1));
      BEGIN
        IF operation = 'create' THEN
          PERFORM public.create_delivery_notes_transactionally(context.company_id, context.actor_id,
            context.business_unit_id, 'transfer_to_store', context.prefix || '-rejected', NULL, payload);
        ELSE
          PERFORM public.add_delivery_note_items_transactionally(context.company_id, context.actor_id,
            context.business_unit_id, fixture.note_id, ARRAY[context.actor_id], context.prefix, payload);
        END IF;
        RAISE EXCEPTION 'Invalid selection unexpectedly accepted: %, %', operation, fixture.kind;
      EXCEPTION WHEN raise_exception THEN
        IF SQLERRM <> expected_error THEN RAISE; END IF;
      END;
      IF pg_temp.dn_selection_snapshot() IS DISTINCT FROM before_snapshot THEN
        RAISE EXCEPTION 'Rejected selection changed workflow data: %, %', operation, fixture.kind;
      END IF;
    END LOOP;
  END LOOP;

  -- Trigger failures prove rollback after earlier header/source/line/ledger
  -- writes (create), and after reservations and pick creation (add).
  FOREACH operation IN ARRAY ARRAY['create', 'add'] LOOP
    SELECT line_id, note_id INTO STRICT fixture FROM dn_selection_cases WHERE kind = 'rollback_' || operation;
    payload := jsonb_build_array(jsonb_build_object('sr_item_id', fixture.line_id, 'allocated_qty', 2));
    before_snapshot := pg_temp.dn_selection_snapshot();
    PERFORM set_config('test.fail_dn_selection_' || operation, 'on', TRUE);
    expected_error := CASE operation WHEN 'create' THEN 'FORCED_DN_SELECTION_CREATE_FAILURE'
      ELSE 'FORCED_DN_SELECTION_ADD_FAILURE' END;
    BEGIN
      IF operation = 'create' THEN
        PERFORM public.create_delivery_notes_transactionally(context.company_id, context.actor_id,
          context.business_unit_id, 'transfer_to_store', context.prefix || '-rollback', NULL, payload);
      ELSE
        PERFORM public.add_delivery_note_items_transactionally(context.company_id, context.actor_id,
          context.business_unit_id, fixture.note_id, ARRAY[context.actor_id], context.prefix, payload);
      END IF;
      RAISE EXCEPTION 'Forced % failure unexpectedly succeeded', operation;
    EXCEPTION WHEN raise_exception THEN
      IF SQLERRM <> expected_error THEN RAISE; END IF;
    END;
    PERFORM set_config('test.fail_dn_selection_' || operation, 'off', TRUE);
    IF pg_temp.dn_selection_snapshot() IS DISTINCT FROM before_snapshot THEN
      RAISE EXCEPTION 'Forced % failure left partial workflow or stock changes', operation;
    END IF;
  END LOOP;
  RAISE NOTICE 'PASS: authenticated delivery-note create/add, active/inactive items, parent company/deletion scope, missing lines and transactional rollback';
END $$;
SET CONSTRAINTS ALL IMMEDIATE;
RESET ROLE;
ROLLBACK;
