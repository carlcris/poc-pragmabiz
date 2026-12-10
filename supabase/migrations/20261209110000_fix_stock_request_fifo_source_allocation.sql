BEGIN;

-- Source warehouses are authoritative on DN lines. Existing document data is not rewritten.
ALTER TABLE public.delivery_notes ALTER COLUMN fulfilling_warehouse_id DROP NOT NULL;
ALTER TABLE public.delivery_note_items
  DROP CONSTRAINT IF EXISTS delivery_note_items_dn_id_sr_item_id_key,
  DROP CONSTRAINT IF EXISTS delivery_note_items_dn_sr_item_warehouse_key;
ALTER TABLE public.delivery_note_items ADD CONSTRAINT delivery_note_items_dn_sr_item_warehouse_key
  UNIQUE (dn_id, sr_item_id, fulfilling_warehouse_id);

CREATE OR REPLACE FUNCTION public.allocate_delivery_note_request_lines(
  p_company_id UUID,
  p_user_id UUID,
  p_business_unit_id UUID,
  p_fulfillment_mode TEXT,
  p_notes TEXT,
  p_driver_name TEXT,
  p_lines JSONB,
  p_existing_dn_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_line_count INTEGER;
  v_distinct_line_count INTEGER;
  v_input RECORD;
  v_line RECORD;
  v_source RECORD;
  v_existing_allocated_qty NUMERIC;
  v_max_allocatable_qty NUMERIC;
  v_remaining_qty NUMERIC;
  v_take_qty NUMERIC;
  v_take_base_qty NUMERIC;
  v_dn_id UUID;
  v_dn_no TEXT;
  v_new_item_id UUID;
  v_added_item_ids UUID[] := ARRAY[]::UUID[];
  v_target RECORD;
  v_locked_dn_ids UUID[];
  v_requesting_warehouse_id UUID;
  v_dn_map JSONB := '{}'::JSONB;
  v_dn_ids JSONB := '[]'::JSONB;
  v_dn_key TEXT;
  v_planned_batch_qty JSONB := '{}'::JSONB;
  v_planned_location_qty JSONB := '{}'::JSONB;
  v_warehouse_allocations JSONB;
  v_location_plan_delta JSONB;
  v_batch_plan_delta JSONB;
  v_now TIMESTAMPTZ := NOW();
BEGIN
  IF auth.uid() IS NOT NULL AND auth.uid() <> p_user_id THEN
    RAISE EXCEPTION 'DELIVERY_NOTE_UNAUTHORIZED';
  END IF;

  IF p_business_unit_id IS NULL THEN
    RAISE EXCEPTION 'DELIVERY_NOTE_BUSINESS_UNIT_REQUIRED';
  END IF;

  IF NOT public.user_has_permission(
    p_user_id,
    'stock_requests',
    'edit',
    p_business_unit_id
  ) THEN
    RAISE EXCEPTION 'DELIVERY_NOTE_UNAUTHORIZED';
  END IF;

  IF p_fulfillment_mode IS NULL OR p_fulfillment_mode NOT IN ('transfer_to_store', 'customer_pickup_from_warehouse') THEN
    RAISE EXCEPTION 'DELIVERY_NOTE_INVALID_FULFILLMENT_MODE';
  END IF;

  IF jsonb_typeof(p_lines) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'DELIVERY_NOTE_INVALID_LINES';
  END IF;
  IF jsonb_array_length(p_lines) NOT BETWEEN 1 AND 100 THEN
    RAISE EXCEPTION 'DELIVERY_NOTE_INVALID_LINES';
  END IF;

  SELECT COUNT(*), COUNT(DISTINCT parsed.sr_item_id)
  INTO v_line_count, v_distinct_line_count
  FROM jsonb_to_recordset(p_lines) AS parsed(sr_item_id UUID, allocated_qty NUMERIC);

  IF v_line_count < 1 OR v_line_count > 100 OR v_distinct_line_count <> v_line_count THEN
    RAISE EXCEPTION 'DELIVERY_NOTE_INVALID_LINES';
  END IF;

  IF (SELECT COUNT(*) FROM public.stock_request_items request_item
      JOIN public.stock_requests request_row ON request_row.id = request_item.stock_request_id
        AND request_row.company_id = p_company_id AND request_row.deleted_at IS NULL
      JOIN jsonb_to_recordset(p_lines) selected(sr_item_id UUID)
        ON selected.sr_item_id = request_item.id) <> v_line_count THEN
    RAISE EXCEPTION 'DELIVERY_NOTE_INVALID_STOCK_REQUEST_ITEM';
  END IF;

  PERFORM public.assert_active_transaction_items(p_company_id, ARRAY(
    SELECT request_item.item_id
    FROM public.stock_request_items request_item
    JOIN public.stock_requests request_row
      ON request_row.id = request_item.stock_request_id
     AND request_row.company_id = p_company_id
     AND request_row.deleted_at IS NULL
    JOIN jsonb_to_recordset(p_lines) selected(sr_item_id UUID)
      ON selected.sr_item_id = request_item.id
  ));

  -- Lock the complete workflow and inventory set before any document counter.
  -- Item ordering cannot vary with random request-line identifiers.
  SELECT COALESCE(array_agg(locked_note.id ORDER BY locked_note.id), ARRAY[]::UUID[])
  INTO v_locked_dn_ids
  FROM (
    SELECT delivery_note.id
  FROM public.delivery_notes delivery_note
  WHERE delivery_note.company_id = p_company_id
    AND delivery_note.status NOT IN ('voided', 'dispatched', 'received')
    AND EXISTS (
      SELECT 1 FROM public.delivery_note_items delivery_item
      JOIN jsonb_to_recordset(p_lines) selected(sr_item_id UUID)
        ON selected.sr_item_id = delivery_item.sr_item_id
      WHERE delivery_item.dn_id = delivery_note.id AND delivery_item.company_id = p_company_id
        AND delivery_item.is_voided IS FALSE
    )
    ORDER BY delivery_note.id FOR UPDATE

  ) locked_note;

  PERFORM delivery_item.id
  FROM public.delivery_note_items delivery_item
  JOIN public.delivery_notes delivery_note ON delivery_note.id = delivery_item.dn_id
    AND delivery_note.company_id = p_company_id
    AND delivery_note.status NOT IN ('voided', 'dispatched', 'received')
    AND delivery_note.id = ANY(v_locked_dn_ids)
  JOIN jsonb_to_recordset(p_lines) selected(sr_item_id UUID)
    ON selected.sr_item_id = delivery_item.sr_item_id
  WHERE delivery_item.company_id = p_company_id AND delivery_item.is_voided IS FALSE
  ORDER BY delivery_item.id FOR UPDATE OF delivery_item;

  PERFORM request_row.id
  FROM public.stock_requests request_row
  WHERE request_row.company_id = p_company_id AND request_row.deleted_at IS NULL
    AND EXISTS (
      SELECT 1 FROM public.stock_request_items request_item
      JOIN jsonb_to_recordset(p_lines) selected(sr_item_id UUID)
        ON selected.sr_item_id = request_item.id
      WHERE request_item.stock_request_id = request_row.id
    )
  ORDER BY request_row.id FOR UPDATE;

  PERFORM request_item.id
  FROM public.stock_request_items request_item
  JOIN jsonb_to_recordset(p_lines) selected(sr_item_id UUID)
    ON selected.sr_item_id = request_item.id
  ORDER BY request_item.id FOR UPDATE OF request_item;

  -- Another allocator may have committed while the request locks were waiting.
  -- Never acquire a newly discovered DN lock after SR/inventory locks.
  IF EXISTS (
    SELECT 1 FROM public.delivery_notes delivery_note
    JOIN public.delivery_note_items delivery_item ON delivery_item.dn_id = delivery_note.id
      AND delivery_item.company_id = p_company_id AND delivery_item.is_voided IS FALSE
    JOIN jsonb_to_recordset(p_lines) selected(sr_item_id UUID)
      ON selected.sr_item_id = delivery_item.sr_item_id
    WHERE delivery_note.company_id = p_company_id
      AND delivery_note.status NOT IN ('voided', 'dispatched', 'received')
      AND NOT delivery_note.id = ANY(v_locked_dn_ids)
  ) THEN RAISE EXCEPTION 'DELIVERY_NOTE_ALLOCATION_CHANGED'; END IF;

  PERFORM item_stock.id
  FROM public.item_warehouse item_stock
  JOIN public.warehouses warehouse ON warehouse.id = item_stock.warehouse_id
    AND warehouse.company_id = p_company_id
    AND warehouse.business_unit_id = p_business_unit_id
    AND warehouse.is_active IS TRUE AND warehouse.deleted_at IS NULL
  WHERE item_stock.company_id = p_company_id AND item_stock.deleted_at IS NULL
    AND item_stock.item_id IN (
      SELECT request_item.item_id FROM public.stock_request_items request_item
      JOIN jsonb_to_recordset(p_lines) selected(sr_item_id UUID)
        ON selected.sr_item_id = request_item.id
    )
  ORDER BY item_stock.id FOR UPDATE OF item_stock;

  IF p_existing_dn_id IS NOT NULL THEN
    SELECT delivery_note.id, delivery_note.dn_no, delivery_note.status,
      delivery_note.requesting_business_unit_id, delivery_note.fulfilling_business_unit_id,
      delivery_note.requesting_warehouse_id
    INTO v_target
    FROM public.delivery_notes delivery_note
    WHERE delivery_note.id = p_existing_dn_id AND delivery_note.company_id = p_company_id
      AND delivery_note.deleted_at IS NULL
    FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'DELIVERY_NOTE_NOT_FOUND'; END IF;
    IF v_target.status <> 'dispatched' THEN RAISE EXCEPTION 'DELIVERY_NOTE_NOT_DISPATCHED'; END IF;
    IF v_target.fulfilling_business_unit_id <> p_business_unit_id THEN
      RAISE EXCEPTION 'DELIVERY_NOTE_BUSINESS_UNIT_MISMATCH';
    END IF;
    v_requesting_warehouse_id := v_target.requesting_warehouse_id;
    v_dn_map := jsonb_build_object(v_target.requesting_business_unit_id::TEXT, p_existing_dn_id);
    v_dn_ids := jsonb_build_array(jsonb_build_object(
      'deliveryNoteId', p_existing_dn_id, 'deliveryNoteNo', v_target.dn_no));
  END IF;

  FOR v_input IN
    SELECT parsed.sr_item_id, parsed.allocated_qty
    FROM jsonb_to_recordset(p_lines) AS parsed(sr_item_id UUID, allocated_qty NUMERIC)
    JOIN public.stock_request_items ordering_item ON ordering_item.id = parsed.sr_item_id
    ORDER BY (ordering_item.selected_item_batch_id IS NULL), parsed.sr_item_id
  LOOP
    IF v_input.sr_item_id IS NULL
       OR v_input.allocated_qty IS NULL
       OR v_input.allocated_qty <= 0 THEN
      RAISE EXCEPTION 'DELIVERY_NOTE_INVALID_LINE_QUANTITY';
    END IF;

    SELECT
      request_item.id AS sr_item_id,
      request_item.stock_request_id AS sr_id,
      request_item.item_id,
      request_item.item_unit_option_id,
      request_item.selected_item_batch_id,
      request_item.uom_id,
      request_item.requested_qty,
      COALESCE(request_item.dispatch_qty, 0) AS dispatch_qty,
      request_row.status::TEXT AS request_status,
      request_row.business_unit_id AS requesting_business_unit_id,
      request_row.fulfilling_business_unit_id,
      GREATEST(COALESCE(unit_option.qty_per_unit, 1), 1)::NUMERIC AS qty_per_unit
    INTO v_line
    FROM public.stock_request_items request_item
    JOIN public.stock_requests request_row
      ON request_row.id = request_item.stock_request_id
     AND request_row.company_id = p_company_id
     AND request_row.deleted_at IS NULL
    LEFT JOIN public.item_unit_options unit_option
      ON unit_option.id = request_item.item_unit_option_id
     AND unit_option.company_id = p_company_id
     AND unit_option.deleted_at IS NULL
    WHERE request_item.id = v_input.sr_item_id
    FOR UPDATE OF request_item, request_row;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'DELIVERY_NOTE_INVALID_STOCK_REQUEST_ITEM';
    END IF;

    IF v_line.fulfilling_business_unit_id <> p_business_unit_id THEN
      RAISE EXCEPTION 'DELIVERY_NOTE_BUSINESS_UNIT_MISMATCH';
    END IF;

    IF p_existing_dn_id IS NOT NULL THEN
      IF v_line.requesting_business_unit_id <> v_target.requesting_business_unit_id THEN
        RAISE EXCEPTION 'DELIVERY_NOTE_BUSINESS_UNIT_MISMATCH';
      END IF;
    END IF;
    IF p_existing_dn_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.delivery_note_items existing_item
      WHERE existing_item.dn_id = p_existing_dn_id AND existing_item.sr_item_id = v_line.sr_item_id
    ) THEN RAISE EXCEPTION 'DELIVERY_NOTE_DUPLICATE_STOCK_REQUEST_ITEM'; END IF;

    IF (p_existing_dn_id IS NULL AND v_line.request_status NOT IN ('approved', 'partially_allocated', 'allocated'))
       OR (p_existing_dn_id IS NOT NULL AND v_line.request_status IN ('draft', 'cancelled', 'completed', 'fulfilled')) THEN
      RAISE EXCEPTION 'DELIVERY_NOTE_INELIGIBLE_STOCK_REQUEST';
    END IF;

    SELECT COALESCE(SUM(delivery_item.allocated_qty), 0)
    INTO v_existing_allocated_qty
    FROM public.delivery_note_items delivery_item
    JOIN public.delivery_notes delivery_note
      ON delivery_note.id = delivery_item.dn_id
     AND delivery_note.company_id = p_company_id
    WHERE delivery_item.company_id = p_company_id
      AND delivery_item.sr_item_id = v_line.sr_item_id
      AND delivery_item.is_voided = FALSE
      AND delivery_note.status NOT IN ('voided', 'dispatched', 'received');

    v_max_allocatable_qty := GREATEST(
      COALESCE(v_line.requested_qty, 0)
        - COALESCE(v_line.dispatch_qty, 0)
        - v_existing_allocated_qty,
      0
    );

    IF v_line.qty_per_unit > 1 AND v_input.allocated_qty <> TRUNC(v_input.allocated_qty) THEN
      RAISE EXCEPTION 'DELIVERY_NOTE_WHOLE_UNIT_REQUIRED';
    END IF;

    IF v_input.allocated_qty > v_max_allocatable_qty THEN
      RAISE EXCEPTION 'DELIVERY_NOTE_REQUEST_QUANTITY_EXCEEDED';
    END IF;

    v_remaining_qty := v_input.allocated_qty;

    -- Source plans exist only for this call. Warehouse reservations are written
    -- below; exact batch/location reservations remain owned by pick-list creation.
    WITH raw_sources AS (
      SELECT
        warehouse.id AS warehouse_id,
        warehouse.warehouse_code,
        batch_location.id AS batch_location_id,
        batch.id AS item_batch_id,
        batch.received_at,
        FLOOR(
          GREATEST(COALESCE(item_stock.available_stock, 0), 0) / v_line.qty_per_unit
        )::NUMERIC AS warehouse_available_qty,
        GREATEST(
          COALESCE(batch_location.qty_on_hand, 0)
            - COALESCE(batch_location.qty_reserved, 0)
            - COALESCE((v_planned_location_qty ->> batch_location.id::TEXT)::NUMERIC, 0),
          0
        )::NUMERIC AS location_available_base,
        GREATEST(
          COALESCE(batch.qty_on_hand, 0)
            - COALESCE(batch.qty_reserved, 0)
            - COALESCE((v_planned_batch_qty ->> batch.id::TEXT)::NUMERIC, 0),
          0
        )::NUMERIC AS batch_available_base
      FROM public.warehouses warehouse
      JOIN public.item_warehouse item_stock
        ON item_stock.company_id = p_company_id
       AND item_stock.warehouse_id = warehouse.id
       AND item_stock.item_id = v_line.item_id
       AND item_stock.deleted_at IS NULL
      JOIN public.item_batch_locations batch_location
        ON batch_location.company_id = p_company_id
       AND batch_location.warehouse_id = warehouse.id
       AND batch_location.item_id = v_line.item_id
       AND batch_location.deleted_at IS NULL
      JOIN public.warehouse_locations allocation_location
        ON allocation_location.id = batch_location.location_id
       AND allocation_location.company_id = batch_location.company_id
       AND allocation_location.warehouse_id = batch_location.warehouse_id
       AND allocation_location.is_active IS TRUE
       AND allocation_location.is_storable IS TRUE
       AND allocation_location.is_pickable IS TRUE
       AND allocation_location.deleted_at IS NULL
      JOIN public.item_batches batch
        ON batch.id = batch_location.item_batch_id
       AND batch.company_id = batch_location.company_id
       AND batch.deleted_at IS NULL
      WHERE warehouse.company_id = p_company_id
        AND warehouse.business_unit_id = p_business_unit_id
        AND warehouse.is_active IS TRUE
        AND warehouse.deleted_at IS NULL
        AND (
          v_line.selected_item_batch_id IS NULL
          OR batch.id = v_line.selected_item_batch_id
        )
    ),
    batch_capped_sources AS (
      SELECT
        raw_sources.warehouse_id,
        raw_sources.warehouse_code,
        raw_sources.batch_location_id,
        raw_sources.item_batch_id,
        raw_sources.received_at,
        raw_sources.warehouse_available_qty,
        FLOOR(
          GREATEST(
            LEAST(
              raw_sources.location_available_base,
              raw_sources.batch_available_base - COALESCE(
                SUM(raw_sources.location_available_base) OVER (
                  PARTITION BY raw_sources.item_batch_id
                  ORDER BY raw_sources.received_at, raw_sources.batch_location_id
                  ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
                ),
                0
              )
            ),
            0
          ) / v_line.qty_per_unit
        )::NUMERIC AS source_available_qty
      FROM raw_sources
    ),
    warehouse_capped_sources AS (
      SELECT
        batch_capped_sources.warehouse_id,
        batch_capped_sources.warehouse_code,
        batch_capped_sources.batch_location_id,
        batch_capped_sources.item_batch_id,
        batch_capped_sources.received_at,
        GREATEST(
          LEAST(
            batch_capped_sources.source_available_qty,
            batch_capped_sources.warehouse_available_qty - COALESCE(
              SUM(batch_capped_sources.source_available_qty) OVER (
                PARTITION BY batch_capped_sources.warehouse_id
                ORDER BY batch_capped_sources.received_at, batch_capped_sources.batch_location_id
                ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
              ),
              0
            )
          ),
          0
        )::NUMERIC AS source_available_qty
      FROM batch_capped_sources
      WHERE batch_capped_sources.source_available_qty > 0
    ),
    selected_sources AS (
      SELECT
        warehouse_capped_sources.warehouse_id,
        warehouse_capped_sources.warehouse_code,
        warehouse_capped_sources.batch_location_id,
        warehouse_capped_sources.item_batch_id,
        warehouse_capped_sources.received_at,
        GREATEST(
          LEAST(
            warehouse_capped_sources.source_available_qty,
            v_input.allocated_qty - COALESCE(
              SUM(warehouse_capped_sources.source_available_qty) OVER (
                ORDER BY warehouse_capped_sources.received_at, warehouse_capped_sources.batch_location_id
                ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
              ),
              0
            )
          ),
          0
        )::NUMERIC AS allocated_qty
      FROM warehouse_capped_sources
      WHERE warehouse_capped_sources.source_available_qty > 0
    ),
    warehouse_allocations AS (
      SELECT
        selected_sources.warehouse_id,
        selected_sources.warehouse_code,
        MIN(selected_sources.received_at) AS oldest_received_at,
        SUM(selected_sources.allocated_qty)::NUMERIC AS allocated_qty
      FROM selected_sources
      WHERE selected_sources.allocated_qty > 0
      GROUP BY selected_sources.warehouse_id, selected_sources.warehouse_code
    ),
    batch_allocations AS (
      SELECT
        selected_sources.item_batch_id,
        SUM(selected_sources.allocated_qty * v_line.qty_per_unit)::NUMERIC AS quantity_base
      FROM selected_sources
      WHERE selected_sources.allocated_qty > 0
      GROUP BY selected_sources.item_batch_id
    )
    SELECT
      COALESCE((
        SELECT jsonb_agg(
          jsonb_build_object(
            'warehouse_id', warehouse_allocations.warehouse_id,
            'warehouse_code', warehouse_allocations.warehouse_code,
            'oldest_received_at', warehouse_allocations.oldest_received_at,
            'allocated_qty', warehouse_allocations.allocated_qty
          )
          ORDER BY
            warehouse_allocations.oldest_received_at,
            warehouse_allocations.warehouse_code,
            warehouse_allocations.warehouse_id
        )
        FROM warehouse_allocations
      ), '[]'::JSONB),
      COALESCE((
        SELECT jsonb_object_agg(
          selected_sources.batch_location_id::TEXT,
          COALESCE((v_planned_location_qty ->> selected_sources.batch_location_id::TEXT)::NUMERIC, 0)
            + selected_sources.allocated_qty * v_line.qty_per_unit
        )
        FROM selected_sources
        WHERE selected_sources.allocated_qty > 0
      ), '{}'::JSONB),
      COALESCE((
        SELECT jsonb_object_agg(
          batch_allocations.item_batch_id::TEXT,
          COALESCE((v_planned_batch_qty ->> batch_allocations.item_batch_id::TEXT)::NUMERIC, 0)
            + batch_allocations.quantity_base
        )
        FROM batch_allocations
      ), '{}'::JSONB)
    INTO v_warehouse_allocations, v_location_plan_delta, v_batch_plan_delta;

    -- Merge selected base quantities once per request line. The warehouse balance
    -- already reflects earlier line reservations, so it must not be reduced again.
    v_planned_location_qty := v_planned_location_qty || v_location_plan_delta;
    v_planned_batch_qty := v_planned_batch_qty || v_batch_plan_delta;

    FOR v_source IN
      SELECT parsed.warehouse_id, parsed.warehouse_code, parsed.allocated_qty
      FROM jsonb_to_recordset(v_warehouse_allocations) AS parsed(
        warehouse_id UUID,
        warehouse_code TEXT,
        oldest_received_at TIMESTAMPTZ,
        allocated_qty NUMERIC
      )
      ORDER BY parsed.oldest_received_at, parsed.warehouse_code, parsed.warehouse_id
    LOOP
      v_take_qty := v_source.allocated_qty;

      v_dn_key := v_line.requesting_business_unit_id::TEXT;
      v_dn_id := NULLIF(v_dn_map ->> v_dn_key, '')::UUID;

      IF v_dn_id IS NULL THEN
        INSERT INTO public.delivery_notes (
          company_id,
          business_unit_id,
          requesting_business_unit_id,
          fulfilling_business_unit_id,
          status,
          requesting_warehouse_id,
          fulfilling_warehouse_id,
          fulfillment_mode,
          notes,
          driver_name,
          created_by,
          updated_by,
          created_at,
          updated_at
        )
        VALUES (
          p_company_id,
          p_business_unit_id,
          v_line.requesting_business_unit_id,
          p_business_unit_id,
          'draft',
          NULL,
          v_source.warehouse_id,
          p_fulfillment_mode,
          NULLIF(btrim(COALESCE(p_notes, '')), ''),
          NULLIF(btrim(COALESCE(p_driver_name, '')), ''),
          p_user_id,
          p_user_id,
          v_now,
          v_now
        )
        RETURNING id, dn_no INTO v_dn_id, v_dn_no;

        v_dn_map := jsonb_set(v_dn_map, ARRAY[v_dn_key], to_jsonb(v_dn_id::TEXT), TRUE);
        v_dn_ids := v_dn_ids || jsonb_build_array(
          jsonb_build_object(
            'deliveryNoteId', v_dn_id,
            'deliveryNoteNo', v_dn_no
          )
        );
      END IF;

      INSERT INTO public.delivery_note_sources (
        company_id,
        dn_id,
        sr_id,
        created_at
      )
      VALUES (
        p_company_id,
        v_dn_id,
        v_line.sr_id,
        v_now
      )
      ON CONFLICT (dn_id, sr_id) DO NOTHING;

      INSERT INTO public.delivery_note_items (
        company_id,
        dn_id,
        sr_id,
        sr_item_id,
        item_id,
        item_unit_option_id,
        uom_id,
        requesting_warehouse_id,
        fulfilling_warehouse_id,
        allocated_qty,
        picked_qty,
        short_qty,
        dispatched_qty,
        created_at,
        updated_at
      )
      VALUES (
        p_company_id,
        v_dn_id,
        v_line.sr_id,
        v_line.sr_item_id,
        v_line.item_id,
        v_line.item_unit_option_id,
        v_line.uom_id,
        v_requesting_warehouse_id,
        v_source.warehouse_id,
        v_take_qty,
        0,
        v_take_qty,
        0,
        v_now,
        v_now
      ) RETURNING id INTO v_new_item_id;
      v_added_item_ids := array_append(v_added_item_ids, v_new_item_id);

      v_take_base_qty := v_take_qty * v_line.qty_per_unit;
      UPDATE public.item_warehouse
      SET
        reserved_stock = COALESCE(reserved_stock, 0) + v_take_base_qty,
        updated_by = p_user_id,
        updated_at = v_now
      WHERE company_id = p_company_id
        AND item_id = v_line.item_id
        AND warehouse_id = v_source.warehouse_id
        AND deleted_at IS NULL;

      v_remaining_qty := v_remaining_qty - v_take_qty;
    END LOOP;

    IF v_remaining_qty > 0 THEN
      IF v_line.selected_item_batch_id IS NOT NULL THEN
        RAISE EXCEPTION 'DELIVERY_NOTE_SELECTED_BATCH_INSUFFICIENT';
      END IF;
      RAISE EXCEPTION 'DELIVERY_NOTE_INSUFFICIENT_INVENTORY';
    END IF;
  END LOOP;

  PERFORM public.reconcile_stock_request_statuses(ARRAY(
    SELECT DISTINCT selected_item.stock_request_id
    FROM public.stock_request_items selected_item
    JOIN jsonb_to_recordset(p_lines) parsed(sr_item_id UUID)
      ON parsed.sr_item_id = selected_item.id
  ), p_user_id);

  UPDATE public.delivery_notes delivery_note
  SET fulfilling_warehouse_id = source_summary.common_warehouse_id,
      updated_by = p_user_id, updated_at = v_now
  FROM (
    SELECT delivery_item.dn_id,
      CASE WHEN COUNT(DISTINCT delivery_item.fulfilling_warehouse_id) = 1
        THEN (array_agg(DISTINCT delivery_item.fulfilling_warehouse_id))[1]
        ELSE NULL END AS common_warehouse_id
    FROM public.delivery_note_items delivery_item
    WHERE delivery_item.dn_id IN (
      SELECT (entry ->> 'deliveryNoteId')::UUID FROM jsonb_array_elements(v_dn_ids) entry
    ) AND delivery_item.is_voided IS FALSE
    GROUP BY delivery_item.dn_id
  ) source_summary
  WHERE delivery_note.id = source_summary.dn_id;

  RETURN jsonb_build_object('deliveryNotes', v_dn_ids,
    'deliveryNoteItemIds', to_jsonb(v_added_item_ids));
END;
$$;

REVOKE ALL ON FUNCTION public.allocate_delivery_note_request_lines(UUID, UUID, UUID, TEXT, TEXT, TEXT, JSONB, UUID)
  FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.create_delivery_notes_transactionally(
  p_company_id UUID, p_user_id UUID, p_business_unit_id UUID,
  p_fulfillment_mode TEXT, p_notes TEXT, p_driver_name TEXT, p_lines JSONB
)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  RETURN public.allocate_delivery_note_request_lines(p_company_id, p_user_id,
    p_business_unit_id, p_fulfillment_mode, p_notes, p_driver_name, p_lines);
END;
$$;
COMMENT ON FUNCTION public.create_delivery_notes_transactionally(UUID, UUID, UUID, TEXT, TEXT, TEXT, JSONB)
  IS 'Creates one DN per requesting business unit with warehouse-specific FIFO lines and atomic reservations.';

DROP FUNCTION IF EXISTS public.create_pick_list_with_allocation(UUID, UUID, UUID, UUID[], TEXT, UUID, TEXT, UUID);
CREATE OR REPLACE FUNCTION public.create_pick_list_with_allocation(
  p_company_id UUID,
  p_user_id UUID,
  p_dn_id UUID,
  p_picker_user_ids UUID[],
  p_notes TEXT DEFAULT NULL,
  p_current_business_unit_id UUID DEFAULT NULL,
  p_batch_allocation_mode TEXT DEFAULT NULL,
  p_location_scopes JSONB DEFAULT '[]'::JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_delivery_note_status TEXT;
  v_fulfilling_business_unit_id UUID;
  v_fulfilling_warehouse_id UUID;
  v_location_scope_id UUID;
  v_picker_user_ids UUID[];
  v_picker_count INTEGER;
  v_existing_pick_list_id UUID;
  v_pick_list_id UUID;
  v_pick_list_no TEXT;
  v_now TIMESTAMPTZ := NOW();
  v_mode TEXT := NULLIF(btrim(COALESCE(p_batch_allocation_mode, '')), '');
  v_pending_count INTEGER := 0;
  v_delivery_item RECORD;
  v_outstanding_qty NUMERIC;
  v_qty_per_unit NUMERIC;
  v_required_base_qty NUMERIC;
  v_first_source RECORD;
  v_single_source RECORD;
  v_total_available_qty NUMERIC;
  v_remaining_qty NUMERIC;
  v_take_qty NUMERIC;
  v_source RECORD;
BEGIN
  IF auth.uid() IS NOT NULL AND auth.uid() <> p_user_id THEN
    RAISE EXCEPTION 'PICK_LIST_UNAUTHORIZED';
  END IF;

  IF v_mode IS NOT NULL AND v_mode NOT IN ('single_sufficient', 'split') THEN
    RAISE EXCEPTION 'PICK_ALLOCATION_INVALID_MODE';
  END IF;

  SELECT
    delivery_note.status,
    delivery_note.fulfilling_business_unit_id
  INTO
    v_delivery_note_status,
    v_fulfilling_business_unit_id
  FROM public.delivery_notes delivery_note
  WHERE delivery_note.id = p_dn_id
    AND delivery_note.company_id = p_company_id
    AND delivery_note.deleted_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PICK_LIST_DELIVERY_NOTE_NOT_FOUND';
  END IF;

  IF v_delivery_note_status NOT IN ('confirmed', 'dispatched') THEN
    RAISE EXCEPTION 'PICK_LIST_INVALID_DELIVERY_NOTE_STATUS';
  END IF;

  IF p_current_business_unit_id IS NULL
     OR p_current_business_unit_id <> v_fulfilling_business_unit_id
     OR NOT public.user_has_permission(
       p_user_id,
       'stock_requests',
       'edit',
       p_current_business_unit_id
     ) THEN
    RAISE EXCEPTION 'PICK_LIST_UNAUTHORIZED';
  END IF;

  IF jsonb_typeof(COALESCE(p_location_scopes, '[]'::JSONB)) <> 'array'
     OR jsonb_array_length(COALESCE(p_location_scopes, '[]'::JSONB)) > 100 THEN
    RAISE EXCEPTION 'PICK_ALLOCATION_SCOPE_INVALID';
  END IF;
  IF (SELECT COUNT(*) FROM jsonb_to_recordset(COALESCE(p_location_scopes, '[]'::JSONB))
        scope("warehouseId" UUID, "locationId" UUID)) <>
     (SELECT COUNT(DISTINCT scope."warehouseId")
        FROM jsonb_to_recordset(COALESCE(p_location_scopes, '[]'::JSONB))
        scope("warehouseId" UUID, "locationId" UUID))
     OR EXISTS (
       SELECT 1 FROM jsonb_to_recordset(COALESCE(p_location_scopes, '[]'::JSONB))
         selected("warehouseId" UUID, "locationId" UUID)
       WHERE selected."locationId" IS NULL OR NOT EXISTS (
         SELECT 1 FROM public.warehouse_locations location_row
         JOIN public.delivery_note_items delivery_item
           ON delivery_item.dn_id = p_dn_id AND delivery_item.company_id = p_company_id
          AND delivery_item.fulfilling_warehouse_id = location_row.warehouse_id
          AND delivery_item.is_voided IS FALSE
         WHERE location_row.id = selected."locationId" AND location_row.company_id = p_company_id
           AND location_row.warehouse_id = selected."warehouseId"
           AND location_row.is_active IS TRUE AND location_row.deleted_at IS NULL
       )
     ) THEN RAISE EXCEPTION 'PICK_ALLOCATION_SCOPE_INVALID';
  END IF;

  -- Reserve every source only after acquiring the same bounded inventory lock set.
  PERFORM item_stock.id FROM public.item_warehouse item_stock
  JOIN public.delivery_note_items delivery_item ON delivery_item.dn_id = p_dn_id
    AND delivery_item.company_id = p_company_id AND delivery_item.is_voided IS FALSE
    AND delivery_item.item_id = item_stock.item_id
    AND delivery_item.fulfilling_warehouse_id = item_stock.warehouse_id
  WHERE item_stock.company_id = p_company_id AND item_stock.deleted_at IS NULL
  ORDER BY item_stock.id FOR UPDATE OF item_stock;

  SELECT pick_list.id
  INTO v_existing_pick_list_id
  FROM public.pick_lists pick_list
  WHERE pick_list.company_id = p_company_id
    AND pick_list.dn_id = p_dn_id
    AND pick_list.status IN ('pending', 'in_progress', 'paused')
    AND pick_list.deleted_at IS NULL
  LIMIT 1
  FOR UPDATE;

  IF v_existing_pick_list_id IS NOT NULL THEN
    RAISE EXCEPTION 'PICK_LIST_ACTIVE_EXISTS';
  END IF;

  SELECT ARRAY(
    SELECT DISTINCT picker_id
    FROM unnest(COALESCE(p_picker_user_ids, ARRAY[]::UUID[])) picker_id
    WHERE picker_id IS NOT NULL
  )
  INTO v_picker_user_ids;

  IF COALESCE(cardinality(v_picker_user_ids), 0) < 1
     OR cardinality(v_picker_user_ids) > 50 THEN
    RAISE EXCEPTION 'PICK_LIST_PICKER_REQUIRED';
  END IF;

  SELECT COUNT(*)
  INTO v_picker_count
  FROM public.users user_row
  WHERE user_row.company_id = p_company_id
    AND user_row.id = ANY(v_picker_user_ids)
    AND user_row.is_active IS TRUE
    AND user_row.deleted_at IS NULL;

  IF v_picker_count <> cardinality(v_picker_user_ids) THEN
    RAISE EXCEPTION 'PICK_LIST_INVALID_PICKER';
  END IF;

  INSERT INTO public.pick_lists (
    company_id,
    business_unit_id,
    dn_id,
    status,
    notes,
    created_by,
    updated_by,
    created_at,
    updated_at
  )
  VALUES (
    p_company_id,
    v_fulfilling_business_unit_id,
    p_dn_id,
    'pending',
    NULLIF(btrim(COALESCE(p_notes, '')), ''),
    p_user_id,
    p_user_id,
    v_now,
    v_now
  )
  RETURNING id, pick_list_no INTO v_pick_list_id, v_pick_list_no;

  INSERT INTO public.pick_list_assignees (
    company_id,
    pick_list_id,
    user_id,
    assigned_at,
    assigned_by
  )
  SELECT
    p_company_id,
    v_pick_list_id,
    picker_id,
    v_now,
    p_user_id
  FROM unnest(v_picker_user_ids) picker_id;

  FOR v_delivery_item IN
    SELECT
      delivery_item.id,
      delivery_item.sr_id,
      delivery_item.sr_item_id,
      delivery_item.item_id,
      delivery_item.item_unit_option_id,
      delivery_item.uom_id,
      delivery_item.fulfilling_warehouse_id,
      request_item.selected_item_batch_id,
      delivery_item.allocated_qty,
      delivery_item.picked_qty,
      COALESCE(unit_option.qty_per_unit, 1) AS qty_per_unit
    FROM public.delivery_note_items delivery_item
    JOIN public.stock_request_items request_item
      ON request_item.id = delivery_item.sr_item_id
    LEFT JOIN public.item_unit_options unit_option
      ON unit_option.id = delivery_item.item_unit_option_id
     AND unit_option.company_id = delivery_item.company_id
     AND unit_option.deleted_at IS NULL
    WHERE delivery_item.company_id = p_company_id
      AND delivery_item.dn_id = p_dn_id
      AND delivery_item.is_voided IS FALSE
      AND COALESCE(delivery_item.allocated_qty, 0) > 0
    ORDER BY (request_item.selected_item_batch_id IS NULL), delivery_item.created_at, delivery_item.id
    FOR UPDATE OF delivery_item
  LOOP
    v_fulfilling_warehouse_id := v_delivery_item.fulfilling_warehouse_id;
    IF NOT EXISTS (SELECT 1 FROM public.warehouses warehouse
      WHERE warehouse.id = v_fulfilling_warehouse_id AND warehouse.company_id = p_company_id
        AND warehouse.business_unit_id = v_fulfilling_business_unit_id
        AND warehouse.is_active IS TRUE AND warehouse.deleted_at IS NULL) THEN
      RAISE EXCEPTION 'PICK_LIST_UNAUTHORIZED';
    END IF;
    SELECT scope."locationId" INTO v_location_scope_id
    FROM jsonb_to_recordset(COALESCE(p_location_scopes, '[]'::JSONB))
      scope("warehouseId" UUID, "locationId" UUID)
    WHERE scope."warehouseId" = v_fulfilling_warehouse_id;
    v_outstanding_qty := GREATEST(
      0,
      COALESCE(v_delivery_item.allocated_qty, 0)
        - COALESCE(v_delivery_item.picked_qty, 0)
    );
    IF v_outstanding_qty <= 0 THEN
      CONTINUE;
    END IF;

    v_pending_count := v_pending_count + 1;
    v_qty_per_unit := GREATEST(COALESCE(v_delivery_item.qty_per_unit, 1), 1);
    v_required_base_qty := v_outstanding_qty * v_qty_per_unit;

    WITH raw_sources AS (
      SELECT
        batch_location.id AS batch_location_id,
        batch_location.location_id,
        batch_location.batch_location_sku,
        batch_location.created_at,
        batch.id AS item_batch_id,
        batch.batch_code,
        batch.received_at,
        GREATEST(
          COALESCE(batch_location.qty_on_hand, 0)
            - COALESCE(batch_location.qty_reserved, 0),
          0
        )::NUMERIC AS location_available_base,
        GREATEST(
          COALESCE(batch.qty_on_hand, 0) - COALESCE(batch.qty_reserved, 0),
          0
        )::NUMERIC AS batch_available_base
      FROM public.item_batch_locations batch_location
      JOIN public.warehouse_locations allocation_location
        ON allocation_location.id = batch_location.location_id
       AND allocation_location.company_id = batch_location.company_id
       AND allocation_location.warehouse_id = batch_location.warehouse_id
       AND allocation_location.is_active IS TRUE
       AND allocation_location.is_storable IS TRUE
       AND allocation_location.is_pickable IS TRUE
       AND allocation_location.deleted_at IS NULL
       AND (v_location_scope_id IS NULL OR allocation_location.path_ids @> ARRAY[v_location_scope_id])
      JOIN public.item_batches batch
        ON batch.id = batch_location.item_batch_id
       AND batch.company_id = batch_location.company_id
       AND batch.deleted_at IS NULL
      WHERE batch_location.company_id = p_company_id
        AND batch_location.item_id = v_delivery_item.item_id
        AND batch_location.warehouse_id = v_fulfilling_warehouse_id
        AND batch_location.deleted_at IS NULL
        AND (
          v_delivery_item.selected_item_batch_id IS NULL
          OR batch.id = v_delivery_item.selected_item_batch_id
        )
    ),
    capped_sources AS (
      SELECT
        raw_sources.batch_location_id,
        raw_sources.location_id,
        raw_sources.batch_location_sku,
        raw_sources.item_batch_id,
        raw_sources.batch_code,
        raw_sources.received_at,
        GREATEST(
          LEAST(
            raw_sources.location_available_base,
            raw_sources.batch_available_base - COALESCE(
              SUM(raw_sources.location_available_base) OVER (
                PARTITION BY raw_sources.item_batch_id
                ORDER BY
                  raw_sources.received_at,
                  raw_sources.created_at,
                  raw_sources.batch_location_id
                ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
              ),
              0
            )
          ),
          0
        )::NUMERIC AS available_base_qty
      FROM raw_sources
    )
    SELECT
      capped_sources.batch_location_id,
      capped_sources.location_id,
      capped_sources.batch_location_sku,
      capped_sources.item_batch_id,
      capped_sources.batch_code,
      capped_sources.received_at,
      capped_sources.available_base_qty
    INTO v_first_source
    FROM capped_sources
    WHERE capped_sources.available_base_qty > 0
    ORDER BY
      capped_sources.received_at,
      capped_sources.batch_location_id
    LIMIT 1;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'PICK_ALLOCATION_INSUFFICIENT_BATCH_QUANTITY';
    END IF;

    IF v_first_source.available_base_qty >= v_required_base_qty THEN
      INSERT INTO public.pick_list_items (
        company_id,
        pick_list_id,
        dn_item_id,
        sr_id,
        sr_item_id,
        item_id,
        item_unit_option_id,
        uom_id,
        allocated_qty,
        picked_qty,
        short_qty,
        suggested_pick_location_id,
        suggested_pick_batch_code,
        suggested_pick_batch_received_at,
        suggested_batch_location_sku,
        created_at,
        updated_at
      )
      VALUES (
        p_company_id,
        v_pick_list_id,
        v_delivery_item.id,
        v_delivery_item.sr_id,
        v_delivery_item.sr_item_id,
        v_delivery_item.item_id,
        v_delivery_item.item_unit_option_id,
        v_delivery_item.uom_id,
        v_outstanding_qty,
        0,
        v_outstanding_qty,
        v_first_source.location_id,
        v_first_source.batch_code,
        v_first_source.received_at,
        v_first_source.batch_location_sku,
        v_now,
        v_now
      );
      CONTINUE;
    END IF;

    WITH raw_sources AS (
      SELECT
        batch_location.id AS batch_location_id,
        batch_location.location_id,
        batch_location.batch_location_sku,
        batch_location.created_at,
        batch.id AS item_batch_id,
        batch.batch_code,
        batch.received_at,
        GREATEST(
          COALESCE(batch_location.qty_on_hand, 0)
            - COALESCE(batch_location.qty_reserved, 0),
          0
        )::NUMERIC AS location_available_base,
        GREATEST(
          COALESCE(batch.qty_on_hand, 0) - COALESCE(batch.qty_reserved, 0),
          0
        )::NUMERIC AS batch_available_base
      FROM public.item_batch_locations batch_location
      JOIN public.warehouse_locations allocation_location
        ON allocation_location.id = batch_location.location_id
       AND allocation_location.company_id = batch_location.company_id
       AND allocation_location.warehouse_id = batch_location.warehouse_id
       AND allocation_location.is_active IS TRUE
       AND allocation_location.is_storable IS TRUE
       AND allocation_location.is_pickable IS TRUE
       AND allocation_location.deleted_at IS NULL
       AND (v_location_scope_id IS NULL OR allocation_location.path_ids @> ARRAY[v_location_scope_id])
      JOIN public.item_batches batch
        ON batch.id = batch_location.item_batch_id
       AND batch.company_id = batch_location.company_id
       AND batch.deleted_at IS NULL
      WHERE batch_location.company_id = p_company_id
        AND batch_location.item_id = v_delivery_item.item_id
        AND batch_location.warehouse_id = v_fulfilling_warehouse_id
        AND batch_location.deleted_at IS NULL
        AND (
          v_delivery_item.selected_item_batch_id IS NULL
          OR batch.id = v_delivery_item.selected_item_batch_id
        )
    ),
    capped_sources AS (
      SELECT
        raw_sources.batch_location_id,
        raw_sources.location_id,
        raw_sources.batch_location_sku,
        raw_sources.item_batch_id,
        raw_sources.batch_code,
        raw_sources.received_at,
        GREATEST(
          LEAST(
            raw_sources.location_available_base,
            raw_sources.batch_available_base - COALESCE(
              SUM(raw_sources.location_available_base) OVER (
                PARTITION BY raw_sources.item_batch_id
                ORDER BY
                  raw_sources.received_at,
                  raw_sources.created_at,
                  raw_sources.batch_location_id
                ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
              ),
              0
            )
          ),
          0
        )::NUMERIC AS available_base_qty
      FROM raw_sources
    )
    SELECT
      capped_sources.batch_location_id,
      capped_sources.location_id,
      capped_sources.batch_location_sku,
      capped_sources.item_batch_id,
      capped_sources.batch_code,
      capped_sources.received_at,
      capped_sources.available_base_qty
    INTO v_single_source
    FROM capped_sources
    WHERE capped_sources.available_base_qty >= v_required_base_qty
    ORDER BY
      capped_sources.received_at,
      capped_sources.batch_location_id
    LIMIT 1;

    IF v_mode = 'single_sufficient' THEN
      IF NOT FOUND THEN
        RAISE EXCEPTION 'PICK_ALLOCATION_SINGLE_SOURCE_UNAVAILABLE';
      END IF;

      INSERT INTO public.pick_list_items (
        company_id,
        pick_list_id,
        dn_item_id,
        sr_id,
        sr_item_id,
        item_id,
        item_unit_option_id,
        uom_id,
        allocated_qty,
        picked_qty,
        short_qty,
        suggested_pick_location_id,
        suggested_pick_batch_code,
        suggested_pick_batch_received_at,
        suggested_batch_location_sku,
        created_at,
        updated_at
      )
      VALUES (
        p_company_id,
        v_pick_list_id,
        v_delivery_item.id,
        v_delivery_item.sr_id,
        v_delivery_item.sr_item_id,
        v_delivery_item.item_id,
        v_delivery_item.item_unit_option_id,
        v_delivery_item.uom_id,
        v_outstanding_qty,
        0,
        v_outstanding_qty,
        v_single_source.location_id,
        v_single_source.batch_code,
        v_single_source.received_at,
        v_single_source.batch_location_sku,
        v_now,
        v_now
      );
      CONTINUE;
    END IF;

    IF v_mode IS DISTINCT FROM 'split' THEN
      RAISE EXCEPTION 'PICK_ALLOCATION_CHOICE_REQUIRED';
    END IF;

    WITH raw_sources AS (
      SELECT
        batch_location.id AS batch_location_id,
        batch_location.item_batch_id,
        batch_location.created_at,
        batch.received_at,
        GREATEST(
          COALESCE(batch_location.qty_on_hand, 0)
            - COALESCE(batch_location.qty_reserved, 0),
          0
        )::NUMERIC AS location_available_base,
        GREATEST(
          COALESCE(batch.qty_on_hand, 0) - COALESCE(batch.qty_reserved, 0),
          0
        )::NUMERIC AS batch_available_base
      FROM public.item_batch_locations batch_location
      JOIN public.warehouse_locations allocation_location
        ON allocation_location.id = batch_location.location_id
       AND allocation_location.company_id = batch_location.company_id
       AND allocation_location.warehouse_id = batch_location.warehouse_id
       AND allocation_location.is_active IS TRUE
       AND allocation_location.is_storable IS TRUE
       AND allocation_location.is_pickable IS TRUE
       AND allocation_location.deleted_at IS NULL
       AND (v_location_scope_id IS NULL OR allocation_location.path_ids @> ARRAY[v_location_scope_id])
      JOIN public.item_batches batch
        ON batch.id = batch_location.item_batch_id
       AND batch.company_id = batch_location.company_id
       AND batch.deleted_at IS NULL
      WHERE batch_location.company_id = p_company_id
        AND batch_location.item_id = v_delivery_item.item_id
        AND batch_location.warehouse_id = v_fulfilling_warehouse_id
        AND batch_location.deleted_at IS NULL
        AND (
          v_delivery_item.selected_item_batch_id IS NULL
          OR batch.id = v_delivery_item.selected_item_batch_id
        )
    ),
    capped_sources AS (
      SELECT GREATEST(
        LEAST(
          raw_sources.location_available_base,
          raw_sources.batch_available_base - COALESCE(
            SUM(raw_sources.location_available_base) OVER (
              PARTITION BY raw_sources.item_batch_id
              ORDER BY
                raw_sources.received_at,
                raw_sources.created_at,
                raw_sources.batch_location_id
              ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
            ),
            0
          )
        ),
        0
      )::NUMERIC AS available_base_qty
      FROM raw_sources
    )
    SELECT COALESCE(SUM(FLOOR(capped_sources.available_base_qty / v_qty_per_unit)), 0)
    INTO v_total_available_qty
    FROM capped_sources;

    IF v_total_available_qty < v_outstanding_qty THEN
      RAISE EXCEPTION 'PICK_ALLOCATION_INSUFFICIENT_BATCH_QUANTITY';
    END IF;

    v_remaining_qty := v_outstanding_qty;
    FOR v_source IN
      WITH raw_sources AS (
        SELECT
          batch_location.id AS batch_location_id,
          batch_location.location_id,
          batch_location.batch_location_sku,
          batch_location.created_at,
          batch.id AS item_batch_id,
          batch.batch_code,
          batch.received_at,
          GREATEST(
            COALESCE(batch_location.qty_on_hand, 0)
              - COALESCE(batch_location.qty_reserved, 0),
            0
          )::NUMERIC AS location_available_base,
          GREATEST(
            COALESCE(batch.qty_on_hand, 0) - COALESCE(batch.qty_reserved, 0),
            0
          )::NUMERIC AS batch_available_base
        FROM public.item_batch_locations batch_location
      JOIN public.warehouse_locations allocation_location
        ON allocation_location.id = batch_location.location_id
       AND allocation_location.company_id = batch_location.company_id
       AND allocation_location.warehouse_id = batch_location.warehouse_id
       AND allocation_location.is_active IS TRUE
       AND allocation_location.is_storable IS TRUE
       AND allocation_location.is_pickable IS TRUE
       AND allocation_location.deleted_at IS NULL
       AND (v_location_scope_id IS NULL OR allocation_location.path_ids @> ARRAY[v_location_scope_id])
        JOIN public.item_batches batch
          ON batch.id = batch_location.item_batch_id
         AND batch.company_id = batch_location.company_id
         AND batch.deleted_at IS NULL
        WHERE batch_location.company_id = p_company_id
          AND batch_location.item_id = v_delivery_item.item_id
          AND batch_location.warehouse_id = v_fulfilling_warehouse_id
          AND batch_location.deleted_at IS NULL
          AND (
            v_delivery_item.selected_item_batch_id IS NULL
            OR batch.id = v_delivery_item.selected_item_batch_id
          )
      ),
      capped_sources AS (
        SELECT
          raw_sources.batch_location_id,
          raw_sources.location_id,
          raw_sources.batch_location_sku,
          raw_sources.item_batch_id,
          raw_sources.batch_code,
          raw_sources.received_at,
          FLOOR(
            GREATEST(
              LEAST(
                raw_sources.location_available_base,
                raw_sources.batch_available_base - COALESCE(
                  SUM(raw_sources.location_available_base) OVER (
                    PARTITION BY raw_sources.item_batch_id
                    ORDER BY
                      raw_sources.received_at,
                      raw_sources.created_at,
                      raw_sources.batch_location_id
                    ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
                  ),
                  0
                )
              ),
              0
            ) / v_qty_per_unit
          )::NUMERIC AS available_qty
        FROM raw_sources
      )
      SELECT
        capped_sources.batch_location_id,
        capped_sources.location_id,
        capped_sources.batch_location_sku,
        capped_sources.item_batch_id,
        capped_sources.batch_code,
        capped_sources.received_at,
        capped_sources.available_qty
      FROM capped_sources
      WHERE capped_sources.available_qty > 0
      ORDER BY
        capped_sources.received_at,
        capped_sources.batch_location_id
    LOOP
      EXIT WHEN v_remaining_qty <= 0;
      v_take_qty := LEAST(v_remaining_qty, v_source.available_qty);

      INSERT INTO public.pick_list_items (
        company_id,
        pick_list_id,
        dn_item_id,
        sr_id,
        sr_item_id,
        item_id,
        item_unit_option_id,
        uom_id,
        allocated_qty,
        picked_qty,
        short_qty,
        suggested_pick_location_id,
        suggested_pick_batch_code,
        suggested_pick_batch_received_at,
        suggested_batch_location_sku,
        created_at,
        updated_at
      )
      VALUES (
        p_company_id,
        v_pick_list_id,
        v_delivery_item.id,
        v_delivery_item.sr_id,
        v_delivery_item.sr_item_id,
        v_delivery_item.item_id,
        v_delivery_item.item_unit_option_id,
        v_delivery_item.uom_id,
        v_take_qty,
        0,
        v_take_qty,
        v_source.location_id,
        v_source.batch_code,
        v_source.received_at,
        v_source.batch_location_sku,
        v_now,
        v_now
      );

      v_remaining_qty := v_remaining_qty - v_take_qty;
    END LOOP;

    IF v_remaining_qty > 0 THEN
      RAISE EXCEPTION 'PICK_ALLOCATION_INSUFFICIENT_BATCH_QUANTITY';
    END IF;
  END LOOP;

  IF v_pending_count = 0 THEN
    RAISE EXCEPTION 'PICK_LIST_NO_PENDING_LINES';
  END IF;

  UPDATE public.delivery_notes
  SET
    status = 'queued_for_picking',
    updated_at = v_now,
    updated_by = p_user_id
  WHERE id = p_dn_id
    AND company_id = p_company_id;

  RETURN jsonb_build_object(
    'pickListId', v_pick_list_id,
    'pickListNo', v_pick_list_no
  );
END;
$$;
REVOKE ALL ON FUNCTION public.create_pick_list_with_allocation(UUID, UUID, UUID, UUID[], TEXT, UUID, TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_pick_list_with_allocation(UUID, UUID, UUID, UUID[], TEXT, UUID, TEXT, JSONB) TO authenticated, service_role;
DROP FUNCTION IF EXISTS public.record_delivery_note_receiving_scan(UUID, UUID, UUID, UUID, TEXT, TEXT, UUID, NUMERIC, NUMERIC, UUID, TEXT, TEXT, TEXT, UUID);
CREATE OR REPLACE FUNCTION public.record_delivery_note_receiving_scan(
  p_company_id UUID,
  p_business_unit_id UUID,
  p_user_id UUID,
  p_dn_id UUID,
  p_qr_code TEXT,
  p_box_id TEXT,
  p_item_id UUID,
  p_qr_qty NUMERIC,
  p_accepted_qty NUMERIC DEFAULT NULL,
  p_item_unit_option_id UUID DEFAULT NULL,
  p_adjustment_reason TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL,
  p_batch_number TEXT DEFAULT NULL,
  p_location_id UUID DEFAULT NULL,
  p_delivery_note_item_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_dn RECORD;
  v_dn_item RECORD;
  v_item RECORD;
  v_item_unit_option_id UUID;
  v_uom_id UUID;
  v_match_count INTEGER;
  v_candidate_ids UUID[];
  v_source_identity_count INTEGER;
  v_has_remaining BOOLEAN;
  v_existing_scan_count NUMERIC;
  v_next_scan_count NUMERIC;
  v_accepted_qty NUMERIC := 1;
  v_scan_id UUID;
  v_exception_id UUID;
  v_notes TEXT;
  v_adjustment_reason TEXT;
  v_is_over_received BOOLEAN := FALSE;
BEGIN
  IF (SELECT auth.uid()) IS NULL OR (SELECT auth.uid()) <> p_user_id OR NOT EXISTS (
    SELECT 1 FROM public.users actor WHERE actor.id = p_user_id AND actor.company_id = p_company_id
      AND actor.is_active IS TRUE AND actor.deleted_at IS NULL
  ) OR p_business_unit_id IS DISTINCT FROM public.get_current_business_unit_id() OR NOT EXISTS (
    SELECT 1 FROM public.user_business_unit_access access_row WHERE access_row.user_id = p_user_id
      AND access_row.business_unit_id = p_business_unit_id
  ) OR NOT public.user_has_permission(p_user_id, 'delivery_notes', 'edit', p_business_unit_id)
    OR NOT public.user_has_permission(p_user_id, 'delivery_notes.operation.receive_delivery_notes.edit', 'edit', p_business_unit_id)
  THEN RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501'; END IF;

  IF NULLIF(BTRIM(p_box_id), '') IS NULL THEN
    RAISE EXCEPTION 'Box ID is required';
  END IF;

  IF p_qr_qty IS NULL OR p_qr_qty <= 0 THEN
    RAISE EXCEPTION 'Scanned quantity must be greater than zero';
  END IF;

  SELECT status, receiving_started_at, requesting_business_unit_id, requesting_warehouse_id
  INTO v_dn
  FROM public.delivery_notes
  WHERE id = p_dn_id
    AND company_id = p_company_id
    AND deleted_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Delivery note not found';
  END IF;

  IF v_dn.requesting_business_unit_id IS DISTINCT FROM p_business_unit_id
     OR (auth.uid() IS NOT NULL AND auth.uid() <> p_user_id) THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501';
  END IF;

  IF v_dn.status <> 'dispatched' THEN
    RAISE EXCEPTION 'Only dispatched delivery notes can be received';
  END IF;

  IF v_dn.receiving_started_at IS NULL OR v_dn.requesting_warehouse_id IS NULL THEN
    RAISE EXCEPTION 'DELIVERY_NOTE_RECEIVING_NOT_STARTED';
  END IF;

  SELECT uom_id
  INTO v_item
  FROM public.items
  WHERE id = p_item_id
    AND company_id = p_company_id
    AND deleted_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Item not found';
  END IF;

  SELECT iuo.id, iuo.uom_id
  INTO v_item_unit_option_id, v_uom_id
  FROM public.item_unit_options iuo
  WHERE iuo.company_id = p_company_id
    AND iuo.item_id = p_item_id
    AND iuo.deleted_at IS NULL
    AND (
      (p_item_unit_option_id IS NOT NULL AND iuo.id = p_item_unit_option_id)
      OR (p_item_unit_option_id IS NULL AND iuo.is_default)
      OR (p_item_unit_option_id IS NULL AND iuo.is_base)
    )
  ORDER BY
    CASE
      WHEN p_item_unit_option_id IS NOT NULL AND iuo.id = p_item_unit_option_id THEN 0
      WHEN iuo.is_default THEN 1
      WHEN iuo.is_base THEN 2
      ELSE 3
    END,
    iuo.sort_order,
    iuo.created_at
  LIMIT 1;

  v_item_unit_option_id := COALESCE(v_item_unit_option_id, p_item_unit_option_id);
  v_uom_id := COALESCE(v_uom_id, v_item.uom_id);

  -- A barcode's batch identifies actual dispatched work, not an arbitrary first SR line.
  SELECT array_agg(candidate.id ORDER BY candidate.created_at, candidate.id),
    COALESCE(bool_or(candidate.remaining_qty > 0), FALSE)
  INTO v_candidate_ids, v_has_remaining
  FROM (
    SELECT dni.id, dni.created_at,
      dni.dispatched_qty - (SELECT COUNT(*) FROM public.delivery_note_item_receiving_scans existing_scan
        WHERE existing_scan.company_id = p_company_id AND existing_scan.dn_item_id = dni.id
          AND existing_scan.voided_at IS NULL) AS remaining_qty
    FROM public.delivery_note_items dni
    WHERE dni.company_id = p_company_id AND dni.dn_id = p_dn_id AND dni.item_id = p_item_id
      AND dni.is_voided IS FALSE
      AND (p_item_unit_option_id IS NULL OR dni.item_unit_option_id = p_item_unit_option_id
        OR dni.item_unit_option_id IS NULL)
      AND (p_delivery_note_item_id IS NULL OR dni.id = p_delivery_note_item_id)
      AND (NULLIF(BTRIM(p_batch_number), '') IS NULL OR EXISTS (
        SELECT 1 FROM public.delivery_note_item_picks pick
        WHERE pick.delivery_note_item_id = dni.id AND pick.company_id = p_company_id
          AND pick.deleted_at IS NULL AND pick.dispatched_qty > 0
          AND pick.picked_batch_code = BTRIM(p_batch_number)
      ))
  ) candidate;
  v_match_count := COALESCE(cardinality(v_candidate_ids), 0);
  IF p_delivery_note_item_id IS NOT NULL AND v_match_count = 0 THEN
    RAISE EXCEPTION 'DELIVERY_NOTE_RECEIVING_LINE_INVALID';
  END IF;
  IF v_match_count > 1 AND p_delivery_note_item_id IS NULL THEN
    SELECT COUNT(DISTINCT (pick.picked_batch_code, pick.picked_batch_received_at, source.expiration_date))
    INTO v_source_identity_count
    FROM public.delivery_note_item_picks pick
    LEFT JOIN public.item_batches source ON source.company_id = pick.company_id
      AND source.item_id = pick.item_id AND source.warehouse_id = pick.source_warehouse_id
      AND source.batch_code = pick.picked_batch_code
      AND source.received_at = pick.picked_batch_received_at AND source.deleted_at IS NULL
    WHERE pick.company_id = p_company_id AND pick.delivery_note_item_id = ANY(v_candidate_ids)
      AND pick.dispatched_qty > 0 AND pick.deleted_at IS NULL
      AND (NULLIF(BTRIM(p_batch_number), '') IS NULL OR pick.picked_batch_code = BTRIM(p_batch_number));
    IF NULLIF(BTRIM(p_batch_number), '') IS NULL OR v_source_identity_count <> 1 THEN
      RAISE EXCEPTION 'DELIVERY_NOTE_RECEIVING_LINE_AMBIGUOUS';
    END IF;
  END IF;

  IF v_match_count > 0 THEN
    SELECT dni.id, dni.dispatched_qty, dni.item_unit_option_id, dni.uom_id
    INTO v_dn_item
    FROM public.delivery_note_items dni
    WHERE dni.id = ANY(v_candidate_ids)
      AND (NOT v_has_remaining OR dni.dispatched_qty > (
        SELECT COUNT(*) FROM public.delivery_note_item_receiving_scans existing_scan
        WHERE existing_scan.company_id = p_company_id AND existing_scan.dn_item_id = dni.id
          AND existing_scan.voided_at IS NULL
      ))
    ORDER BY dni.created_at, dni.id
    LIMIT 1 FOR UPDATE;

    SELECT COALESCE(COUNT(*), 0)::NUMERIC
    INTO v_existing_scan_count
    FROM public.delivery_note_item_receiving_scans
    WHERE company_id = p_company_id
      AND dn_item_id = v_dn_item.id
      AND voided_at IS NULL;

    v_next_scan_count := v_existing_scan_count + 1;
    v_is_over_received := v_next_scan_count > COALESCE(v_dn_item.dispatched_qty, 0);
    v_notes := NULLIF(BTRIM(p_notes), '');
    v_adjustment_reason := NULLIF(BTRIM(p_adjustment_reason), '');

    IF v_is_over_received THEN
      v_adjustment_reason := COALESCE(v_adjustment_reason, 'Over-received scan recorded');
      v_notes := CONCAT_WS(
        E'\n',
        v_notes,
        FORMAT(
          'Over-received scan: scan count %s exceeds dispatched quantity %s.',
          v_next_scan_count,
          COALESCE(v_dn_item.dispatched_qty, 0)
        )
      );
    END IF;

    IF v_dn.receiving_started_at IS NULL THEN
      UPDATE public.delivery_notes
      SET
        receiving_started_at = now(),
        receiving_started_by = p_user_id,
        updated_by = p_user_id,
        updated_at = now()
      WHERE id = p_dn_id
        AND company_id = p_company_id;
    END IF;

    INSERT INTO public.delivery_note_item_receiving_scans (
      company_id,
      business_unit_id,
      dn_id,
      dn_item_id,
      item_id,
      item_unit_option_id,
      uom_id,
      box_id,
      qr_code,
      qr_qty,
      accepted_qty,
      adjustment_reason,
      notes,
      scanned_by
    )
    VALUES (
      p_company_id,
      p_business_unit_id,
      p_dn_id,
      v_dn_item.id,
      p_item_id,
      COALESCE(v_dn_item.item_unit_option_id, v_item_unit_option_id),
      COALESCE(v_dn_item.uom_id, v_uom_id),
      BTRIM(p_box_id),
      COALESCE(p_qr_code, ''),
      p_qr_qty,
      v_accepted_qty,
      v_adjustment_reason,
      v_notes,
      p_user_id
    )
    RETURNING id INTO v_scan_id;

    PERFORM public.refresh_delivery_note_item_received_qty(p_company_id, v_dn_item.id);

    RETURN jsonb_build_object(
      'type', 'scan',
      'scanId', v_scan_id,
      'deliveryNoteItemId', v_dn_item.id,
      'isUnexpected', FALSE,
      'isOverReceived', v_is_over_received
    );
  END IF;

  IF EXISTS (SELECT 1 FROM public.delivery_note_items known_item
    WHERE known_item.dn_id = p_dn_id AND known_item.company_id = p_company_id
      AND known_item.item_id = p_item_id AND known_item.is_voided IS FALSE) THEN
    RAISE EXCEPTION 'DELIVERY_NOTE_RECEIVING_LINE_INVALID';
  END IF;

  PERFORM public.assert_active_transaction_items(p_company_id, ARRAY[p_item_id]);

  IF v_dn.receiving_started_at IS NULL THEN
    UPDATE public.delivery_notes
    SET
      receiving_started_at = now(),
      receiving_started_by = p_user_id,
      updated_by = p_user_id,
      updated_at = now()
    WHERE id = p_dn_id
      AND company_id = p_company_id;
  END IF;

  INSERT INTO public.delivery_note_receiving_exceptions (
    company_id,
    business_unit_id,
    dn_id,
    item_id,
    item_unit_option_id,
    uom_id,
    box_id,
    qr_code,
    qr_qty,
    accepted_qty,
    batch_number,
    location_id,
    reason,
    notes,
    scanned_by
  )
  VALUES (
    p_company_id,
    p_business_unit_id,
    p_dn_id,
    p_item_id,
    v_item_unit_option_id,
    v_uom_id,
    BTRIM(p_box_id),
    COALESCE(p_qr_code, ''),
    p_qr_qty,
    v_accepted_qty,
    NULLIF(BTRIM(p_batch_number), ''),
    p_location_id,
    'Item scanned during receiving but not found in the delivery note',
    NULLIF(BTRIM(p_notes), ''),
    p_user_id
  )
  RETURNING id INTO v_exception_id;

  RETURN jsonb_build_object(
    'type', 'exception',
    'exceptionId', v_exception_id,
    'isUnexpected', TRUE
  );
END;
$$;
REVOKE ALL ON FUNCTION public.record_delivery_note_receiving_scan(UUID, UUID, UUID, UUID, TEXT, TEXT, UUID, NUMERIC, NUMERIC, UUID, TEXT, TEXT, TEXT, UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_delivery_note_receiving_scan(UUID, UUID, UUID, UUID, TEXT, TEXT, UUID, NUMERIC, NUMERIC, UUID, TEXT, TEXT, TEXT, UUID, UUID) TO authenticated, service_role;
CREATE OR REPLACE FUNCTION public.accept_delivery_note_receiving_exception(p_company_id uuid, p_business_unit_id uuid, p_user_id uuid, p_dn_id uuid, p_exception_id uuid, p_notes text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_exception RECORD;
  v_dn RECORD;
  v_item RECORD;
  v_warehouse_id UUID;
  v_location_id UUID;
  v_stock_tx_id UUID;
  v_now TIMESTAMPTZ := now();
  v_posting_date DATE := CURRENT_DATE;
  v_posting_time TIME := now()::TIME;
  v_qty NUMERIC;
  v_current_stock NUMERIC := 0;
  v_next_stock NUMERIC := 0;
  v_batch_code TEXT;
  v_received_at TIMESTAMPTZ;
  v_expiration_date DATE;
  v_has_source_identity BOOLEAN;
  v_source_identity_count INTEGER;
BEGIN
  IF (SELECT auth.uid()) IS NULL OR (SELECT auth.uid()) <> p_user_id OR NOT EXISTS (
    SELECT 1 FROM public.users actor WHERE actor.id = p_user_id AND actor.company_id = p_company_id
      AND actor.is_active IS TRUE AND actor.deleted_at IS NULL
  ) OR p_business_unit_id IS DISTINCT FROM public.get_current_business_unit_id() OR NOT EXISTS (
    SELECT 1 FROM public.user_business_unit_access access_row WHERE access_row.user_id = p_user_id
      AND access_row.business_unit_id = p_business_unit_id
  ) OR NOT public.user_has_permission(p_user_id, 'delivery_notes', 'edit', p_business_unit_id)
    OR NOT public.user_has_permission(p_user_id, 'delivery_notes.operation.receive_delivery_notes.edit', 'edit', p_business_unit_id)
  THEN RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501'; END IF;
  SELECT id, dn_no, requesting_warehouse_id, fulfilling_warehouse_id, requesting_business_unit_id
  INTO v_dn
  FROM public.delivery_notes
  WHERE id = p_dn_id
    AND company_id = p_company_id
    AND deleted_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Delivery note not found';
  END IF;

  IF v_dn.requesting_business_unit_id IS DISTINCT FROM p_business_unit_id THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501';
  END IF;

  SELECT id, status, accepted_qty, item_id, uom_id, batch_number, location_id, scanned_at
  INTO v_exception
  FROM public.delivery_note_receiving_exceptions
  WHERE id = p_exception_id
    AND company_id = p_company_id
    AND dn_id = p_dn_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Receiving exception not found';
  END IF;

  IF v_exception.status <> 'pending_review' THEN
    RAISE EXCEPTION 'Only pending receiving exceptions can be reviewed';
  END IF;

  PERFORM public.assert_active_transaction_items(p_company_id, ARRAY[v_exception.item_id]);

  v_qty := COALESCE(v_exception.accepted_qty, 0);
  IF v_qty <= 0 THEN
    RAISE EXCEPTION 'Accepted quantity must be greater than zero';
  END IF;

  SELECT item.id, category.expiration_duration, category.expiration_unit,
    COALESCE(NULLIF(BTRIM(time_zone_setting.value #>> '{}'), ''), 'Asia/Manila') AS business_timezone
  INTO v_item
  FROM public.items item
  LEFT JOIN public.item_categories category ON category.id = item.category_id
    AND category.company_id = p_company_id AND category.deleted_at IS NULL
  LEFT JOIN public.settings time_zone_setting ON time_zone_setting.company_id = p_company_id
    AND time_zone_setting.business_unit_id = p_business_unit_id
    AND time_zone_setting.group_key = 'business_unit' AND time_zone_setting.setting_key = 'timezone'
  WHERE item.id = v_exception.item_id AND item.company_id = p_company_id AND item.deleted_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Item not found';
  END IF;

  v_warehouse_id := v_dn.requesting_warehouse_id;
  IF v_warehouse_id IS NULL THEN
    RAISE EXCEPTION 'Delivery note receiving warehouse is missing';
  END IF;

  v_location_id := public.resolve_delivery_note_receiving_location(
    p_company_id, v_warehouse_id, v_exception.item_id, p_user_id, v_exception.location_id
  );

  SELECT COALESCE(current_stock, 0)
  INTO v_current_stock
  FROM public.item_warehouse
  WHERE company_id = p_company_id
    AND item_id = v_exception.item_id
    AND warehouse_id = v_warehouse_id
    AND deleted_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    -- Reserve and lock a missing destination aggregate before any batch row is locked.
    -- ON CONFLICT also locks a destination concurrently created by another inventory workflow.
    INSERT INTO public.item_warehouse(company_id, item_id, warehouse_id, current_stock,
      default_location_id, created_by, updated_by)
    VALUES(p_company_id, v_exception.item_id, v_warehouse_id, 0, v_location_id, p_user_id, p_user_id)
    ON CONFLICT (company_id, item_id, warehouse_id) DO UPDATE
      SET current_stock = public.item_warehouse.current_stock
    RETURNING CASE WHEN public.item_warehouse.deleted_at IS NULL
      THEN COALESCE(public.item_warehouse.current_stock, 0) ELSE 0 END INTO v_current_stock;
  END IF;

  v_current_stock := COALESCE(v_current_stock, 0);
  v_next_stock := v_current_stock + v_qty;
  v_batch_code := COALESCE(NULLIF(BTRIM(v_exception.batch_number), ''),
    'DN-EXCEPTION-' || SUBSTRING(REPLACE(v_exception.id::TEXT, '-', ''), 1, 12));
  PERFORM pg_advisory_xact_lock(hashtextextended(p_company_id::TEXT || ':' || v_warehouse_id::TEXT || ':' || v_batch_code, 0));
  SELECT COUNT(DISTINCT (source.received_at, source.expiration_date))
  INTO v_source_identity_count
  FROM public.item_batches source
  WHERE source.company_id = p_company_id AND source.item_id = v_exception.item_id
    AND source.batch_code = v_batch_code AND source.deleted_at IS NULL
    AND source.warehouse_id IN (
      SELECT DISTINCT delivery_item.fulfilling_warehouse_id FROM public.delivery_note_items delivery_item
      WHERE delivery_item.dn_id = p_dn_id AND delivery_item.company_id = p_company_id
        AND delivery_item.is_voided IS FALSE
    );
  IF v_source_identity_count > 1 THEN
    RAISE EXCEPTION 'DELIVERY_NOTE_RECEIVING_LINE_AMBIGUOUS';
  END IF;
  SELECT source.received_at, source.expiration_date INTO v_received_at, v_expiration_date
  FROM public.item_batches source
  WHERE source.company_id = p_company_id AND source.item_id = v_exception.item_id
    AND source.batch_code = v_batch_code AND source.deleted_at IS NULL
    AND source.warehouse_id IN (
      SELECT DISTINCT delivery_item.fulfilling_warehouse_id FROM public.delivery_note_items delivery_item
      WHERE delivery_item.dn_id = p_dn_id AND delivery_item.company_id = p_company_id
        AND delivery_item.is_voided IS FALSE
    )
  ORDER BY source.id LIMIT 1;
  v_has_source_identity := FOUND;
  IF NOT v_has_source_identity THEN
    SELECT batch.received_at, batch.expiration_date INTO v_received_at, v_expiration_date
    FROM public.item_batches batch WHERE batch.company_id = p_company_id AND batch.item_id = v_exception.item_id
      AND batch.warehouse_id = v_warehouse_id AND batch.batch_code = v_batch_code
      AND batch.deleted_at IS NULL FOR UPDATE;
    IF NOT FOUND THEN
      v_received_at := v_exception.scanned_at;
      v_expiration_date := CASE WHEN v_item.expiration_duration IS NULL THEN NULL
        ELSE public.calculate_category_expiration_date(
          (v_received_at AT TIME ZONE v_item.business_timezone)::DATE,
          v_item.expiration_duration, v_item.expiration_unit
        ) END;
    END IF;
  END IF;



  INSERT INTO public.stock_transactions (
    company_id,
    business_unit_id,
    transaction_type,
    transaction_date,
    warehouse_id,
    to_location_id,
    reference_type,
    reference_id,
    reference_code,
    status,
    notes,
    created_by,
    updated_by
  )
  VALUES (
    p_company_id,
    p_business_unit_id,
    'in',
    v_posting_date,
    v_warehouse_id,
    v_location_id,
    'delivery_note_receiving_exception',
    v_exception.id,
    v_dn.dn_no,
    'posted',
    COALESCE(NULLIF(BTRIM(p_notes), ''), 'Accepted unexpected item from delivery note ' || v_dn.dn_no),
    p_user_id,
    p_user_id
  )
  RETURNING id INTO v_stock_tx_id;

  INSERT INTO public.stock_transaction_items (
    company_id,
    transaction_id,
    item_id,
    quantity,
    uom_id,
    unit_cost,
    total_cost,
    qty_before,
    qty_after,
    valuation_rate,
    stock_value_before,
    stock_value_after,
    posting_date,
    posting_time,
    notes,
    created_by,
    updated_by
  )
  VALUES (
    p_company_id,
    v_stock_tx_id,
    v_exception.item_id,
    v_qty,
    v_exception.uom_id,
    0,
    0,
    v_current_stock,
    v_next_stock,
    0,
    0,
    0,
    v_posting_date,
    v_posting_time,
    COALESCE(NULLIF(BTRIM(p_notes), ''), 'Accepted unexpected receiving exception'),
    p_user_id,
    p_user_id
  );

  INSERT INTO public.item_warehouse (
    company_id,
    item_id,
    warehouse_id,
    current_stock,
    default_location_id,
    created_by,
    updated_by
  )
  VALUES (
    p_company_id,
    v_exception.item_id,
    v_warehouse_id,
    v_qty,
    v_location_id,
    p_user_id,
    p_user_id
  )
  ON CONFLICT (company_id, item_id, warehouse_id) DO UPDATE
  SET
    current_stock = public.item_warehouse.current_stock + EXCLUDED.current_stock,
    default_location_id = COALESCE(public.item_warehouse.default_location_id, EXCLUDED.default_location_id),
    updated_by = EXCLUDED.updated_by,
    updated_at = v_now;

  PERFORM public.post_delivery_note_receiving_batch(
    p_company_id, v_exception.item_id, v_warehouse_id, v_location_id, v_batch_code,
    v_received_at, v_expiration_date, v_qty, p_user_id, v_has_source_identity
  );

  UPDATE public.delivery_note_receiving_exceptions
  SET
    status = 'accepted',
    notes = CONCAT_WS(E'\n', NULLIF(BTRIM(notes), ''), NULLIF(BTRIM(p_notes), '')),
    reviewed_by = p_user_id,
    reviewed_at = v_now,
    updated_at = v_now
  WHERE id = p_exception_id
    AND company_id = p_company_id;
END;
$function$;
CREATE OR REPLACE FUNCTION public.add_delivery_note_items_transactionally(
  p_company_id UUID, p_user_id UUID, p_business_unit_id UUID, p_delivery_note_id UUID,
  p_picker_user_ids UUID[], p_notes TEXT, p_lines JSONB
)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_plan JSONB;
  v_mode TEXT;
  v_pick_list JSONB;
BEGIN
  IF auth.uid() IS NOT NULL AND auth.uid() <> p_user_id THEN
    RAISE EXCEPTION 'DELIVERY_NOTE_UNAUTHORIZED';
  END IF;
  IF p_business_unit_id IS NULL OR NOT public.user_has_permission(
    p_user_id, 'stock_requests', 'edit', p_business_unit_id) THEN
    RAISE EXCEPTION 'DELIVERY_NOTE_UNAUTHORIZED';
  END IF;
  IF COALESCE(cardinality(p_picker_user_ids), 0) < 1
     OR cardinality(p_picker_user_ids) > 50
     OR cardinality(p_picker_user_ids) <> cardinality(ARRAY(
       SELECT DISTINCT picker_id FROM unnest(p_picker_user_ids) picker_id)) THEN
    RAISE EXCEPTION 'PICK_LIST_PICKER_REQUIRED';
  END IF;
  SELECT fulfillment_mode INTO v_mode FROM public.delivery_notes
  WHERE id = p_delivery_note_id AND company_id = p_company_id AND deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'DELIVERY_NOTE_NOT_FOUND'; END IF;
  v_plan := public.allocate_delivery_note_request_lines(p_company_id, p_user_id,
    p_business_unit_id, v_mode, p_notes, NULL, p_lines, p_delivery_note_id);
  v_pick_list := public.create_pick_list_with_allocation(p_company_id, p_user_id,
    p_delivery_note_id, p_picker_user_ids, NULLIF(BTRIM(COALESCE(p_notes, '')), ''),
    p_business_unit_id, 'split', '[]'::JSONB);
  RETURN jsonb_build_object('deliveryNoteItemIds', v_plan -> 'deliveryNoteItemIds',
    'pickList', v_pick_list);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_delivery_performance_report(
  p_company_id UUID,
  p_user_id UUID,
  p_business_unit_id UUID,
  p_start_date DATE,
  p_end_date DATE,
  p_direction TEXT DEFAULT 'all',
  p_performance_status TEXT DEFAULT 'all',
  p_search TEXT DEFAULT NULL,
  p_page INTEGER DEFAULT 1,
  p_limit INTEGER DEFAULT 50
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_offset INTEGER;
  v_result JSONB;
  v_business_timezone TEXT;
BEGIN
  IF auth.uid() IS NOT NULL AND auth.uid() <> p_user_id THEN
    RAISE EXCEPTION 'DELIVERY_PERFORMANCE_UNAUTHORIZED';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.users
    WHERE users.id = p_user_id
      AND users.company_id = p_company_id
      AND users.deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'DELIVERY_PERFORMANCE_UNAUTHORIZED';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.user_business_unit_access
    WHERE user_business_unit_access.user_id = p_user_id
      AND user_business_unit_access.business_unit_id = p_business_unit_id
  ) OR NOT public.user_has_permission(
    p_user_id,
    'reports',
    'view',
    p_business_unit_id
  ) THEN
    RAISE EXCEPTION 'DELIVERY_PERFORMANCE_PERMISSION_DENIED';
  END IF;

  IF p_start_date IS NULL
     OR p_end_date IS NULL
     OR p_end_date < p_start_date
     OR p_end_date - p_start_date > 366 THEN
    RAISE EXCEPTION 'DELIVERY_PERFORMANCE_INVALID_DATE_RANGE';
  END IF;

  IF p_direction NOT IN ('all', 'outbound', 'inbound', 'internal') THEN
    RAISE EXCEPTION 'DELIVERY_PERFORMANCE_INVALID_DIRECTION';
  END IF;

  IF p_performance_status NOT IN ('all', 'on_time', 'late', 'in_transit', 'discrepancy') THEN
    RAISE EXCEPTION 'DELIVERY_PERFORMANCE_INVALID_STATUS';
  END IF;

  IF p_page < 1 OR p_limit < 1 OR p_limit > 500 THEN
    RAISE EXCEPTION 'DELIVERY_PERFORMANCE_INVALID_PAGINATION';
  END IF;

  IF length(COALESCE(p_search, '')) > 100 THEN
    RAISE EXCEPTION 'DELIVERY_PERFORMANCE_SEARCH_TOO_LONG';
  END IF;

  SELECT COALESCE(
    (
      SELECT NULLIF(BTRIM(settings.value #>> '{}'), '')
      FROM public.settings
      WHERE settings.company_id = p_company_id
        AND settings.business_unit_id = p_business_unit_id
        AND settings.group_key = 'business_unit'
        AND settings.setting_key = 'timezone'
      LIMIT 1
    ),
    'Asia/Manila'
  )
  INTO v_business_timezone;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_timezone_names
    WHERE pg_timezone_names.name = v_business_timezone
  ) THEN
    RAISE EXCEPTION 'DELIVERY_PERFORMANCE_INVALID_TIMEZONE';
  END IF;

  v_offset := (p_page - 1) * p_limit;

  WITH scoped_delivery_notes AS MATERIALIZED (
    SELECT
      delivery_notes.id,
      delivery_notes.dn_no,
      delivery_notes.fulfilling_business_unit_id,
      delivery_notes.requesting_business_unit_id,
      source_business_units.name AS source_business_unit_name,
      destination_business_units.name AS destination_business_unit_name,
      warehouses.warehouse_code AS source_warehouse_code,
      warehouses.warehouse_name AS source_warehouse_name,
      delivery_notes.driver_name,
      delivery_notes.plate_number,
      delivery_notes.status::TEXT AS delivery_note_status,
      delivery_notes.dispatched_at,
      COALESCE(delivery_notes.receiving_completed_at, delivery_notes.received_at) AS received_at,
      delivery_notes.receiving_has_discrepancy,
      CASE
        WHEN delivery_notes.fulfilling_business_unit_id = p_business_unit_id
         AND delivery_notes.requesting_business_unit_id = p_business_unit_id THEN 'internal'
        WHEN delivery_notes.fulfilling_business_unit_id = p_business_unit_id THEN 'outbound'
        ELSE 'inbound'
      END AS delivery_direction
    FROM public.delivery_notes
    JOIN public.business_units AS source_business_units
      ON source_business_units.id = delivery_notes.fulfilling_business_unit_id
    JOIN public.business_units AS destination_business_units
      ON destination_business_units.id = delivery_notes.requesting_business_unit_id
    LEFT JOIN LATERAL (
      SELECT STRING_AGG(DISTINCT source_warehouse.warehouse_code, ', '
          ORDER BY source_warehouse.warehouse_code) AS warehouse_code,
        STRING_AGG(DISTINCT source_warehouse.warehouse_name, ', '
          ORDER BY source_warehouse.warehouse_name) AS warehouse_name
      FROM public.delivery_note_items source_line
      JOIN public.warehouses source_warehouse ON source_warehouse.id = source_line.fulfilling_warehouse_id
      WHERE source_line.dn_id = delivery_notes.id AND source_line.company_id = p_company_id
        AND source_line.is_voided IS FALSE
    ) warehouses ON TRUE
    WHERE delivery_notes.company_id = p_company_id
      AND delivery_notes.deleted_at IS NULL
      AND delivery_notes.status <> 'voided'
      AND delivery_notes.dispatched_at IS NOT NULL
      AND delivery_notes.dispatched_at >= (
        p_start_date::TIMESTAMP AT TIME ZONE v_business_timezone
      )
      AND delivery_notes.dispatched_at < (
        (p_end_date + 1)::TIMESTAMP AT TIME ZONE v_business_timezone
      )
      AND (
        delivery_notes.fulfilling_business_unit_id = p_business_unit_id
        OR delivery_notes.requesting_business_unit_id = p_business_unit_id
      )
      AND (
        p_direction = 'all'
        OR CASE
          WHEN delivery_notes.fulfilling_business_unit_id = p_business_unit_id
           AND delivery_notes.requesting_business_unit_id = p_business_unit_id THEN 'internal'
          WHEN delivery_notes.fulfilling_business_unit_id = p_business_unit_id THEN 'outbound'
          ELSE 'inbound'
        END = p_direction
      )
      AND (
        NULLIF(BTRIM(COALESCE(p_search, '')), '') IS NULL
        OR delivery_notes.dn_no ILIKE '%' || BTRIM(p_search) || '%'
        OR source_business_units.name ILIKE '%' || BTRIM(p_search) || '%'
        OR destination_business_units.name ILIKE '%' || BTRIM(p_search) || '%'
        OR warehouses.warehouse_code ILIKE '%' || BTRIM(p_search) || '%'
        OR warehouses.warehouse_name ILIKE '%' || BTRIM(p_search) || '%'
        OR COALESCE(delivery_notes.driver_name, '') ILIKE '%' || BTRIM(p_search) || '%'
        OR COALESCE(delivery_notes.plate_number, '') ILIKE '%' || BTRIM(p_search) || '%'
      )
  ),
  source_commitments AS (
    SELECT
      delivery_note_sources.dn_id,
      MIN(stock_requests.required_date) AS required_date
    FROM scoped_delivery_notes
    JOIN public.delivery_note_sources
      ON delivery_note_sources.dn_id = scoped_delivery_notes.id
     AND delivery_note_sources.company_id = p_company_id
    JOIN public.stock_requests
      ON stock_requests.id = delivery_note_sources.sr_id
     AND stock_requests.company_id = p_company_id
     AND stock_requests.deleted_at IS NULL
    GROUP BY delivery_note_sources.dn_id
  ),
  item_totals AS (
    SELECT
      delivery_note_items.dn_id,
      COALESCE(SUM(delivery_note_items.dispatched_qty), 0)::NUMERIC(20, 2) AS dispatched_qty,
      COALESCE(SUM(delivery_note_items.received_qty), 0)::NUMERIC(20, 2) AS received_qty,
      COALESCE(SUM(delivery_note_items.receiving_variance_qty), 0)::NUMERIC(20, 2) AS variance_qty,
      COALESCE(BOOL_OR(delivery_note_items.receiving_discrepancy_flag), FALSE) AS has_line_discrepancy
    FROM scoped_delivery_notes
    JOIN public.delivery_note_items
      ON delivery_note_items.dn_id = scoped_delivery_notes.id
     AND delivery_note_items.company_id = p_company_id
     AND delivery_note_items.is_voided IS FALSE
    GROUP BY delivery_note_items.dn_id
  ),
  base_deliveries AS (
    SELECT
      scoped_delivery_notes.id,
      scoped_delivery_notes.dn_no,
      scoped_delivery_notes.source_business_unit_name,
      scoped_delivery_notes.destination_business_unit_name,
      scoped_delivery_notes.source_warehouse_code,
      scoped_delivery_notes.source_warehouse_name,
      scoped_delivery_notes.driver_name,
      scoped_delivery_notes.plate_number,
      scoped_delivery_notes.delivery_note_status,
      scoped_delivery_notes.dispatched_at,
      source_commitments.required_date,
      scoped_delivery_notes.received_at,
      scoped_delivery_notes.delivery_direction,
      COALESCE(item_totals.dispatched_qty, 0)::NUMERIC(20, 2) AS dispatched_qty,
      COALESCE(item_totals.received_qty, 0)::NUMERIC(20, 2) AS received_qty,
      COALESCE(item_totals.variance_qty, 0)::NUMERIC(20, 2) AS variance_qty,
      (
        scoped_delivery_notes.receiving_has_discrepancy
        OR COALESCE(item_totals.has_line_discrepancy, FALSE)
        OR COALESCE(item_totals.variance_qty, 0) <> 0
      ) AS has_discrepancy
    FROM scoped_delivery_notes
    LEFT JOIN source_commitments
      ON source_commitments.dn_id = scoped_delivery_notes.id
    LEFT JOIN item_totals
      ON item_totals.dn_id = scoped_delivery_notes.id
  ),
  classified_deliveries AS (
    SELECT
      base_deliveries.id,
      base_deliveries.dn_no,
      base_deliveries.source_business_unit_name,
      base_deliveries.destination_business_unit_name,
      base_deliveries.source_warehouse_code,
      base_deliveries.source_warehouse_name,
      base_deliveries.driver_name,
      base_deliveries.plate_number,
      base_deliveries.delivery_note_status,
      base_deliveries.dispatched_at,
      base_deliveries.required_date,
      base_deliveries.received_at,
      base_deliveries.delivery_direction,
      base_deliveries.dispatched_qty,
      base_deliveries.received_qty,
      base_deliveries.variance_qty,
      base_deliveries.has_discrepancy,
      CASE
        WHEN base_deliveries.received_at IS NOT NULL
         AND base_deliveries.required_date IS NOT NULL
         AND (base_deliveries.received_at AT TIME ZONE v_business_timezone)::DATE
           <= base_deliveries.required_date THEN 'on_time'
        WHEN base_deliveries.received_at IS NOT NULL THEN 'late'
        WHEN base_deliveries.required_date IS NOT NULL
         AND (CURRENT_TIMESTAMP AT TIME ZONE v_business_timezone)::DATE
           > base_deliveries.required_date THEN 'late'
        ELSE 'in_transit'
      END AS performance_status,
      CASE
        WHEN base_deliveries.received_at IS NOT NULL
         AND base_deliveries.received_at > base_deliveries.dispatched_at
          THEN ROUND(
            EXTRACT(EPOCH FROM (base_deliveries.received_at - base_deliveries.dispatched_at))
            / 3600,
            2
          )
        ELSE NULL
      END AS transit_hours
    FROM base_deliveries
  ),
  filtered_deliveries AS (
    SELECT
      classified_deliveries.id,
      classified_deliveries.dn_no,
      classified_deliveries.source_business_unit_name,
      classified_deliveries.destination_business_unit_name,
      classified_deliveries.source_warehouse_code,
      classified_deliveries.source_warehouse_name,
      classified_deliveries.driver_name,
      classified_deliveries.plate_number,
      classified_deliveries.delivery_note_status,
      classified_deliveries.dispatched_at,
      classified_deliveries.required_date,
      classified_deliveries.received_at,
      classified_deliveries.delivery_direction,
      classified_deliveries.dispatched_qty,
      classified_deliveries.received_qty,
      classified_deliveries.variance_qty,
      classified_deliveries.has_discrepancy,
      classified_deliveries.performance_status,
      classified_deliveries.transit_hours
    FROM classified_deliveries
    WHERE (
        p_performance_status = 'all'
        OR classified_deliveries.performance_status = p_performance_status
        OR (p_performance_status = 'discrepancy' AND classified_deliveries.has_discrepancy)
      )
  ),
  summary AS (
    SELECT
      COUNT(*)::BIGINT AS total_deliveries,
      COUNT(*) FILTER (WHERE filtered_deliveries.received_at IS NOT NULL)::BIGINT AS completed_deliveries,
      COUNT(*) FILTER (WHERE filtered_deliveries.performance_status = 'on_time')::BIGINT AS on_time_deliveries,
      COUNT(*) FILTER (WHERE filtered_deliveries.performance_status = 'late')::BIGINT AS late_deliveries,
      COUNT(*) FILTER (WHERE filtered_deliveries.performance_status = 'in_transit')::BIGINT AS in_transit_deliveries,
      COUNT(*) FILTER (WHERE filtered_deliveries.has_discrepancy)::BIGINT AS discrepancy_deliveries,
      COUNT(*) FILTER (
        WHERE filtered_deliveries.performance_status = 'on_time'
          AND filtered_deliveries.has_discrepancy IS FALSE
      )::BIGINT AS perfect_deliveries,
      COALESCE(AVG(filtered_deliveries.transit_hours), 0)::NUMERIC(20, 2) AS average_transit_hours,
      COALESCE(SUM(filtered_deliveries.dispatched_qty), 0)::NUMERIC(20, 2) AS total_dispatched_qty,
      COALESCE(SUM(filtered_deliveries.received_qty), 0)::NUMERIC(20, 2) AS total_received_qty
    FROM filtered_deliveries
  ),
  paged_deliveries AS (
    SELECT
      filtered_deliveries.id,
      filtered_deliveries.dn_no,
      filtered_deliveries.source_business_unit_name,
      filtered_deliveries.destination_business_unit_name,
      filtered_deliveries.source_warehouse_code,
      filtered_deliveries.source_warehouse_name,
      filtered_deliveries.driver_name,
      filtered_deliveries.plate_number,
      filtered_deliveries.delivery_note_status,
      filtered_deliveries.dispatched_at,
      filtered_deliveries.required_date,
      filtered_deliveries.received_at,
      filtered_deliveries.delivery_direction,
      filtered_deliveries.dispatched_qty,
      filtered_deliveries.received_qty,
      filtered_deliveries.variance_qty,
      filtered_deliveries.has_discrepancy,
      filtered_deliveries.performance_status,
      filtered_deliveries.transit_hours
    FROM filtered_deliveries
    ORDER BY filtered_deliveries.dispatched_at DESC, filtered_deliveries.dn_no DESC
    LIMIT p_limit
    OFFSET v_offset
  )
  SELECT jsonb_build_object(
    'data', COALESCE(
      (
        SELECT jsonb_agg(
          jsonb_build_object(
            'id', paged_deliveries.id,
            'dnNumber', paged_deliveries.dn_no,
            'sourceBusinessUnitName', paged_deliveries.source_business_unit_name,
            'destinationBusinessUnitName', paged_deliveries.destination_business_unit_name,
            'sourceWarehouseCode', paged_deliveries.source_warehouse_code,
            'sourceWarehouseName', paged_deliveries.source_warehouse_name,
            'driverName', paged_deliveries.driver_name,
            'plateNumber', paged_deliveries.plate_number,
            'deliveryNoteStatus', paged_deliveries.delivery_note_status,
            'dispatchedAt', paged_deliveries.dispatched_at,
            'requiredDate', paged_deliveries.required_date,
            'receivedAt', paged_deliveries.received_at,
            'direction', paged_deliveries.delivery_direction,
            'performanceStatus', paged_deliveries.performance_status,
            'transitHours', paged_deliveries.transit_hours,
            'dispatchedQty', paged_deliveries.dispatched_qty,
            'receivedQty', paged_deliveries.received_qty,
            'varianceQty', paged_deliveries.variance_qty,
            'hasDiscrepancy', paged_deliveries.has_discrepancy
          )
          ORDER BY paged_deliveries.dispatched_at DESC, paged_deliveries.dn_no DESC
        )
        FROM paged_deliveries
      ),
      '[]'::JSONB
    ),
    'summary', jsonb_build_object(
      'totalDeliveries', summary.total_deliveries,
      'completedDeliveries', summary.completed_deliveries,
      'onTimeDeliveries', summary.on_time_deliveries,
      'lateDeliveries', summary.late_deliveries,
      'inTransitDeliveries', summary.in_transit_deliveries,
      'discrepancyDeliveries', summary.discrepancy_deliveries,
      'perfectDeliveries', summary.perfect_deliveries,
      'averageTransitHours', summary.average_transit_hours,
      'onTimeRatePct', CASE
        WHEN summary.completed_deliveries = 0 THEN 0
        ELSE ROUND(summary.on_time_deliveries::NUMERIC * 100 / summary.completed_deliveries, 2)
      END,
      'completionRatePct', CASE
        WHEN summary.total_deliveries = 0 THEN 0
        ELSE ROUND(summary.completed_deliveries::NUMERIC * 100 / summary.total_deliveries, 2)
      END,
      'perfectDeliveryRatePct', CASE
        WHEN summary.completed_deliveries = 0 THEN 0
        ELSE ROUND(summary.perfect_deliveries::NUMERIC * 100 / summary.completed_deliveries, 2)
      END,
      'totalDispatchedQty', summary.total_dispatched_qty,
      'totalReceivedQty', summary.total_received_qty
    ),
    'pagination', jsonb_build_object(
      'page', p_page,
      'limit', p_limit,
      'total', summary.total_deliveries,
      'totalPages', GREATEST(1, CEIL(summary.total_deliveries::NUMERIC / p_limit)::INTEGER)
    )
  )
  INTO v_result
  FROM summary;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.create_delivery_notes_transactionally(UUID, UUID, UUID, TEXT, TEXT, TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_delivery_notes_transactionally(UUID, UUID, UUID, TEXT, TEXT, TEXT, JSONB) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.add_delivery_note_items_transactionally(UUID, UUID, UUID, UUID, UUID[], TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.add_delivery_note_items_transactionally(UUID, UUID, UUID, UUID, UUID[], TEXT, JSONB) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.accept_delivery_note_receiving_exception(UUID, UUID, UUID, UUID, UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_delivery_note_receiving_exception(UUID, UUID, UUID, UUID, UUID, TEXT) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.get_delivery_performance_report(UUID, UUID, UUID, DATE, DATE, TEXT, TEXT, TEXT, INTEGER, INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_delivery_performance_report(UUID, UUID, UUID, DATE, DATE, TEXT, TEXT, TEXT, INTEGER, INTEGER) TO authenticated, service_role;

NOTIFY pgrst, 'reload schema';
COMMIT;
