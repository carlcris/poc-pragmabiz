BEGIN;

-- Allocate complete requested units from eligible batch/location sources across
-- the fulfilling business unit in receipt-date order before grouping by warehouse.
-- Depleted, reserved, or sub-unit source balances cannot influence FIFO priority.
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

COMMENT ON FUNCTION public.create_delivery_notes_transactionally(
  UUID, UUID, UUID, TEXT, TEXT, TEXT, JSONB
) IS
  'Creates delivery notes atomically using whole-unit FIFO across eligible batch/location sources, grouped by warehouse, without reusing sources across request lines.';

COMMIT;

