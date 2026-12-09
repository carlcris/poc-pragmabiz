BEGIN;

-- New selections are checked inside each business transaction. No item, stock,
-- history, fulfillment, or reversal read is hidden by this migration.
CREATE FUNCTION public.assert_active_transaction_items(p_company_id UUID, p_item_ids UUID[])
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_ids UUID[];
  v_found BIGINT;
  v_deleted BOOLEAN;
  v_inactive BOOLEAN;
BEGIN
  IF p_company_id IS NULL OR COALESCE(cardinality(p_item_ids), 0) > 10000
    OR COALESCE(array_ndims(p_item_ids), 1) > 1
    OR array_position(p_item_ids, NULL) IS NOT NULL THEN
    RAISE EXCEPTION 'TRANSACTION_ITEM_UNAVAILABLE';
  END IF;
  SELECT COALESCE(array_agg(DISTINCT selected.id ORDER BY selected.id), ARRAY[]::UUID[])
  INTO v_ids FROM unnest(COALESCE(p_item_ids, ARRAY[]::UUID[])) selected(id);
  IF cardinality(v_ids) = 0 THEN RETURN; END IF;

  -- FOR SHARE conflicts with the non-key UPDATE used by item deactivation.
  -- Acquire all row locks in the same order and inspect the locked versions.
  SELECT COUNT(*), COALESCE(bool_or(locked.deleted_at IS NOT NULL), FALSE),
    COALESCE(bool_or(locked.is_active IS NOT TRUE), FALSE)
  INTO v_found, v_deleted, v_inactive
  FROM (
    SELECT item.id, item.deleted_at, item.is_active
    FROM public.items item
    WHERE item.company_id = p_company_id AND item.id = ANY(v_ids)
    ORDER BY item.id
    FOR SHARE OF item
  ) locked;
  IF v_found <> cardinality(v_ids) OR v_deleted THEN
    RAISE EXCEPTION 'TRANSACTION_ITEM_UNAVAILABLE';
  END IF;
  IF v_inactive THEN RAISE EXCEPTION 'TRANSACTION_ITEM_INACTIVE'; END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.assert_active_transaction_items(UUID, UUID[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.assert_active_transaction_items(UUID, UUID[]) TO authenticated;

CREATE FUNCTION public.transaction_payload_item_ids(p_payload JSONB)
RETURNS UUID[]
LANGUAGE plpgsql
IMMUTABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE v_ids UUID[];
BEGIN
  IF pg_column_size(p_payload) > 2097152 THEN
    RAISE EXCEPTION 'TRANSACTION_ITEM_UNAVAILABLE';
  END IF;
  WITH RECURSIVE nodes(value) AS (
    SELECT COALESCE(p_payload, 'null'::JSONB)
    UNION ALL
    SELECT child.value
    FROM nodes node
    CROSS JOIN LATERAL (
      SELECT entry.value FROM jsonb_each(
        CASE WHEN jsonb_typeof(node.value) = 'object' THEN node.value ELSE '{}'::JSONB END
      ) entry
      UNION ALL
      SELECT entry.value FROM jsonb_array_elements(
        CASE WHEN jsonb_typeof(node.value) = 'array' THEN node.value ELSE '[]'::JSONB END
      ) entry
    ) child
  )
  SELECT COALESCE(array_agg(DISTINCT NULLIF(entry.value #>> '{}', '')::UUID), ARRAY[]::UUID[])
  INTO v_ids
  FROM nodes node
  CROSS JOIN LATERAL jsonb_each(
    CASE WHEN jsonb_typeof(node.value) = 'object' THEN node.value ELSE '{}'::JSONB END
  ) entry
  WHERE entry.key IN ('itemId', 'item_id', 'moldingItemId', 'molding_item_id',
    'matBoardItemId', 'mat_board_item_id')
    AND entry.value <> 'null'::JSONB;
  RETURN array_remove(v_ids, NULL);
EXCEPTION WHEN invalid_text_representation THEN
  RAISE EXCEPTION 'TRANSACTION_ITEM_UNAVAILABLE';
END;
$$;
REVOKE ALL ON FUNCTION public.transaction_payload_item_ids(JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.transaction_payload_item_ids(JSONB) TO authenticated;

-- A sales-order line may carry a quotation source rather than client-owned frame
-- details. Resolve all selected source materials before any order write occurs.
CREATE FUNCTION public.sales_order_selection_item_ids(p_company_id UUID, p_items JSONB)
RETURNS UUID[]
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
WITH source_lines AS MATERIALIZED (
  SELECT quotation_item.id, quotation_item.item_id
  FROM public.sales_quotation_items quotation_item
  JOIN jsonb_to_recordset(p_items) selected("quotationItemId" UUID)
    ON selected."quotationItemId" = quotation_item.id
  WHERE quotation_item.company_id = p_company_id AND quotation_item.deleted_at IS NULL
), selected_ids AS (
  SELECT unnest(public.transaction_payload_item_ids(p_items)) AS item_id
  UNION SELECT source.item_id FROM source_lines source
  UNION SELECT configuration.molding_item_id
    FROM public.sales_quotation_item_configurations configuration
    JOIN source_lines source ON source.id = configuration.quotation_item_id
    WHERE configuration.deleted_at IS NULL
  UNION SELECT component.item_id
    FROM public.sales_quotation_item_components component
    JOIN source_lines source ON source.id = component.quotation_item_id
    WHERE component.deleted_at IS NULL
  UNION SELECT layer.mat_board_item_id
    FROM public.sales_quotation_item_mat_layers layer
    JOIN public.sales_quotation_item_configurations configuration ON configuration.id = layer.configuration_id
    JOIN source_lines source ON source.id = configuration.quotation_item_id
    WHERE layer.deleted_at IS NULL AND configuration.deleted_at IS NULL
)
SELECT COALESCE(array_agg(DISTINCT selected_ids.item_id), ARRAY[]::UUID[])
FROM selected_ids WHERE selected_ids.item_id IS NOT NULL;
$$;
REVOKE ALL ON FUNCTION public.sales_order_selection_item_ids(UUID, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sales_order_selection_item_ids(UUID, JSONB) TO authenticated;

-- Latest effective definition: 20260902110000_save_quotation_payment_terms.sql
CREATE OR REPLACE FUNCTION public.create_sales_quotation_transaction(p_customer_id uuid, p_quotation_date date, p_valid_until date, p_price_list_id uuid, p_terms_conditions text, p_notes text, p_business_unit_id uuid, p_items jsonb, p_date_received date DEFAULT NULL::date, p_due_date date DEFAULT NULL::date, p_items_received text DEFAULT NULL::text, p_payment_terms text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  v_user_id UUID := auth.uid();
  v_company_id UUID;
  v_quotation_id UUID;
  v_quotation_item_id UUID;
  v_subtotal NUMERIC := 0;
  v_discount_amount NUMERIC := 0;
  v_tax_amount NUMERIC := 0;
  v_total_amount NUMERIC := 0;
  v_component_discount_amount NUMERIC := 0;
  v_item JSONB;
  v_ordinality INTEGER;
  v_calculated RECORD;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT company_id INTO v_company_id
  FROM public.users
  WHERE id = v_user_id;

  IF v_company_id IS NULL THEN
    RAISE EXCEPTION 'User company not found';
  END IF;

  IF p_business_unit_id IS NULL THEN
    RAISE EXCEPTION 'Business unit context required';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Quotation must have at least one item';
  END IF;

  PERFORM public.assert_active_transaction_items(v_company_id,
    public.transaction_payload_item_ids(p_items));

  INSERT INTO public.sales_quotations (
    company_id, business_unit_id, quotation_date, customer_id, valid_until, price_list_id,
    date_received, due_date, items_received, payment_terms,
    subtotal, discount_amount, tax_amount, total_amount, status, notes, terms_conditions,
    created_by, updated_by
  )
  VALUES (
    v_company_id, p_business_unit_id, p_quotation_date, p_customer_id, p_valid_until, p_price_list_id,
    -- Older callers send neither; fall back to the commercial dates rather
    -- than rejecting a quote they have no way to supply these for.
    COALESCE(p_date_received, p_quotation_date),
    COALESCE(p_due_date, p_valid_until, p_quotation_date + INTERVAL '14 days'),
    NULLIF(btrim(COALESCE(p_items_received, '')), ''),
    -- Older callers send nothing; the column default applies.
    COALESCE(NULLIF(btrim(COALESCE(p_payment_terms, '')), ''), 'cash'),
    0, 0, 0, 0, 'draft', p_notes, p_terms_conditions, v_user_id, v_user_id
  )
  RETURNING id INTO v_quotation_id;

  FOR v_item, v_ordinality IN
    SELECT value, ordinality::INTEGER - 1
    FROM jsonb_array_elements(p_items) WITH ORDINALITY
  LOOP
    v_item := jsonb_set(v_item, '{sortOrder}', to_jsonb(v_ordinality), true);
    SELECT item_id, item_description, quantity, uom_id, rate, discount_percent,
      discount_amount, tax_percent, tax_amount, line_total, sort_order, notes
    INTO v_calculated FROM public.calculate_sales_quotation_item(v_item);

    -- The rate is a rounded display average for configured frames. Reconstruct
    -- the gross amount from the authoritative net snapshot, never quantity * rate.
    v_subtotal := v_subtotal + v_calculated.line_total
      + v_calculated.discount_amount - v_calculated.tax_amount;
    v_discount_amount := v_discount_amount + v_calculated.discount_amount;
    v_tax_amount := v_tax_amount + v_calculated.tax_amount;
    v_total_amount := v_total_amount + v_calculated.line_total;

    INSERT INTO public.sales_quotation_items (
      company_id, quotation_id, item_id, item_description, quantity, uom_id,
      pricing_tier, pricing_tier_name, rate,
      discount_percent, discount_amount, tax_percent, tax_amount, line_total,
      sort_order, notes, created_by, updated_by
    )
    VALUES (
      v_company_id, v_quotation_id, v_calculated.item_id, v_calculated.item_description,
      v_calculated.quantity, v_calculated.uom_id,
      NULLIF(v_item ->> 'pricingTier', ''), NULLIF(v_item ->> 'pricingTierName', ''),
      v_calculated.rate,
      v_calculated.discount_percent, v_calculated.discount_amount, v_calculated.tax_percent,
      v_calculated.tax_amount, v_calculated.line_total, v_calculated.sort_order,
      v_calculated.notes, v_user_id, v_user_id
    )
    RETURNING id INTO v_quotation_item_id;

    PERFORM public.save_sales_quotation_item_frame_details(
      v_company_id,
      v_quotation_item_id,
      v_item,
      v_user_id
    );
  END LOOP;

  -- Component snapshots are already net of their own discounts. Expose those
  -- deductions in the header only; parent-line fixed discounts and net totals
  -- remain independent for subsequent sales-order allocation.
  SELECT COALESCE(SUM(component.discount_amount), 0)
  INTO v_component_discount_amount
  FROM public.sales_quotation_item_components component
  JOIN public.sales_quotation_items item ON item.id = component.quotation_item_id
  WHERE item.quotation_id = v_quotation_id
    AND item.deleted_at IS NULL
    AND component.deleted_at IS NULL;

  UPDATE public.sales_quotations
  SET
    subtotal = v_subtotal + v_component_discount_amount,
    discount_amount = v_discount_amount + v_component_discount_amount,
    tax_amount = v_tax_amount,
    total_amount = v_total_amount,
    updated_by = v_user_id
  WHERE id = v_quotation_id;

  RETURN v_quotation_id;
END;
$function$;

-- Latest effective definition: 20260902110000_save_quotation_payment_terms.sql
CREATE OR REPLACE FUNCTION public.update_sales_quotation_transaction(p_quotation_id uuid, p_quotation_date date, p_valid_until date, p_terms_conditions text, p_notes text, p_items jsonb, p_date_received date DEFAULT NULL::date, p_due_date date DEFAULT NULL::date, p_items_received text DEFAULT NULL::text, p_payment_terms text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  v_user_id UUID := auth.uid();
  v_existing RECORD;
  v_item JSONB;
  v_ordinality INTEGER;
  v_calculated RECORD;
  v_quotation_item_id UUID;
  v_subtotal NUMERIC := 0;
  v_discount_amount NUMERIC := 0;
  v_tax_amount NUMERIC := 0;
  v_total_amount NUMERIC := 0;
  v_component_discount_amount NUMERIC := 0;
  v_deleted_at TIMESTAMPTZ := now();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id, company_id, status
  INTO v_existing
  FROM public.sales_quotations
  WHERE id = p_quotation_id
    AND deleted_at IS NULL
  FOR UPDATE;

  IF v_existing.id IS NULL THEN
    RAISE EXCEPTION 'Quotation not found';
  END IF;

  IF v_existing.status IS NULL OR v_existing.status NOT IN ('draft', 'sent') THEN
    RAISE EXCEPTION 'QUOTATION_NOT_EDITABLE';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Quotation must have at least one item';
  END IF;

  PERFORM public.assert_active_transaction_items(v_existing.company_id,
    public.transaction_payload_item_ids(p_items));

  UPDATE public.sales_quotation_item_components c
  SET deleted_at = v_deleted_at, updated_by = v_user_id
  FROM public.sales_quotation_items qi
  WHERE c.quotation_item_id = qi.id
    AND qi.quotation_id = p_quotation_id
    AND c.deleted_at IS NULL;

  UPDATE public.sales_quotation_item_configurations cfg
  SET deleted_at = v_deleted_at, updated_by = v_user_id
  FROM public.sales_quotation_items qi
  WHERE cfg.quotation_item_id = qi.id
    AND qi.quotation_id = p_quotation_id
    AND cfg.deleted_at IS NULL;

  UPDATE public.sales_quotation_items
  SET deleted_at = v_deleted_at, updated_by = v_user_id
  WHERE quotation_id = p_quotation_id
    AND deleted_at IS NULL;

  FOR v_item, v_ordinality IN
    SELECT value, ordinality::INTEGER - 1
    FROM jsonb_array_elements(p_items) WITH ORDINALITY
  LOOP
    v_item := jsonb_set(v_item, '{sortOrder}', to_jsonb(v_ordinality), true);
    SELECT item_id, item_description, quantity, uom_id, rate, discount_percent,
      discount_amount, tax_percent, tax_amount, line_total, sort_order, notes
    INTO v_calculated FROM public.calculate_sales_quotation_item(v_item);

    v_subtotal := v_subtotal + v_calculated.line_total
      + v_calculated.discount_amount - v_calculated.tax_amount;
    v_discount_amount := v_discount_amount + v_calculated.discount_amount;
    v_tax_amount := v_tax_amount + v_calculated.tax_amount;
    v_total_amount := v_total_amount + v_calculated.line_total;

    INSERT INTO public.sales_quotation_items (
      company_id, quotation_id, item_id, item_description, quantity, uom_id,
      pricing_tier, pricing_tier_name, rate,
      discount_percent, discount_amount, tax_percent, tax_amount, line_total,
      sort_order, notes, created_by, updated_by
    )
    VALUES (
      v_existing.company_id, p_quotation_id, v_calculated.item_id, v_calculated.item_description,
      v_calculated.quantity, v_calculated.uom_id,
      NULLIF(v_item ->> 'pricingTier', ''), NULLIF(v_item ->> 'pricingTierName', ''),
      v_calculated.rate,
      v_calculated.discount_percent, v_calculated.discount_amount, v_calculated.tax_percent,
      v_calculated.tax_amount, v_calculated.line_total, v_calculated.sort_order,
      v_calculated.notes, v_user_id, v_user_id
    )
    RETURNING id INTO v_quotation_item_id;

    PERFORM public.save_sales_quotation_item_frame_details(
      v_existing.company_id,
      v_quotation_item_id,
      v_item,
      v_user_id
    );
  END LOOP;

  -- Scope once to the replacement's active rows so soft-deleted versions cannot
  -- add their discounts again on repeated saves.
  SELECT COALESCE(SUM(component.discount_amount), 0)
  INTO v_component_discount_amount
  FROM public.sales_quotation_item_components component
  JOIN public.sales_quotation_items item ON item.id = component.quotation_item_id
  WHERE item.quotation_id = p_quotation_id
    AND item.deleted_at IS NULL
    AND component.deleted_at IS NULL;

  UPDATE public.sales_quotations
  SET
    quotation_date = p_quotation_date,
    valid_until = p_valid_until,
    -- NULL means "not sent by this caller", so keep what is stored.
    date_received = COALESCE(p_date_received, date_received),
    due_date = COALESCE(p_due_date, due_date),
    -- NULL means "not sent by this caller"; a blank string means "cleared".
    -- NULL means "not sent by this caller"; keep what is stored.
    payment_terms = COALESCE(NULLIF(btrim(COALESCE(p_payment_terms, '')), ''), payment_terms),
    items_received = CASE WHEN p_items_received IS NULL THEN items_received
                          ELSE NULLIF(btrim(p_items_received), '') END,
    terms_conditions = p_terms_conditions,
    notes = p_notes,
    subtotal = v_subtotal + v_component_discount_amount,
    discount_amount = v_discount_amount + v_component_discount_amount,
    tax_amount = v_tax_amount,
    total_amount = v_total_amount,
    -- Editing invalidates the previously sent version. The revised quotation
    -- must be sent again before it can be accepted.
    status = 'draft',
    updated_by = v_user_id
  WHERE id = p_quotation_id;

  RETURN p_quotation_id;
END;
$function$;

-- Latest effective definition: 20260905100000_preserve_sales_order_frame_sizes.sql
CREATE OR REPLACE FUNCTION public.create_sales_order_draft_transaction(
  p_customer_id UUID,
  p_order_date DATE,
  p_expected_delivery_date DATE,
  p_business_unit_id UUID,
  p_shipping_address TEXT,
  p_shipping_city TEXT,
  p_shipping_state TEXT,
  p_shipping_postal_code TEXT,
  p_shipping_country TEXT,
  p_payment_terms TEXT,
  p_notes TEXT,
  p_items JSONB
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_company_id UUID;
  v_order_id UUID;
  v_order_item_id UUID;
  v_item JSONB;
  v_sort_order INTEGER;
  v_subtotal NUMERIC := 0;
  v_discount NUMERIC := 0;
  v_tax NUMERIC := 0;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'SALES_ORDER_UNAUTHENTICATED'; END IF;
  SELECT company_id INTO v_company_id FROM public.users WHERE id = v_user_id;
  IF v_company_id IS NULL THEN RAISE EXCEPTION 'SALES_ORDER_FORBIDDEN'; END IF;
  IF p_business_unit_id IS NULL
    OR NOT public.user_has_permission(v_user_id, 'sales_orders', 'create', p_business_unit_id) THEN
    RAISE EXCEPTION 'SALES_ORDER_FORBIDDEN';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.customers customer
    WHERE customer.id = p_customer_id
      AND customer.company_id = v_company_id
      AND customer.deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'SALES_ORDER_CUSTOMER_INVALID';
  END IF;
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array'
    OR jsonb_array_length(p_items) = 0 OR jsonb_array_length(p_items) > 200 THEN
    RAISE EXCEPTION 'SALES_ORDER_ITEMS_REQUIRED';
  END IF;

  PERFORM public.assert_active_transaction_items(v_company_id,
    public.sales_order_selection_item_ids(v_company_id, p_items));

  INSERT INTO public.sales_orders (
    company_id, business_unit_id, order_date, customer_id, expected_delivery_date,
    subtotal, discount_amount, tax_amount, total_amount,
    shipping_address, shipping_city, shipping_state, shipping_postal_code,
    shipping_country, payment_terms, notes, created_by, updated_by
  ) VALUES (
    v_company_id, p_business_unit_id, p_order_date, p_customer_id, p_expected_delivery_date,
    0, 0, 0, 0,
    p_shipping_address, p_shipping_city, p_shipping_state, p_shipping_postal_code,
    p_shipping_country, p_payment_terms, p_notes, v_user_id, v_user_id
  ) RETURNING id INTO v_order_id;

  FOR v_item, v_sort_order IN
    SELECT value, ordinality::INTEGER - 1
    FROM jsonb_array_elements(p_items) WITH ORDINALITY
  LOOP
    v_item := public.prepare_sales_order_draft_item(
      v_company_id,
      p_customer_id,
      v_item
    );

    INSERT INTO public.sales_order_items (
      company_id, order_id, item_id, quotation_id, quotation_item_id, skip_inventory,
      item_description, quantity, uom_id, pricing_tier, pricing_tier_name, rate,
      discount_percent, discount_amount, tax_percent, tax_amount, line_total,
      quantity_shipped, quantity_delivered, sort_order, created_by, updated_by
    ) VALUES (
      v_company_id, v_order_id, NULLIF(v_item ->> 'itemId', '')::UUID,
      NULLIF(v_item ->> 'quotationId', '')::UUID,
      NULLIF(v_item ->> 'quotationItemId', '')::UUID,
      COALESCE(NULLIF(v_item ->> 'skipInventory', '')::BOOLEAN, FALSE),
      COALESCE(v_item ->> 'description', ''),
      NULLIF(v_item ->> 'quantity', '')::NUMERIC,
      NULLIF(v_item ->> 'uomId', '')::UUID,
      NULLIF(v_item ->> 'pricingTier', ''), NULLIF(v_item ->> 'pricingTierName', ''),
      NULLIF(v_item ->> 'unitPrice', '')::NUMERIC,
      COALESCE(NULLIF(v_item ->> 'discount', '')::NUMERIC, 0),
      COALESCE(NULLIF(v_item ->> 'discountAmount', '')::NUMERIC, 0),
      COALESCE(NULLIF(v_item ->> 'taxRate', '')::NUMERIC, 0),
      COALESCE(NULLIF(v_item ->> 'taxAmount', '')::NUMERIC, 0),
      NULLIF(v_item ->> 'lineTotal', '')::NUMERIC,
      0, 0, v_sort_order, v_user_id, v_user_id
    ) RETURNING id INTO v_order_item_id;

    v_subtotal := v_subtotal + (
      (v_item ->> 'lineTotal')::NUMERIC + (v_item ->> 'discountAmount')::NUMERIC
        + (v_item ->> 'componentDiscountAmount')::NUMERIC
        - (v_item ->> 'taxAmount')::NUMERIC
    );
    v_discount := v_discount + (v_item ->> 'discountAmount')::NUMERIC
      + (v_item ->> 'componentDiscountAmount')::NUMERIC;
    v_tax := v_tax + COALESCE(NULLIF(v_item ->> 'taxAmount', '')::NUMERIC, 0);

    PERFORM public.save_sales_order_item_frame_sizes(
      v_company_id,
      v_order_item_id,
      NULLIF(v_item ->> 'quotationItemId', '')::UUID,
      v_item,
      v_user_id
    );
  END LOOP;

  UPDATE public.sales_orders
  SET subtotal = v_subtotal,
      discount_amount = v_discount,
      tax_amount = v_tax,
      total_amount = v_subtotal - v_discount + v_tax,
      updated_by = v_user_id
  WHERE id = v_order_id;

  RETURN v_order_id;
END;
$$;

-- Latest effective definition: 20260905100000_preserve_sales_order_frame_sizes.sql
CREATE OR REPLACE FUNCTION public.update_sales_order_draft_transaction(
  p_sales_order_id UUID,
  p_customer_id UUID,
  p_order_date DATE,
  p_expected_delivery_date DATE,
  p_shipping_address TEXT,
  p_shipping_city TEXT,
  p_shipping_state TEXT,
  p_shipping_postal_code TEXT,
  p_shipping_country TEXT,
  p_payment_terms TEXT,
  p_notes TEXT,
  p_items JSONB
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_order RECORD;
  v_order_item_id UUID;
  v_item JSONB;
  v_sort_order INTEGER;
  v_subtotal NUMERIC := 0;
  v_discount NUMERIC := 0;
  v_tax NUMERIC := 0;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'SALES_ORDER_UNAUTHENTICATED'; END IF;
  SELECT id, company_id, business_unit_id, status
  INTO v_order
  FROM public.sales_orders
  WHERE id = p_sales_order_id AND deleted_at IS NULL
  FOR UPDATE;
  IF v_order.id IS NULL THEN RAISE EXCEPTION 'SALES_ORDER_NOT_FOUND'; END IF;
  IF v_order.status <> 'draft' THEN RAISE EXCEPTION 'SALES_ORDER_NOT_EDITABLE'; END IF;
  IF NOT public.user_has_permission(v_user_id, 'sales_orders', 'edit', v_order.business_unit_id) THEN
    RAISE EXCEPTION 'SALES_ORDER_FORBIDDEN';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.customers customer
    WHERE customer.id = p_customer_id
      AND customer.company_id = v_order.company_id
      AND customer.deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'SALES_ORDER_CUSTOMER_INVALID';
  END IF;
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array'
    OR jsonb_array_length(p_items) = 0 OR jsonb_array_length(p_items) > 200 THEN
    RAISE EXCEPTION 'SALES_ORDER_ITEMS_REQUIRED';
  END IF;

  PERFORM public.assert_active_transaction_items(v_order.company_id,
    public.sales_order_selection_item_ids(v_order.company_id, p_items));

  DELETE FROM public.sales_order_items WHERE order_id = p_sales_order_id;

  FOR v_item, v_sort_order IN
    SELECT value, ordinality::INTEGER - 1
    FROM jsonb_array_elements(p_items) WITH ORDINALITY
  LOOP
    v_item := public.prepare_sales_order_draft_item(
      v_order.company_id,
      p_customer_id,
      v_item
    );

    INSERT INTO public.sales_order_items (
      company_id, order_id, item_id, quotation_id, quotation_item_id, skip_inventory,
      item_description, quantity, uom_id, pricing_tier, pricing_tier_name, rate,
      discount_percent, discount_amount, tax_percent, tax_amount, line_total,
      quantity_shipped, quantity_delivered, sort_order, created_by, updated_by
    ) VALUES (
      v_order.company_id, p_sales_order_id, NULLIF(v_item ->> 'itemId', '')::UUID,
      NULLIF(v_item ->> 'quotationId', '')::UUID,
      NULLIF(v_item ->> 'quotationItemId', '')::UUID,
      COALESCE(NULLIF(v_item ->> 'skipInventory', '')::BOOLEAN, FALSE),
      COALESCE(v_item ->> 'description', ''),
      NULLIF(v_item ->> 'quantity', '')::NUMERIC,
      NULLIF(v_item ->> 'uomId', '')::UUID,
      NULLIF(v_item ->> 'pricingTier', ''), NULLIF(v_item ->> 'pricingTierName', ''),
      NULLIF(v_item ->> 'unitPrice', '')::NUMERIC,
      COALESCE(NULLIF(v_item ->> 'discount', '')::NUMERIC, 0),
      COALESCE(NULLIF(v_item ->> 'discountAmount', '')::NUMERIC, 0),
      COALESCE(NULLIF(v_item ->> 'taxRate', '')::NUMERIC, 0),
      COALESCE(NULLIF(v_item ->> 'taxAmount', '')::NUMERIC, 0),
      NULLIF(v_item ->> 'lineTotal', '')::NUMERIC,
      COALESCE(NULLIF(v_item ->> 'quantityShipped', '')::NUMERIC, 0),
      COALESCE(NULLIF(v_item ->> 'quantityDelivered', '')::NUMERIC, 0),
      v_sort_order, v_user_id, v_user_id
    ) RETURNING id INTO v_order_item_id;

    v_subtotal := v_subtotal + (
      (v_item ->> 'lineTotal')::NUMERIC + (v_item ->> 'discountAmount')::NUMERIC
        + (v_item ->> 'componentDiscountAmount')::NUMERIC
        - (v_item ->> 'taxAmount')::NUMERIC
    );
    v_discount := v_discount + (v_item ->> 'discountAmount')::NUMERIC
      + (v_item ->> 'componentDiscountAmount')::NUMERIC;
    v_tax := v_tax + COALESCE(NULLIF(v_item ->> 'taxAmount', '')::NUMERIC, 0);

    PERFORM public.save_sales_order_item_frame_sizes(
      v_order.company_id,
      v_order_item_id,
      NULLIF(v_item ->> 'quotationItemId', '')::UUID,
      v_item,
      v_user_id
    );
  END LOOP;

  UPDATE public.sales_orders
  SET customer_id = p_customer_id,
      order_date = p_order_date,
      expected_delivery_date = p_expected_delivery_date,
      shipping_address = p_shipping_address,
      shipping_city = p_shipping_city,
      shipping_state = p_shipping_state,
      shipping_postal_code = p_shipping_postal_code,
      shipping_country = p_shipping_country,
      payment_terms = p_payment_terms,
      notes = p_notes,
      subtotal = v_subtotal,
      discount_amount = v_discount,
      tax_amount = v_tax,
      total_amount = v_subtotal - v_discount + v_tax,
      updated_by = v_user_id
  WHERE id = p_sales_order_id;

  RETURN p_sales_order_id;
END;
$$;

-- Latest effective definition: 20261123100000_stock_requisition_pack_options.sql
CREATE OR REPLACE FUNCTION public.save_stock_requisition(
  p_company_id UUID,
  p_business_unit_id UUID,
  p_user_id UUID,
  p_header JSONB,
  p_lines JSONB DEFAULT NULL,
  p_requisition_id UUID DEFAULT NULL
)
RETURNS TABLE (id UUID, sr_number TEXT, status TEXT)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_company_id UUID;
  v_requisition_id UUID := p_requisition_id;
  v_status TEXT;
  v_currency TEXT := 'PHP';
  v_supplier_id UUID;
  v_can_view_cost BOOLEAN;
  v_preserved_costs JSONB := '{}'::JSONB;
  v_resolved_lines JSONB;
  v_currencies TEXT[];
  v_total NUMERIC;
BEGIN
  IF (SELECT auth.uid()) IS NULL OR (SELECT auth.uid()) <> p_user_id THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT u.company_id INTO v_user_company_id
  FROM public.users u
  WHERE u.id = p_user_id AND u.is_active IS TRUE AND u.deleted_at IS NULL;

  IF v_user_company_id IS DISTINCT FROM p_company_id
    OR p_business_unit_id IS DISTINCT FROM public.get_current_business_unit_id()
    OR NOT public.user_has_permission(p_user_id, 'stock_requisitions',
      CASE WHEN p_requisition_id IS NULL THEN 'create' ELSE 'edit' END,
      p_business_unit_id) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF p_header IS NULL OR JSONB_TYPEOF(p_header) <> 'object'
    OR p_header - ARRAY['supplier_id', 'requisition_date', 'required_by_date', 'notes', 'currency'] <> '{}'::JSONB
    OR LENGTH(COALESCE(p_header ->> 'notes', '')) > 10000 THEN
    RAISE EXCEPTION 'Invalid stock requisition';
  END IF;

  IF p_requisition_id IS NOT NULL THEN
    SELECT sr.status, sr.currency, sr.supplier_id
    INTO v_status, v_currency, v_supplier_id
    FROM public.stock_requisitions sr
    WHERE sr.id = p_requisition_id AND sr.company_id = p_company_id
      AND sr.business_unit_id = p_business_unit_id AND sr.deleted_at IS NULL
    FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Stock requisition not found';
    END IF;
    IF v_status <> 'draft' THEN
      RAISE EXCEPTION 'Only draft requisitions can be edited';
    END IF;
    SELECT COALESCE(JSONB_OBJECT_AGG(sri.item_unit_option_id::TEXT, sri.unit_price), '{}'::JSONB)
    INTO v_preserved_costs
    FROM public.stock_requisition_items sri
    WHERE sri.sr_id = p_requisition_id AND sri.item_unit_option_id IS NOT NULL;
  ELSIF p_lines IS NULL THEN
    RAISE EXCEPTION 'Invalid stock requisition lines';
  END IF;

  IF p_header ? 'supplier_id' THEN
    v_supplier_id := (p_header ->> 'supplier_id')::UUID;
  END IF;
  IF v_supplier_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.suppliers s
    WHERE s.id = v_supplier_id AND s.company_id = p_company_id AND s.deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Supplier not found';
  END IF;

  IF p_lines IS NOT NULL AND JSONB_TYPEOF(p_lines) <> 'array' THEN
    RAISE EXCEPTION 'Invalid stock requisition lines';
  END IF;

  v_can_view_cost := public.user_has_permission(p_user_id,
    'stock_requisitions.field.unit_cost.view', 'view', p_business_unit_id);

  IF NOT v_can_view_cost AND ((p_header ->> 'currency') IS NOT NULL OR EXISTS (
    SELECT 1 FROM JSONB_ARRAY_ELEMENTS(COALESCE(p_lines, '[]'::JSONB)) entry
    WHERE entry ? 'unit_price'
  )) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF p_lines IS NOT NULL THEN
    IF JSONB_TYPEOF(p_lines) <> 'array' OR JSONB_ARRAY_LENGTH(p_lines) NOT BETWEEN 1 AND 500 THEN
      RAISE EXCEPTION 'Invalid stock requisition lines';
    END IF;
    IF EXISTS (
      SELECT 1 FROM JSONB_ARRAY_ELEMENTS(p_lines) entry
      WHERE JSONB_TYPEOF(entry) <> 'object'
        OR entry - ARRAY['item_id', 'item_unit_option_id', 'uom_id', 'requested_qty', 'unit_price', 'notes'] <> '{}'::JSONB
    ) OR EXISTS (
      SELECT 1 FROM JSONB_TO_RECORDSET(p_lines) line(
        item_id UUID, item_unit_option_id UUID, uom_id UUID,
        requested_qty NUMERIC, unit_price NUMERIC, notes TEXT)
      WHERE line.item_id IS NULL OR line.item_unit_option_id IS NULL OR line.uom_id IS NULL
        OR line.requested_qty IS NULL OR ROUND(line.requested_qty, 4) <= 0
        OR ROUND(line.requested_qty, 4) > 99999999999.9999
        OR (line.unit_price IS NOT NULL AND (line.unit_price < 0
          OR ROUND(line.unit_price, 4) > 9999999999999999.9999))
        OR LENGTH(COALESCE(line.notes, '')) > 10000
    ) THEN
      RAISE EXCEPTION 'Invalid stock requisition lines';
    END IF;

    IF EXISTS (
      SELECT 1 FROM JSONB_TO_RECORDSET(p_lines) line(item_unit_option_id UUID)
      GROUP BY line.item_unit_option_id HAVING COUNT(*) > 1
    ) THEN
      RAISE EXCEPTION 'Duplicate stock requisition pack option';
    END IF;

    -- Protect the conversion and item defaults used for this save from concurrent edits.
    PERFORM public.assert_active_transaction_items(p_company_id,
    public.transaction_payload_item_ids(p_lines));
    PERFORM iuo.id FROM public.item_unit_options iuo
    WHERE iuo.id IN (
      SELECT line.item_unit_option_id FROM JSONB_TO_RECORDSET(p_lines) line(item_unit_option_id UUID)
    ) ORDER BY iuo.id FOR SHARE;

    IF EXISTS (
      SELECT 1 FROM JSONB_TO_RECORDSET(p_lines) line(item_id UUID, item_unit_option_id UUID, uom_id UUID)
      LEFT JOIN public.item_unit_options iuo ON iuo.id = line.item_unit_option_id
        AND iuo.item_id = line.item_id AND iuo.uom_id = line.uom_id AND iuo.company_id = p_company_id
        AND iuo.is_active IS TRUE AND iuo.deleted_at IS NULL AND iuo.qty_per_unit > 0
      LEFT JOIN public.items i ON i.id = line.item_id AND i.company_id = p_company_id AND i.deleted_at IS NULL
      WHERE iuo.id IS NULL OR i.id IS NULL
    ) THEN
      RAISE EXCEPTION 'Selected unit option is unavailable';
    END IF;

    WITH resolved AS (
      SELECT line.item_id, line.item_unit_option_id, line.uom_id,
        ROUND(line.requested_qty, 4) AS requested_qty, line.notes, iuo.qty_per_unit,
        ROUND(CASE WHEN v_can_view_cost THEN COALESCE(line.unit_price, 0)
          WHEN v_preserved_costs ? line.item_unit_option_id::TEXT
            THEN (v_preserved_costs ->> line.item_unit_option_id::TEXT)::NUMERIC
          ELSE COALESCE(i.import_cost, i.purchase_price, i.sales_price, 0) END, 4) AS unit_price,
        CASE WHEN v_can_view_cost THEN COALESCE(NULLIF(UPPER(BTRIM(p_header ->> 'currency')), ''), 'PHP')
          WHEN v_preserved_costs ? line.item_unit_option_id::TEXT THEN v_currency
          WHEN i.import_cost IS NOT NULL THEN COALESCE(NULLIF(UPPER(BTRIM(i.import_currency)), ''), 'PHP')
          ELSE 'PHP' END AS currency
      FROM JSONB_TO_RECORDSET(p_lines) line(item_id UUID, item_unit_option_id UUID,
        uom_id UUID, requested_qty NUMERIC, unit_price NUMERIC, notes TEXT)
      JOIN public.item_unit_options iuo ON iuo.id = line.item_unit_option_id
      JOIN public.items i ON i.id = line.item_id
    )
    SELECT JSONB_AGG(JSONB_BUILD_OBJECT('item_id', r.item_id,
        'item_unit_option_id', r.item_unit_option_id, 'uom_id', r.uom_id,
        'requested_qty', r.requested_qty, 'unit_price', r.unit_price, 'notes', r.notes)),
      ARRAY_AGG(DISTINCT r.currency), SUM(r.requested_qty * r.qty_per_unit * r.unit_price)
    INTO v_resolved_lines, v_currencies, v_total FROM resolved r;

    IF CARDINALITY(v_currencies) <> 1 THEN
      RAISE EXCEPTION 'Selected items resolve to different cost currencies';
    END IF;
    v_currency := v_currencies[1];
    IF v_currency !~ '^[A-Z]{3}$' THEN
      RAISE EXCEPTION 'Invalid stock requisition';
    END IF;
  END IF;

  IF p_requisition_id IS NULL THEN
    INSERT INTO public.stock_requisitions(company_id, business_unit_id, supplier_id,
      requisition_date, required_by_date, requested_by, status, notes, total_amount,
      currency, created_by, updated_by)
    VALUES (p_company_id, p_business_unit_id, v_supplier_id,
      COALESCE((p_header ->> 'requisition_date')::DATE, CURRENT_DATE),
      NULLIF(p_header ->> 'required_by_date', '')::DATE, p_user_id, 'draft',
      p_header ->> 'notes', v_total, v_currency, p_user_id, p_user_id)
    RETURNING stock_requisitions.id INTO v_requisition_id;
  ELSE
    UPDATE public.stock_requisitions sr SET supplier_id = v_supplier_id,
      requisition_date = CASE WHEN p_header ? 'requisition_date'
        THEN (p_header ->> 'requisition_date')::DATE ELSE sr.requisition_date END,
      required_by_date = CASE WHEN p_header ? 'required_by_date'
        THEN NULLIF(p_header ->> 'required_by_date', '')::DATE ELSE sr.required_by_date END,
      notes = CASE WHEN p_header ? 'notes' THEN p_header ->> 'notes' ELSE sr.notes END,
      total_amount = CASE WHEN p_lines IS NOT NULL THEN v_total ELSE sr.total_amount END,
      currency = CASE WHEN p_lines IS NOT NULL THEN v_currency ELSE sr.currency END,
      updated_by = p_user_id
    WHERE sr.id = v_requisition_id;
  END IF;

  IF p_lines IS NOT NULL THEN
    DELETE FROM public.stock_requisition_items sri WHERE sri.sr_id = v_requisition_id;
    INSERT INTO public.stock_requisition_items(sr_id, item_id, item_unit_option_id,
      uom_id, requested_qty, unit_price, notes)
    SELECT v_requisition_id, line.item_id, line.item_unit_option_id, line.uom_id,
      line.requested_qty, line.unit_price, line.notes
    FROM JSONB_TO_RECORDSET(v_resolved_lines) line(item_id UUID, item_unit_option_id UUID,
      uom_id UUID, requested_qty NUMERIC, unit_price NUMERIC, notes TEXT);
  END IF;

  RETURN QUERY SELECT sr.id, sr.sr_number::TEXT, sr.status::TEXT
  FROM public.stock_requisitions sr WHERE sr.id = v_requisition_id;
END;
$$;

-- Latest effective definition: 20261103100000_remove_load_list_receipt_quantities.sql
CREATE OR REPLACE FUNCTION public.create_load_list(
  p_company_id UUID,
  p_source_business_unit_id UUID,
  p_destination_business_unit_id UUID,
  p_user_id UUID,
  p_supplier_id UUID,
  p_supplier_ll_number TEXT,
  p_container_number TEXT,
  p_seal_number TEXT,
  p_batch_number TEXT,
  p_liner_name TEXT,
  p_estimated_arrival_date DATE,
  p_load_date DATE,
  p_currency TEXT,
  p_notes TEXT,
  p_items JSONB
)
RETURNS TABLE (
  id UUID,
  ll_number TEXT,
  status TEXT,
  currency TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_auth_user_id UUID := auth.uid();
  v_user_company_id UUID;
  v_load_list_id UUID;
BEGIN
  IF v_auth_user_id IS NULL OR v_auth_user_id <> p_user_id THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT users.company_id
  INTO v_user_company_id
  FROM public.users
  WHERE users.id = v_auth_user_id
    AND users.deleted_at IS NULL
    AND users.is_active IS TRUE;

  IF v_user_company_id IS DISTINCT FROM p_company_id THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF NOT public.user_has_permission(
    v_auth_user_id,
    'load_lists',
    'create',
    p_source_business_unit_id
  ) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.business_units
    WHERE business_units.id = p_source_business_unit_id
      AND business_units.company_id = p_company_id
      AND business_units.is_active IS TRUE
  ) THEN
    RAISE EXCEPTION 'Source business unit not found';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.business_units
    WHERE business_units.id = p_destination_business_unit_id
      AND business_units.company_id = p_company_id
      AND business_units.is_active IS TRUE
  ) THEN
    RAISE EXCEPTION 'Destination business unit not found';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.suppliers
    WHERE suppliers.id = p_supplier_id
      AND suppliers.company_id = p_company_id
      AND suppliers.deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Supplier not found';
  END IF;

  IF jsonb_typeof(p_items) IS DISTINCT FROM 'array'
    OR jsonb_array_length(p_items) < 1
    OR jsonb_array_length(p_items) > 500 THEN
    RAISE EXCEPTION 'Load list items must contain between 1 and 500 lines';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_to_recordset(p_items) AS line(
      item_id UUID,
      item_unit_option_id UUID,
      load_list_qty NUMERIC,
      unit_price NUMERIC,
      notes TEXT
    )
    LEFT JOIN public.items
      ON items.id = line.item_id
     AND items.company_id = p_company_id
     AND items.deleted_at IS NULL
    LEFT JOIN public.item_unit_options
      ON item_unit_options.id = line.item_unit_option_id
     AND item_unit_options.company_id = p_company_id
     AND item_unit_options.item_id = line.item_id
     AND item_unit_options.is_active IS TRUE
     AND item_unit_options.deleted_at IS NULL
    LEFT JOIN public.units_of_measure
      ON units_of_measure.id = item_unit_options.uom_id
    WHERE line.item_id IS NULL
      OR line.item_unit_option_id IS NULL
      OR items.id IS NULL
      OR item_unit_options.id IS NULL
      OR units_of_measure.id IS NULL
      OR line.load_list_qty IS NULL
      OR line.load_list_qty <= 0
      OR line.unit_price IS NULL
      OR line.unit_price < 0
  ) THEN
    RAISE EXCEPTION 'Load list contains an invalid line';
  END IF;

  PERFORM public.assert_active_transaction_items(p_company_id,
    public.transaction_payload_item_ids(p_items));

  INSERT INTO public.load_lists (
    company_id,
    business_unit_id,
    destination_business_unit_id,
    supplier_ll_number,
    supplier_id,
    container_number,
    seal_number,
    batch_number,
    liner_name,
    estimated_arrival_date,
    load_date,
    status,
    currency,
    notes,
    created_by,
    updated_by
  )
  VALUES (
    p_company_id,
    p_source_business_unit_id,
    p_destination_business_unit_id,
    NULLIF(BTRIM(p_supplier_ll_number), ''),
    p_supplier_id,
    NULLIF(BTRIM(p_container_number), ''),
    NULLIF(BTRIM(p_seal_number), ''),
    NULLIF(BTRIM(p_batch_number), ''),
    NULLIF(BTRIM(p_liner_name), ''),
    p_estimated_arrival_date,
    p_load_date,
    'draft',
    p_currency,
    NULLIF(BTRIM(p_notes), ''),
    p_user_id,
    p_user_id
  )
  RETURNING load_lists.id INTO v_load_list_id;

  INSERT INTO public.load_list_items (
    load_list_id,
    item_id,
    item_unit_option_id,
    uom_id,
    unit_name,
    qty_per_unit,
    load_list_qty,
    unit_price,
    notes
  )
  SELECT
    v_load_list_id,
    line.item_id,
    line.item_unit_option_id,
    item_unit_options.uom_id,
    COALESCE(
      NULLIF(BTRIM(item_unit_options.option_label), ''),
      units_of_measure.name
    ),
    item_unit_options.qty_per_unit,
    line.load_list_qty,
    line.unit_price,
    NULLIF(BTRIM(line.notes), '')
  FROM jsonb_to_recordset(p_items) AS line(
    item_id UUID,
    item_unit_option_id UUID,
    load_list_qty NUMERIC,
    unit_price NUMERIC,
    notes TEXT
  )
  JOIN public.item_unit_options
    ON item_unit_options.id = line.item_unit_option_id
   AND item_unit_options.company_id = p_company_id
   AND item_unit_options.item_id = line.item_id
   AND item_unit_options.is_active IS TRUE
   AND item_unit_options.deleted_at IS NULL
  JOIN public.units_of_measure
    ON units_of_measure.id = item_unit_options.uom_id;

  RETURN QUERY
  SELECT
    load_lists.id,
    load_lists.ll_number::TEXT,
    load_lists.status::TEXT,
    load_lists.currency::TEXT
  FROM public.load_lists
  WHERE load_lists.id = v_load_list_id;
END;
$$;

-- Latest effective definition: 20261103100000_remove_load_list_receipt_quantities.sql
CREATE OR REPLACE FUNCTION public.update_load_list(
  p_company_id UUID,
  p_source_business_unit_id UUID,
  p_user_id UUID,
  p_load_list_id UUID,
  p_supplier_id UUID,
  p_supplier_ll_number TEXT,
  p_container_number TEXT,
  p_seal_number TEXT,
  p_batch_number TEXT,
  p_liner_name TEXT,
  p_estimated_arrival_date DATE,
  p_load_date DATE,
  p_currency TEXT,
  p_notes TEXT,
  p_items JSONB
)
RETURNS TABLE (
  id UUID,
  ll_number TEXT,
  status TEXT,
  currency TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_auth_user_id UUID := auth.uid();
  v_user_company_id UUID;
  v_load_list_status TEXT;
BEGIN
  IF v_auth_user_id IS NULL OR v_auth_user_id <> p_user_id THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT users.company_id
  INTO v_user_company_id
  FROM public.users
  WHERE users.id = v_auth_user_id
    AND users.deleted_at IS NULL
    AND users.is_active IS TRUE;

  IF v_user_company_id IS DISTINCT FROM p_company_id
    OR NOT public.user_has_permission(
      v_auth_user_id,
      'load_lists',
      'edit',
      p_source_business_unit_id
    ) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT load_lists.status
  INTO v_load_list_status
  FROM public.load_lists
  WHERE load_lists.id = p_load_list_id
    AND load_lists.company_id = p_company_id
    AND load_lists.business_unit_id = p_source_business_unit_id
    AND load_lists.deleted_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Load list not found';
  END IF;

  IF v_load_list_status NOT IN ('draft', 'confirmed') THEN
    RAISE EXCEPTION 'Only draft or confirmed load lists can be edited';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.suppliers
    WHERE suppliers.id = p_supplier_id
      AND suppliers.company_id = p_company_id
      AND suppliers.deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Supplier not found';
  END IF;

  IF jsonb_typeof(p_items) IS DISTINCT FROM 'array'
    OR jsonb_array_length(p_items) < 1
    OR jsonb_array_length(p_items) > 500 THEN
    RAISE EXCEPTION 'Load list items must contain between 1 and 500 lines';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_to_recordset(p_items) AS line(
      item_id UUID,
      item_unit_option_id UUID,
      load_list_qty NUMERIC,
      unit_price NUMERIC,
      notes TEXT
    )
    LEFT JOIN public.items
      ON items.id = line.item_id
     AND items.company_id = p_company_id
     AND items.deleted_at IS NULL
    LEFT JOIN public.item_unit_options
      ON item_unit_options.id = line.item_unit_option_id
     AND item_unit_options.company_id = p_company_id
     AND item_unit_options.item_id = line.item_id
     AND item_unit_options.is_active IS TRUE
     AND item_unit_options.deleted_at IS NULL
    LEFT JOIN public.units_of_measure
      ON units_of_measure.id = item_unit_options.uom_id
    WHERE line.item_id IS NULL
      OR line.item_unit_option_id IS NULL
      OR items.id IS NULL
      OR item_unit_options.id IS NULL
      OR units_of_measure.id IS NULL
      OR line.load_list_qty IS NULL
      OR line.load_list_qty <= 0
      OR line.unit_price IS NULL
      OR line.unit_price < 0
  ) THEN
    RAISE EXCEPTION 'Load list contains an invalid line';
  END IF;

  PERFORM public.assert_active_transaction_items(p_company_id,
    public.transaction_payload_item_ids(p_items));

  UPDATE public.load_lists
  SET
    supplier_ll_number = NULLIF(BTRIM(p_supplier_ll_number), ''),
    supplier_id = p_supplier_id,
    container_number = NULLIF(BTRIM(p_container_number), ''),
    seal_number = NULLIF(BTRIM(p_seal_number), ''),
    batch_number = NULLIF(BTRIM(p_batch_number), ''),
    liner_name = NULLIF(BTRIM(p_liner_name), ''),
    estimated_arrival_date = p_estimated_arrival_date,
    load_date = p_load_date,
    currency = p_currency,
    notes = NULLIF(BTRIM(p_notes), ''),
    updated_by = p_user_id,
    updated_at = NOW()
  WHERE load_lists.id = p_load_list_id;

  IF v_load_list_status = 'draft' THEN
    DELETE FROM public.load_list_items
    WHERE load_list_items.load_list_id = p_load_list_id;

    INSERT INTO public.load_list_items (
      load_list_id,
      item_id,
      item_unit_option_id,
      uom_id,
      unit_name,
      qty_per_unit,
      load_list_qty,
      unit_price,
      notes
    )
    SELECT
      p_load_list_id,
      line.item_id,
      line.item_unit_option_id,
      item_unit_options.uom_id,
      COALESCE(
        NULLIF(BTRIM(item_unit_options.option_label), ''),
        units_of_measure.name
      ),
      item_unit_options.qty_per_unit,
      line.load_list_qty,
      line.unit_price,
      NULLIF(BTRIM(line.notes), '')
    FROM jsonb_to_recordset(p_items) AS line(
      item_id UUID,
      item_unit_option_id UUID,
      load_list_qty NUMERIC,
      unit_price NUMERIC,
      notes TEXT
    )
    JOIN public.item_unit_options
      ON item_unit_options.id = line.item_unit_option_id
     AND item_unit_options.company_id = p_company_id
     AND item_unit_options.item_id = line.item_id
     AND item_unit_options.is_active IS TRUE
     AND item_unit_options.deleted_at IS NULL
    JOIN public.units_of_measure
      ON units_of_measure.id = item_unit_options.uom_id;
  END IF;

  RETURN QUERY
  SELECT
    load_lists.id,
    load_lists.ll_number::TEXT,
    load_lists.status::TEXT,
    load_lists.currency::TEXT
  FROM public.load_lists
  WHERE load_lists.id = p_load_list_id;
END;
$$;

-- Latest effective definition: 20261127100000_item_category_expiration_duration.sql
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

    PERFORM public.assert_active_transaction_items(p_company_id,
    public.transaction_payload_item_ids(p_items));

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
      PERFORM public.assert_active_transaction_items(p_company_id,
    public.transaction_payload_item_ids(p_items));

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

-- Latest effective definition: 20260722100000_copy_transformation_templates_across_business_units.sql
CREATE OR REPLACE FUNCTION public.create_transformation_template(
  p_template_code TEXT,
  p_template_name TEXT,
  p_template_kind TEXT DEFAULT 'recipe',
  p_description TEXT DEFAULT NULL,
  p_image_url TEXT DEFAULT NULL,
  p_sheet_width NUMERIC DEFAULT NULL,
  p_sheet_height NUMERIC DEFAULT NULL,
  p_sheet_unit TEXT DEFAULT NULL,
  p_layout JSONB DEFAULT NULL,
  p_inputs JSONB DEFAULT '[]'::JSONB,
  p_outputs JSONB DEFAULT '[]'::JSONB,
  p_copied_from_template_id UUID DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_company_id UUID;
  v_current_business_unit_id UUID := public.get_current_business_unit_id();
  v_source_business_unit_id UUID;
  v_source_template_kind TEXT;
  v_template_id UUID;
  v_uuid_pattern CONSTANT TEXT := '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$';
  v_number_pattern CONSTANT TEXT := '^[0-9]+([.][0-9]+)?$';
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = 'P0001';
  END IF;

  SELECT u.company_id
  INTO v_company_id
  FROM public.users u
  WHERE u.id = v_user_id
    AND u.is_active IS TRUE
    AND u.deleted_at IS NULL;

  IF v_company_id IS NULL OR v_current_business_unit_id IS NULL THEN
    RAISE EXCEPTION 'Business unit context required' USING ERRCODE = 'P0001';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.business_units bu
    WHERE bu.id = v_current_business_unit_id
      AND bu.company_id = v_company_id
      AND bu.is_active IS TRUE
  ) THEN
    RAISE EXCEPTION 'Business unit context is invalid' USING ERRCODE = 'P0001';
  END IF;

  IF NOT public.user_has_permission(
    v_user_id,
    'stock_transformations',
    'create',
    v_current_business_unit_id
  ) THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = 'P0001';
  END IF;

  IF NULLIF(BTRIM(p_template_code), '') IS NULL OR LENGTH(BTRIM(p_template_code)) > 50 THEN
    RAISE EXCEPTION 'Template code is required and must not exceed 50 characters'
      USING ERRCODE = 'P0001';
  END IF;

  IF NULLIF(BTRIM(p_template_name), '') IS NULL OR LENGTH(BTRIM(p_template_name)) > 200 THEN
    RAISE EXCEPTION 'Template name is required and must not exceed 200 characters'
      USING ERRCODE = 'P0001';
  END IF;

  IF p_template_kind NOT IN ('recipe', 'sheet_layout') THEN
    RAISE EXCEPTION 'Invalid template kind' USING ERRCODE = 'P0001';
  END IF;

  IF p_description IS NOT NULL AND LENGTH(p_description) > 1000 THEN
    RAISE EXCEPTION 'Description must not exceed 1000 characters' USING ERRCODE = 'P0001';
  END IF;

  IF JSONB_TYPEOF(p_inputs) <> 'array' OR JSONB_TYPEOF(p_outputs) <> 'array' THEN
    RAISE EXCEPTION 'Template inputs and outputs must be arrays' USING ERRCODE = 'P0001';
  END IF;

  IF JSONB_ARRAY_LENGTH(p_inputs) < 1 OR JSONB_ARRAY_LENGTH(p_inputs) > 100
     OR JSONB_ARRAY_LENGTH(p_outputs) < 1 OR JSONB_ARRAY_LENGTH(p_outputs) > 100 THEN
    RAISE EXCEPTION 'Templates require between 1 and 100 inputs and outputs'
      USING ERRCODE = 'P0001';
  END IF;

  IF p_template_kind = 'sheet_layout' AND (
    p_sheet_width IS NULL OR p_sheet_width <= 0
    OR p_sheet_height IS NULL OR p_sheet_height <= 0
    OR p_sheet_unit NOT IN ('in', 'cm', 'mm')
    OR p_layout IS NULL OR JSONB_TYPEOF(p_layout) <> 'object'
  ) THEN
    RAISE EXCEPTION 'Sheet size, unit, and layout are required for designer templates'
      USING ERRCODE = 'P0001';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_inputs) input_row
    WHERE COALESCE(input_row->>'itemId', '') !~ v_uuid_pattern
       OR COALESCE(input_row->>'uomId', '') !~ v_uuid_pattern
       OR COALESCE(input_row->>'quantity', '') !~ v_number_pattern
       OR (input_row->>'quantity')::NUMERIC <= 0
       OR (
         input_row ? 'sequence'
         AND COALESCE(input_row->>'sequence', '') !~ '^[1-9][0-9]*$'
       )
  ) OR EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_outputs) output_row
    WHERE COALESCE(output_row->>'itemId', '') !~ v_uuid_pattern
       OR COALESCE(output_row->>'uomId', '') !~ v_uuid_pattern
       OR COALESCE(output_row->>'quantity', '') !~ v_number_pattern
       OR (output_row->>'quantity')::NUMERIC <= 0
       OR (
         output_row ? 'sequence'
         AND COALESCE(output_row->>'sequence', '') !~ '^[1-9][0-9]*$'
       )
       OR (
         output_row ? 'isScrap'
         AND JSONB_TYPEOF(output_row->'isScrap') <> 'boolean'
       )
  ) THEN
    RAISE EXCEPTION 'Template input or output data is invalid' USING ERRCODE = 'P0001';
  END IF;

  IF EXISTS (
    SELECT input_row->>'itemId'
    FROM jsonb_array_elements(p_inputs) input_row
    GROUP BY input_row->>'itemId'
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate items in inputs are not allowed' USING ERRCODE = 'P0001';
  END IF;

  IF EXISTS (
    SELECT output_row->>'itemId'
    FROM jsonb_array_elements(p_outputs) output_row
    GROUP BY output_row->>'itemId'
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate items in outputs are not allowed' USING ERRCODE = 'P0001';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_inputs) input_row
    INNER JOIN jsonb_array_elements(p_outputs) output_row
      ON output_row->>'itemId' = input_row->>'itemId'
  ) THEN
    RAISE EXCEPTION 'Input and output items must be different' USING ERRCODE = 'P0001';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM (
      SELECT input_row->>'itemId' AS item_id, input_row->>'uomId' AS uom_id
      FROM jsonb_array_elements(p_inputs) input_row
      UNION ALL
      SELECT output_row->>'itemId' AS item_id, output_row->>'uomId' AS uom_id
      FROM jsonb_array_elements(p_outputs) output_row
    ) referenced
    LEFT JOIN public.items i
      ON i.id = referenced.item_id::UUID
     AND i.company_id = v_company_id
     AND i.is_active IS TRUE
     AND i.deleted_at IS NULL
    LEFT JOIN public.units_of_measure uom
      ON uom.id = referenced.uom_id::UUID
     AND uom.company_id = v_company_id
     AND uom.is_active IS TRUE
     AND uom.deleted_at IS NULL
    WHERE i.id IS NULL OR uom.id IS NULL
  ) THEN
    RAISE EXCEPTION 'Template contains an unavailable item or unit of measure'
      USING ERRCODE = 'P0001';
  END IF;

  IF p_copied_from_template_id IS NOT NULL THEN
    SELECT source.business_unit_id, source.template_kind
    INTO v_source_business_unit_id, v_source_template_kind
    FROM public.transformation_templates source
    INNER JOIN public.business_units source_bu
      ON source_bu.id = source.business_unit_id
     AND source_bu.company_id = v_company_id
     AND source_bu.is_active IS TRUE
    WHERE source.id = p_copied_from_template_id
      AND source.company_id = v_company_id
      AND source.is_active IS TRUE
      AND source.deleted_at IS NULL;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Copy source not found' USING ERRCODE = 'P0002';
    END IF;

    IF v_source_template_kind <> p_template_kind THEN
      RAISE EXCEPTION 'Copy source template kind does not match'
        USING ERRCODE = 'P0001';
    END IF;
  END IF;

  PERFORM public.assert_active_transaction_items(v_company_id,
    public.transaction_payload_item_ids(COALESCE(p_inputs, '[]'::JSONB) || COALESCE(p_outputs, '[]'::JSONB)));

  INSERT INTO public.transformation_templates (
    company_id,
    business_unit_id,
    template_code,
    template_name,
    description,
    image_url,
    template_kind,
    sheet_width,
    sheet_height,
    sheet_unit,
    layout_json,
    is_active,
    usage_count,
    copied_from_template_id,
    copied_from_business_unit_id,
    copied_at,
    created_by,
    updated_by
  ) VALUES (
    v_company_id,
    v_current_business_unit_id,
    BTRIM(p_template_code),
    BTRIM(p_template_name),
    NULLIF(BTRIM(p_description), ''),
    NULLIF(BTRIM(p_image_url), ''),
    p_template_kind,
    p_sheet_width,
    p_sheet_height,
    p_sheet_unit,
    p_layout,
    TRUE,
    0,
    p_copied_from_template_id,
    v_source_business_unit_id,
    CASE WHEN p_copied_from_template_id IS NOT NULL THEN CURRENT_TIMESTAMP ELSE NULL END,
    v_user_id,
    v_user_id
  )
  RETURNING id INTO v_template_id;

  INSERT INTO public.transformation_template_inputs (
    template_id,
    item_id,
    quantity,
    uom_id,
    sequence,
    notes,
    created_by,
    updated_by
  )
  SELECT
    v_template_id,
    (input_row->>'itemId')::UUID,
    (input_row->>'quantity')::NUMERIC,
    (input_row->>'uomId')::UUID,
    COALESCE((input_row->>'sequence')::INTEGER, ordinality::INTEGER),
    NULLIF(input_row->>'notes', ''),
    v_user_id,
    v_user_id
  FROM jsonb_array_elements(p_inputs) WITH ORDINALITY AS source(input_row, ordinality);

  INSERT INTO public.transformation_template_outputs (
    template_id,
    item_id,
    quantity,
    uom_id,
    sequence,
    is_scrap,
    notes,
    created_by,
    updated_by
  )
  SELECT
    v_template_id,
    (output_row->>'itemId')::UUID,
    (output_row->>'quantity')::NUMERIC,
    (output_row->>'uomId')::UUID,
    COALESCE((output_row->>'sequence')::INTEGER, ordinality::INTEGER),
    COALESCE((output_row->>'isScrap')::BOOLEAN, FALSE),
    NULLIF(output_row->>'notes', ''),
    v_user_id,
    v_user_id
  FROM jsonb_array_elements(p_outputs) WITH ORDINALITY AS source(output_row, ordinality);

  RETURN v_template_id;
EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'Template code already exists' USING ERRCODE = '23505';
END;
$$;

-- Latest effective definition: 20261125100000_add_transformation_additional_output_images.sql
CREATE OR REPLACE FUNCTION public.create_transformation_template_with_additional_outputs(
  p_template_code TEXT,
  p_template_name TEXT,
  p_template_kind TEXT DEFAULT 'recipe',
  p_description TEXT DEFAULT NULL,
  p_image_url TEXT DEFAULT NULL,
  p_sheet_width NUMERIC DEFAULT NULL,
  p_sheet_height NUMERIC DEFAULT NULL,
  p_sheet_unit TEXT DEFAULT NULL,
  p_layout JSONB DEFAULT NULL,
  p_inputs JSONB DEFAULT '[]'::JSONB,
  p_outputs JSONB DEFAULT '[]'::JSONB,
  p_copied_from_template_id UUID DEFAULT NULL,
  p_additional_outputs JSONB DEFAULT '[]'::JSONB
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_company_id UUID;
  v_business_unit_id UUID := public.get_current_business_unit_id();
  v_template_id UUID;
  v_uuid_pattern CONSTANT TEXT :=
    '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$';
  v_number_pattern CONSTANT TEXT := '^[0-9]+([.][0-9]+)?$';
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = 'P0001';
  END IF;

  SELECT user_row.company_id
  INTO v_company_id
  FROM public.users user_row
  WHERE user_row.id = v_user_id
    AND user_row.is_active IS TRUE
    AND user_row.deleted_at IS NULL;

  IF v_company_id IS NULL THEN
    RAISE EXCEPTION 'User company not found' USING ERRCODE = 'P0001';
  END IF;

  IF jsonb_typeof(COALESCE(p_additional_outputs, '[]'::JSONB)) <> 'array'
     OR jsonb_array_length(COALESCE(p_additional_outputs, '[]'::JSONB)) > 50 THEN
    RAISE EXCEPTION 'Invalid additional outputs' USING ERRCODE = 'P0001';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(COALESCE(p_additional_outputs, '[]'::JSONB)) additional
    WHERE COALESCE(additional ->> 'itemId', '') !~ v_uuid_pattern
      OR COALESCE(additional ->> 'quantity', '') !~ v_number_pattern
      OR (additional ->> 'quantity')::NUMERIC <= 0
      OR (
        additional ? 'sequence'
        AND COALESCE(additional ->> 'sequence', '') !~ '^[1-9][0-9]*$'
      )
      OR LENGTH(COALESCE(additional ->> 'notes', '')) > 500
  ) THEN
    RAISE EXCEPTION 'Template additional output data is invalid' USING ERRCODE = 'P0001';
  END IF;

  IF EXISTS (
    SELECT additional ->> 'itemId'
    FROM jsonb_array_elements(COALESCE(p_additional_outputs, '[]'::JSONB)) additional
    GROUP BY additional ->> 'itemId'
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate additional output items are not allowed' USING ERRCODE = 'P0001';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(COALESCE(p_additional_outputs, '[]'::JSONB)) additional
    INNER JOIN jsonb_array_elements(COALESCE(p_outputs, '[]'::JSONB)) primary_output
      ON primary_output ->> 'itemId' = additional ->> 'itemId'
  ) THEN
    RAISE EXCEPTION 'Additional outputs must be different from primary outputs'
      USING ERRCODE = 'P0001';
  END IF;

  PERFORM public.assert_active_transaction_items(v_company_id,
    public.transaction_payload_item_ids(p_additional_outputs));

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(COALESCE(p_additional_outputs, '[]'::JSONB)) additional
    LEFT JOIN public.items item
      ON item.id = (additional ->> 'itemId')::UUID
     AND item.company_id = v_company_id
     AND item.is_active IS TRUE
     AND item.is_stock_item IS TRUE
     AND item.item_type IN ('raw_material', 'finished_good')
     AND item.deleted_at IS NULL
    LEFT JOIN public.units_of_measure uom
      ON uom.id = item.uom_id
     AND uom.company_id = v_company_id
     AND uom.is_active IS TRUE
     AND uom.deleted_at IS NULL
    WHERE item.id IS NULL OR uom.id IS NULL
  ) THEN
    RAISE EXCEPTION 'Template additional output item is unavailable'
      USING ERRCODE = 'P0001';
  END IF;

  v_template_id := public.create_transformation_template(
    p_template_code,
    p_template_name,
    p_template_kind,
    p_description,
    p_image_url,
    p_sheet_width,
    p_sheet_height,
    p_sheet_unit,
    p_layout,
    p_inputs,
    p_outputs,
    p_copied_from_template_id
  );

  -- The base operation has already checked caller permission, company, business
  -- unit, and the exact copy source. A later failure rolls back its header/lines.
  PERFORM 1
  FROM public.transformation_templates template
  WHERE template.id = v_template_id
  FOR UPDATE;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(COALESCE(p_additional_outputs, '[]'::JSONB)) additional
    LEFT JOIN storage.objects original
      ON original.bucket_id = 'transformation-output-images'
     AND original.name = (additional ->> 'imagePath') || '/original'
    LEFT JOIN storage.objects thumbnail
      ON thumbnail.bucket_id = 'transformation-output-images'
     AND thumbnail.name = (additional ->> 'imagePath') || '/thumbnail.webp'
    LEFT JOIN public.transformation_template_additional_outputs source_output
      ON source_output.template_id = p_copied_from_template_id
     AND source_output.item_id = (additional ->> 'itemId')::UUID
     AND source_output.image_path = additional ->> 'imagePath'
    WHERE additional ? 'imagePath'
      AND (
        jsonb_typeof(additional -> 'imagePath') IS DISTINCT FROM 'string'
        OR (additional ->> 'imagePath') !~
          '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}){3}$'
        OR original.id IS NULL
        OR thumbnail.id IS NULL
        OR (
          split_part(additional ->> 'imagePath', '/', 1) || '/' ||
          split_part(additional ->> 'imagePath', '/', 2) || '/' ||
          split_part(additional ->> 'imagePath', '/', 3)
            IS DISTINCT FROM v_company_id::TEXT || '/' || v_business_unit_id::TEXT || '/' || v_user_id::TEXT
          AND source_output.id IS NULL
        )
      )
  ) THEN
    RAISE EXCEPTION 'Invalid additional output image' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.transformation_template_additional_outputs (
    template_id,
    item_id,
    quantity,
    sequence,
    notes,
    image_path,
    created_by,
    updated_by
  )
  SELECT
    v_template_id,
    (additional ->> 'itemId')::UUID,
    (additional ->> 'quantity')::NUMERIC,
    COALESCE((additional ->> 'sequence')::INTEGER, ordinality::INTEGER),
    NULLIF(BTRIM(COALESCE(additional ->> 'notes', '')), ''),
    additional ->> 'imagePath',
    v_user_id,
    v_user_id
  FROM jsonb_array_elements(COALESCE(p_additional_outputs, '[]'::JSONB))
    WITH ORDINALITY AS source(additional, ordinality);

  RETURN v_template_id;
END;
$$;

-- Latest effective definition: 20260222123000_optimize_transformation_template.sql
CREATE OR REPLACE FUNCTION public.update_transformation_template(
  p_template_id UUID,
  p_company_id UUID,
  p_user_id UUID,
  p_template_name_provided BOOLEAN DEFAULT FALSE,
  p_template_name TEXT DEFAULT NULL,
  p_description_provided BOOLEAN DEFAULT FALSE,
  p_description TEXT DEFAULT NULL,
  p_image_url_provided BOOLEAN DEFAULT FALSE,
  p_image_url TEXT DEFAULT NULL,
  p_is_active_provided BOOLEAN DEFAULT FALSE,
  p_is_active BOOLEAN DEFAULT NULL,
  p_inputs JSONB DEFAULT NULL,
  p_outputs JSONB DEFAULT NULL
)
RETURNS public.transformation_templates
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_template public.transformation_templates%ROWTYPE;
  v_has_structural_changes BOOLEAN := (p_inputs IS NOT NULL OR p_outputs IS NOT NULL);
BEGIN
  SELECT id, company_id, template_code, template_name, description, is_active, usage_count, created_at, created_by, updated_at, updated_by, deleted_at, business_unit_id, image_url, template_kind, sheet_width, sheet_height, sheet_unit, layout_json, copied_from_template_id, copied_from_business_unit_id, copied_at
  INTO v_template
  FROM public.transformation_templates
  WHERE id = p_template_id
    AND company_id = p_company_id
    AND deleted_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Template not found'
      USING ERRCODE = 'P0002';
  END IF;

  IF v_template.usage_count > 0 AND (
    v_has_structural_changes
    OR p_template_name_provided
    OR p_description_provided
    OR p_image_url_provided
  ) THEN
    RAISE EXCEPTION 'Template is locked because it is used by % order(s). Only status changes are allowed.',
      v_template.usage_count
      USING ERRCODE = 'P0001';
  END IF;

  PERFORM public.assert_active_transaction_items(p_company_id,
    public.transaction_payload_item_ids(COALESCE(p_inputs, '[]'::JSONB) || COALESCE(p_outputs, '[]'::JSONB)));

  UPDATE public.transformation_templates
  SET
    template_name = CASE WHEN p_template_name_provided THEN p_template_name ELSE template_name END,
    description = CASE WHEN p_description_provided THEN p_description ELSE description END,
    image_url = CASE WHEN p_image_url_provided THEN p_image_url ELSE image_url END,
    is_active = CASE WHEN p_is_active_provided THEN COALESCE(p_is_active, is_active) ELSE is_active END,
    updated_by = p_user_id,
    updated_at = CURRENT_TIMESTAMP
  WHERE id = p_template_id;

  IF v_template.usage_count = 0 THEN
    IF p_inputs IS NOT NULL THEN
      DELETE FROM public.transformation_template_inputs
      WHERE template_id = p_template_id;

      IF jsonb_typeof(p_inputs) = 'array' AND jsonb_array_length(p_inputs) > 0 THEN
        INSERT INTO public.transformation_template_inputs (
          template_id,
          item_id,
          quantity,
          uom_id,
          sequence,
          notes,
          created_by,
          updated_by
        )
        SELECT
          p_template_id,
          (i->>'itemId')::UUID,
          (i->>'quantity')::NUMERIC,
          (i->>'uomId')::UUID,
          COALESCE((i->>'sequence')::INTEGER, ordinality::INTEGER),
          NULLIF(i->>'notes', ''),
          p_user_id,
          p_user_id
        FROM jsonb_array_elements(p_inputs) WITH ORDINALITY AS t(i, ordinality);
      END IF;
    END IF;

    IF p_outputs IS NOT NULL THEN
      DELETE FROM public.transformation_template_outputs
      WHERE template_id = p_template_id;

      IF jsonb_typeof(p_outputs) = 'array' AND jsonb_array_length(p_outputs) > 0 THEN
        INSERT INTO public.transformation_template_outputs (
          template_id,
          item_id,
          quantity,
          uom_id,
          sequence,
          is_scrap,
          notes,
          created_by,
          updated_by
        )
        SELECT
          p_template_id,
          (o->>'itemId')::UUID,
          (o->>'quantity')::NUMERIC,
          (o->>'uomId')::UUID,
          COALESCE((o->>'sequence')::INTEGER, ordinality::INTEGER),
          COALESCE((o->>'isScrap')::BOOLEAN, FALSE),
          NULLIF(o->>'notes', ''),
          p_user_id,
          p_user_id
        FROM jsonb_array_elements(p_outputs) WITH ORDINALITY AS t(o, ordinality);
      END IF;
    END IF;
  END IF;

  SELECT id, company_id, template_code, template_name, description, is_active, usage_count, created_at, created_by, updated_at, updated_by, deleted_at, business_unit_id, image_url, template_kind, sheet_width, sheet_height, sheet_unit, layout_json, copied_from_template_id, copied_from_business_unit_id, copied_at
  INTO v_template
  FROM public.transformation_templates
  WHERE id = p_template_id;

  RETURN v_template;
END;
$$;

-- Latest effective definition: 20260811120000_generalize_inventory_reservation_sources.sql
CREATE OR REPLACE FUNCTION public.create_transformation_order_transaction(
  p_template_id UUID,
  p_warehouse_id UUID,
  p_planned_quantity NUMERIC,
  p_order_date DATE DEFAULT CURRENT_DATE,
  p_planned_date DATE DEFAULT NULL,
  p_notes TEXT DEFAULT NULL,
  p_reference_type TEXT DEFAULT NULL,
  p_reference_id UUID DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order_id UUID;
  v_user_id UUID := auth.uid();
  v_company_id UUID;
  v_business_unit_id UUID := public.get_current_business_unit_id();
BEGIN
  -- Keep the inventory core's existing authorization and source-scope checks
  -- ahead of material inspection and locks in this SECURITY DEFINER entry point.
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = 'P0001';
  END IF;

  SELECT u.company_id
  INTO v_company_id
  FROM public.users u
  WHERE u.id = v_user_id
    AND u.is_active IS TRUE
    AND u.deleted_at IS NULL;

  IF v_company_id IS NULL OR v_business_unit_id IS NULL THEN
    RAISE EXCEPTION 'Business unit context required' USING ERRCODE = 'P0001';
  END IF;

  IF NOT public.user_has_permission(
    v_user_id,
    'stock_transformations',
    'create',
    v_business_unit_id
  ) THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = 'P0001';
  END IF;

  IF COALESCE(p_planned_quantity, 0) <= 0 THEN
    RAISE EXCEPTION 'Planned quantity must be greater than zero' USING ERRCODE = 'P0001';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.business_units bu
    WHERE bu.id = v_business_unit_id
      AND bu.company_id = v_company_id
      AND bu.is_active IS TRUE
  ) THEN
    RAISE EXCEPTION 'Business unit context is invalid' USING ERRCODE = 'P0001';
  END IF;

  PERFORM 1
  FROM public.transformation_templates t
  WHERE t.id = p_template_id
    AND t.company_id = v_company_id
    AND t.business_unit_id = v_business_unit_id
    AND t.is_active IS TRUE
    AND t.deleted_at IS NULL
  FOR SHARE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Template not found' USING ERRCODE = 'P0001';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.warehouses w
    WHERE w.id = p_warehouse_id
      AND w.company_id = v_company_id
      AND w.business_unit_id = v_business_unit_id
      AND w.is_active IS TRUE
      AND w.deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Warehouse not found' USING ERRCODE = 'P0001';
  END IF;

  PERFORM public.assert_active_transaction_items(
    v_company_id,
    ARRAY(
      SELECT input.item_id FROM public.transformation_template_inputs input WHERE input.template_id = p_template_id
      UNION SELECT output.item_id FROM public.transformation_template_outputs output WHERE output.template_id = p_template_id
      UNION SELECT additional.item_id FROM public.transformation_template_additional_outputs additional WHERE additional.template_id = p_template_id
    )
  );

  -- Lock every warehouse projection in a stable order before the core function
  -- inserts input lines. Their insert trigger creates the source reservations.
  PERFORM stock.id
  FROM public.item_warehouse stock
  JOIN public.transformation_template_inputs template_input
    ON template_input.item_id = stock.item_id
   AND template_input.template_id = p_template_id
  WHERE stock.warehouse_id = p_warehouse_id
    AND stock.deleted_at IS NULL
    AND stock.is_active IS TRUE
  ORDER BY stock.item_id, stock.id
  FOR UPDATE OF stock;

  v_order_id := public.create_transformation_order_inventory_core(
    p_template_id,
    p_warehouse_id,
    p_planned_quantity,
    p_order_date,
    p_planned_date,
    p_notes,
    p_reference_type,
    p_reference_id
  );

  RETURN v_order_id;
END;
$$;

-- Latest effective definition: 20260905120000_move_frame_inventory_to_production_material_requests.sql
CREATE OR REPLACE FUNCTION public.create_production_material_request_transaction(
  p_frame_job_order_id UUID,
  p_warehouse_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor_id UUID := auth.uid();
  v_company_id UUID;
  v_business_unit_id UUID := public.get_current_business_unit_id();
  v_job_order RECORD;
  v_request_id UUID;
  v_created_count INTEGER;
BEGIN
  SELECT user_row.company_id
  INTO v_company_id
  FROM public.users user_row
  WHERE user_row.id = v_actor_id
    AND user_row.is_active IS TRUE
    AND user_row.deleted_at IS NULL;

  IF v_actor_id IS NULL OR v_company_id IS NULL OR v_business_unit_id IS NULL THEN
    RAISE EXCEPTION 'PRODUCTION_MATERIAL_REQUEST_CONTEXT_INVALID';
  END IF;

  IF NOT public.user_has_permission(v_actor_id, 'stock_requests', 'create', v_business_unit_id) THEN
    RAISE EXCEPTION 'PRODUCTION_MATERIAL_REQUEST_PERMISSION_DENIED';
  END IF;

  IF p_warehouse_id IS NULL THEN
    RAISE EXCEPTION 'PRODUCTION_MATERIAL_REQUEST_WAREHOUSE_REQUIRED';
  END IF;

  SELECT job_order.id, job_order.company_id, job_order.business_unit_id, job_order.status
  INTO v_job_order
  FROM public.frame_job_orders job_order
  WHERE job_order.id = p_frame_job_order_id
    AND job_order.company_id = v_company_id
    AND job_order.business_unit_id = v_business_unit_id
    AND job_order.deleted_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PRODUCTION_MATERIAL_REQUEST_JOB_NOT_FOUND';
  END IF;

  IF v_job_order.status IN ('completed', 'cancelled') THEN
    RAISE EXCEPTION 'PRODUCTION_MATERIAL_REQUEST_JOB_CLOSED';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.production_material_requests request_row
    WHERE request_row.frame_job_order_id = p_frame_job_order_id
      AND request_row.status <> 'cancelled'
  ) THEN
    RAISE EXCEPTION 'PRODUCTION_MATERIAL_REQUEST_ACTIVE_EXISTS';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.warehouses warehouse
    WHERE warehouse.id = p_warehouse_id
      AND warehouse.company_id = v_company_id
      AND warehouse.business_unit_id = v_business_unit_id
      AND warehouse.is_active IS TRUE
      AND warehouse.deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'PRODUCTION_MATERIAL_REQUEST_WAREHOUSE_INVALID';
  END IF;

  PERFORM public.assert_active_transaction_items(v_company_id, ARRAY(
    SELECT job_item.item_id FROM public.frame_job_order_items job_item
    WHERE job_item.job_order_id = p_frame_job_order_id
      AND job_item.required_quantity > job_item.issued_quantity AND job_item.deleted_at IS NULL
  ));

  IF EXISTS (
    SELECT 1
    FROM public.frame_job_order_items job_item
    JOIN public.items item ON item.id = job_item.item_id
    WHERE job_item.job_order_id = p_frame_job_order_id
      AND job_item.required_quantity > job_item.issued_quantity
      AND job_item.deleted_at IS NULL
      AND (item.company_id IS DISTINCT FROM v_company_id
        OR item.is_active IS NOT TRUE OR item.deleted_at IS NOT NULL)
  ) THEN
    RAISE EXCEPTION 'PRODUCTION_MATERIAL_REQUEST_MATERIAL_UNAVAILABLE';
  END IF;

  INSERT INTO public.production_material_requests (
    company_id,
    business_unit_id,
    frame_job_order_id,
    warehouse_id,
    status,
    created_by,
    updated_by
  )
  VALUES (
    v_company_id,
    v_business_unit_id,
    p_frame_job_order_id,
    p_warehouse_id,
    'draft',
    v_actor_id,
    v_actor_id
  )
  RETURNING id INTO v_request_id;

  INSERT INTO public.production_material_request_items (
    company_id,
    production_material_request_id,
    frame_job_order_item_id,
    item_id,
    requested_quantity,
    issued_quantity,
    uom_id,
    base_quantity,
    base_uom_id,
    created_by,
    updated_by
  )
  SELECT
    v_company_id,
    v_request_id,
    job_item.id,
    job_item.item_id,
    ROUND(job_item.required_quantity - job_item.issued_quantity, 2),
    0,
    job_item.uom_id,
    -- Frame component quantities are already expressed in the inventory unit
    -- consumed by production. The CUT unit is a billing/display unit and does
    -- not require an item-unit conversion to reserve the underlying material.
    ROUND(job_item.required_quantity - job_item.issued_quantity, 2),
    item.uom_id,
    v_actor_id,
    v_actor_id
  FROM public.frame_job_order_items job_item
  JOIN public.items item
    ON item.id = job_item.item_id
   AND item.company_id = v_company_id
   AND item.is_stock_item IS TRUE
   AND item.is_active IS TRUE
   AND item.deleted_at IS NULL
  WHERE job_item.job_order_id = p_frame_job_order_id
    AND job_item.required_quantity > job_item.issued_quantity
    AND job_item.deleted_at IS NULL;

  GET DIAGNOSTICS v_created_count = ROW_COUNT;
  IF v_created_count = 0 THEN
    RAISE EXCEPTION 'PRODUCTION_MATERIAL_REQUEST_NO_OUTSTANDING_MATERIALS';
  END IF;

  IF v_created_count > 500 THEN
    RAISE EXCEPTION 'PRODUCTION_MATERIAL_REQUEST_TOO_LARGE';
  END IF;

  RETURN v_request_id;
END;
$$;

-- Latest effective definition: 20260905120000_move_frame_inventory_to_production_material_requests.sql
CREATE OR REPLACE FUNCTION public.create_frame_job_order_from_sales_order_transaction(
  p_sales_order_id UUID
)
RETURNS TABLE(job_order_id UUID, job_order_code TEXT, billing_mode TEXT)
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_sales_order RECORD;
  v_mode RECORD;
  v_job_order_id UUID;
  v_job_order_code TEXT;
  v_component RECORD;
  v_created INTEGER := 0;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id, company_id, business_unit_id, customer_id, status, notes
  INTO v_sales_order
  FROM public.sales_orders
  WHERE id = p_sales_order_id
    AND deleted_at IS NULL
  FOR UPDATE;

  IF v_sales_order.id IS NULL THEN
    RAISE EXCEPTION 'Sales order not found';
  END IF;

  IF v_sales_order.business_unit_id IS DISTINCT FROM public.get_current_business_unit_id()
     OR NOT public.user_has_permission(
       v_user_id,
       'sales_orders',
       'edit',
       v_sales_order.business_unit_id
     ) THEN
    RAISE EXCEPTION 'FRAME_JOB_ORDER_PERMISSION_DENIED';
  END IF;

  IF v_sales_order.status NOT IN ('confirmed', 'in_progress', 'invoiced') THEN
    RAISE EXCEPTION 'Only confirmed, in-progress, or invoiced sales orders can create frame job orders';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.sales_order_item_configurations configuration
    JOIN public.sales_order_items order_item ON order_item.id = configuration.order_item_id
    WHERE order_item.order_id = p_sales_order_id
      AND order_item.deleted_at IS NULL
      AND configuration.deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Sales order has no frame-configured items';
  END IF;

  PERFORM public.assert_active_transaction_items(v_sales_order.company_id, ARRAY(
    SELECT component.item_id FROM public.sales_order_item_components component
    JOIN public.sales_order_items order_item ON order_item.id = component.order_item_id
    WHERE order_item.order_id = p_sales_order_id
      AND order_item.deleted_at IS NULL AND component.deleted_at IS NULL
  ));

  FOR v_mode IN
    SELECT DISTINCT configuration.billing_mode
    FROM public.sales_order_item_configurations configuration
    JOIN public.sales_order_items order_item ON order_item.id = configuration.order_item_id
    WHERE order_item.order_id = p_sales_order_id
      AND order_item.deleted_at IS NULL
      AND configuration.deleted_at IS NULL
      AND NOT EXISTS (
        SELECT 1
        FROM public.frame_job_orders existing
        WHERE existing.sales_order_id = p_sales_order_id
          AND existing.billing_mode = configuration.billing_mode
          AND existing.status <> 'cancelled'
          AND existing.deleted_at IS NULL
      )
    ORDER BY configuration.billing_mode
  LOOP
    INSERT INTO public.frame_job_orders (
      company_id,
      business_unit_id,
      quotation_id,
      sales_order_id,
      customer_id,
      status,
      billing_mode,
      order_date,
      notes,
      created_by,
      updated_by
    )
    VALUES (
      v_sales_order.company_id,
      v_sales_order.business_unit_id,
      NULL,
      p_sales_order_id,
      v_sales_order.customer_id,
      'pending',
      v_mode.billing_mode,
      CURRENT_DATE,
      v_sales_order.notes,
      v_user_id,
      v_user_id
    )
    RETURNING id, frame_job_orders.job_order_code
    INTO v_job_order_id, v_job_order_code;

    FOR v_component IN
      SELECT
        component.id,
        component.order_item_id,
        component.quotation_component_id,
        component.item_id,
        component.description,
        component.total_quantity,
        component.uom_id,
        component.unit_rate,
        component.total_amount,
        item.is_stock_item
      FROM public.sales_order_item_components component
      JOIN public.sales_order_items order_item ON order_item.id = component.order_item_id
      JOIN public.sales_order_item_configurations configuration
        ON configuration.id = component.configuration_id
      JOIN public.items item ON item.id = component.item_id
      WHERE order_item.order_id = p_sales_order_id
        AND order_item.deleted_at IS NULL
        AND component.deleted_at IS NULL
        AND configuration.deleted_at IS NULL
        AND item.deleted_at IS NULL
        AND configuration.billing_mode = v_mode.billing_mode
      ORDER BY order_item.sort_order ASC NULLS LAST,
        configuration.size_index ASC,
        component.sort_order ASC
    LOOP
      INSERT INTO public.frame_job_order_items (
        company_id,
        job_order_id,
        sales_order_item_id,
        sales_order_component_id,
        quotation_component_id,
        item_id,
        item_description,
        required_quantity,
        issued_quantity,
        uom_id,
        unit_rate,
        total_amount,
        created_by,
        updated_by
      )
      VALUES (
        v_sales_order.company_id,
        v_job_order_id,
        v_component.order_item_id,
        v_component.id,
        v_component.quotation_component_id,
        v_component.item_id,
        v_component.description,
        ROUND(v_component.total_quantity, 2),
        CASE WHEN v_component.is_stock_item THEN 0 ELSE ROUND(v_component.total_quantity, 2) END,
        v_component.uom_id,
        v_component.unit_rate,
        v_component.total_amount,
        v_user_id,
        v_user_id
      );
    END LOOP;

    v_created := v_created + 1;
    job_order_id := v_job_order_id;
    job_order_code := v_job_order_code;
    billing_mode := v_mode.billing_mode;
    RETURN NEXT;
  END LOOP;

  IF v_created = 0 THEN
    RAISE EXCEPTION 'This sales order already has a frame job order for every billing mode';
  END IF;
END;
$$;

-- Latest effective definition: 20260423150000_sync_frame_job_order_status_with_production.sql
CREATE OR REPLACE FUNCTION public.create_manufacturing_order_from_frame_job_order_transaction(
  p_frame_job_order_id UUID
)
RETURNS TABLE (
  manufacturing_order_id UUID,
  manufacturing_order_code TEXT
)
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_job_order RECORD;
  v_existing RECORD;
  v_mo_id UUID;
  v_mo_code TEXT;
  v_mo_item_id UUID;
  v_frame_line RECORD;
  v_cutting_id UUID;
  v_joining_id UUID;
  v_assembly_id UUID;
  v_qc_id UUID;
  v_ready_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id, company_id, business_unit_id, customer_id, notes, order_date, quotation_id, sales_order_id, status
  INTO v_job_order
  FROM public.frame_job_orders
  WHERE id = p_frame_job_order_id
    AND deleted_at IS NULL
  FOR UPDATE;

  IF v_job_order.id IS NULL THEN
    RAISE EXCEPTION 'Frame job order not found';
  END IF;

  IF v_job_order.status <> 'pending' THEN
    RAISE EXCEPTION 'Only pending frame job orders can be pushed to production';
  END IF;

  SELECT id
  INTO v_existing
  FROM public.manufacturing_orders
  WHERE frame_job_order_id = p_frame_job_order_id
    AND status <> 'cancelled'
    AND deleted_at IS NULL
  LIMIT 1;

  IF v_existing.id IS NOT NULL THEN
    RAISE EXCEPTION 'This job order is already in production';
  END IF;

  PERFORM public.assert_active_transaction_items(v_job_order.company_id, ARRAY(
    SELECT job_item.item_id FROM public.frame_job_order_items job_item
    WHERE job_item.job_order_id = p_frame_job_order_id AND job_item.deleted_at IS NULL
  ));

  PERFORM public.ensure_default_manufacturing_workstations(
    v_job_order.company_id,
    v_job_order.business_unit_id
  );

  SELECT id INTO v_cutting_id FROM public.manufacturing_workstations WHERE company_id = v_job_order.company_id AND workstation_code = 'CUTTING' AND deleted_at IS NULL LIMIT 1;
  SELECT id INTO v_joining_id FROM public.manufacturing_workstations WHERE company_id = v_job_order.company_id AND workstation_code = 'JOINING' AND deleted_at IS NULL LIMIT 1;
  SELECT id INTO v_assembly_id FROM public.manufacturing_workstations WHERE company_id = v_job_order.company_id AND workstation_code = 'ASSEMBLY' AND deleted_at IS NULL LIMIT 1;
  SELECT id INTO v_qc_id FROM public.manufacturing_workstations WHERE company_id = v_job_order.company_id AND workstation_code = 'QC' AND deleted_at IS NULL LIMIT 1;
  SELECT id INTO v_ready_id FROM public.manufacturing_workstations WHERE company_id = v_job_order.company_id AND workstation_code = 'READY' AND deleted_at IS NULL LIMIT 1;

  INSERT INTO public.manufacturing_orders (
    company_id,
    business_unit_id,
    source_type,
    source_id,
    sales_order_id,
    frame_job_order_id,
    quotation_id,
    customer_id,
    production_type,
    status,
    priority,
    due_date,
    current_workstation_id,
    notes,
    custom_fields,
    created_by,
    updated_by
  )
  VALUES (
    v_job_order.company_id,
    v_job_order.business_unit_id,
    'frame_job_order',
    p_frame_job_order_id,
    v_job_order.sales_order_id,
    p_frame_job_order_id,
    v_job_order.quotation_id,
    v_job_order.customer_id,
    'frame_service',
    'ready',
    'normal',
    v_job_order.order_date,
    v_cutting_id,
    v_job_order.notes,
    jsonb_build_object(
      'source', 'frame_job_order',
      'frameJobOrderId', p_frame_job_order_id,
      'salesOrderId', v_job_order.sales_order_id
    ),
    v_user_id,
    v_user_id
  )
  RETURNING id, manufacturing_orders.manufacturing_order_code INTO v_mo_id, v_mo_code;

  FOR v_frame_line IN
    SELECT
      COALESCE(fjoi.sales_order_item_id, fjoi.quotation_item_id) AS source_line_id,
      MAX(fjoi.item_description) AS item_description
    FROM public.frame_job_order_items fjoi
    WHERE fjoi.job_order_id = p_frame_job_order_id
      AND fjoi.deleted_at IS NULL
    GROUP BY COALESCE(fjoi.sales_order_item_id, fjoi.quotation_item_id)
    ORDER BY MIN(fjoi.created_at)
  LOOP
    INSERT INTO public.manufacturing_order_items (
      company_id,
      manufacturing_order_id,
      sales_order_item_id,
      item_id,
      item_description,
      quantity,
      uom_id,
      sort_order,
      created_by,
      updated_by
    )
    SELECT
      v_job_order.company_id,
      v_mo_id,
      (ARRAY_AGG(fjoi.sales_order_item_id ORDER BY fjoi.created_at))[1],
      (ARRAY_AGG(COALESCE(soi.item_id, qi.item_id, fjoi.item_id) ORDER BY fjoi.created_at))[1],
      COALESCE(MAX(soi.item_description), MAX(qi.item_description), v_frame_line.item_description, 'Frame job order'),
      COALESCE(MAX(soi.quantity), MAX(qi.quantity), 1),
      (ARRAY_AGG(COALESCE(soi.uom_id, qi.uom_id, fjoi.uom_id) ORDER BY fjoi.created_at))[1],
      COALESCE(MAX(soi.sort_order), MAX(qi.sort_order), 0),
      v_user_id,
      v_user_id
    FROM public.frame_job_order_items fjoi
    LEFT JOIN public.sales_order_items soi ON soi.id = fjoi.sales_order_item_id
    LEFT JOIN public.sales_quotation_items qi ON qi.id = fjoi.quotation_item_id
    WHERE fjoi.job_order_id = p_frame_job_order_id
      AND fjoi.deleted_at IS NULL
      AND COALESCE(fjoi.sales_order_item_id, fjoi.quotation_item_id) = v_frame_line.source_line_id
    RETURNING id INTO v_mo_item_id;

    INSERT INTO public.manufacturing_order_materials (
      company_id,
      manufacturing_order_id,
      manufacturing_order_item_id,
      sales_order_item_id,
      sales_order_component_id,
      item_id,
      item_description,
      required_quantity,
      issued_quantity,
      uom_id,
      unit_rate,
      total_amount,
      material_status,
      sort_order,
      created_by,
      updated_by
    )
    SELECT
      v_job_order.company_id,
      v_mo_id,
      v_mo_item_id,
      fjoi.sales_order_item_id,
      fjoi.sales_order_component_id,
      fjoi.item_id,
      fjoi.item_description,
      fjoi.required_quantity,
      fjoi.issued_quantity,
      fjoi.uom_id,
      fjoi.unit_rate,
      fjoi.total_amount,
      CASE WHEN fjoi.issued_quantity >= fjoi.required_quantity THEN 'issued' ELSE 'reserved' END,
      ROW_NUMBER() OVER (ORDER BY fjoi.created_at)::INTEGER,
      v_user_id,
      v_user_id
    FROM public.frame_job_order_items fjoi
    WHERE fjoi.job_order_id = p_frame_job_order_id
      AND fjoi.deleted_at IS NULL
      AND COALESCE(fjoi.sales_order_item_id, fjoi.quotation_item_id) = v_frame_line.source_line_id
    ORDER BY fjoi.created_at;
  END LOOP;

  INSERT INTO public.manufacturing_operations (
    company_id,
    manufacturing_order_id,
    workstation_id,
    operation_code,
    operation_name,
    operation_type,
    status,
    sequence_no,
    created_by,
    updated_by
  )
  VALUES
    (v_job_order.company_id, v_mo_id, v_cutting_id, 'CUT', 'Cut molding', 'production', 'pending', 10, v_user_id, v_user_id),
    (v_job_order.company_id, v_mo_id, v_joining_id, 'JOIN', 'Join frame', 'production', 'pending', 20, v_user_id, v_user_id),
    (v_job_order.company_id, v_mo_id, v_assembly_id, 'ASSEMBLE', 'Fit materials', 'production', 'pending', 30, v_user_id, v_user_id),
    (v_job_order.company_id, v_mo_id, v_qc_id, 'QC', 'Quality check', 'quality_check', 'pending', 40, v_user_id, v_user_id),
    (v_job_order.company_id, v_mo_id, v_ready_id, 'READY', 'Ready for release', 'ready', 'pending', 50, v_user_id, v_user_id);

  INSERT INTO public.manufacturing_order_events (
    company_id,
    manufacturing_order_id,
    event_type,
    event_note,
    to_status,
    created_by
  )
  VALUES (
    v_job_order.company_id,
    v_mo_id,
    'pushed_to_production',
    'Frame job order pushed to production',
    'ready',
    v_user_id
  );

  UPDATE public.frame_job_orders
  SET
    status = 'queued',
    updated_by = v_user_id
  WHERE id = p_frame_job_order_id;

  manufacturing_order_id := v_mo_id;
  manufacturing_order_code := v_mo_code;
  RETURN NEXT;
END;
$$;

-- Latest effective definition: 20260513103000_count_delivery_note_receiving_scans_as_one.sql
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
  p_location_id UUID DEFAULT NULL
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
  v_existing_scan_count NUMERIC;
  v_next_scan_count NUMERIC;
  v_accepted_qty NUMERIC := 1;
  v_scan_id UUID;
  v_exception_id UUID;
  v_notes TEXT;
  v_adjustment_reason TEXT;
  v_is_over_received BOOLEAN := FALSE;
BEGIN
  IF NULLIF(BTRIM(p_box_id), '') IS NULL THEN
    RAISE EXCEPTION 'Box ID is required';
  END IF;

  IF p_qr_qty IS NULL OR p_qr_qty <= 0 THEN
    RAISE EXCEPTION 'Scanned quantity must be greater than zero';
  END IF;

  SELECT status, receiving_started_at
  INTO v_dn
  FROM public.delivery_notes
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

  SELECT COUNT(*)
  INTO v_match_count
  FROM public.delivery_note_items dni
  WHERE dni.company_id = p_company_id
    AND dni.dn_id = p_dn_id
    AND dni.item_id = p_item_id
    AND COALESCE(dni.is_voided, FALSE) = FALSE
    AND (
      p_item_unit_option_id IS NULL
      OR dni.item_unit_option_id = p_item_unit_option_id
      OR dni.item_unit_option_id IS NULL
    );

  IF v_match_count > 1 AND p_item_unit_option_id IS NULL THEN
    RAISE EXCEPTION 'Multiple delivery note lines match this item. Scan a unit-specific barcode.';
  END IF;

  IF v_match_count > 0 THEN
    SELECT id, dispatched_qty, item_unit_option_id, uom_id
    INTO v_dn_item
    FROM public.delivery_note_items dni
    WHERE dni.company_id = p_company_id
      AND dni.dn_id = p_dn_id
      AND dni.item_id = p_item_id
      AND COALESCE(dni.is_voided, FALSE) = FALSE
      AND (
        p_item_unit_option_id IS NULL
        OR dni.item_unit_option_id = p_item_unit_option_id
        OR dni.item_unit_option_id IS NULL
      )
    ORDER BY dni.created_at, dni.id
    LIMIT 1
    FOR UPDATE;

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

-- Latest effective definition: 20261127100000_item_category_expiration_duration.sql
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

-- Latest effective definition: 20260811120000_generalize_inventory_reservation_sources.sql
CREATE OR REPLACE FUNCTION public.convert_sales_order_to_invoice_transaction(
  p_sales_order_id UUID,
  p_warehouse_id UUID,
  p_location_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor_id UUID := auth.uid();
  v_company_id UUID;
  v_business_unit_id UUID := public.get_current_business_unit_id();
  v_order RECORD;
  v_customer RECORD;
  v_line RECORD;
  v_reservation RECORD;
  v_warehouse_stock RECORD;
  v_batch_source RECORD;
  v_invoice_id UUID;
  v_invoice_code TEXT;
  v_invoice_date DATE := CURRENT_DATE;
  v_location_id UUID;
  v_stock_transaction_id UUID;
  v_base_quantity NUMERIC;
  v_remaining NUMERIC;
  v_available NUMERIC;
  v_take NUMERIC;
  v_next_stock NUMERIC;
  v_stock_items JSONB := '[]'::JSONB;
BEGIN
  SELECT user_row.company_id
  INTO v_company_id
  FROM public.users user_row
  WHERE user_row.id = v_actor_id
    AND user_row.is_active IS TRUE
    AND user_row.deleted_at IS NULL;

  IF v_actor_id IS NULL OR v_company_id IS NULL OR v_business_unit_id IS NULL THEN
    RAISE EXCEPTION 'SALES_ORDER_CONTEXT_INVALID';
  END IF;

  IF NOT public.user_has_permission(v_actor_id, 'sales_orders', 'edit', v_business_unit_id) THEN
    RAISE EXCEPTION 'SALES_ORDER_PERMISSION_DENIED';
  END IF;

  SELECT
    sales_order.id,
    sales_order.company_id,
    sales_order.business_unit_id,
    sales_order.order_code,
    sales_order.customer_id,
    sales_order.status,
    sales_order.fulfilling_warehouse_id,
    sales_order.subtotal,
    sales_order.discount_amount,
    sales_order.tax_amount,
    sales_order.total_amount,
    sales_order.payment_terms,
    sales_order.notes
  INTO v_order
  FROM public.sales_orders sales_order
  WHERE sales_order.id = p_sales_order_id
    AND sales_order.company_id = v_company_id
    AND sales_order.business_unit_id = v_business_unit_id
    AND sales_order.deleted_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'SALES_ORDER_NOT_FOUND';
  END IF;

  IF v_order.status NOT IN ('confirmed', 'in_progress') THEN
    RAISE EXCEPTION 'SALES_ORDER_STATUS_CHANGED';
  END IF;

  IF v_order.fulfilling_warehouse_id IS DISTINCT FROM p_warehouse_id THEN
    RAISE EXCEPTION 'SALES_ORDER_WAREHOUSE_MISMATCH';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.warehouses warehouse
    WHERE warehouse.id = p_warehouse_id
      AND warehouse.company_id = v_company_id
      AND warehouse.business_unit_id = v_business_unit_id
      AND warehouse.is_active IS TRUE
      AND warehouse.deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'SALES_ORDER_WAREHOUSE_INVALID';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.sales_invoices invoice
    WHERE invoice.sales_order_id = p_sales_order_id
      AND invoice.company_id = v_company_id
      AND invoice.status <> 'cancelled'
      AND invoice.deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'SALES_ORDER_ALREADY_INVOICED';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.sales_order_items sales_order_item
    WHERE sales_order_item.order_id = p_sales_order_id
      AND sales_order_item.company_id = v_company_id
      AND sales_order_item.deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'SALES_ORDER_ITEMS_REQUIRED';
  END IF;

  SELECT
    customer.billing_address_line1,
    customer.billing_address_line2,
    customer.billing_city,
    customer.billing_state,
    customer.billing_country,
    customer.billing_postal_code
  INTO v_customer
  FROM public.customers customer
  WHERE customer.id = v_order.customer_id
    AND customer.company_id = v_company_id
    AND customer.deleted_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'SALES_ORDER_CUSTOMER_NOT_FOUND';
  END IF;

  IF p_location_id IS NOT NULL THEN
    SELECT location.id
    INTO v_location_id
    FROM public.warehouse_locations location
    WHERE location.id = p_location_id
      AND location.company_id = v_company_id
      AND location.warehouse_id = p_warehouse_id
      AND location.is_active IS TRUE
      AND location.is_storable IS TRUE
      AND location.deleted_at IS NULL
    FOR SHARE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'SALES_ORDER_LOCATION_INVALID';
    END IF;
  ELSE
    INSERT INTO public.warehouse_locations (
      company_id,
      warehouse_id,
      code,
      name,
      location_type,
      is_pickable,
      is_storable,
      is_active,
      created_by,
      updated_by
    ) VALUES (
      v_company_id,
      p_warehouse_id,
      'MAIN',
      'Main',
      'rack',
      TRUE,
      TRUE,
      TRUE,
      v_actor_id,
      v_actor_id
    )
    ON CONFLICT (company_id, warehouse_id, code) DO UPDATE
    SET is_active = TRUE,
        is_pickable = TRUE,
        is_storable = TRUE,
        deleted_at = NULL,
        updated_by = EXCLUDED.updated_by,
        updated_at = NOW()
    RETURNING id INTO v_location_id;
  END IF;

  PERFORM public.assert_active_transaction_items(v_company_id, ARRAY(
    SELECT line.item_id FROM public.sales_order_items line
    WHERE line.order_id = p_sales_order_id AND line.deleted_at IS NULL
  ));

  INSERT INTO public.sales_invoices (
    company_id,
    business_unit_id,
    customer_id,
    warehouse_id,
    custom_fields,
    sales_order_id,
    invoice_date,
    due_date,
    status,
    subtotal,
    discount_amount,
    tax_amount,
    total_amount,
    amount_paid,
    amount_due,
    billing_address_line1,
    billing_address_line2,
    billing_city,
    billing_state,
    billing_country,
    billing_postal_code,
    payment_terms,
    notes,
    commission_total,
    commission_split_count,
    created_by,
    updated_by
  ) VALUES (
    v_company_id,
    v_business_unit_id,
    v_order.customer_id,
    p_warehouse_id,
    CASE
      WHEN p_location_id IS NOT NULL THEN jsonb_build_object('locationId', v_location_id)
      ELSE NULL
    END,
    p_sales_order_id,
    v_invoice_date,
    v_invoice_date + 30,
    'sent',
    v_order.subtotal,
    v_order.discount_amount,
    v_order.tax_amount,
    v_order.total_amount,
    0,
    v_order.total_amount,
    COALESCE(v_customer.billing_address_line1, ''),
    COALESCE(v_customer.billing_address_line2, ''),
    COALESCE(v_customer.billing_city, ''),
    COALESCE(v_customer.billing_state, ''),
    COALESCE(v_customer.billing_country, ''),
    COALESCE(v_customer.billing_postal_code, ''),
    COALESCE(v_order.payment_terms, 'Payment due within 30 days'),
    COALESCE(v_order.notes, ''),
    0,
    0,
    v_actor_id,
    v_actor_id
  )
  RETURNING id, invoice_code INTO v_invoice_id, v_invoice_code;

  INSERT INTO public.sales_invoice_items (
    company_id,
    invoice_id,
    item_id,
    skip_inventory,
    item_description,
    quantity,
    uom_id,
    pricing_tier,
    pricing_tier_name,
    rate,
    discount_percent,
    discount_amount,
    tax_percent,
    tax_amount,
    line_total,
    sort_order,
    created_by,
    updated_by
  )
  SELECT
    sales_order_item.company_id,
    v_invoice_id,
    sales_order_item.item_id,
    sales_order_item.skip_inventory,
    sales_order_item.item_description,
    sales_order_item.quantity,
    sales_order_item.uom_id,
    sales_order_item.pricing_tier,
    sales_order_item.pricing_tier_name,
    sales_order_item.rate,
    COALESCE(sales_order_item.discount_percent, 0),
    COALESCE(sales_order_item.discount_amount, 0),
    COALESCE(sales_order_item.tax_percent, 0),
    COALESCE(sales_order_item.tax_amount, 0),
    sales_order_item.line_total,
    COALESCE(sales_order_item.sort_order, 0),
    v_actor_id,
    v_actor_id
  FROM public.sales_order_items sales_order_item
  WHERE sales_order_item.order_id = p_sales_order_id
    AND sales_order_item.company_id = v_company_id
    AND sales_order_item.deleted_at IS NULL
  ORDER BY sales_order_item.sort_order, sales_order_item.id;

  IF EXISTS (
    SELECT 1
    FROM public.sales_order_items sales_order_item
    JOIN public.items item
      ON item.id = sales_order_item.item_id
     AND item.company_id = v_company_id
     AND item.is_stock_item IS TRUE
     AND item.deleted_at IS NULL
    WHERE sales_order_item.order_id = p_sales_order_id
      AND sales_order_item.company_id = v_company_id
      AND sales_order_item.skip_inventory IS FALSE
      AND sales_order_item.deleted_at IS NULL
  ) THEN
    INSERT INTO public.stock_transactions (
      company_id,
      business_unit_id,
      transaction_type,
      transaction_date,
      warehouse_id,
      from_location_id,
      reference_type,
      reference_id,
      reference_code,
      notes,
      status,
      created_by,
      updated_by
    ) VALUES (
      v_company_id,
      v_business_unit_id,
      'out',
      v_invoice_date,
      p_warehouse_id,
      v_location_id,
      'sales_invoice',
      v_invoice_id,
      v_invoice_code,
      'Stock deduction for invoice ' || v_invoice_code || ' (from SO '
        || v_order.order_code || ')',
      'posted',
      v_actor_id,
      v_actor_id
    )
    RETURNING id INTO v_stock_transaction_id;
  END IF;

  FOR v_line IN
    SELECT
      sales_order_item.id,
      sales_order_item.item_id,
      sales_order_item.uom_id,
      sales_order_item.quantity,
      item.uom_id AS base_uom_id,
      COALESCE(item.purchase_price, 0) AS unit_cost
    FROM public.sales_order_items sales_order_item
    JOIN public.items item
      ON item.id = sales_order_item.item_id
     AND item.company_id = v_company_id
     AND item.is_stock_item IS TRUE
     AND item.deleted_at IS NULL
    WHERE sales_order_item.order_id = p_sales_order_id
      AND sales_order_item.company_id = v_company_id
      AND sales_order_item.skip_inventory IS FALSE
      AND sales_order_item.deleted_at IS NULL
    ORDER BY sales_order_item.item_id, sales_order_item.id
    FOR UPDATE OF sales_order_item
  LOOP
    v_base_quantity := public.inventory_base_quantity(
      v_company_id,
      v_line.item_id,
      v_line.uom_id,
      v_line.quantity
    );

    SELECT reservation.id, reservation.active_quantity_base
    INTO v_reservation
    FROM public.inventory_reservations reservation
    WHERE reservation.reservation_type = 'sales_order'
      AND reservation.sales_order_id = p_sales_order_id
      AND reservation.sales_order_item_id = v_line.id
      AND reservation.item_id = v_line.item_id
      AND reservation.warehouse_id = p_warehouse_id
      AND reservation.deleted_at IS NULL
    FOR UPDATE;

    IF NOT FOUND OR v_reservation.active_quantity_base <> v_base_quantity THEN
      RAISE EXCEPTION 'SALES_ORDER_RESERVATION_CONFLICT';
    END IF;

    SELECT stock.id, stock.current_stock, stock.reserved_stock
    INTO v_warehouse_stock
    FROM public.item_warehouse stock
    WHERE stock.company_id = v_company_id
      AND stock.item_id = v_line.item_id
      AND stock.warehouse_id = p_warehouse_id
      AND stock.is_active IS TRUE
      AND stock.deleted_at IS NULL
    FOR UPDATE;

    IF NOT FOUND
       OR COALESCE(v_warehouse_stock.current_stock, 0) < v_base_quantity
       OR COALESCE(v_warehouse_stock.reserved_stock, 0) < v_base_quantity THEN
      RAISE EXCEPTION 'SALES_ORDER_WAREHOUSE_PROJECTION_CONFLICT';
    END IF;

    v_remaining := v_base_quantity;
    v_next_stock := COALESCE(v_warehouse_stock.current_stock, 0);

    FOR v_batch_source IN
      SELECT
        batch_location.id AS item_batch_location_id,
        batch_location.item_batch_id,
        batch_location.qty_on_hand,
        batch_location.qty_reserved,
        item_batch.batch_code
      FROM public.item_batch_locations batch_location
      JOIN public.item_batches item_batch
        ON item_batch.id = batch_location.item_batch_id
       AND item_batch.company_id = v_company_id
       AND item_batch.deleted_at IS NULL
      WHERE batch_location.company_id = v_company_id
        AND batch_location.item_id = v_line.item_id
        AND batch_location.warehouse_id = p_warehouse_id
        AND batch_location.location_id = v_location_id
        AND batch_location.deleted_at IS NULL
      ORDER BY item_batch.received_at, batch_location.created_at, batch_location.id
      FOR UPDATE OF batch_location, item_batch
    LOOP
      EXIT WHEN v_remaining <= 0;
      v_available := GREATEST(
        0,
        COALESCE(v_batch_source.qty_on_hand, 0)
          - COALESCE(v_batch_source.qty_reserved, 0)
      );
      CONTINUE WHEN v_available <= 0;
      v_take := LEAST(v_available, v_remaining);

      UPDATE public.item_batch_locations
      SET qty_on_hand = qty_on_hand - v_take,
          updated_by = v_actor_id,
          updated_at = NOW()
      WHERE id = v_batch_source.item_batch_location_id
        AND qty_on_hand - COALESCE(qty_reserved, 0) >= v_take;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'SALES_ORDER_LOCATION_STOCK_CONFLICT';
      END IF;

      UPDATE public.item_batches
      SET qty_on_hand = qty_on_hand - v_take,
          updated_by = v_actor_id,
          updated_at = NOW()
      WHERE id = v_batch_source.item_batch_id
        AND qty_on_hand >= v_take;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'SALES_ORDER_BATCH_STOCK_CONFLICT';
      END IF;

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
      ) VALUES (
        v_company_id,
        v_stock_transaction_id,
        v_line.item_id,
        v_take,
        v_line.base_uom_id,
        v_line.unit_cost,
        v_line.unit_cost * v_take,
        v_batch_source.batch_code,
        v_next_stock,
        v_next_stock - v_take,
        v_line.unit_cost,
        v_next_stock * v_line.unit_cost,
        (v_next_stock - v_take) * v_line.unit_cost,
        v_invoice_date,
        CURRENT_TIME,
        v_actor_id,
        v_actor_id
      );

      v_next_stock := v_next_stock - v_take;
      v_remaining := v_remaining - v_take;
    END LOOP;

    IF v_remaining > 0 THEN
      RAISE EXCEPTION 'SALES_ORDER_LOCATION_STOCK_INSUFFICIENT';
    END IF;

    UPDATE public.item_warehouse stock
    SET current_stock = v_next_stock,
        default_location_id = COALESCE(stock.default_location_id, v_location_id),
        updated_by = v_actor_id,
        updated_at = NOW()
    WHERE stock.id = v_warehouse_stock.id;

    v_stock_items := v_stock_items || jsonb_build_array(
      jsonb_build_object('itemId', v_line.item_id, 'quantity', v_base_quantity)
    );
  END LOOP;

  UPDATE public.sales_orders
  SET status = 'invoiced',
      updated_by = v_actor_id,
      updated_at = NOW()
  WHERE id = p_sales_order_id;

  RETURN jsonb_build_object(
    'invoiceId', v_invoice_id,
    'invoiceCode', v_invoice_code,
    'companyId', v_company_id,
    'customerId', v_order.customer_id,
    'invoiceDate', v_invoice_date,
    'totalAmount', v_order.total_amount,
    'warehouseId', p_warehouse_id,
    'orderCode', v_order.order_code,
    'stockItems', v_stock_items
  );
END;
$$;

-- Latest effective definition: 20260730100000_allocate_stock_requests_across_bu_warehouses.sql
CREATE OR REPLACE FUNCTION public.insert_stock_request_draft_items(
  p_stock_request_id UUID,
  p_company_id UUID,
  p_items JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_item JSONB;
  v_item_id UUID;
  v_item_unit_option_id UUID;
  v_selected_item_batch_id UUID;
  v_requested_qty NUMERIC(20, 2);
  v_uom_id UUID;
  v_option_uom_id UUID;
  v_qty_per_unit NUMERIC(20, 2);
  v_fulfilling_business_unit_id UUID;
  v_selected_batch_item_id UUID;
  v_selected_batch_business_unit_id UUID;
  v_selected_batch_available_qty NUMERIC(20, 2);
  v_selected_batch_available_base_qty NUMERIC(20, 2);
  v_selected_batch_quantities JSONB := '{}'::JSONB;
  v_selected_batch_requested_base_qty NUMERIC(20, 2);
BEGIN
  IF p_items IS NULL
     OR jsonb_typeof(p_items) <> 'array'
     OR jsonb_array_length(p_items) = 0
     OR jsonb_array_length(p_items) > 200 THEN
    RAISE EXCEPTION 'STOCK_REQUEST_ITEMS_INVALID';
  END IF;

  SELECT request_row.fulfilling_business_unit_id
  INTO v_fulfilling_business_unit_id
  FROM public.stock_requests request_row
  WHERE request_row.id = p_stock_request_id
    AND request_row.company_id = p_company_id
    AND request_row.deleted_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'STOCK_REQUEST_NOT_FOUND';
  END IF;

  PERFORM public.assert_active_transaction_items(p_company_id,
    public.transaction_payload_item_ids(p_items));

  FOR v_item IN
    SELECT value
    FROM jsonb_array_elements(p_items)
  LOOP
    BEGIN
      v_item_id := NULLIF(v_item ->> 'item_id', '')::UUID;
      v_item_unit_option_id := NULLIF(v_item ->> 'item_unit_option_id', '')::UUID;
      v_selected_item_batch_id := NULLIF(v_item ->> 'selected_item_batch_id', '')::UUID;
      v_requested_qty := NULLIF(v_item ->> 'requested_qty', '')::NUMERIC(20, 2);
      v_uom_id := NULLIF(v_item ->> 'uom_id', '')::UUID;
    EXCEPTION
      WHEN invalid_text_representation OR numeric_value_out_of_range THEN
        RAISE EXCEPTION 'STOCK_REQUEST_LINE_INVALID';
    END;

    IF v_item_id IS NULL
       OR v_item_unit_option_id IS NULL
       OR v_requested_qty IS NULL
       OR v_requested_qty <= 0 THEN
      RAISE EXCEPTION 'STOCK_REQUEST_LINE_INVALID';
    END IF;

    IF NOT EXISTS (
      SELECT 1
      FROM public.items item_row
      WHERE item_row.id = v_item_id
        AND item_row.company_id = p_company_id
        AND item_row.is_active IS TRUE
        AND item_row.deleted_at IS NULL
    ) THEN
      RAISE EXCEPTION 'STOCK_REQUEST_ITEM_UNAVAILABLE';
    END IF;

    SELECT option_row.uom_id, option_row.qty_per_unit
    INTO v_option_uom_id, v_qty_per_unit
    FROM public.item_unit_options option_row
    WHERE option_row.id = v_item_unit_option_id
      AND option_row.company_id = p_company_id
      AND option_row.item_id = v_item_id
      AND option_row.is_active IS TRUE
      AND option_row.deleted_at IS NULL;

    IF NOT FOUND OR v_qty_per_unit IS NULL OR v_qty_per_unit <= 0 THEN
      RAISE EXCEPTION 'STOCK_REQUEST_UNIT_OPTION_UNAVAILABLE';
    END IF;

    IF v_uom_id IS NOT NULL AND v_uom_id IS DISTINCT FROM v_option_uom_id THEN
      RAISE EXCEPTION 'STOCK_REQUEST_UNIT_OPTION_MISMATCH';
    END IF;

    IF v_selected_item_batch_id IS NOT NULL THEN
      WITH raw_sources AS (
        SELECT
          batch_location.id AS batch_location_id,
          batch_location.created_at,
          batch.received_at,
          batch.item_id,
          warehouse.business_unit_id,
          GREATEST(
            COALESCE(batch_location.qty_on_hand, 0)
              - COALESCE(batch_location.qty_reserved, 0),
            0
          )::NUMERIC AS location_available_base,
          GREATEST(
            COALESCE(batch.qty_on_hand, 0) - COALESCE(batch.qty_reserved, 0),
            0
          )::NUMERIC AS batch_available_base
        FROM public.item_batches batch
        JOIN public.warehouses warehouse
          ON warehouse.id = batch.warehouse_id
         AND warehouse.company_id = p_company_id
         AND warehouse.is_active IS TRUE
         AND warehouse.deleted_at IS NULL
        LEFT JOIN public.item_batch_locations batch_location
          ON batch_location.item_batch_id = batch.id
         AND batch_location.company_id = p_company_id
         AND batch_location.deleted_at IS NULL
        WHERE batch.id = v_selected_item_batch_id
          AND batch.company_id = p_company_id
          AND batch.deleted_at IS NULL
      ),
      capped_sources AS (
        SELECT
          raw_sources.item_id,
          raw_sources.business_unit_id,
          GREATEST(
            LEAST(
              raw_sources.location_available_base,
              raw_sources.batch_available_base - COALESCE(
                SUM(raw_sources.location_available_base) OVER (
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
          )::NUMERIC AS source_available_base
        FROM raw_sources
      )
      SELECT
        (ARRAY_AGG(capped_sources.item_id))[1],
        (ARRAY_AGG(capped_sources.business_unit_id))[1],
        COALESCE(
          SUM(FLOOR(capped_sources.source_available_base / v_qty_per_unit)),
          0
        )::NUMERIC,
        COALESCE(SUM(capped_sources.source_available_base), 0)::NUMERIC
      INTO
        v_selected_batch_item_id,
        v_selected_batch_business_unit_id,
        v_selected_batch_available_qty,
        v_selected_batch_available_base_qty
      FROM capped_sources;

      IF v_selected_batch_item_id IS NULL THEN
        RAISE EXCEPTION 'STOCK_REQUEST_SELECTED_BATCH_UNAVAILABLE';
      END IF;

      IF v_selected_batch_item_id IS DISTINCT FROM v_item_id THEN
        RAISE EXCEPTION 'STOCK_REQUEST_SELECTED_BATCH_ITEM_MISMATCH';
      END IF;

      IF v_selected_batch_business_unit_id IS DISTINCT FROM v_fulfilling_business_unit_id THEN
        RAISE EXCEPTION 'STOCK_REQUEST_SELECTED_BATCH_BUSINESS_UNIT_MISMATCH';
      END IF;

      v_selected_batch_requested_base_qty :=
        COALESCE(
          (v_selected_batch_quantities ->> v_selected_item_batch_id::TEXT)::NUMERIC(20, 2),
          0
        ) + (v_requested_qty * v_qty_per_unit);

      IF v_requested_qty > v_selected_batch_available_qty
         OR v_selected_batch_requested_base_qty > v_selected_batch_available_base_qty THEN
        RAISE EXCEPTION 'STOCK_REQUEST_SELECTED_BATCH_INSUFFICIENT';
      END IF;

      v_selected_batch_quantities := jsonb_set(
        v_selected_batch_quantities,
        ARRAY[v_selected_item_batch_id::TEXT],
        to_jsonb(v_selected_batch_requested_base_qty),
        TRUE
      );
    END IF;

    INSERT INTO public.stock_request_items (
      stock_request_id,
      item_id,
      requested_qty,
      picked_qty,
      item_unit_option_id,
      selected_item_batch_id,
      uom_id,
      notes
    )
    VALUES (
      p_stock_request_id,
      v_item_id,
      v_requested_qty,
      0,
      v_item_unit_option_id,
      v_selected_item_batch_id,
      v_option_uom_id,
      NULLIF(btrim(v_item ->> 'notes'), '')
    );
  END LOOP;
END;
$$;

-- Latest effective definition: 20261117110000_select_stock_move_source_batch.sql
CREATE OR REPLACE FUNCTION public.move_stock_transactionally(
  p_business_unit_id UUID,
  p_item_id UUID,
  p_source_warehouse_id UUID,
  p_destination_warehouse_id UUID,
  p_from_location_id UUID,
  p_to_location_id UUID,
  p_quantity NUMERIC,
  p_batch_selection_mode TEXT,
  p_batch_location_ids UUID[],
  p_transaction_date DATE DEFAULT CURRENT_DATE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_company_id UUID;
  v_uom_id UUID;
  v_unit_cost NUMERIC;
  v_source_stock RECORD;
  v_destination_stock_id UUID;
  v_destination_balance NUMERIC;
  v_destination_batch_id UUID;
  v_destination_batch_location_id UUID;
  v_source RECORD;
  v_included_batch_count BIGINT;
  v_included_available NUMERIC;
  v_remaining NUMERIC := p_quantity;
  v_take NUMERIC;
  v_balance NUMERIC;
  v_next_balance NUMERIC;
  v_transaction_id UUID := gen_random_uuid();
  v_destination_transaction_id UUID;
  v_transaction_code TEXT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'STOCK_MOVE_UNAUTHORIZED';
  END IF;

  SELECT actor.company_id INTO v_company_id
  FROM public.users actor
  WHERE actor.id = v_user_id AND actor.is_active IS TRUE AND actor.deleted_at IS NULL;

  IF v_company_id IS NULL OR p_business_unit_id IS NULL
     OR p_business_unit_id IS DISTINCT FROM public.get_current_business_unit_id() THEN
    RAISE EXCEPTION 'STOCK_MOVE_CONTEXT_INVALID';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.user_business_unit_access access_row
    JOIN public.business_units business_unit ON business_unit.id = access_row.business_unit_id
    WHERE access_row.user_id = v_user_id
      AND access_row.business_unit_id = p_business_unit_id
      AND business_unit.company_id = v_company_id
      AND business_unit.is_active IS TRUE
  ) OR NOT public.user_has_permission(v_user_id, 'stock_transactions', 'create', p_business_unit_id)
    OR NOT public.user_has_permission(v_user_id, 'transfer_between_locations', 'create', p_business_unit_id) THEN
    RAISE EXCEPTION 'STOCK_MOVE_FORBIDDEN';
  END IF;

  IF p_item_id IS NULL OR p_source_warehouse_id IS NULL OR p_destination_warehouse_id IS NULL
     OR p_from_location_id IS NULL OR p_to_location_id IS NULL
     OR p_from_location_id = p_to_location_id OR p_transaction_date IS NULL
     OR p_quantity IS NULL OR p_quantity::TEXT IN ('NaN', 'Infinity', '-Infinity')
     OR p_quantity <= 0 OR p_quantity > 1000000000 OR p_quantity <> ROUND(p_quantity, 2)
     OR p_batch_selection_mode IS NULL OR p_batch_selection_mode NOT IN ('include', 'exclude')
     OR p_batch_location_ids IS NULL OR array_ndims(p_batch_location_ids) > 1
     OR cardinality(p_batch_location_ids) > 100
     OR (p_batch_selection_mode = 'include' AND cardinality(p_batch_location_ids) = 0) THEN
    RAISE EXCEPTION 'STOCK_MOVE_DETAILS_INVALID';
  END IF;

  -- COUNT(DISTINCT ...) skips NULL, so a mismatch also rejects NULL entries.
  IF cardinality(p_batch_location_ids) <> (
    SELECT COUNT(DISTINCT selected.id) FROM unnest(p_batch_location_ids) AS selected(id)
  ) THEN
    RAISE EXCEPTION 'STOCK_MOVE_DETAILS_INVALID';
  END IF;

  PERFORM warehouse.id FROM public.warehouses warehouse
  WHERE warehouse.id = p_source_warehouse_id AND warehouse.company_id = v_company_id
    AND warehouse.business_unit_id = p_business_unit_id
    AND warehouse.is_active IS TRUE AND warehouse.deleted_at IS NULL
  FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'STOCK_MOVE_WAREHOUSE_INVALID'; END IF;

  PERFORM warehouse.id FROM public.warehouses warehouse
  WHERE warehouse.id = p_destination_warehouse_id AND warehouse.company_id = v_company_id
    AND warehouse.business_unit_id = p_business_unit_id
    AND warehouse.is_active IS TRUE AND warehouse.deleted_at IS NULL
  FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'STOCK_MOVE_WAREHOUSE_INVALID'; END IF;

  PERFORM location.id FROM public.warehouse_locations location
  WHERE location.id = p_from_location_id AND location.company_id = v_company_id
    AND location.warehouse_id = p_source_warehouse_id
    AND location.is_active IS TRUE AND location.is_storable IS TRUE AND location.deleted_at IS NULL
  FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'STOCK_MOVE_LOCATION_INVALID'; END IF;

  PERFORM location.id FROM public.warehouse_locations location
  WHERE location.id = p_to_location_id AND location.company_id = v_company_id
    AND location.warehouse_id = p_destination_warehouse_id
    AND location.is_active IS TRUE AND location.is_storable IS TRUE AND location.deleted_at IS NULL
  FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'STOCK_MOVE_LOCATION_INVALID'; END IF;

  PERFORM public.assert_active_transaction_items(v_company_id, ARRAY[p_item_id]);

  SELECT item.uom_id, COALESCE(item.purchase_price, 0) INTO v_uom_id, v_unit_cost
  FROM public.items item
  WHERE item.id = p_item_id AND item.company_id = v_company_id
    AND item.is_stock_item IS TRUE AND item.is_active IS TRUE AND item.deleted_at IS NULL
  FOR SHARE;
  IF NOT FOUND OR v_uom_id IS NULL THEN RAISE EXCEPTION 'STOCK_MOVE_ITEM_UNAVAILABLE'; END IF;

  -- Lock the stock rows in warehouse order so opposite-direction moves serialize.
  PERFORM stock.id FROM public.item_warehouse stock
  WHERE stock.company_id = v_company_id AND stock.item_id = p_item_id
    AND stock.warehouse_id IN (p_source_warehouse_id, p_destination_warehouse_id)
  ORDER BY stock.warehouse_id
  FOR UPDATE;

  SELECT stock.id, stock.current_stock, stock.available_stock INTO v_source_stock
  FROM public.item_warehouse stock
  WHERE stock.company_id = v_company_id AND stock.item_id = p_item_id
    AND stock.warehouse_id = p_source_warehouse_id
    AND stock.is_active IS TRUE AND stock.deleted_at IS NULL
  FOR UPDATE;
  -- Lock every explicitly selected placement before any writes, including those a
  -- small quantity would not consume. Exclusions need no separate stock lookup.
  IF p_batch_selection_mode = 'include' THEN
    SELECT COUNT(*), SUM(locked.qty_available)
    INTO v_included_batch_count, v_included_available
    FROM (
      SELECT LEAST(stock.qty_available, batch.qty_available) AS qty_available
      FROM public.item_batch_locations stock
      JOIN public.item_batches batch ON batch.id = stock.item_batch_id
        AND batch.company_id = stock.company_id AND batch.item_id = stock.item_id
        AND batch.warehouse_id = stock.warehouse_id AND batch.deleted_at IS NULL
      WHERE stock.id = ANY(p_batch_location_ids)
        AND stock.company_id = v_company_id AND stock.item_id = p_item_id
        AND stock.warehouse_id = p_source_warehouse_id AND stock.location_id = p_from_location_id
        AND stock.deleted_at IS NULL AND stock.qty_available > 0 AND batch.qty_available > 0
      ORDER BY batch.received_at, batch.id, stock.id
      FOR UPDATE OF stock, batch
    ) locked;
    IF v_included_batch_count <> cardinality(p_batch_location_ids) THEN
      RAISE EXCEPTION 'STOCK_MOVE_BATCH_UNAVAILABLE';
    END IF;
    IF v_included_available < p_quantity THEN
      RAISE EXCEPTION 'STOCK_MOVE_INSUFFICIENT_STOCK';
    END IF;
  END IF;

  IF COALESCE(v_source_stock.available_stock, 0) < p_quantity THEN
    RAISE EXCEPTION 'STOCK_MOVE_INSUFFICIENT_STOCK';
  END IF;
  v_balance := v_source_stock.current_stock;

  IF p_source_warehouse_id <> p_destination_warehouse_id THEN
    INSERT INTO public.item_warehouse (
      company_id, item_id, warehouse_id, current_stock, reserved_stock, putaway_qty,
      default_location_id, created_by, updated_by
    ) VALUES (
      v_company_id, p_item_id, p_destination_warehouse_id, 0, 0, 0,
      p_to_location_id, v_user_id, v_user_id
    ) ON CONFLICT (company_id, item_id, warehouse_id) DO NOTHING;

    SELECT stock.id, COALESCE(stock.current_stock, 0) INTO v_destination_stock_id, v_destination_balance
    FROM public.item_warehouse stock
    WHERE stock.company_id = v_company_id AND stock.item_id = p_item_id
      AND stock.warehouse_id = p_destination_warehouse_id
      AND stock.is_active IS TRUE AND stock.deleted_at IS NULL
    FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'STOCK_MOVE_DESTINATION_UNAVAILABLE'; END IF;
  END IF;

  INSERT INTO public.stock_transactions (
    id, company_id, business_unit_id, transaction_type, transaction_date,
    warehouse_id, to_warehouse_id, from_location_id, to_location_id,
    reference_type, reference_id,
    status, created_by, updated_by
  ) VALUES (
    v_transaction_id, v_company_id, p_business_unit_id,
    CASE WHEN p_source_warehouse_id = p_destination_warehouse_id THEN 'transfer' ELSE 'out' END,
    p_transaction_date,
    p_source_warehouse_id, p_destination_warehouse_id, p_from_location_id, p_to_location_id,
    'stock_move', v_transaction_id,
    'draft', v_user_id, v_user_id
  ) RETURNING id, transaction_code INTO v_transaction_id, v_transaction_code;

  -- Warehouse reports consume one warehouse per stock transaction. A paired
  -- receipt gives the destination its own audit and ledger balance, linked to
  -- the same move. Rack moves need only the unchanged-warehouse transfer entry.
  IF p_source_warehouse_id <> p_destination_warehouse_id THEN
    INSERT INTO public.stock_transactions (
      company_id, business_unit_id, transaction_type, transaction_date,
      warehouse_id, to_location_id, reference_type, reference_id, reference_code,
      status, created_by, updated_by
    ) VALUES (
      v_company_id, p_business_unit_id, 'in', p_transaction_date,
      p_destination_warehouse_id, p_to_location_id, 'stock_move', v_transaction_id, v_transaction_code,
      'draft', v_user_id, v_user_id
    ) RETURNING id INTO v_destination_transaction_id;
  END IF;

  FOR v_source IN
    SELECT stock.id AS location_stock_id, stock.item_batch_id,
      stock.qty_available, batch.qty_available AS batch_available,
      batch.batch_code, batch.received_at, batch.expiration_date
    FROM public.item_batch_locations stock
    JOIN public.item_batches batch ON batch.id = stock.item_batch_id
      AND batch.company_id = stock.company_id AND batch.item_id = stock.item_id
      AND batch.warehouse_id = stock.warehouse_id AND batch.deleted_at IS NULL
    WHERE stock.company_id = v_company_id AND stock.item_id = p_item_id
      AND stock.warehouse_id = p_source_warehouse_id AND stock.location_id = p_from_location_id
      AND stock.deleted_at IS NULL AND stock.qty_available > 0 AND batch.qty_available > 0
      AND CASE WHEN p_batch_selection_mode = 'include'
        THEN stock.id = ANY(p_batch_location_ids)
        ELSE stock.id <> ALL(p_batch_location_ids)
      END
    ORDER BY batch.received_at, batch.id, stock.id
    FOR UPDATE OF stock, batch
  LOOP
    v_take := LEAST(v_remaining, v_source.qty_available, v_source.batch_available);

    UPDATE public.item_batch_locations SET qty_on_hand = qty_on_hand - v_take, updated_by = v_user_id
    WHERE id = v_source.location_stock_id;

    IF p_source_warehouse_id = p_destination_warehouse_id THEN
      v_destination_batch_id := v_source.item_batch_id;
      v_next_balance := v_balance;
    ELSE
      UPDATE public.item_batches SET qty_on_hand = qty_on_hand - v_take, updated_by = v_user_id
      WHERE id = v_source.item_batch_id;

      INSERT INTO public.item_batches AS destination (
        company_id, item_id, warehouse_id, batch_code, received_at, expiration_date,
        qty_on_hand, qty_reserved, created_by, updated_by
      ) VALUES (
        v_company_id, p_item_id, p_destination_warehouse_id, v_source.batch_code, v_source.received_at, v_source.expiration_date,
        v_take, 0, v_user_id, v_user_id
      ) ON CONFLICT (company_id, item_id, warehouse_id, batch_code) DO UPDATE
      SET qty_on_hand = destination.qty_on_hand + EXCLUDED.qty_on_hand, updated_by = v_user_id
      WHERE destination.deleted_at IS NULL AND destination.received_at = EXCLUDED.received_at
        AND destination.expiration_date IS NOT DISTINCT FROM EXCLUDED.expiration_date
      RETURNING id INTO v_destination_batch_id;
      IF NOT FOUND THEN RAISE EXCEPTION 'STOCK_MOVE_BATCH_CONFLICT'; END IF;
      v_next_balance := v_balance - v_take;
    END IF;

    INSERT INTO public.item_batch_locations AS destination (
      company_id, item_id, warehouse_id, location_id, item_batch_id,
      qty_on_hand, qty_reserved, created_by, updated_by
    ) VALUES (
      v_company_id, p_item_id, p_destination_warehouse_id, p_to_location_id, v_destination_batch_id,
      v_take, 0, v_user_id, v_user_id
    ) ON CONFLICT (company_id, item_id, warehouse_id, location_id, item_batch_id) DO UPDATE
    SET qty_on_hand = destination.qty_on_hand + EXCLUDED.qty_on_hand, updated_by = v_user_id
    WHERE destination.deleted_at IS NULL
    RETURNING id INTO v_destination_batch_location_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'STOCK_MOVE_DESTINATION_UNAVAILABLE'; END IF;

    -- Each consumed batch remains identifiable in the movement history.
    INSERT INTO public.stock_transaction_items (
      company_id, transaction_id, item_id, quantity, uom_id, unit_cost, total_cost, batch_no,
      qty_before, qty_after, valuation_rate, stock_value_before, stock_value_after,
      posting_date, posting_time, created_by, updated_by
    ) VALUES (
      v_company_id, v_transaction_id, p_item_id, v_take, v_uom_id, v_unit_cost, v_take * v_unit_cost,
      v_source.batch_code, v_balance, v_next_balance, v_unit_cost,
      v_balance * v_unit_cost, v_next_balance * v_unit_cost,
      p_transaction_date, clock_timestamp()::TIME, v_user_id, v_user_id
    );
    IF v_destination_transaction_id IS NOT NULL THEN
      INSERT INTO public.stock_transaction_items (
        company_id, transaction_id, item_id, quantity, uom_id, unit_cost, total_cost, batch_no,
        qty_before, qty_after, valuation_rate, stock_value_before, stock_value_after,
        posting_date, posting_time, created_by, updated_by
      ) VALUES (
        v_company_id, v_destination_transaction_id, p_item_id, v_take, v_uom_id, v_unit_cost, v_take * v_unit_cost,
        v_source.batch_code, v_destination_balance, v_destination_balance + v_take, v_unit_cost,
        v_destination_balance * v_unit_cost, (v_destination_balance + v_take) * v_unit_cost,
        p_transaction_date, clock_timestamp()::TIME, v_user_id, v_user_id
      );
      v_destination_balance := v_destination_balance + v_take;
    END IF;
    v_balance := v_next_balance;
    v_remaining := v_remaining - v_take;
    EXIT WHEN v_remaining = 0;
  END LOOP;

  IF v_remaining > 0 THEN RAISE EXCEPTION 'STOCK_MOVE_INSUFFICIENT_STOCK'; END IF;

  IF p_source_warehouse_id <> p_destination_warehouse_id THEN
    UPDATE public.item_warehouse SET
      current_stock = current_stock + CASE WHEN id = v_source_stock.id THEN -p_quantity ELSE p_quantity END,
      updated_by = v_user_id
    WHERE id IN (v_source_stock.id, v_destination_stock_id);
  END IF;

  UPDATE public.stock_transactions SET status = 'posted', updated_by = v_user_id
  WHERE id IN (v_transaction_id, v_destination_transaction_id);
  RETURN jsonb_build_object('id', v_transaction_id, 'transactionCode', v_transaction_code,
    'message', 'Stock transaction created successfully');
END;
$$;

-- Latest effective definition: 20261106120000_flexible_warehouse_location_hierarchy.sql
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
    SELECT request_item.item_id FROM public.stock_request_items request_item
    JOIN jsonb_to_recordset(p_lines) selected(sr_item_id UUID) ON selected.sr_item_id = request_item.id
    WHERE request_item.company_id = p_company_id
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

-- Latest effective definition: 20260730100000_allocate_stock_requests_across_bu_warehouses.sql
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
    SELECT request_item.item_id FROM public.stock_request_items request_item
    JOIN jsonb_to_recordset(p_lines) selected(sr_item_id UUID) ON selected.sr_item_id = request_item.id
    WHERE request_item.company_id = p_company_id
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

-- Filter active selections in the database before counts, paging, and export limits.
DROP FUNCTION public.get_items_enhanced_export(UUID, TEXT, UUID, UUID, TEXT, TEXT, UUID);
DROP FUNCTION public.get_items_enhanced_stats(UUID, TEXT, UUID, UUID, TEXT, TEXT, UUID);
DROP FUNCTION public.get_items_enhanced_page(UUID, TEXT, UUID, UUID, TEXT, TEXT, UUID, INTEGER, INTEGER, BOOLEAN);

-- Latest effective definition: 20261203100000_item_master_in_transit_quantity.sql
CREATE OR REPLACE FUNCTION public.get_items_enhanced_page(
  p_company_id UUID,
  p_search TEXT DEFAULT NULL,
  p_category_id UUID DEFAULT NULL,
  p_warehouse_id UUID DEFAULT NULL,
  p_item_type TEXT DEFAULT NULL,
  p_status TEXT DEFAULT NULL,
  p_business_unit_id UUID DEFAULT NULL,
  p_page INTEGER DEFAULT 1,
  p_limit INTEGER DEFAULT 10,
  p_include_transit BOOLEAN DEFAULT FALSE,
  p_is_active BOOLEAN DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  item_code TEXT,
  supplier_code TEXT,
  item_name TEXT,
  item_name_cn TEXT,
  category_id UUID,
  category_name TEXT,
  uom_id UUID,
  uom_code TEXT,
  purchase_price NUMERIC,
  import_cost NUMERIC,
  import_currency TEXT,
  sales_price NUMERIC,
  item_type TEXT,
  custom_fields JSONB,
  is_active BOOLEAN,
  image_url TEXT,
  on_hand NUMERIC,
  allocated NUMERIC,
  available NUMERIC,
  putaway_qty NUMERIC,
  reorder_point NUMERIC,
  max_stock_level NUMERIC,
  status TEXT,
  total_count BIGINT,
  in_transit_company_qty NUMERIC
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
WITH filtered_items AS (
  SELECT
    items.id,
    items.item_code,
    items.supplier_code,
    items.item_name,
    items.item_name_cn,
    items.category_id,
    item_categories.name AS category_name,
    items.uom_id,
    units_of_measure.code AS uom_code,
    items.purchase_price,
    items.import_cost,
    items.import_currency,
    items.sales_price,
    items.item_type,
    items.custom_fields,
    COALESCE(items.is_active, TRUE) AS is_active,
    items.image_url,
    COALESCE(items.reorder_level, 0) AS reorder_point
  FROM public.items
  LEFT JOIN public.item_categories
    ON item_categories.id = items.category_id
  LEFT JOIN public.units_of_measure
    ON units_of_measure.id = items.uom_id
  WHERE items.company_id = p_company_id
    AND items.deleted_at IS NULL
    AND (p_is_active IS NULL OR (items.is_active IS TRUE) = p_is_active)
    AND (
      p_search IS NULL
      OR p_search = ''
      OR items.item_code ILIKE ('%' || p_search || '%')
      OR COALESCE(items.supplier_code, '') ILIKE ('%' || p_search || '%')
      OR items.item_name ILIKE ('%' || p_search || '%')
      OR COALESCE(items.item_name_cn, '') ILIKE ('%' || p_search || '%')
      OR EXISTS (
        SELECT 1
        FROM public.item_unit_options
        WHERE item_unit_options.company_id = items.company_id
          AND item_unit_options.item_id = items.id
          AND item_unit_options.deleted_at IS NULL
          AND COALESCE(item_unit_options.barcode, '') ILIKE ('%' || p_search || '%')
      )
    )
    AND (p_category_id IS NULL OR items.category_id = p_category_id)
    AND (p_item_type IS NULL OR items.item_type = p_item_type)
),
warehouse_scope AS (
  SELECT
    item_warehouse.item_id,
    item_warehouse.current_stock,
    item_warehouse.reserved_stock,
    item_warehouse.available_stock AS available,
    item_warehouse.max_quantity
  FROM public.item_warehouse
  INNER JOIN public.warehouses
    ON warehouses.id = item_warehouse.warehouse_id
  WHERE item_warehouse.company_id = p_company_id
    AND item_warehouse.deleted_at IS NULL
    AND warehouses.deleted_at IS NULL
    AND (p_warehouse_id IS NULL OR item_warehouse.warehouse_id = p_warehouse_id)
    AND (
      p_business_unit_id IS NULL
      OR warehouses.business_unit_id = p_business_unit_id
    )
),
stock_agg AS (
  SELECT
    warehouse_scope.item_id,
    SUM(COALESCE(warehouse_scope.current_stock, 0)) AS on_hand,
    SUM(COALESCE(warehouse_scope.reserved_stock, 0)) AS allocated,
    SUM(COALESCE(warehouse_scope.available, 0)) AS available,
    SUM(COALESCE(warehouse_scope.max_quantity, 0)) AS max_stock_level
  FROM warehouse_scope
  GROUP BY warehouse_scope.item_id
),
putaway_agg AS (
  SELECT
    putaway_tasks.item_id,
    SUM(COALESCE(putaway_tasks.pending_quantity, 0)) AS putaway_qty
  FROM public.putaway_tasks
  LEFT JOIN public.warehouses
    ON warehouses.id = putaway_tasks.warehouse_id
  WHERE putaway_tasks.company_id = p_company_id
    AND putaway_tasks.deleted_at IS NULL
    AND putaway_tasks.status IN ('pending', 'partial')
    AND COALESCE(putaway_tasks.pending_quantity, 0) > 0
    AND (
      (
        p_warehouse_id IS NULL
        AND (
          p_business_unit_id IS NULL
          OR putaway_tasks.business_unit_id = p_business_unit_id
        )
      )
      OR (
        p_warehouse_id IS NOT NULL
        AND putaway_tasks.warehouse_id = p_warehouse_id
        AND (
          p_business_unit_id IS NULL
          OR warehouses.business_unit_id = p_business_unit_id
        )
      )
    )
  GROUP BY putaway_tasks.item_id
),
enriched AS (
  SELECT
    filtered_items.id,
    filtered_items.item_code,
    filtered_items.supplier_code,
    filtered_items.item_name,
    filtered_items.item_name_cn,
    filtered_items.category_id,
    filtered_items.category_name,
    filtered_items.uom_id,
    filtered_items.uom_code,
    filtered_items.purchase_price,
    filtered_items.import_cost,
    filtered_items.import_currency,
    filtered_items.sales_price,
    filtered_items.item_type,
    filtered_items.custom_fields,
    filtered_items.is_active,
    filtered_items.image_url,
    COALESCE(stock_agg.on_hand, 0) AS on_hand,
    COALESCE(stock_agg.allocated, 0) AS allocated,
    COALESCE(stock_agg.available, 0) AS available,
    COALESCE(putaway_agg.putaway_qty, 0) AS putaway_qty,
    COALESCE(filtered_items.reorder_point, 0) AS reorder_point,
    COALESCE(stock_agg.max_stock_level, 0) AS max_stock_level,
    CASE
      WHEN NOT filtered_items.is_active THEN 'discontinued'
      WHEN COALESCE(stock_agg.available, 0) <= 0 THEN 'out_of_stock'
      WHEN COALESCE(filtered_items.reorder_point, 0) > 0
        AND COALESCE(stock_agg.available, 0) <= COALESCE(filtered_items.reorder_point, 0)
        THEN 'low_stock'
      WHEN COALESCE(stock_agg.max_stock_level, 0) > 0
        AND COALESCE(stock_agg.available, 0) > COALESCE(stock_agg.max_stock_level, 0)
        THEN 'overstock'
      ELSE 'normal'
    END AS status
  FROM filtered_items
  LEFT JOIN stock_agg
    ON stock_agg.item_id = filtered_items.id
  LEFT JOIN putaway_agg
    ON putaway_agg.item_id = filtered_items.id
),
status_filtered AS (
  SELECT
    enriched.id,
    enriched.item_code,
    enriched.supplier_code,
    enriched.item_name,
    enriched.item_name_cn,
    enriched.category_id,
    enriched.category_name,
    enriched.uom_id,
    enriched.uom_code,
    enriched.purchase_price,
    enriched.import_cost,
    enriched.import_currency,
    enriched.sales_price,
    enriched.item_type,
    enriched.custom_fields,
    enriched.is_active,
    enriched.image_url,
    enriched.on_hand,
    enriched.allocated,
    enriched.available,
    enriched.putaway_qty,
    enriched.reorder_point,
    enriched.max_stock_level,
    enriched.status
  FROM enriched
  WHERE p_status IS NULL
    OR p_status = ''
    OR p_status = 'all'
    OR enriched.status = p_status
),
paged_items AS MATERIALIZED (
SELECT
  status_filtered.id,
  status_filtered.item_code,
  status_filtered.supplier_code,
  status_filtered.item_name,
  status_filtered.item_name_cn,
  status_filtered.category_id,
  status_filtered.category_name,
  status_filtered.uom_id,
  status_filtered.uom_code,
  status_filtered.purchase_price,
  status_filtered.import_cost,
  status_filtered.import_currency,
  status_filtered.sales_price,
  status_filtered.item_type,
  status_filtered.custom_fields,
  status_filtered.is_active,
  status_filtered.image_url,
  status_filtered.on_hand,
  status_filtered.allocated,
  status_filtered.available,
  status_filtered.putaway_qty,
  status_filtered.reorder_point,
  status_filtered.max_stock_level,
  status_filtered.status,
  COUNT(*) OVER() AS total_count
FROM status_filtered
ORDER BY status_filtered.item_name ASC, status_filtered.id ASC
OFFSET (GREATEST(p_page, 1)::BIGINT - 1) * LEAST(GREATEST(p_limit, 1), 5000)
LIMIT LEAST(GREATEST(p_limit, 1), 5000)
),
transit_totals AS (
  SELECT
    load_list_items.item_id,
    SUM(load_list_items.load_list_qty * load_list_items.qty_per_unit) AS quantity
  FROM paged_items
  INNER JOIN public.load_list_items ON load_list_items.item_id = paged_items.id
  INNER JOIN public.load_lists
    ON load_lists.id = load_list_items.load_list_id
   AND load_lists.company_id = p_company_id
  INNER JOIN public.suppliers
    ON suppliers.id = load_lists.supplier_id
   AND suppliers.company_id = load_lists.company_id
   AND suppliers.deleted_at IS NULL
  INNER JOIN public.business_units AS source_business_unit
    ON source_business_unit.id = load_lists.business_unit_id
   AND source_business_unit.company_id = load_lists.company_id
   AND source_business_unit.is_active IS TRUE
  WHERE p_include_transit IS TRUE
    AND load_lists.status = 'in_transit'
    AND load_lists.deleted_at IS NULL
  GROUP BY load_list_items.item_id
)
SELECT
  paged_items.id,
  paged_items.item_code,
  paged_items.supplier_code,
  paged_items.item_name,
  paged_items.item_name_cn,
  paged_items.category_id,
  paged_items.category_name,
  paged_items.uom_id,
  paged_items.uom_code,
  paged_items.purchase_price,
  paged_items.import_cost,
  paged_items.import_currency,
  paged_items.sales_price,
  paged_items.item_type,
  paged_items.custom_fields,
  paged_items.is_active,
  paged_items.image_url,
  paged_items.on_hand,
  paged_items.allocated,
  paged_items.available,
  paged_items.putaway_qty,
  paged_items.reorder_point,
  paged_items.max_stock_level,
  paged_items.status,
  paged_items.total_count,
  CASE WHEN p_include_transit IS TRUE THEN COALESCE(transit_totals.quantity, 0)
    ELSE NULL::NUMERIC END AS in_transit_company_qty
FROM paged_items
LEFT JOIN transit_totals ON transit_totals.item_id = paged_items.id
ORDER BY paged_items.item_name ASC, paged_items.id ASC;
$$;

REVOKE ALL ON FUNCTION public.get_items_enhanced_page(UUID, TEXT, UUID, UUID, TEXT, TEXT, UUID, INTEGER, INTEGER, BOOLEAN, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_items_enhanced_page(UUID, TEXT, UUID, UUID, TEXT, TEXT, UUID, INTEGER, INTEGER, BOOLEAN, BOOLEAN) TO authenticated;

-- Latest effective definition: 20260623100000_add_seasonal_reorder_policies.sql
CREATE OR REPLACE FUNCTION public.get_items_enhanced_stats(
  p_company_id UUID,
  p_search TEXT DEFAULT NULL,
  p_category_id UUID DEFAULT NULL,
  p_warehouse_id UUID DEFAULT NULL,
  p_item_type TEXT DEFAULT NULL,
  p_status TEXT DEFAULT NULL,
  p_business_unit_id UUID DEFAULT NULL,
  p_is_active BOOLEAN DEFAULT NULL
)
RETURNS TABLE (
  total_available_value NUMERIC,
  low_stock_count BIGINT,
  out_of_stock_count BIGINT,
  total_count BIGINT
)
LANGUAGE sql
STABLE
AS $$
WITH filtered_items AS (
  SELECT
    i.id,
    COALESCE(i.is_active, true) AS is_active,
    COALESCE(i.sales_price, 0) AS sales_price,
    COALESCE(i.reorder_level, 0) AS reorder_point
  FROM public.items i
  WHERE i.company_id = p_company_id
    AND i.deleted_at IS NULL
    AND (p_is_active IS NULL OR (i.is_active IS TRUE) = p_is_active)
    AND (
      p_search IS NULL
      OR p_search = ''
      OR i.item_code ILIKE ('%' || p_search || '%')
      OR COALESCE(i.supplier_code, '') ILIKE ('%' || p_search || '%')
      OR i.item_name ILIKE ('%' || p_search || '%')
      OR COALESCE(i.item_name_cn, '') ILIKE ('%' || p_search || '%')
      OR EXISTS (
        SELECT 1
        FROM public.item_unit_options iuo
        WHERE iuo.company_id = i.company_id
          AND iuo.item_id = i.id
          AND iuo.deleted_at IS NULL
          AND COALESCE(iuo.barcode, '') ILIKE ('%' || p_search || '%')
      )
    )
    AND (p_category_id IS NULL OR i.category_id = p_category_id)
    AND (p_item_type IS NULL OR i.item_type = p_item_type)
),
warehouse_scope AS (
  SELECT
    iw.item_id,
    iw.available_stock AS available,
    iw.max_quantity
  FROM public.item_warehouse iw
  INNER JOIN public.warehouses w ON w.id = iw.warehouse_id
  WHERE iw.company_id = p_company_id
    AND iw.deleted_at IS NULL
    AND w.deleted_at IS NULL
    AND (p_warehouse_id IS NULL OR iw.warehouse_id = p_warehouse_id)
    AND (
      p_warehouse_id IS NOT NULL
      OR p_business_unit_id IS NULL
      OR w.business_unit_id = p_business_unit_id
    )
),
stock_agg AS (
  SELECT
    ws.item_id,
    SUM(COALESCE(ws.available, 0)) AS available,
    SUM(COALESCE(ws.max_quantity, 0)) AS max_stock_level
  FROM warehouse_scope ws
  GROUP BY ws.item_id
),
enriched AS (
  SELECT
    fi.id,
    fi.sales_price,
    CASE
      WHEN NOT fi.is_active THEN 'discontinued'
      WHEN COALESCE(sa.available, 0) <= 0 THEN 'out_of_stock'
      WHEN COALESCE(fi.reorder_point, 0) > 0
        AND COALESCE(sa.available, 0) <= COALESCE(fi.reorder_point, 0)
        THEN 'low_stock'
      WHEN COALESCE(sa.max_stock_level, 0) > 0
        AND COALESCE(sa.available, 0) > COALESCE(sa.max_stock_level, 0)
        THEN 'overstock'
      ELSE 'normal'
    END AS status,
    COALESCE(sa.available, 0) AS available
  FROM filtered_items fi
  LEFT JOIN stock_agg sa ON sa.item_id = fi.id
),
status_filtered AS (
  SELECT e.id, e.sales_price, e.status, e.available
  FROM enriched e
  WHERE p_status IS NULL
    OR p_status = ''
    OR p_status = 'all'
    OR e.status = p_status
)
SELECT
  COALESCE(SUM(sf.available * sf.sales_price), 0) AS total_available_value,
  COUNT(*) FILTER (WHERE sf.status = 'low_stock') AS low_stock_count,
  COUNT(*) FILTER (WHERE sf.status = 'out_of_stock') AS out_of_stock_count,
  COUNT(*) AS total_count
FROM status_filtered sf;
$$;

REVOKE ALL ON FUNCTION public.get_items_enhanced_stats(UUID, TEXT, UUID, UUID, TEXT, TEXT, UUID, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_items_enhanced_stats(UUID, TEXT, UUID, UUID, TEXT, TEXT, UUID, BOOLEAN) TO authenticated;

-- Latest effective definition: 20261203100000_item_master_in_transit_quantity.sql
CREATE OR REPLACE FUNCTION public.get_items_enhanced_export(
  p_company_id UUID,
  p_search TEXT DEFAULT NULL,
  p_category_id UUID DEFAULT NULL,
  p_warehouse_id UUID DEFAULT NULL,
  p_item_type TEXT DEFAULT NULL,
  p_status TEXT DEFAULT NULL,
  p_business_unit_id UUID DEFAULT NULL,
  p_is_active BOOLEAN DEFAULT NULL
)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
WITH export_rows AS MATERIALIZED (
  SELECT
    inventory.id,
    inventory.item_code,
    inventory.supplier_code,
    inventory.item_name,
    inventory.item_name_cn,
    inventory.category_id,
    inventory.category_name,
    inventory.uom_id,
    inventory.uom_code,
    inventory.purchase_price,
    inventory.import_cost,
    inventory.import_currency,
    inventory.sales_price,
    inventory.item_type,
    inventory.custom_fields,
    inventory.is_active,
    inventory.image_url,
    inventory.on_hand,
    inventory.allocated,
    inventory.available,
    inventory.putaway_qty,
    inventory.reorder_point,
    inventory.max_stock_level,
    inventory.status,
    inventory.total_count,
    inventory.in_transit_company_qty
  FROM public.get_items_enhanced_page(
    p_company_id, p_search, p_category_id, p_warehouse_id, p_item_type,
    p_status, p_business_unit_id, 1, 5000, TRUE, p_is_active
  ) AS inventory
)
SELECT jsonb_build_object(
  'total_count', COALESCE(MAX(export_rows.total_count), 0),
  'rows', CASE WHEN MAX(export_rows.total_count) > 5000 THEN '[]'::JSONB
    ELSE COALESCE(jsonb_agg(jsonb_build_object(
      'id', export_rows.id,
      'item_code', export_rows.item_code,
      'supplier_code', export_rows.supplier_code,
      'item_name', export_rows.item_name,
      'item_name_cn', export_rows.item_name_cn,
      'category_id', export_rows.category_id,
      'category_name', export_rows.category_name,
      'uom_id', export_rows.uom_id,
      'uom_code', export_rows.uom_code,
      'purchase_price', export_rows.purchase_price,
      'import_cost', export_rows.import_cost,
      'import_currency', export_rows.import_currency,
      'sales_price', export_rows.sales_price,
      'item_type', export_rows.item_type,
      'custom_fields', export_rows.custom_fields,
      'is_active', export_rows.is_active,
      'image_url', export_rows.image_url,
      'on_hand', export_rows.on_hand,
      'allocated', export_rows.allocated,
      'available', export_rows.available,
      'putaway_qty', export_rows.putaway_qty,
      'reorder_point', export_rows.reorder_point,
      'max_stock_level', export_rows.max_stock_level,
      'status', export_rows.status,
      'total_count', export_rows.total_count,
      'in_transit_company_qty', export_rows.in_transit_company_qty
    ) ORDER BY export_rows.item_name ASC, export_rows.id ASC), '[]'::JSONB) END
)
FROM export_rows;
$$;

REVOKE ALL ON FUNCTION public.get_items_enhanced_export(UUID, TEXT, UUID, UUID, TEXT, TEXT, UUID, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_items_enhanced_export(UUID, TEXT, UUID, UUID, TEXT, TEXT, UUID, BOOLEAN) TO authenticated;

COMMIT;
