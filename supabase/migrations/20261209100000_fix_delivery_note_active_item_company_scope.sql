BEGIN;

-- Stock-request line ownership is inherited from the parent request. Match the
-- existing locked line lookup when resolving items for the active-selection guard.
-- Function contracts, authorization and all workflow writes remain unchanged.
CREATE OR REPLACE FUNCTION public.create_delivery_notes_transactionally(
  p_company_id UUID,
  p_user_id UUID,
  p_business_unit_id UUID,
  p_fulfillment_mode TEXT,
  p_notes TEXT,
  p_driver_name TEXT,
  p_lines JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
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
  v_dn_map JSONB := '{}'::JSONB;
  v_dn_ids JSONB := '[]'::JSONB;
  v_dn_key TEXT;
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

  IF p_fulfillment_mode NOT IN ('transfer_to_store', 'customer_pickup_from_warehouse') THEN
    RAISE EXCEPTION 'DELIVERY_NOTE_INVALID_FULFILLMENT_MODE';
  END IF;

  IF jsonb_typeof(p_lines) <> 'array' THEN
    RAISE EXCEPTION 'DELIVERY_NOTE_INVALID_LINES';
  END IF;

  SELECT COUNT(*), COUNT(DISTINCT parsed.sr_item_id)
  INTO v_line_count, v_distinct_line_count
  FROM jsonb_to_recordset(p_lines) AS parsed(sr_item_id UUID, allocated_qty NUMERIC);

  IF v_line_count < 1 OR v_line_count > 100 OR v_distinct_line_count <> v_line_count THEN
    RAISE EXCEPTION 'DELIVERY_NOTE_INVALID_LINES';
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

  FOR v_input IN
    SELECT parsed.sr_item_id, parsed.allocated_qty
    FROM jsonb_to_recordset(p_lines) AS parsed(sr_item_id UUID, allocated_qty NUMERIC)
    ORDER BY parsed.sr_item_id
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

    IF v_line.request_status NOT IN ('approved', 'partially_allocated', 'allocated') THEN
      RAISE EXCEPTION 'DELIVERY_NOTE_INELIGIBLE_STOCK_REQUEST';
    END IF;

    PERFORM delivery_item.id
    FROM public.delivery_note_items delivery_item
    JOIN public.delivery_notes delivery_note
      ON delivery_note.id = delivery_item.dn_id
     AND delivery_note.company_id = p_company_id
    WHERE delivery_item.company_id = p_company_id
      AND delivery_item.sr_item_id = v_line.sr_item_id
      AND delivery_item.is_voided = FALSE
      AND delivery_note.status NOT IN ('voided', 'dispatched', 'received')
    ORDER BY delivery_item.id
    FOR UPDATE OF delivery_item, delivery_note;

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

    IF v_input.allocated_qty > v_max_allocatable_qty THEN
      RAISE EXCEPTION 'DELIVERY_NOTE_REQUEST_QUANTITY_EXCEEDED';
    END IF;

    PERFORM item_stock.id
    FROM public.item_warehouse item_stock
    JOIN public.warehouses warehouse
      ON warehouse.id = item_stock.warehouse_id
     AND warehouse.company_id = p_company_id
     AND warehouse.business_unit_id = p_business_unit_id
     AND warehouse.is_active IS TRUE
     AND warehouse.deleted_at IS NULL
    WHERE item_stock.company_id = p_company_id
      AND item_stock.item_id = v_line.item_id
      AND item_stock.deleted_at IS NULL
    ORDER BY item_stock.id
    FOR UPDATE OF item_stock;

    v_remaining_qty := v_input.allocated_qty;

    FOR v_source IN
      WITH candidate_warehouses AS (
        SELECT
          warehouse.id AS warehouse_id,
          warehouse.warehouse_code,
          MIN(batch.received_at) AS oldest_received_at,
          LEAST(
            FLOOR(GREATEST(COALESCE(item_stock.available_stock, 0), 0) / v_line.qty_per_unit),
            COALESCE(SUM(FLOOR(source_rows.source_available_base / v_line.qty_per_unit)), 0)
          )::NUMERIC AS available_qty
        FROM public.warehouses warehouse
        JOIN public.item_warehouse item_stock
          ON item_stock.company_id = p_company_id
         AND item_stock.warehouse_id = warehouse.id
         AND item_stock.item_id = v_line.item_id
         AND item_stock.deleted_at IS NULL
        JOIN (
          SELECT
            batch_location.warehouse_id,
            batch_location.item_batch_id,
            batch_location.id AS batch_location_id,
            batch_location.created_at,
            GREATEST(
              LEAST(
                GREATEST(
                  COALESCE(batch_location.qty_on_hand, 0)
                    - COALESCE(batch_location.qty_reserved, 0),
                  0
                ),
                GREATEST(COALESCE(batch.qty_on_hand, 0) - COALESCE(batch.qty_reserved, 0), 0)
                  - COALESCE(
                    SUM(
                      GREATEST(
                        COALESCE(batch_location.qty_on_hand, 0)
                          - COALESCE(batch_location.qty_reserved, 0),
                        0
                      )
                    ) OVER (
                      PARTITION BY batch_location.item_batch_id
                      ORDER BY
                        batch.received_at,
                        batch_location.created_at,
                        batch_location.id
                      ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
                    ),
                    0
                  )
              ),
              0
            )::NUMERIC AS source_available_base
          FROM public.item_batch_locations batch_location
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
          WHERE batch_location.company_id = p_company_id
            AND batch_location.item_id = v_line.item_id
            AND batch_location.deleted_at IS NULL
            AND (
              v_line.selected_item_batch_id IS NULL
              OR batch.id = v_line.selected_item_batch_id
            )
        ) source_rows
          ON source_rows.warehouse_id = warehouse.id
        JOIN public.item_batches batch
          ON batch.id = source_rows.item_batch_id
        WHERE warehouse.company_id = p_company_id
          AND warehouse.business_unit_id = p_business_unit_id
          AND warehouse.is_active IS TRUE
          AND warehouse.deleted_at IS NULL
        GROUP BY
          warehouse.id,
          warehouse.warehouse_code,
          item_stock.available_stock
        HAVING LEAST(
          FLOOR(GREATEST(COALESCE(item_stock.available_stock, 0), 0) / v_line.qty_per_unit),
          COALESCE(SUM(FLOOR(source_rows.source_available_base / v_line.qty_per_unit)), 0)
        ) > 0
      )
      SELECT
        candidate_warehouses.warehouse_id,
        candidate_warehouses.warehouse_code,
        candidate_warehouses.oldest_received_at,
        candidate_warehouses.available_qty
      FROM candidate_warehouses
      ORDER BY oldest_received_at, warehouse_code, warehouse_id
    LOOP
      EXIT WHEN v_remaining_qty <= 0;

      v_take_qty := LEAST(v_remaining_qty, v_source.available_qty);
      IF v_take_qty <= 0 THEN
        CONTINUE;
      END IF;

      v_dn_key :=
        v_line.requesting_business_unit_id::TEXT || ':' || v_source.warehouse_id::TEXT;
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
            'deliveryNoteNo', v_dn_no,
            'sourceWarehouseId', v_source.warehouse_id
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
        NULL,
        v_source.warehouse_id,
        v_take_qty,
        0,
        v_take_qty,
        0,
        v_now,
        v_now
      );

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

  UPDATE public.stock_requests request_row
  SET
    status = CASE
      WHEN allocation.total_allocated >= allocation.total_requested THEN 'allocated'
      ELSE 'partially_allocated'
    END,
    updated_by = p_user_id,
    updated_at = v_now
  FROM (
    SELECT
      request_item.stock_request_id,
      SUM(request_item.requested_qty) AS total_requested,
      COALESCE(SUM(active_allocations.allocated_qty), 0) AS total_allocated
    FROM public.stock_request_items request_item
    LEFT JOIN (
      SELECT
        delivery_item.sr_item_id,
        SUM(delivery_item.allocated_qty) AS allocated_qty
      FROM public.delivery_note_items delivery_item
      JOIN public.delivery_notes delivery_note
        ON delivery_note.id = delivery_item.dn_id
       AND delivery_note.status <> 'voided'
      WHERE delivery_item.company_id = p_company_id
        AND delivery_item.is_voided = FALSE
      GROUP BY delivery_item.sr_item_id
    ) active_allocations
      ON active_allocations.sr_item_id = request_item.id
    WHERE request_item.stock_request_id IN (
      SELECT DISTINCT selected_item.stock_request_id
      FROM public.stock_request_items selected_item
      JOIN jsonb_to_recordset(p_lines) AS parsed(sr_item_id UUID, allocated_qty NUMERIC)
        ON parsed.sr_item_id = selected_item.id
    )
    GROUP BY request_item.stock_request_id
  ) allocation
  WHERE request_row.id = allocation.stock_request_id;

  RETURN jsonb_build_object('deliveryNotes', v_dn_ids);
END;
$$;

CREATE OR REPLACE FUNCTION public.add_delivery_note_items_transactionally(
  p_company_id UUID,
  p_user_id UUID,
  p_business_unit_id UUID,
  p_delivery_note_id UUID,
  p_picker_user_ids UUID[],
  p_notes TEXT,
  p_lines JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_requesting_business_unit_id UUID;
  v_fulfilling_business_unit_id UUID;
  v_requesting_warehouse_id UUID;
  v_fulfilling_warehouse_id UUID;
  v_status TEXT;
  v_line_count INTEGER;
  v_distinct_line_count INTEGER;
  v_line RECORD;
  v_request_line RECORD;
  v_existing_allocated_qty NUMERIC;
  v_max_allocatable_qty NUMERIC;
  v_delivery_note_item_id UUID;
  v_delivery_note_item_ids UUID[] := ARRAY[]::UUID[];
  v_pick_list JSONB;
  v_now TIMESTAMPTZ := NOW();
BEGIN
  IF auth.uid() IS NOT NULL AND auth.uid() <> p_user_id THEN
    RAISE EXCEPTION 'DELIVERY_NOTE_UNAUTHORIZED';
  END IF;

  IF p_business_unit_id IS NULL
     OR NOT public.user_has_permission(
       p_user_id,
       'stock_requests',
       'edit',
       p_business_unit_id
     ) THEN
    RAISE EXCEPTION 'DELIVERY_NOTE_UNAUTHORIZED';
  END IF;

  IF COALESCE(cardinality(p_picker_user_ids), 0) < 1
     OR cardinality(p_picker_user_ids) > 50
     OR cardinality(p_picker_user_ids)
       <> cardinality(ARRAY(SELECT DISTINCT picker_id FROM unnest(p_picker_user_ids) picker_id)) THEN
    RAISE EXCEPTION 'PICK_LIST_PICKER_REQUIRED';
  END IF;

  IF jsonb_typeof(p_lines) <> 'array' THEN
    RAISE EXCEPTION 'DELIVERY_NOTE_INVALID_LINES';
  END IF;

  SELECT COUNT(*), COUNT(DISTINCT parsed.sr_item_id)
  INTO v_line_count, v_distinct_line_count
  FROM jsonb_to_recordset(p_lines) AS parsed(sr_item_id UUID, allocated_qty NUMERIC);

  IF v_line_count < 1 OR v_line_count > 100 OR v_distinct_line_count <> v_line_count THEN
    RAISE EXCEPTION 'DELIVERY_NOTE_INVALID_LINES';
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

  SELECT
    delivery_note.requesting_business_unit_id,
    delivery_note.fulfilling_business_unit_id,
    delivery_note.requesting_warehouse_id,
    delivery_note.fulfilling_warehouse_id,
    delivery_note.status
  INTO
    v_requesting_business_unit_id,
    v_fulfilling_business_unit_id,
    v_requesting_warehouse_id,
    v_fulfilling_warehouse_id,
    v_status
  FROM public.delivery_notes delivery_note
  WHERE delivery_note.id = p_delivery_note_id
    AND delivery_note.company_id = p_company_id
    AND delivery_note.deleted_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'DELIVERY_NOTE_NOT_FOUND';
  END IF;

  IF v_status <> 'dispatched' THEN
    RAISE EXCEPTION 'DELIVERY_NOTE_NOT_DISPATCHED';
  END IF;

  IF v_fulfilling_business_unit_id <> p_business_unit_id THEN
    RAISE EXCEPTION 'DELIVERY_NOTE_BUSINESS_UNIT_MISMATCH';
  END IF;

  FOR v_line IN
    SELECT parsed.sr_item_id, parsed.allocated_qty
    FROM jsonb_to_recordset(p_lines) AS parsed(sr_item_id UUID, allocated_qty NUMERIC)
    ORDER BY parsed.sr_item_id
  LOOP
    IF v_line.sr_item_id IS NULL
       OR v_line.allocated_qty IS NULL
       OR v_line.allocated_qty <= 0 THEN
      RAISE EXCEPTION 'DELIVERY_NOTE_INVALID_LINE_QUANTITY';
    END IF;

    SELECT
      request_item.stock_request_id AS sr_id,
      request_item.item_id,
      request_item.item_unit_option_id,
      request_item.uom_id,
      request_item.requested_qty,
      COALESCE(request_item.dispatch_qty, 0) AS dispatch_qty,
      request_row.status::TEXT AS request_status,
      request_row.business_unit_id AS requesting_business_unit_id,
      request_row.fulfilling_business_unit_id
    INTO v_request_line
    FROM public.stock_request_items request_item
    JOIN public.stock_requests request_row
      ON request_row.id = request_item.stock_request_id
     AND request_row.company_id = p_company_id
     AND request_row.deleted_at IS NULL
    WHERE request_item.id = v_line.sr_item_id
    FOR UPDATE OF request_item, request_row;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'DELIVERY_NOTE_INVALID_STOCK_REQUEST_ITEM';
    END IF;

    IF v_request_line.requesting_business_unit_id <> v_requesting_business_unit_id
       OR v_request_line.fulfilling_business_unit_id <> v_fulfilling_business_unit_id THEN
      RAISE EXCEPTION 'DELIVERY_NOTE_BUSINESS_UNIT_MISMATCH';
    END IF;

    IF v_request_line.request_status IN ('draft', 'cancelled', 'completed', 'fulfilled') THEN
      RAISE EXCEPTION 'DELIVERY_NOTE_INELIGIBLE_STOCK_REQUEST';
    END IF;

    IF EXISTS (
      SELECT 1
      FROM public.delivery_note_items delivery_item
      WHERE delivery_item.company_id = p_company_id
        AND delivery_item.dn_id = p_delivery_note_id
        AND delivery_item.sr_item_id = v_line.sr_item_id
        AND delivery_item.is_voided IS FALSE
    ) THEN
      RAISE EXCEPTION 'DELIVERY_NOTE_DUPLICATE_STOCK_REQUEST_ITEM';
    END IF;

    SELECT COALESCE(SUM(delivery_item.allocated_qty), 0)
    INTO v_existing_allocated_qty
    FROM public.delivery_note_items delivery_item
    JOIN public.delivery_notes delivery_note
      ON delivery_note.id = delivery_item.dn_id
     AND delivery_note.company_id = p_company_id
    WHERE delivery_item.company_id = p_company_id
      AND delivery_item.sr_item_id = v_line.sr_item_id
      AND delivery_item.is_voided IS FALSE
      AND delivery_note.status NOT IN ('voided', 'dispatched', 'received');

    v_max_allocatable_qty := GREATEST(
      COALESCE(v_request_line.requested_qty, 0)
        - v_request_line.dispatch_qty
        - v_existing_allocated_qty,
      0
    );

    IF v_line.allocated_qty > v_max_allocatable_qty THEN
      RAISE EXCEPTION 'DELIVERY_NOTE_REQUEST_QUANTITY_EXCEEDED';
    END IF;

    INSERT INTO public.delivery_note_sources (
      company_id,
      dn_id,
      sr_id,
      created_at
    )
    VALUES (
      p_company_id,
      p_delivery_note_id,
      v_request_line.sr_id,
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
      p_delivery_note_id,
      v_request_line.sr_id,
      v_line.sr_item_id,
      v_request_line.item_id,
      v_request_line.item_unit_option_id,
      v_request_line.uom_id,
      v_requesting_warehouse_id,
      v_fulfilling_warehouse_id,
      v_line.allocated_qty,
      0,
      v_line.allocated_qty,
      0,
      v_now,
      v_now
    )
    RETURNING id INTO v_delivery_note_item_id;

    v_delivery_note_item_ids :=
      array_append(v_delivery_note_item_ids, v_delivery_note_item_id);
  END LOOP;

  PERFORM public.reserve_delivery_note_inventory_lines(
    p_company_id,
    p_user_id,
    p_delivery_note_id,
    v_delivery_note_item_ids
  );

  v_pick_list := public.create_pick_list_with_allocation(
    p_company_id,
    p_user_id,
    p_delivery_note_id,
    p_picker_user_ids,
    NULLIF(btrim(COALESCE(p_notes, '')), ''),
    p_business_unit_id,
    'split'
  );

  RETURN jsonb_build_object(
    'deliveryNoteItemIds',
    to_jsonb(v_delivery_note_item_ids),
    'pickList',
    v_pick_list
  );
END;
$$;

COMMIT;
