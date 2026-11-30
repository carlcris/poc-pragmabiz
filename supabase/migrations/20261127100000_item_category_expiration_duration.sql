BEGIN;

ALTER TABLE public.item_categories
  ADD COLUMN expiration_duration INTEGER,
  ADD COLUMN expiration_unit TEXT,
  ADD CONSTRAINT item_categories_expiration_duration_check CHECK (
    (expiration_duration IS NULL AND expiration_unit IS NULL)
    OR (
      expiration_duration IS NOT NULL AND expiration_unit IS NOT NULL
      AND expiration_duration > 0
      AND CASE expiration_unit
        WHEN 'days' THEN expiration_duration <= 36500
        WHEN 'months' THEN expiration_duration <= 1200
        WHEN 'years' THEN expiration_duration <= 100
        ELSE FALSE
      END
    )
  );

COMMENT ON COLUMN public.item_categories.expiration_duration IS
  'Positive calendar duration for newly received batches; NULL with expiration_unit disables automatic expiration. Existing batches are not recalculated.';
COMMENT ON COLUMN public.item_categories.expiration_unit IS
  'Calendar unit for expiration_duration: days, months, or years. Manual expiration overrides are preserved.';

CREATE FUNCTION public.calculate_category_expiration_date(
  p_received_date DATE, p_duration INTEGER, p_unit TEXT
)
RETURNS DATE
LANGUAGE plpgsql IMMUTABLE STRICT SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE v_expiration_date DATE;
BEGIN
  v_expiration_date := (p_received_date + CASE p_unit
    WHEN 'days' THEN make_interval(days => p_duration)
    WHEN 'months' THEN make_interval(months => p_duration)
    WHEN 'years' THEN make_interval(years => p_duration)
  END)::DATE;
  IF v_expiration_date < DATE '0001-01-01' OR v_expiration_date > DATE '9999-12-31' THEN
    RAISE EXCEPTION USING ERRCODE = 'SA005', MESSAGE = 'Invalid batch expiration date';
  END IF;
  RETURN v_expiration_date;
END;
$$;
REVOKE ALL ON FUNCTION public.calculate_category_expiration_date(DATE, INTEGER, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.calculate_category_expiration_date(DATE, INTEGER, TEXT) TO authenticated;
COMMENT ON FUNCTION public.calculate_category_expiration_date(DATE, INTEGER, TEXT) IS
  'Adds a calendar duration to the receipt date, clamping month-end and leap-day anniversaries. NULL settings produce no expiration.';

-- Receiving and transformation putaway share one atomic stock posting function.
-- The GRN receipt date, rather than the later putaway day, starts category shelf life.
CREATE OR REPLACE FUNCTION public.post_putaway_task(
  p_task_id UUID,
  p_location_id UUID,
  p_quantity NUMERIC,
  p_batch_code TEXT,
  p_user_id UUID
)
RETURNS TABLE (
  transaction_id UUID,
  batch_location_id UUID,
  batch_location_sku TEXT,
  batch_code TEXT,
  posted_quantity NUMERIC,
  posted_date DATE,
  location_id UUID
)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_task RECORD;
  v_received_at TIMESTAMPTZ;
  v_business_timezone TEXT;
  v_destination_warehouse_id UUID;
  v_batch_id UUID;
  v_transaction_id UUID;
  v_batch_location_id UUID;
  v_batch_location_sku TEXT;
  v_batch_code TEXT;
  v_current_stock NUMERIC;
  v_next_stock NUMERIC;
  v_next_pending NUMERIC;
  v_next_posted NUMERIC;
BEGIN
  IF auth.uid() IS NULL OR auth.uid() <> p_user_id THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT task.id, task.company_id, task.business_unit_id, task.warehouse_id,
    task.item_id, task.uom_id, task.source_type, task.source_id, task.source_reference,
    task.source_batch_code, task.status, task.pending_quantity, task.posted_quantity,
    task.unit_cost, receipt.receiving_date, category.expiration_duration, category.expiration_unit
  INTO v_task
  FROM public.putaway_tasks task
  JOIN public.items item ON item.id = task.item_id AND item.company_id = task.company_id
  LEFT JOIN public.item_categories category ON category.id = item.category_id
    AND category.company_id = task.company_id AND category.deleted_at IS NULL
  LEFT JOIN public.grns receipt ON task.source_type = 'grn' AND receipt.id = task.source_id
    AND receipt.company_id = task.company_id AND receipt.deleted_at IS NULL
  WHERE task.id = p_task_id AND task.deleted_at IS NULL
  FOR UPDATE OF task;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Putaway task not found';
  END IF;

  IF v_task.status IN ('completed', 'cancelled') THEN
    RAISE EXCEPTION 'Putaway task is not open';
  END IF;

  IF p_quantity <= 0 THEN
    RAISE EXCEPTION 'Putaway quantity must be greater than zero';
  END IF;

  IF p_quantity > v_task.pending_quantity THEN
    RAISE EXCEPTION 'Putaway quantity exceeds pending quantity';
  END IF;

  SELECT warehouse_locations.warehouse_id,
    COALESCE(NULLIF(BTRIM(time_zone_setting.value #>> '{}'), ''), 'Asia/Manila')
  INTO v_destination_warehouse_id, v_business_timezone
  FROM public.warehouse_locations
  JOIN public.warehouses
    ON warehouses.id = warehouse_locations.warehouse_id
   AND warehouses.company_id = v_task.company_id
   AND warehouses.is_active IS TRUE
   AND warehouses.deleted_at IS NULL
  LEFT JOIN public.settings time_zone_setting ON time_zone_setting.company_id = v_task.company_id
    AND time_zone_setting.business_unit_id = warehouses.business_unit_id
    AND time_zone_setting.group_key = 'business_unit' AND time_zone_setting.setting_key = 'timezone'
  WHERE warehouse_locations.id = p_location_id
    AND warehouse_locations.company_id = v_task.company_id
    AND warehouse_locations.is_active IS TRUE
    AND warehouse_locations.is_storable IS TRUE
    AND warehouse_locations.deleted_at IS NULL
    AND (
      v_task.business_unit_id IS NULL
      OR warehouses.business_unit_id = v_task.business_unit_id
    )
    AND (
      v_task.warehouse_id IS NULL
      OR warehouse_locations.warehouse_id = v_task.warehouse_id
    );

  IF v_destination_warehouse_id IS NULL THEN
    RAISE EXCEPTION 'Selected location is not valid for putaway';
  END IF;

  v_batch_code := COALESCE(NULLIF(BTRIM(p_batch_code), ''), v_task.source_batch_code);

  IF v_batch_code IS NULL OR BTRIM(v_batch_code) = '' THEN
    RAISE EXCEPTION 'Batch code is required';
  END IF;

  v_received_at := NOW();
  IF v_task.source_type = 'grn' THEN
    IF v_task.receiving_date IS NULL THEN
      RAISE EXCEPTION USING ERRCODE = 'PA001', MESSAGE = 'GRN receiving date not found';
    END IF;
    v_received_at := v_task.receiving_date::TIMESTAMPTZ;
    INSERT INTO public.item_warehouse (
      company_id,
      item_id,
      warehouse_id,
      current_stock,
      reserved_stock,
      putaway_qty,
      default_location_id,
      is_active,
      created_by,
      updated_by,
      deleted_at
    )
    VALUES (
      v_task.company_id,
      v_task.item_id,
      v_destination_warehouse_id,
      p_quantity,
      0,
      0,
      p_location_id,
      TRUE,
      p_user_id,
      p_user_id,
      NULL
    )
    ON CONFLICT (company_id, item_id, warehouse_id) DO UPDATE
    SET
      current_stock = COALESCE(public.item_warehouse.current_stock, 0) + EXCLUDED.current_stock,
      default_location_id = COALESCE(public.item_warehouse.default_location_id, p_location_id),
      is_active = TRUE,
      deleted_at = NULL,
      updated_by = p_user_id,
      updated_at = NOW()
    RETURNING
      public.item_warehouse.current_stock - p_quantity,
      public.item_warehouse.current_stock
    INTO v_current_stock, v_next_stock;
  ELSE
    SELECT COALESCE(item_warehouse.current_stock, 0)
    INTO v_current_stock
    FROM public.item_warehouse
    WHERE item_warehouse.company_id = v_task.company_id
      AND item_warehouse.item_id = v_task.item_id
      AND item_warehouse.warehouse_id = v_destination_warehouse_id
      AND item_warehouse.deleted_at IS NULL
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Item warehouse stock not found';
    END IF;

    v_next_stock := v_current_stock;
  END IF;

  INSERT INTO public.item_batches (
    company_id,
    item_id,
    warehouse_id,
    batch_code,
    received_at,
    expiration_date,
    qty_on_hand,
    qty_reserved,
    created_by,
    updated_by
  )
  VALUES (
    v_task.company_id,
    v_task.item_id,
    v_destination_warehouse_id,
    v_batch_code,
    v_received_at,
    CASE WHEN v_task.expiration_duration IS NULL THEN NULL ELSE public.calculate_category_expiration_date(
      CASE WHEN v_task.source_type = 'grn' THEN v_task.receiving_date
        ELSE (v_received_at AT TIME ZONE v_business_timezone)::DATE END,
      v_task.expiration_duration, v_task.expiration_unit
    ) END,
    p_quantity,
    0,
    p_user_id,
    p_user_id
  )
  ON CONFLICT ON CONSTRAINT item_batches_company_item_warehouse_batch_code_key
  DO UPDATE SET
    qty_on_hand = COALESCE(public.item_batches.qty_on_hand, 0) + EXCLUDED.qty_on_hand,
    deleted_at = NULL,
    updated_by = p_user_id,
    updated_at = NOW()
  RETURNING item_batches.id INTO v_batch_id;

  INSERT INTO public.item_batch_locations (
    company_id,
    item_id,
    warehouse_id,
    location_id,
    item_batch_id,
    qty_on_hand,
    qty_reserved,
    created_by,
    updated_by
  )
  VALUES (
    v_task.company_id,
    v_task.item_id,
    v_destination_warehouse_id,
    p_location_id,
    v_batch_id,
    p_quantity,
    0,
    p_user_id,
    p_user_id
  )
  ON CONFLICT ON CONSTRAINT item_batch_locations_company_item_warehouse_location_batch_key
  DO UPDATE SET
    qty_on_hand = public.item_batch_locations.qty_on_hand + EXCLUDED.qty_on_hand,
    deleted_at = NULL,
    updated_by = p_user_id,
    updated_at = NOW()
  RETURNING
    item_batch_locations.id,
    item_batch_locations.batch_location_sku
  INTO v_batch_location_id, v_batch_location_sku;

  IF v_task.source_type <> 'grn' THEN
    UPDATE public.item_warehouse
    SET
      putaway_qty = COALESCE(item_warehouse.putaway_qty, 0) - p_quantity,
      default_location_id = COALESCE(item_warehouse.default_location_id, p_location_id),
      updated_by = p_user_id,
      updated_at = NOW()
    WHERE item_warehouse.company_id = v_task.company_id
      AND item_warehouse.item_id = v_task.item_id
      AND item_warehouse.warehouse_id = v_destination_warehouse_id
      AND item_warehouse.deleted_at IS NULL;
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
    notes,
    status,
    created_by,
    updated_by
  )
  VALUES (
    v_task.company_id,
    v_task.business_unit_id,
    'transfer',
    CURRENT_DATE,
    v_destination_warehouse_id,
    p_location_id,
    'putaway_task',
    v_task.id,
    v_task.source_reference,
    'Putaway posted',
    'posted',
    p_user_id,
    p_user_id
  )
  RETURNING stock_transactions.id INTO v_transaction_id;

  INSERT INTO public.stock_transaction_items (
    company_id,
    transaction_id,
    item_id,
    quantity,
    uom_id,
    unit_cost,
    total_cost,
    batch_no,
    qty_before,
    qty_after,
    valuation_rate,
    stock_value_before,
    stock_value_after,
    posting_date,
    posting_time,
    created_by,
    updated_by
  )
  VALUES (
    v_task.company_id,
    v_transaction_id,
    v_task.item_id,
    p_quantity,
    v_task.uom_id,
    v_task.unit_cost,
    v_task.unit_cost * p_quantity,
    v_batch_code,
    v_current_stock,
    v_next_stock,
    v_task.unit_cost,
    v_current_stock * v_task.unit_cost,
    v_next_stock * v_task.unit_cost,
    CURRENT_DATE,
    CURRENT_TIME,
    p_user_id,
    p_user_id
  );

  v_next_pending := v_task.pending_quantity - p_quantity;
  v_next_posted := v_task.posted_quantity + p_quantity;

  UPDATE public.putaway_tasks
  SET
    warehouse_id = COALESCE(putaway_tasks.warehouse_id, v_destination_warehouse_id),
    pending_quantity = v_next_pending,
    posted_quantity = v_next_posted,
    status = CASE WHEN v_next_pending = 0 THEN 'completed' ELSE 'partial' END,
    updated_by = p_user_id,
    updated_at = NOW()
  WHERE putaway_tasks.id = v_task.id;

  RETURN QUERY
  SELECT
    v_transaction_id,
    v_batch_location_id,
    v_batch_location_sku,
    v_batch_code,
    p_quantity,
    CURRENT_DATE,
    p_location_id;
END;
$$;

-- New adjustment batches use category defaults unless the user explicitly overrides them.
CREATE OR REPLACE FUNCTION public.create_draft_stock_adjustment(
  p_company_id UUID,
  p_business_unit_id UUID,
  p_user_id UUID,
  p_adjustment_id UUID DEFAULT NULL,
  p_adjustment_type TEXT DEFAULT NULL,
  p_adjustment_date DATE DEFAULT NULL,
  p_warehouse_id UUID DEFAULT NULL,
  p_location_id UUID DEFAULT NULL,
  p_location_id_provided BOOLEAN DEFAULT FALSE,
  p_reason TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL,
  p_notes_provided BOOLEAN DEFAULT FALSE,
  p_items JSONB DEFAULT NULL
)
RETURNS TABLE(adjustment_id uuid, adjustment_code text, status text)
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_adjustment RECORD;
  v_received_date DATE;
  v_expiration_date DATE;
  v_category_expiration_duration INTEGER;
  v_category_expiration_unit TEXT;
  v_business_timezone TEXT;
  v_existing_received_at public.item_batches.received_at%TYPE;
  v_source_received_at public.item_batches.received_at%TYPE;
  v_is_create BOOLEAN := p_adjustment_id IS NULL;
  v_custom_fields JSONB := '{}'::JSONB;
  v_warehouse_id UUID;
  v_location_id UUID;
  v_total_value NUMERIC := 0;
  v_row JSONB;
  v_item_id UUID;
  v_uom_id UUID;
  v_batch_code TEXT;
  v_item_batch_id UUID;
  v_batch_location_id UUID;
  v_existing_batch_location_id UUID;
  v_destination_qty public.item_batch_locations.qty_on_hand%TYPE;
  v_selected_item_batch_id UUID;
  v_item_code TEXT;
  v_item_name TEXT;
  v_uom_name TEXT;
  v_current_qty NUMERIC;
  v_adjusted_qty NUMERIC;
  v_difference NUMERIC;
  v_unit_cost NUMERIC;
  v_total_cost NUMERIC;
  v_entered_qty NUMERIC;
  v_entered_unit_option_id UUID;
  v_entered_unit_label TEXT;
  v_entered_qty_per_unit NUMERIC;
BEGIN
  IF auth.uid() IS NOT NULL AND auth.uid() <> p_user_id THEN
    RAISE EXCEPTION 'User context mismatch';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.users u
    WHERE u.id = p_user_id
      AND u.company_id = p_company_id
  ) THEN
    RAISE EXCEPTION 'User is not valid for the company';
  END IF;

  IF p_business_unit_id IS NULL THEN
    RAISE EXCEPTION 'Business unit context required';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.user_business_unit_access uba
    JOIN public.business_units bu
      ON bu.id = uba.business_unit_id
    WHERE uba.user_id = p_user_id
      AND uba.business_unit_id = p_business_unit_id
      AND bu.company_id = p_company_id
      AND bu.is_active IS TRUE
  ) THEN
    RAISE EXCEPTION 'User does not have access to the business unit';
  END IF;

  IF v_is_create THEN
    IF p_warehouse_id IS NULL
       OR NULLIF(BTRIM(COALESCE(p_adjustment_type, '')), '') IS NULL
       OR p_adjustment_date IS NULL
       OR NULLIF(BTRIM(COALESCE(p_reason, '')), '') IS NULL THEN
      RAISE EXCEPTION 'Missing required stock adjustment fields';
    END IF;

    IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
      RAISE EXCEPTION 'At least one item is required';
    END IF;

    IF NOT EXISTS (
      SELECT 1
      FROM public.warehouses w
      WHERE w.id = p_warehouse_id
        AND w.company_id = p_company_id
        AND w.business_unit_id = p_business_unit_id
        AND w.is_active IS TRUE
        AND w.deleted_at IS NULL
    ) THEN
      RAISE EXCEPTION 'Selected warehouse is not valid for the current business unit';
    END IF;

    v_warehouse_id := p_warehouse_id;

    INSERT INTO public.stock_adjustments (
      company_id,
      business_unit_id,
      adjustment_type,
      adjustment_date,
      warehouse_id,
      status,
      reason,
      notes,
      total_value,
      custom_fields,
      created_by,
      updated_by
    )
    VALUES (
      p_company_id,
      p_business_unit_id,
      p_adjustment_type,
      p_adjustment_date,
      v_warehouse_id,
      'draft',
      p_reason,
      NULLIF(p_notes, ''),
      0,
      CASE WHEN p_location_id IS NULL THEN NULL ELSE jsonb_build_object('locationId', p_location_id) END,
      p_user_id,
      p_user_id
    )
    RETURNING stock_adjustments.id, stock_adjustments.adjustment_code, stock_adjustments.status, stock_adjustments.business_unit_id, stock_adjustments.warehouse_id, stock_adjustments.custom_fields, stock_adjustments.total_value INTO v_adjustment;
  ELSE
    SELECT sa.id, sa.adjustment_code, sa.status, sa.business_unit_id, sa.warehouse_id, sa.custom_fields, sa.total_value
    INTO v_adjustment
    FROM public.stock_adjustments sa
    WHERE sa.id = p_adjustment_id
      AND sa.company_id = p_company_id
      AND sa.deleted_at IS NULL
    FOR UPDATE;

    IF v_adjustment.id IS NULL THEN
      RAISE EXCEPTION 'Stock adjustment not found';
    END IF;

    IF v_adjustment.status <> 'draft' THEN
      RAISE EXCEPTION 'Only draft adjustments can be updated';
    END IF;

    IF p_business_unit_id IS NULL OR v_adjustment.business_unit_id <> p_business_unit_id THEN
      RAISE EXCEPTION 'Stock adjustment is not valid for the current business unit';
    END IF;

    IF p_warehouse_id IS NOT NULL AND p_warehouse_id IS DISTINCT FROM v_adjustment.warehouse_id THEN
      RAISE EXCEPTION 'The warehouse cannot be changed after an adjustment is created';
    END IF;
    v_warehouse_id := v_adjustment.warehouse_id;

    IF NOT EXISTS (
      SELECT 1
      FROM public.warehouses w
      WHERE w.id = v_warehouse_id
        AND w.company_id = p_company_id
        AND w.business_unit_id = p_business_unit_id
        AND w.is_active IS TRUE
        AND w.deleted_at IS NULL
    ) THEN
      RAISE EXCEPTION 'Selected warehouse is not valid for the current business unit';
    END IF;
  END IF;

  v_custom_fields := COALESCE(v_adjustment.custom_fields, '{}'::JSONB);

  IF v_is_create THEN
    v_location_id := p_location_id;
  ELSIF p_location_id_provided THEN
    v_custom_fields := jsonb_set(
      v_custom_fields,
      '{locationId}',
      CASE WHEN p_location_id IS NULL THEN 'null'::JSONB ELSE to_jsonb(p_location_id) END,
      TRUE
    );
    v_location_id := p_location_id;
  ELSE
    v_location_id := NULLIF(v_custom_fields->>'locationId', '')::UUID;
  END IF;

  IF v_location_id IS NOT NULL AND NOT EXISTS (
    SELECT 1
    FROM public.warehouse_locations wl
    WHERE wl.id = v_location_id
      AND wl.company_id = p_company_id
      AND wl.warehouse_id = v_warehouse_id
      AND wl.is_active IS TRUE
      AND wl.is_storable IS TRUE
      AND wl.deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Selected location is not valid for the warehouse';
  END IF;

  -- Header-only edits must also preserve the destination rules for saved lines.
  IF NOT v_is_create AND p_location_id_provided AND p_items IS NULL THEN
    IF v_location_id IS NULL AND EXISTS (
      SELECT 1 FROM public.stock_adjustment_items sai
      WHERE sai.adjustment_id = v_adjustment.id AND sai.company_id = p_company_id
        AND sai.deleted_at IS NULL AND sai.item_batch_location_id IS NULL
    ) THEN
      RAISE EXCEPTION 'Location is required for a new batch';
    END IF;
    IF v_location_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.stock_adjustment_items sai
      JOIN public.item_batch_locations bl ON bl.id = sai.item_batch_location_id
      WHERE sai.adjustment_id = v_adjustment.id AND sai.company_id = p_company_id
        AND sai.deleted_at IS NULL
        AND (bl.location_id IS DISTINCT FROM v_location_id OR bl.deleted_at IS NOT NULL)
    ) THEN
      RAISE EXCEPTION 'Selected batch location is not valid for the adjustment';
    END IF;
  END IF;

  IF p_items IS NOT NULL THEN
    IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
      RAISE EXCEPTION 'At least one item is required';
    END IF;

    IF NOT v_is_create THEN
      DELETE FROM public.stock_adjustment_items sai
      WHERE sai.adjustment_id = v_adjustment.id
        AND sai.company_id = p_company_id;
    END IF;

    SELECT COALESCE((
      SELECT NULLIF(BTRIM(setting.value #>> '{}'), '') FROM public.settings setting
      WHERE setting.company_id = p_company_id AND setting.business_unit_id = p_business_unit_id
        AND setting.group_key = 'business_unit' AND setting.setting_key = 'timezone'
    ), 'Asia/Manila') INTO v_business_timezone;

    FOR v_row IN SELECT value FROM jsonb_array_elements(p_items)
    LOOP
      v_item_id := NULLIF(v_row->>'itemId', '')::UUID;
      v_uom_id := NULLIF(v_row->>'uomId', '')::UUID;
      v_selected_item_batch_id := NULLIF(v_row->>'itemBatchId', '')::UUID;
      v_existing_batch_location_id := NULLIF(v_row->>'itemBatchLocationId', '')::UUID;
      v_current_qty := COALESCE(NULLIF(v_row->>'currentQty', '')::NUMERIC, 0);
      v_adjusted_qty := NULLIF(v_row->>'adjustedQty', '')::NUMERIC;
      v_unit_cost := COALESCE(NULLIF(v_row->>'unitCost', '')::NUMERIC, 0);
      v_expiration_date := NULL;
      IF v_row ? 'batchExpirationDate' THEN
        IF v_selected_item_batch_id IS NOT NULL OR v_existing_batch_location_id IS NOT NULL THEN
          RAISE EXCEPTION USING ERRCODE = 'SA005', MESSAGE = 'Expiration date is only accepted for new batches';
        END IF;
        IF v_row->>'batchExpirationDate' IS NOT NULL THEN
          BEGIN
            IF v_row->>'batchExpirationDate' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' THEN
              RAISE EXCEPTION USING ERRCODE = 'SA005', MESSAGE = 'Invalid batch expiration date';
            END IF;
            v_expiration_date := (v_row->>'batchExpirationDate')::DATE;
          EXCEPTION WHEN invalid_datetime_format OR datetime_field_overflow THEN
            RAISE EXCEPTION USING ERRCODE = 'SA005', MESSAGE = 'Invalid batch expiration date';
          END;
        END IF;
      END IF;

      IF v_item_id IS NULL OR v_uom_id IS NULL OR v_adjusted_qty IS NULL THEN
        RAISE EXCEPTION 'Invalid stock adjustment item';
      END IF;

      SELECT i.item_code, i.item_name, category.expiration_duration, category.expiration_unit
      INTO v_item_code, v_item_name, v_category_expiration_duration, v_category_expiration_unit
      FROM public.items i
      LEFT JOIN public.item_categories category ON category.id = i.category_id
        AND category.company_id = p_company_id AND category.deleted_at IS NULL
      WHERE i.id = v_item_id
        AND i.company_id = p_company_id
        AND i.deleted_at IS NULL;

      IF v_item_code IS NULL THEN
        RAISE EXCEPTION 'Stock adjustment item does not exist';
      END IF;

      SELECT uom.code
      INTO v_uom_name
      FROM public.units_of_measure uom
      WHERE uom.id = v_uom_id;

      IF v_uom_name IS NULL THEN
        RAISE EXCEPTION 'Stock adjustment unit of measure does not exist';
      END IF;

      v_difference := v_adjusted_qty - v_current_qty;
      IF v_existing_batch_location_id IS NOT NULL THEN
        SELECT ilb.id, ilb.item_batch_id
        INTO v_batch_location_id, v_item_batch_id
        FROM public.item_batch_locations ilb
        JOIN public.item_batches ib ON ib.id = ilb.item_batch_id
          AND ib.company_id = ilb.company_id AND ib.warehouse_id = ilb.warehouse_id
          AND ib.item_id = ilb.item_id AND ib.deleted_at IS NULL
        WHERE ilb.id = v_existing_batch_location_id
          AND ilb.company_id = p_company_id
          AND ilb.item_id = v_item_id
          AND ilb.warehouse_id = v_warehouse_id
          AND (v_location_id IS NULL OR ilb.location_id = v_location_id)
          AND ilb.deleted_at IS NULL
          AND (v_selected_item_batch_id IS NULL OR ilb.item_batch_id = v_selected_item_batch_id);

        IF v_batch_location_id IS NULL THEN
          RAISE EXCEPTION 'Selected batch location is not valid for the adjustment';
        END IF;
        IF EXISTS (
          SELECT 1 FROM public.item_batch_locations bl
          JOIN public.item_batches b ON b.id=bl.item_batch_id
          JOIN public.item_batches other ON other.company_id=b.company_id AND other.warehouse_id=b.warehouse_id
            AND other.batch_code=b.batch_code AND other.deleted_at IS NULL
          WHERE bl.id=v_batch_location_id AND other.received_at IS DISTINCT FROM b.received_at
        ) THEN
          RAISE EXCEPTION USING ERRCODE = 'SA002', MESSAGE = 'Batch received date conflict';
        END IF;
      ELSE
        IF v_location_id IS NULL THEN
          RAISE EXCEPTION 'Location is required for a new batch';
        END IF;

        IF v_selected_item_batch_id IS NOT NULL THEN
          SELECT ib.batch_code, ib.received_at
          INTO v_batch_code, v_source_received_at
          FROM public.item_batches ib
          WHERE ib.id = v_selected_item_batch_id
            AND ib.company_id = p_company_id
            AND ib.warehouse_id = v_warehouse_id
            AND ib.deleted_at IS NULL;
          IF NOT FOUND THEN
            RAISE EXCEPTION 'Selected batch location is not valid for the adjustment';
          END IF;
          -- Serialize creation/reuse by warehouse batch code without changing the table model.
          PERFORM pg_advisory_xact_lock(hashtextextended(p_company_id::TEXT || ':' || v_warehouse_id::TEXT || ':' || v_batch_code, 0));
          PERFORM ib.id FROM public.item_batches ib
          WHERE ib.company_id = p_company_id AND ib.warehouse_id = v_warehouse_id
            AND ib.batch_code = v_batch_code AND ib.deleted_at IS NULL
          ORDER BY ib.id FOR UPDATE;
          IF EXISTS (
            SELECT 1 FROM public.item_batches ib
            WHERE ib.company_id = p_company_id AND ib.warehouse_id = v_warehouse_id
              AND ib.batch_code = v_batch_code AND ib.deleted_at IS NULL
              AND ib.received_at IS DISTINCT FROM v_source_received_at
          ) THEN
            RAISE EXCEPTION USING ERRCODE = 'SA002', MESSAGE = 'Batch received date conflict';
          END IF;
          -- Sharing a shipment code preserves its receipt timestamp, but a newly added
          -- item's own category defines its shelf life. Existing item rows remain unchanged.
          SELECT ib.id, ib.received_at INTO v_item_batch_id, v_existing_received_at
          FROM public.item_batches ib
          WHERE ib.company_id = p_company_id AND ib.item_id = v_item_id
            AND ib.warehouse_id = v_warehouse_id AND ib.batch_code = v_batch_code
            AND ib.deleted_at IS NULL FOR UPDATE;
          IF NOT FOUND THEN
            INSERT INTO public.item_batches (
              company_id,item_id,warehouse_id,batch_code,received_at,expiration_date,qty_on_hand,qty_reserved,created_by,updated_by
            ) VALUES (
              p_company_id,v_item_id,v_warehouse_id,v_batch_code,v_source_received_at,
              CASE WHEN v_category_expiration_duration IS NULL THEN NULL ELSE public.calculate_category_expiration_date(
                (v_source_received_at AT TIME ZONE v_business_timezone)::DATE,
                v_category_expiration_duration, v_category_expiration_unit
              ) END,0,0,p_user_id,p_user_id
            ) ON CONFLICT (company_id,item_id,warehouse_id,batch_code) DO NOTHING
            RETURNING id, received_at INTO v_item_batch_id, v_existing_received_at;
            IF NOT FOUND THEN
              SELECT ib.id, ib.received_at INTO v_item_batch_id, v_existing_received_at
              FROM public.item_batches ib
              WHERE ib.company_id = p_company_id AND ib.item_id = v_item_id
                AND ib.warehouse_id = v_warehouse_id AND ib.batch_code = v_batch_code
                AND ib.deleted_at IS NULL FOR UPDATE;
            END IF;
          END IF;
          IF v_item_batch_id IS NULL THEN
            RAISE EXCEPTION 'Selected batch location is not valid for the adjustment';
          END IF;
          IF v_existing_received_at IS DISTINCT FROM v_source_received_at THEN
            RAISE EXCEPTION USING ERRCODE = 'SA002', MESSAGE = 'Batch received date conflict';
          END IF;
        ELSE
          BEGIN
            IF COALESCE(v_row->>'batchReceivedDate', '') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' THEN
              RAISE EXCEPTION USING ERRCODE = 'SA001', MESSAGE = 'Invalid batch received date';
            END IF;
            v_received_date := (v_row->>'batchReceivedDate')::DATE;
          EXCEPTION WHEN invalid_datetime_format OR datetime_field_overflow THEN
            RAISE EXCEPTION USING ERRCODE = 'SA001', MESSAGE = 'Invalid batch received date';
          END;

          -- Omitted means use the category default; an explicit date or NULL is an override.
          IF NOT (v_row ? 'batchExpirationDate') THEN
            v_expiration_date := public.calculate_category_expiration_date(
              v_received_date, v_category_expiration_duration, v_category_expiration_unit
            );
          END IF;

          v_batch_code := NULLIF(BTRIM(COALESCE(v_row->>'batchCode', '')), '');

          IF v_batch_code IS NULL THEN
            RAISE EXCEPTION 'Batch code is required';
          END IF;

          -- New Batch creates a warehouse code, never reuses another item/location's code.
          -- Share the lock with Existing Batch so concurrent saves see the committed winner.
          PERFORM pg_advisory_xact_lock(hashtextextended(p_company_id::TEXT || ':' || v_warehouse_id::TEXT || ':' || v_batch_code, 0));
          IF EXISTS (
            SELECT 1 FROM public.item_batches ib
            WHERE ib.company_id = p_company_id
              AND ib.warehouse_id = v_warehouse_id
              AND ib.batch_code = v_batch_code
              AND ib.deleted_at IS NULL
          ) THEN
            RAISE EXCEPTION USING ERRCODE = 'SA003', MESSAGE = 'Batch code already exists in warehouse';
          END IF;

          INSERT INTO public.item_batches (
            company_id,
            item_id,
            warehouse_id,
            batch_code,
            received_at,
            expiration_date,
            qty_on_hand,
            qty_reserved,
            created_by,
            updated_by
          )
          VALUES (
            p_company_id,
            v_item_id,
            v_warehouse_id,
            v_batch_code,
            v_received_date::TIMESTAMP,
            v_expiration_date,
            0,
            0,
            p_user_id,
            p_user_id
          )
          RETURNING id INTO v_item_batch_id;

        END IF;

        SELECT ilb.id, ilb.qty_on_hand
        INTO v_batch_location_id, v_destination_qty
        FROM public.item_batch_locations ilb
        WHERE ilb.company_id = p_company_id
          AND ilb.item_id = v_item_id
          AND ilb.warehouse_id = v_warehouse_id
          AND ilb.location_id = v_location_id
          AND ilb.item_batch_id = v_item_batch_id
          AND ilb.deleted_at IS NULL;

        IF v_batch_location_id IS NULL THEN
          IF v_current_qty <> 0 OR v_difference <= 0 THEN
            RAISE EXCEPTION 'A new batch location requires a positive stock increase from zero';
          END IF;
        ELSIF v_current_qty = 0 AND v_difference > 0 THEN
          -- A destination can gain stock before the draft is saved. Preserve the entered delta.
          v_current_qty := v_destination_qty;
          v_adjusted_qty := v_destination_qty + v_difference;
        END IF;
      END IF;

      v_entered_qty := (v_row->>'enteredQty')::NUMERIC;
      v_entered_unit_option_id := NULLIF(v_row->>'enteredUnitOptionId', '')::UUID;
      v_entered_qty_per_unit := 1;
      v_entered_unit_label := v_uom_name;
      IF v_entered_unit_option_id IS NOT NULL THEN
        SELECT opt.qty_per_unit,
          COALESCE(NULLIF(btrim(opt.option_label), ''),
            unit.code || ' (' || trim(trailing '.' FROM trim(trailing '0' FROM opt.qty_per_unit::TEXT)) || ' ' || v_uom_name || ')')
        INTO v_entered_qty_per_unit, v_entered_unit_label
        FROM public.item_unit_options opt
        JOIN public.units_of_measure unit ON unit.id = opt.uom_id
        WHERE opt.id = v_entered_unit_option_id AND opt.item_id = v_item_id
          AND opt.company_id = p_company_id AND opt.is_active AND opt.deleted_at IS NULL;
      END IF;
      IF v_entered_qty IS NULL OR v_entered_qty < 0 OR v_entered_qty > 1000000000
        OR v_entered_qty <> round(v_entered_qty, 2)
        OR v_entered_qty_per_unit IS NULL OR v_entered_qty_per_unit <= 0
        OR v_entered_qty_per_unit <> round(v_entered_qty_per_unit, 2)
        OR round(v_entered_qty * v_entered_qty_per_unit, 2) <> abs(v_difference) THEN
        RAISE EXCEPTION 'Invalid stock adjustment entered quantity or unit';
      END IF;
      v_total_cost := v_difference * v_unit_cost;
      v_total_value := v_total_value + v_total_cost;

      INSERT INTO public.stock_adjustment_items (
        company_id,
        adjustment_id,
        item_id,
        item_batch_id,
        item_batch_location_id,
        item_code,
        item_name,
        current_qty,
        adjusted_qty,
        difference,
        entered_qty, entered_unit_option_id, entered_unit_label, entered_qty_per_unit,
        unit_cost,
        total_cost,
        uom_id,
        uom_name,
        reason,
        created_by,
        updated_by
      )
      VALUES (
        p_company_id,
        v_adjustment.id,
        v_item_id,
        v_item_batch_id,
        v_batch_location_id,
        v_item_code,
        v_item_name,
        v_current_qty,
        v_adjusted_qty,
        v_difference,
        v_entered_qty, v_entered_unit_option_id, v_entered_unit_label, v_entered_qty_per_unit,
        v_unit_cost,
        v_total_cost,
        v_uom_id,
        v_uom_name,
        NULLIF(v_row->>'reason', ''),
        p_user_id,
        p_user_id
      );
    END LOOP;
  ELSE
    v_total_value := COALESCE(v_adjustment.total_value, 0);
  END IF;

  UPDATE public.stock_adjustments sa
  SET adjustment_type = COALESCE(p_adjustment_type, sa.adjustment_type),
      adjustment_date = COALESCE(p_adjustment_date, sa.adjustment_date),
      warehouse_id = v_warehouse_id,
      reason = COALESCE(p_reason, sa.reason),
      notes = CASE WHEN p_notes_provided THEN NULLIF(p_notes, '') ELSE sa.notes END,
      custom_fields = NULLIF(v_custom_fields, '{}'::JSONB),
      total_value = v_total_value,
      updated_by = p_user_id,
      updated_at = NOW()
  WHERE sa.id = v_adjustment.id
  RETURNING sa.id, sa.adjustment_code, sa.status, sa.business_unit_id, sa.warehouse_id, sa.custom_fields, sa.total_value INTO v_adjustment;

  RETURN QUERY
  SELECT v_adjustment.id, v_adjustment.adjustment_code::TEXT, v_adjustment.status::TEXT;
END;
$function$;

-- Shared receiving destination resolution: explicit location, item default, first storable,
-- then a database-coded fallback. The direct normal receipt needs parent edit permission;
-- receiving acceptance functions independently enforce their granular operation permission.
CREATE FUNCTION public.resolve_delivery_note_receiving_location(
  p_company_id UUID, p_warehouse_id UUID, p_item_id UUID, p_user_id UUID, p_location_id UUID
)
RETURNS UUID LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp AS $$
DECLARE v_target_location_id UUID; v_business_unit_id UUID;
BEGIN
  IF (SELECT auth.uid()) IS NULL OR (SELECT auth.uid()) <> p_user_id OR NOT EXISTS (
    SELECT 1 FROM public.users actor WHERE actor.id = p_user_id AND actor.company_id = p_company_id
      AND actor.is_active IS TRUE AND actor.deleted_at IS NULL
  ) THEN RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501'; END IF;
  SELECT warehouse.business_unit_id INTO v_business_unit_id FROM public.warehouses warehouse
  WHERE warehouse.id = p_warehouse_id AND warehouse.company_id = p_company_id
    AND warehouse.is_active IS TRUE AND warehouse.deleted_at IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION USING ERRCODE = 'DN006', MESSAGE = 'Invalid receiving location';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.user_business_unit_access access_row
    WHERE access_row.user_id = p_user_id AND access_row.business_unit_id = v_business_unit_id
  ) OR NOT public.user_has_permission(p_user_id, 'delivery_notes', 'edit', v_business_unit_id) THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501';
  END IF;
  v_target_location_id := p_location_id;
    IF v_target_location_id IS NULL THEN
      SELECT location.id INTO v_target_location_id
      FROM public.item_warehouse stock
      JOIN public.warehouse_locations location ON location.id = stock.default_location_id
        AND location.company_id = p_company_id AND location.warehouse_id = p_warehouse_id
        AND location.is_active IS TRUE AND location.is_storable IS TRUE AND location.deleted_at IS NULL
      JOIN public.warehouses warehouse ON warehouse.id = location.warehouse_id
        AND warehouse.company_id = p_company_id AND warehouse.is_active IS TRUE AND warehouse.deleted_at IS NULL
      WHERE stock.company_id = p_company_id AND stock.item_id = p_item_id
        AND stock.warehouse_id = p_warehouse_id AND stock.deleted_at IS NULL;

      IF v_target_location_id IS NULL THEN
        -- Serialize the first fallback location so concurrent receipts reuse it.
        PERFORM warehouse.id FROM public.warehouses warehouse
        WHERE warehouse.id = p_warehouse_id AND warehouse.company_id = p_company_id
          AND warehouse.is_active IS TRUE AND warehouse.deleted_at IS NULL
        FOR UPDATE;
        IF NOT FOUND THEN
          RAISE EXCEPTION USING ERRCODE = 'DN006', MESSAGE = 'Invalid receiving location';
        END IF;
        SELECT location.id INTO v_target_location_id
        FROM public.warehouse_locations location
        WHERE location.company_id = p_company_id AND location.warehouse_id = p_warehouse_id
          AND location.is_active IS TRUE AND location.is_storable IS TRUE AND location.deleted_at IS NULL
        ORDER BY location.code LIMIT 1;
        IF v_target_location_id IS NULL THEN
          -- Location codes are assigned by the shared BEFORE INSERT trigger.
          INSERT INTO public.warehouse_locations (
            company_id, warehouse_id, name, location_type, is_pickable, is_storable, is_active,
            created_by, updated_by
          ) VALUES (
            p_company_id, p_warehouse_id, 'Main', 'bin', TRUE, TRUE, TRUE,
            p_user_id, p_user_id
          ) RETURNING id INTO v_target_location_id;
        END IF;
      END IF;
    ELSIF NOT EXISTS (
      SELECT 1 FROM public.warehouse_locations location
      JOIN public.warehouses warehouse ON warehouse.id = location.warehouse_id
        AND warehouse.company_id = p_company_id AND warehouse.is_active IS TRUE AND warehouse.deleted_at IS NULL
      WHERE location.id = v_target_location_id AND location.company_id = p_company_id
        AND location.warehouse_id = p_warehouse_id AND location.is_active IS TRUE
        AND location.is_storable IS TRUE AND location.deleted_at IS NULL
    ) THEN
      RAISE EXCEPTION USING ERRCODE = 'DN006', MESSAGE = 'Invalid receiving location';
    END IF;
  RETURN v_target_location_id;
END $$;
REVOKE ALL ON FUNCTION public.resolve_delivery_note_receiving_location(UUID, UUID, UUID, UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resolve_delivery_note_receiving_location(UUID, UUID, UUID, UUID, UUID) TO authenticated;

-- Private stock writer for receiving acceptance. Callers resolve the explicit receipt/expiration
-- metadata and hold the destination batch-code advisory lock. POS reversal plumbing is untouched.
CREATE FUNCTION public.post_delivery_note_receiving_batch(
  p_company_id UUID, p_item_id UUID, p_warehouse_id UUID, p_location_id UUID,
  p_batch_code TEXT, p_received_at TIMESTAMPTZ, p_expiration_date DATE,
  p_quantity NUMERIC, p_user_id UUID, p_enforce_source_identity BOOLEAN
)
RETURNS UUID LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp AS $$
DECLARE v_batch RECORD; v_batch_id UUID;
BEGIN
  IF p_quantity IS NULL OR p_quantity <= 0 OR p_received_at IS NULL THEN
    RAISE EXCEPTION USING ERRCODE = 'SA005', MESSAGE = 'Invalid batch expiration date';
  END IF;
  SELECT batch.id, batch.received_at, batch.expiration_date INTO v_batch
  FROM public.item_batches batch
  WHERE batch.company_id = p_company_id AND batch.item_id = p_item_id
    AND batch.warehouse_id = p_warehouse_id AND batch.batch_code = p_batch_code
    AND batch.deleted_at IS NULL FOR UPDATE;
  IF FOUND THEN
    IF p_enforce_source_identity AND (v_batch.received_at IS DISTINCT FROM p_received_at
      OR v_batch.expiration_date IS DISTINCT FROM p_expiration_date) THEN
      RAISE EXCEPTION USING ERRCODE = 'DN005', MESSAGE = 'Batch expiration date mismatch';
    END IF;
    v_batch_id := v_batch.id;
    UPDATE public.item_batches SET qty_on_hand = qty_on_hand + p_quantity,
      updated_by = p_user_id, updated_at = NOW() WHERE id = v_batch_id;
  ELSE
    INSERT INTO public.item_batches(company_id, item_id, warehouse_id, batch_code, received_at,
      expiration_date, qty_on_hand, qty_reserved, created_by, updated_by)
    VALUES(p_company_id, p_item_id, p_warehouse_id, p_batch_code, p_received_at,
      p_expiration_date, p_quantity, 0, p_user_id, p_user_id)
    RETURNING id INTO v_batch_id;
  END IF;
  INSERT INTO public.item_batch_locations(company_id, item_id, warehouse_id, location_id,
    item_batch_id, qty_on_hand, qty_reserved, created_by, updated_by)
  VALUES(p_company_id, p_item_id, p_warehouse_id, p_location_id, v_batch_id, p_quantity, 0, p_user_id, p_user_id)
  ON CONFLICT (company_id, item_id, warehouse_id, location_id, item_batch_id) DO UPDATE SET
    qty_on_hand = public.item_batch_locations.qty_on_hand + EXCLUDED.qty_on_hand,
    deleted_at = NULL, updated_by = EXCLUDED.updated_by, updated_at = NOW();
  RETURN v_batch_id;
END $$;
REVOKE ALL ON FUNCTION public.post_delivery_note_receiving_batch(UUID, UUID, UUID, UUID, TEXT, TIMESTAMPTZ, DATE, NUMERIC, UUID, BOOLEAN)
  FROM PUBLIC, anon, authenticated;

-- Warehouse transfers carry the original batch expiration, including a deliberate NULL.
CREATE OR REPLACE FUNCTION public.post_delivery_note_receive(p_company_id uuid, p_user_id uuid, p_dn_id uuid, p_business_unit_id uuid, p_received_date date, p_notes text, p_items jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path = public, pg_temp
AS $function$
DECLARE
  v_dn RECORD;
  v_dn_item RECORD;
  v_warehouse_stock RECORD;
  v_tx_id UUID;
  v_now TIMESTAMPTZ;
  v_posting_date DATE;
  v_posting_time TIME;
  v_line JSONB;
  v_item_id UUID;
  v_received_qty NUMERIC;
  v_received_base_qty NUMERIC;
  v_max_receivable_qty NUMERIC;
  v_current_stock NUMERIC;
  v_next_stock NUMERIC;
  v_has_receive_line BOOLEAN := FALSE;
  v_target_location_id UUID;
  v_line_requesting_warehouse_id UUID;
  v_line_default_location_id UUID;
  v_remaining_receive_qty NUMERIC;
  v_take_qty NUMERIC;
  v_take_base_qty NUMERIC;
  v_pick_row RECORD;
  v_dest_item_batch RECORD;
  v_qty_per_unit NUMERIC := 1;
  v_item_base_uom_id UUID;
BEGIN
  SELECT id, status, requesting_warehouse_id, dn_no
  INTO v_dn
  FROM delivery_notes
  WHERE id = p_dn_id
    AND company_id = p_company_id
    AND deleted_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Delivery note not found';
  END IF;

  IF v_dn.status <> 'dispatched' THEN
    RAISE EXCEPTION 'Only dispatched delivery notes can be received';
  END IF;

  IF p_business_unit_id IS NULL THEN
    RAISE EXCEPTION 'Business unit context required';
  END IF;

  v_now := NOW();
  v_posting_date := COALESCE(p_received_date, v_now::DATE);
  v_posting_time := v_now::TIME;

  FOR v_line IN
    SELECT value
    FROM jsonb_array_elements(COALESCE(p_items, '[]'::jsonb))
  LOOP
    v_item_id := NULLIF(v_line->>'deliveryNoteItemId', '')::UUID;
    IF v_item_id IS NULL THEN
      CONTINUE;
    END IF;

    v_received_qty := COALESCE((v_line->>'receivedQty')::NUMERIC, 0);

    SELECT id, item_id, item_unit_option_id, dispatched_qty, requesting_warehouse_id, sr_item_id
    INTO v_dn_item
    FROM delivery_note_items
    WHERE id = v_item_id
      AND company_id = p_company_id
      AND dn_id = p_dn_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Invalid delivery note item %', v_item_id;
    END IF;

    SELECT
      COALESCE(iuo.qty_per_unit, 1),
      i.uom_id
    INTO
      v_qty_per_unit,
      v_item_base_uom_id
    FROM public.items i
    LEFT JOIN public.item_unit_options iuo
      ON iuo.id = v_dn_item.item_unit_option_id
     AND iuo.deleted_at IS NULL
    WHERE i.id = v_dn_item.item_id;

    SELECT COALESCE(SUM(GREATEST(0, COALESCE(dispatched_qty, 0) - COALESCE(received_qty, 0))), 0)
    INTO v_max_receivable_qty
    FROM delivery_note_item_picks
    WHERE company_id = p_company_id
      AND dn_id = p_dn_id
      AND delivery_note_item_id = v_dn_item.id
      AND deleted_at IS NULL;

    IF v_max_receivable_qty = 0 THEN
      v_max_receivable_qty := COALESCE(v_dn_item.dispatched_qty, 0);
    END IF;

    IF v_received_qty < 0 OR v_received_qty > v_max_receivable_qty THEN
      RAISE EXCEPTION 'Received quantity must be between 0 and %', v_max_receivable_qty;
    END IF;

    IF v_received_qty = 0 THEN
      CONTINUE;
    END IF;

    v_received_base_qty := v_received_qty * COALESCE(v_qty_per_unit, 1);

    v_line_requesting_warehouse_id := COALESCE(
      v_dn_item.requesting_warehouse_id,
      v_dn.requesting_warehouse_id
    );
    IF v_line_requesting_warehouse_id IS NULL THEN
      RAISE EXCEPTION 'Missing requesting warehouse for delivery note item %', v_item_id;
    END IF;

    v_target_location_id := public.resolve_delivery_note_receiving_location(
      p_company_id, v_line_requesting_warehouse_id, v_dn_item.item_id, p_user_id,
      NULLIF(v_line->>'locationId', '')::UUID
    );
    v_line_default_location_id := v_target_location_id;

    INSERT INTO stock_transactions (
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
      v_line_requesting_warehouse_id,
      v_target_location_id,
      'delivery_note',
      v_dn.id,
      v_dn.dn_no,
      'posted',
      COALESCE(NULLIF(BTRIM(p_notes), ''), 'Delivery note ' || v_dn.dn_no || ' received'),
      p_user_id,
      p_user_id
    )
    RETURNING id INTO v_tx_id;

    v_has_receive_line := TRUE;

    SELECT id, current_stock, default_location_id
    INTO v_warehouse_stock
    FROM item_warehouse
    WHERE company_id = p_company_id
      AND item_id = v_dn_item.item_id
      AND warehouse_id = v_line_requesting_warehouse_id
      AND deleted_at IS NULL
    FOR UPDATE;

    IF FOUND THEN
      v_current_stock := COALESCE(v_warehouse_stock.current_stock, 0);
      v_next_stock := v_current_stock + v_received_base_qty;

      IF v_warehouse_stock.default_location_id IS NULL THEN
        UPDATE item_warehouse
        SET
          default_location_id = v_line_default_location_id,
          current_stock = v_next_stock,
          updated_by = p_user_id,
          updated_at = v_now
        WHERE id = v_warehouse_stock.id;
      ELSE
        UPDATE item_warehouse
        SET
          current_stock = v_next_stock,
          updated_by = p_user_id,
          updated_at = v_now
        WHERE id = v_warehouse_stock.id;
      END IF;
    ELSE
      v_current_stock := 0;
      v_next_stock := v_received_base_qty;

      INSERT INTO item_warehouse (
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
        v_dn_item.item_id,
        v_line_requesting_warehouse_id,
        v_next_stock,
        v_line_default_location_id,
        p_user_id,
        p_user_id
      );
    END IF;

    v_remaining_receive_qty := v_received_qty;

    FOR v_pick_row IN
      SELECT pick.id, pick.dispatched_qty, pick.received_qty, pick.picked_batch_code,
        pick.picked_batch_received_at, source.expiration_date AS picked_batch_expiration_date
      FROM delivery_note_item_picks pick
      JOIN public.item_batches source ON source.company_id = pick.company_id
        AND source.item_id = pick.item_id AND source.warehouse_id = pick.source_warehouse_id
        AND source.batch_code = pick.picked_batch_code
        AND source.received_at = pick.picked_batch_received_at AND source.deleted_at IS NULL
      WHERE pick.company_id = p_company_id
        AND pick.dn_id = p_dn_id
        AND pick.delivery_note_item_id = v_dn_item.id
        AND pick.deleted_at IS NULL
        AND COALESCE(pick.dispatched_qty, 0) > COALESCE(pick.received_qty, 0)
      ORDER BY pick.created_at ASC, pick.id ASC
      FOR UPDATE OF pick
    LOOP
      EXIT WHEN v_remaining_receive_qty <= 0;

      v_take_qty := LEAST(
        v_remaining_receive_qty,
        GREATEST(0, COALESCE(v_pick_row.dispatched_qty, 0) - COALESCE(v_pick_row.received_qty, 0))
      );
      IF v_take_qty <= 0 THEN
        CONTINUE;
      END IF;

      v_take_base_qty := v_take_qty * COALESCE(v_qty_per_unit, 1);

      SELECT id, received_at, expiration_date
      INTO v_dest_item_batch
      FROM item_batches
      WHERE company_id = p_company_id
        AND item_id = v_dn_item.item_id
        AND warehouse_id = v_line_requesting_warehouse_id
        AND batch_code = v_pick_row.picked_batch_code
        AND deleted_at IS NULL
      FOR UPDATE;

      IF FOUND THEN
        IF v_dest_item_batch.received_at <> v_pick_row.picked_batch_received_at THEN
          RAISE EXCEPTION 'Batch % receipt date mismatch on destination warehouse for item % (existing %, incoming %)',
            v_pick_row.picked_batch_code,
            v_dn_item.item_id,
            v_dest_item_batch.received_at,
            v_pick_row.picked_batch_received_at;
        END IF;

        IF v_dest_item_batch.expiration_date IS DISTINCT FROM v_pick_row.picked_batch_expiration_date THEN
          RAISE EXCEPTION USING ERRCODE = 'DN005', MESSAGE = 'Batch expiration date mismatch';
        END IF;

        UPDATE item_batches
        SET
          qty_on_hand = qty_on_hand + v_take_base_qty,
          updated_by = p_user_id,
          updated_at = v_now
        WHERE id = v_dest_item_batch.id;
      ELSE
        INSERT INTO item_batches (
          company_id,
          item_id,
          warehouse_id,
          batch_code,
          received_at,
          expiration_date,
          qty_on_hand,
          qty_reserved,
          created_by,
          updated_by
        )
        VALUES (
          p_company_id,
          v_dn_item.item_id,
          v_line_requesting_warehouse_id,
          v_pick_row.picked_batch_code,
          v_pick_row.picked_batch_received_at,
          v_pick_row.picked_batch_expiration_date,
          v_take_base_qty,
          0,
          p_user_id,
          p_user_id
        )
        RETURNING id, received_at INTO v_dest_item_batch;
      END IF;

      INSERT INTO item_batch_locations (
        company_id,
        item_id,
        warehouse_id,
        location_id,
        item_batch_id,
        qty_on_hand,
        qty_reserved,
        created_by,
        updated_by
      )
      VALUES (
        p_company_id,
        v_dn_item.item_id,
        v_line_requesting_warehouse_id,
        v_target_location_id,
        v_dest_item_batch.id,
        v_take_base_qty,
        0,
        p_user_id,
        p_user_id
      )
      ON CONFLICT (company_id, item_id, warehouse_id, location_id, item_batch_id) DO UPDATE
      SET
        qty_on_hand = item_batch_locations.qty_on_hand + EXCLUDED.qty_on_hand,
        updated_by = EXCLUDED.updated_by,
        updated_at = v_now;

      UPDATE delivery_note_item_picks
      SET
        received_qty = COALESCE(received_qty, 0) + v_take_qty,
        updated_by = p_user_id,
        updated_at = v_now
      WHERE id = v_pick_row.id;

      v_remaining_receive_qty := v_remaining_receive_qty - v_take_qty;
    END LOOP;

    IF v_remaining_receive_qty > 0 THEN
      RAISE EXCEPTION 'Insufficient dispatched pick rows to receive delivery note item %', v_dn_item.id;
    END IF;

    INSERT INTO stock_transaction_items (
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
      v_tx_id,
      v_dn_item.item_id,
      v_received_base_qty,
      v_item_base_uom_id,
      0,
      0,
      v_current_stock,
      v_next_stock,
      0,
      0,
      0,
      v_posting_date,
      v_posting_time,
      COALESCE(NULLIF(BTRIM(p_notes), ''), 'Delivery note ' || v_dn.dn_no || ' received'),
      p_user_id,
      p_user_id
    );

    UPDATE stock_request_items
    SET
      received_qty = COALESCE(received_qty, 0) + v_received_qty,
      updated_at = v_now
    WHERE id = v_dn_item.sr_item_id;
  END LOOP;

  IF NOT v_has_receive_line THEN
    RAISE EXCEPTION 'No dispatched quantities available to receive';
  END IF;

  UPDATE delivery_notes
  SET
    status = 'received',
    received_at = v_now,
    notes = COALESCE(NULLIF(BTRIM(p_notes), ''), notes),
    updated_by = p_user_id,
    updated_at = v_now
  WHERE id = p_dn_id
    AND company_id = p_company_id;
END;
$function$;

-- Accepted unexpected receipts and overages are inventory receipts too.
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
  SELECT source.received_at, source.expiration_date INTO v_received_at, v_expiration_date
  FROM public.item_batches source
  WHERE source.company_id = p_company_id AND source.item_id = v_exception.item_id
    AND source.warehouse_id = v_dn.fulfilling_warehouse_id AND source.batch_code = v_batch_code
    AND source.deleted_at IS NULL;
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

CREATE OR REPLACE FUNCTION public.accept_delivery_note_receiving_overage(p_company_id uuid, p_business_unit_id uuid, p_user_id uuid, p_dn_id uuid, p_dn_item_id uuid, p_notes text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_dn RECORD;
  v_dn_item RECORD;
  v_warehouse_id UUID;
  v_location_id UUID;
  v_stock_tx_id UUID;
  v_now TIMESTAMPTZ := now();
  v_posting_date DATE := CURRENT_DATE;
  v_posting_time TIME := now()::TIME;
  v_overage_qty NUMERIC;
  v_overage_base_qty NUMERIC;
  v_qty_per_unit NUMERIC := 1;
  v_item_base_uom_id UUID;
  v_current_stock NUMERIC := 0;
  v_next_stock NUMERIC := 0;
  v_batch_code TEXT;
  v_received_at TIMESTAMPTZ;
  v_expiration_date DATE;
  v_category_expiration_duration INTEGER;
  v_category_expiration_unit TEXT;
  v_business_timezone TEXT;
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
  SELECT id, dn_no, requesting_warehouse_id, requesting_business_unit_id, received_at, receiving_completed_at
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

  SELECT id, item_id, item_unit_option_id, receiving_overage_review_status, received_qty,
    dispatched_qty, receiving_overage_posted_qty
  INTO v_dn_item
  FROM public.delivery_note_items
  WHERE id = p_dn_item_id
    AND company_id = p_company_id
    AND dn_id = p_dn_id
    AND COALESCE(is_voided, FALSE) = FALSE
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Delivery note item not found';
  END IF;

  IF v_dn_item.receiving_overage_review_status <> 'pending_review' THEN
    RAISE EXCEPTION 'Only pending receiving overages can be reviewed';
  END IF;

  v_overage_qty := GREATEST(
    0,
    COALESCE(v_dn_item.received_qty, 0)
      - COALESCE(v_dn_item.dispatched_qty, 0)
      - COALESCE(v_dn_item.receiving_overage_posted_qty, 0)
  );

  IF v_overage_qty <= 0 THEN
    RAISE EXCEPTION 'No receiving overage is available to post';
  END IF;

  SELECT
    COALESCE(iuo.qty_per_unit, 1),
    i.uom_id, category.expiration_duration, category.expiration_unit,
    COALESCE(NULLIF(BTRIM(time_zone_setting.value #>> '{}'), ''), 'Asia/Manila')
  INTO
    v_qty_per_unit,
    v_item_base_uom_id, v_category_expiration_duration, v_category_expiration_unit, v_business_timezone
  FROM public.items i
  LEFT JOIN public.item_unit_options iuo
    ON iuo.id = v_dn_item.item_unit_option_id
   AND iuo.deleted_at IS NULL
  LEFT JOIN public.item_categories category ON category.id = i.category_id
    AND category.company_id = p_company_id AND category.deleted_at IS NULL
  LEFT JOIN public.settings time_zone_setting ON time_zone_setting.company_id = p_company_id
    AND time_zone_setting.business_unit_id = p_business_unit_id
    AND time_zone_setting.group_key = 'business_unit' AND time_zone_setting.setting_key = 'timezone'
  WHERE i.id = v_dn_item.item_id
    AND i.company_id = p_company_id
    AND i.deleted_at IS NULL;

  IF v_item_base_uom_id IS NULL THEN
    RAISE EXCEPTION 'Item not found';
  END IF;

  v_overage_base_qty := v_overage_qty * COALESCE(v_qty_per_unit, 1);

  v_warehouse_id := v_dn.requesting_warehouse_id;
  IF v_warehouse_id IS NULL THEN
    RAISE EXCEPTION 'Delivery note receiving warehouse is missing';
  END IF;

  v_location_id := public.resolve_delivery_note_receiving_location(
    p_company_id, v_warehouse_id, v_dn_item.item_id, p_user_id, NULL
  );

  SELECT COALESCE(current_stock, 0)
  INTO v_current_stock
  FROM public.item_warehouse
  WHERE company_id = p_company_id
    AND item_id = v_dn_item.item_id
    AND warehouse_id = v_warehouse_id
    AND deleted_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    -- Reserve and lock a missing destination aggregate before any batch row is locked.
    -- ON CONFLICT also locks a destination concurrently created by another inventory workflow.
    INSERT INTO public.item_warehouse(company_id, item_id, warehouse_id, current_stock,
      default_location_id, created_by, updated_by)
    VALUES(p_company_id, v_dn_item.item_id, v_warehouse_id, 0, v_location_id, p_user_id, p_user_id)
    ON CONFLICT (company_id, item_id, warehouse_id) DO UPDATE
      SET current_stock = public.item_warehouse.current_stock
    RETURNING CASE WHEN public.item_warehouse.deleted_at IS NULL
      THEN COALESCE(public.item_warehouse.current_stock, 0) ELSE 0 END INTO v_current_stock;
  END IF;

  v_current_stock := COALESCE(v_current_stock, 0);
  v_next_stock := v_current_stock + v_overage_base_qty;
  v_batch_code := 'DN-OVERAGE-' || SUBSTRING(REPLACE(v_dn_item.id::TEXT, '-', ''), 1, 12);
  PERFORM pg_advisory_xact_lock(hashtextextended(p_company_id::TEXT || ':' || v_warehouse_id::TEXT || ':' || v_batch_code, 0));
  SELECT batch.received_at, batch.expiration_date INTO v_received_at, v_expiration_date
  FROM public.item_batches batch WHERE batch.company_id = p_company_id AND batch.item_id = v_dn_item.item_id
    AND batch.warehouse_id = v_warehouse_id AND batch.batch_code = v_batch_code
    AND batch.deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN
    v_received_at := COALESCE(v_dn.received_at, v_dn.receiving_completed_at);
    IF v_received_at IS NULL THEN
      RAISE EXCEPTION USING ERRCODE = 'SA005', MESSAGE = 'Invalid batch expiration date';
    END IF;
    v_expiration_date := CASE WHEN v_category_expiration_duration IS NULL THEN NULL
      ELSE public.calculate_category_expiration_date(
        (v_received_at AT TIME ZONE v_business_timezone)::DATE,
        v_category_expiration_duration, v_category_expiration_unit
      ) END;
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
    'delivery_note_receiving_overage',
    v_dn_item.id,
    v_dn.dn_no,
    'posted',
    COALESCE(NULLIF(BTRIM(p_notes), ''), 'Accepted over-received quantity from delivery note ' || v_dn.dn_no),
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
    v_dn_item.item_id,
    v_overage_base_qty,
    v_item_base_uom_id,
    0,
    0,
    v_current_stock,
    v_next_stock,
    0,
    0,
    0,
    v_posting_date,
    v_posting_time,
    COALESCE(NULLIF(BTRIM(p_notes), ''), 'Accepted delivery note receiving overage'),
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
    v_dn_item.item_id,
    v_warehouse_id,
    v_overage_base_qty,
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
    p_company_id, v_dn_item.item_id, v_warehouse_id, v_location_id, v_batch_code,
    v_received_at, v_expiration_date, v_overage_base_qty, p_user_id, FALSE
  );

  UPDATE public.delivery_note_items
  SET
    receiving_overage_review_status = 'accepted',
    receiving_overage_posted_qty = COALESCE(receiving_overage_posted_qty, 0) + v_overage_qty,
    receiving_overage_review_notes = CONCAT_WS(E'\n', NULLIF(BTRIM(receiving_overage_review_notes), ''), NULLIF(BTRIM(p_notes), '')),
    receiving_overage_reviewed_by = p_user_id,
    receiving_overage_reviewed_at = v_now,
    updated_at = v_now
  WHERE id = p_dn_item_id
    AND company_id = p_company_id;
END;
$function$;
REVOKE ALL ON FUNCTION public.accept_delivery_note_receiving_exception(UUID, UUID, UUID, UUID, UUID, TEXT)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_delivery_note_receiving_exception(UUID, UUID, UUID, UUID, UUID, TEXT)
  TO authenticated;
REVOKE ALL ON FUNCTION public.accept_delivery_note_receiving_overage(UUID, UUID, UUID, UUID, UUID, TEXT)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_delivery_note_receiving_overage(UUID, UUID, UUID, UUID, UUID, TEXT)
  TO authenticated;

COMMIT;
