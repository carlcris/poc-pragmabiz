BEGIN;

-- New item selections and their dependent business writes share one transaction.
-- Read-only stock/history and processing of existing references are unchanged.
CREATE OR REPLACE FUNCTION public.assert_transaction_entry_context(
  p_company_id UUID, p_business_unit_id UUID, p_user_id UUID,
  p_resource TEXT, p_action TEXT
)
RETURNS VOID LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp AS $$
BEGIN
  IF (SELECT auth.uid()) IS NULL OR (SELECT auth.uid()) IS DISTINCT FROM p_user_id THEN
    RAISE EXCEPTION 'TRANSACTION_ENTRY_UNAUTHORIZED';
  END IF;
  IF p_company_id IS NULL OR p_business_unit_id IS NULL
    OR p_business_unit_id IS DISTINCT FROM public.get_current_business_unit_id()
    OR NOT EXISTS (
      SELECT 1 FROM public.users actor
      WHERE actor.id = p_user_id AND actor.company_id = p_company_id
        AND actor.is_active IS TRUE AND actor.deleted_at IS NULL
    ) OR NOT EXISTS (
      SELECT 1 FROM public.user_business_unit_access access_row
      JOIN public.business_units business_unit ON business_unit.id = access_row.business_unit_id
        AND business_unit.company_id = p_company_id AND business_unit.is_active IS TRUE
      WHERE access_row.user_id = p_user_id AND access_row.business_unit_id = p_business_unit_id
    ) OR NOT public.user_has_permission(p_user_id, p_resource, p_action, p_business_unit_id) THEN
    RAISE EXCEPTION 'TRANSACTION_ENTRY_FORBIDDEN';
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.save_purchase_order_transaction(
  p_company_id UUID, p_business_unit_id UUID, p_user_id UUID,
  p_purchase_order_id UUID DEFAULT NULL, p_payload JSONB DEFAULT '{}'::JSONB
)
RETURNS JSONB LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp AS $$
DECLARE
  v_id UUID := p_purchase_order_id;
  v_code TEXT;
  v_status TEXT;
  v_existing JSONB := '{}'::JSONB;
  v_header JSONB;
  v_lines JSONB;
  v_subtotal NUMERIC := 0;
  v_discount NUMERIC;
  v_tax NUMERIC;
  v_total NUMERIC;
BEGIN
  PERFORM public.assert_transaction_entry_context(p_company_id, p_business_unit_id, p_user_id,
    'purchase_orders', CASE WHEN v_id IS NULL THEN 'create' ELSE 'edit' END);
  IF p_payload IS NULL OR jsonb_typeof(p_payload) <> 'object'
    OR octet_length(p_payload::TEXT) > 1000000
    OR p_payload - ARRAY['supplierId','orderDate','expectedDeliveryDate','deliveryAddress',
      'deliveryAddressLine2','deliveryCity','deliveryState','deliveryCountry','deliveryPostalCode',
      'notes','discountAmount','taxAmount','items','status'] <> '{}'::JSONB
    OR length(COALESCE(p_payload->>'notes','')) > 10000
    OR (p_payload ? 'status' AND p_payload->>'status' IS DISTINCT FROM 'draft') THEN
    RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID';
  END IF;
  IF v_id IS NOT NULL THEN
    SELECT purchase_order.status, purchase_order.order_code,
      jsonb_build_object('supplierId',purchase_order.supplier_id,'orderDate',purchase_order.order_date,
        'expectedDeliveryDate',purchase_order.expected_delivery_date,
        'deliveryAddress',purchase_order.delivery_address_line1,
        'deliveryAddressLine2',purchase_order.delivery_address_line2,
        'deliveryCity',purchase_order.delivery_city,'deliveryState',purchase_order.delivery_state,
        'deliveryCountry',purchase_order.delivery_country,
        'deliveryPostalCode',purchase_order.delivery_postal_code,'notes',purchase_order.notes,
        'subtotal',purchase_order.subtotal,'discountAmount',purchase_order.discount_amount,
        'taxAmount',purchase_order.tax_amount)
    INTO v_status, v_code, v_existing
    FROM public.purchase_orders purchase_order
    WHERE purchase_order.id = v_id AND purchase_order.company_id = p_company_id
      AND purchase_order.business_unit_id = p_business_unit_id AND purchase_order.deleted_at IS NULL
    FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_NOT_FOUND'; END IF;
    IF v_status <> 'draft' THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_NOT_DRAFT'; END IF;
  ELSIF NOT p_payload ? 'items' THEN
    RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID';
  END IF;
  v_header := v_existing || p_payload;
  IF NOT EXISTS (
    SELECT 1 FROM public.suppliers supplier
    WHERE supplier.id = (v_header->>'supplierId')::UUID AND supplier.company_id = p_company_id
      AND supplier.deleted_at IS NULL
  ) THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID'; END IF;

  IF p_payload ? 'items' THEN
    v_lines := p_payload->'items';
    IF jsonb_typeof(v_lines) IS DISTINCT FROM 'array' OR jsonb_array_length(v_lines) NOT BETWEEN 1 AND 500
      OR EXISTS (SELECT 1 FROM jsonb_array_elements(v_lines) line
        WHERE jsonb_typeof(line) <> 'object' OR line - ARRAY['itemId','quantity','uomId','rate',
          'discountPercent','taxPercent'] <> '{}'::JSONB) THEN
      RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID';
    END IF;
    PERFORM public.assert_active_transaction_items(p_company_id,
      public.transaction_payload_item_ids(v_lines));
    IF EXISTS (
      SELECT 1 FROM jsonb_to_recordset(v_lines) AS line("itemId" UUID, quantity NUMERIC,
        "uomId" UUID, rate NUMERIC, "discountPercent" NUMERIC, "taxPercent" NUMERIC)
      WHERE line."itemId" IS NULL OR line.quantity IS NULL OR line.quantity <= 0
        OR line.quantity > 1000000000 OR line.quantity::TEXT IN ('NaN','Infinity','-Infinity')
        OR line.rate IS NULL OR line.rate < 0 OR line.rate > 1000000000000
        OR line.rate::TEXT IN ('NaN','Infinity','-Infinity')
        OR COALESCE(line."discountPercent",0) NOT BETWEEN 0 AND 100
        OR COALESCE(line."taxPercent",0) NOT BETWEEN 0 AND 100
        OR NOT EXISTS (SELECT 1 FROM public.units_of_measure unit
          WHERE unit.id = line."uomId" AND unit.company_id = p_company_id
            AND unit.deleted_at IS NULL AND unit.is_active IS TRUE)
    ) THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID'; END IF;
    SELECT SUM(line.quantity * line.rate) INTO v_subtotal
    FROM jsonb_to_recordset(v_lines) AS line(quantity NUMERIC, rate NUMERIC);
  ELSE
    v_subtotal := COALESCE((v_existing->>'subtotal')::NUMERIC,0);
  END IF;
  v_discount := COALESCE((v_header->>'discountAmount')::NUMERIC,0);
  v_tax := COALESCE((v_header->>'taxAmount')::NUMERIC,0);
  v_total := v_subtotal - v_discount + v_tax;
  IF v_discount < 0 OR v_tax < 0 OR v_total < 0
    OR v_total::TEXT IN ('NaN','Infinity','-Infinity') THEN
    RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID';
  END IF;
  IF v_id IS NULL THEN
    INSERT INTO public.purchase_orders (company_id,business_unit_id,supplier_id,order_date,
      expected_delivery_date,delivery_address_line1,delivery_address_line2,delivery_city,
      delivery_state,delivery_country,delivery_postal_code,subtotal,discount_amount,tax_amount,
      total_amount,status,notes,created_by,updated_by)
    VALUES (p_company_id,p_business_unit_id,(v_header->>'supplierId')::UUID,
      COALESCE((v_header->>'orderDate')::DATE,CURRENT_DATE),(v_header->>'expectedDeliveryDate')::DATE,
      v_header->>'deliveryAddress',v_header->>'deliveryAddressLine2',v_header->>'deliveryCity',
      v_header->>'deliveryState',v_header->>'deliveryCountry',v_header->>'deliveryPostalCode',
      v_subtotal,v_discount,v_tax,v_total,'draft',v_header->>'notes',p_user_id,p_user_id)
    RETURNING id,order_code,total_amount INTO v_id,v_code,v_total;
  ELSE
    UPDATE public.purchase_orders SET supplier_id = (v_header->>'supplierId')::UUID,
      order_date = (v_header->>'orderDate')::DATE,
      expected_delivery_date = (v_header->>'expectedDeliveryDate')::DATE,
      delivery_address_line1 = v_header->>'deliveryAddress',
      delivery_address_line2 = v_header->>'deliveryAddressLine2',delivery_city = v_header->>'deliveryCity',
      delivery_state = v_header->>'deliveryState',delivery_country = v_header->>'deliveryCountry',
      delivery_postal_code = v_header->>'deliveryPostalCode',subtotal = v_subtotal,
      discount_amount = v_discount,tax_amount = v_tax,total_amount = v_total,
      notes = v_header->>'notes',updated_by = p_user_id
    WHERE id = v_id AND company_id = p_company_id RETURNING total_amount INTO v_total;
  END IF;
  IF v_lines IS NOT NULL THEN
    DELETE FROM public.purchase_order_items WHERE purchase_order_id = v_id AND company_id = p_company_id;
    INSERT INTO public.purchase_order_items (company_id,purchase_order_id,item_id,quantity,uom_id,
      rate,discount_percent,tax_percent,line_total,quantity_received,sort_order,created_by,updated_by)
    SELECT p_company_id,v_id,(line.value->>'itemId')::UUID,(line.value->>'quantity')::NUMERIC,
      (line.value->>'uomId')::UUID,(line.value->>'rate')::NUMERIC,
      COALESCE((line.value->>'discountPercent')::NUMERIC,0),
      COALESCE((line.value->>'taxPercent')::NUMERIC,0),
      (line.value->>'quantity')::NUMERIC*(line.value->>'rate')::NUMERIC
        *(1-COALESCE((line.value->>'discountPercent')::NUMERIC,0)/100)
        *(1+COALESCE((line.value->>'taxPercent')::NUMERIC,0)/100),
      0,line.ordinality-1,p_user_id,p_user_id
    FROM jsonb_array_elements(v_lines) WITH ORDINALITY AS line(value,ordinality);
  END IF;
  RETURN jsonb_build_object('id',v_id,'orderCode',v_code,'totalAmount',v_total);
EXCEPTION
  WHEN invalid_text_representation OR numeric_value_out_of_range OR invalid_datetime_format
    OR datetime_field_overflow OR invalid_parameter_value OR division_by_zero THEN
    RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID';
END $$;

CREATE OR REPLACE FUNCTION public.save_sales_invoice_transaction(
  p_company_id UUID,p_business_unit_id UUID,p_user_id UUID,
  p_invoice_id UUID DEFAULT NULL,p_payload JSONB DEFAULT '{}'::JSONB
)
RETURNS JSONB LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp AS $$
DECLARE
  v_id UUID := p_invoice_id;
  v_is_create BOOLEAN := p_invoice_id IS NULL;
  v_code TEXT;
  v_status TEXT;
  v_existing JSONB := '{}'::JSONB;
  v_header JSONB;
  v_lines JSONB;
  v_custom_fields JSONB;
  v_subtotal NUMERIC;
  v_discount NUMERIC;
  v_tax NUMERIC;
  v_total NUMERIC;
  v_paid NUMERIC := 0;
  v_employee_id UUID;
  v_customer_id UUID;
  v_city TEXT;
  v_state TEXT;
  v_commission NUMERIC;
  v_count INTEGER;
BEGIN
  PERFORM public.assert_transaction_entry_context(p_company_id,p_business_unit_id,p_user_id,
    'sales_invoices',CASE WHEN v_is_create THEN 'create' ELSE 'edit' END);
  IF p_payload IS NULL OR jsonb_typeof(p_payload) <> 'object'
    OR octet_length(p_payload::TEXT) > 1000000
    OR p_payload - ARRAY['customerId','warehouseId','locationId','salesOrderId','invoiceDate','dueDate',
      'lineItems','billingAddress','billingCity','billingState','billingPostalCode','billingCountry',
      'paymentTerms','notes','primaryEmployeeId'] <> '{}'::JSONB
    OR length(COALESCE(p_payload->>'notes','')) > 10000
    OR (NOT v_is_create AND p_payload ?| ARRAY['salesOrderId','primaryEmployeeId']) THEN
    RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID';
  END IF;
  IF NOT v_is_create THEN
    SELECT invoice.status,invoice.invoice_code,invoice.amount_paid,invoice.custom_fields,
      jsonb_build_object('customerId',invoice.customer_id,'warehouseId',invoice.warehouse_id,
        'invoiceDate',invoice.invoice_date,'dueDate',invoice.due_date,'subtotal',invoice.subtotal,
        'discount',invoice.discount_amount,'tax',invoice.tax_amount,
        'billingAddress',invoice.billing_address_line1,'billingCity',invoice.billing_city,
        'billingState',invoice.billing_state,'billingPostalCode',invoice.billing_postal_code,
        'billingCountry',invoice.billing_country,'paymentTerms',invoice.payment_terms,'notes',invoice.notes)
    INTO v_status,v_code,v_paid,v_custom_fields,v_existing
    FROM public.sales_invoices invoice
    WHERE invoice.id = v_id AND invoice.company_id = p_company_id
      AND invoice.business_unit_id = p_business_unit_id AND invoice.deleted_at IS NULL FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_NOT_FOUND'; END IF;
    IF v_status <> 'draft' THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_NOT_DRAFT'; END IF;
  ELSIF NOT p_payload ? 'lineItems' THEN
    RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID';
  END IF;
  v_header := v_existing || p_payload;
  IF NOT EXISTS (SELECT 1 FROM public.customers customer
    WHERE customer.id = (v_header->>'customerId')::UUID AND customer.company_id = p_company_id
      AND customer.deleted_at IS NULL) THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID'; END IF;
  IF NULLIF(v_header->>'warehouseId','') IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.warehouses warehouse WHERE warehouse.id = (v_header->>'warehouseId')::UUID
      AND warehouse.company_id = p_company_id AND warehouse.business_unit_id = p_business_unit_id
      AND warehouse.is_active IS TRUE AND warehouse.deleted_at IS NULL
  ) THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID'; END IF;
  IF p_payload ? 'locationId' THEN
    IF NULLIF(p_payload->>'locationId','') IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM public.warehouse_locations location
      WHERE location.id = (p_payload->>'locationId')::UUID AND location.company_id = p_company_id
        AND location.warehouse_id = (v_header->>'warehouseId')::UUID
        AND location.deleted_at IS NULL AND location.is_active IS TRUE
    ) THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID'; END IF;
    v_custom_fields := COALESCE(v_custom_fields,'{}'::JSONB)
      || jsonb_build_object('locationId',NULLIF(p_payload->>'locationId',''));
  END IF;
  IF NULLIF(p_payload->>'salesOrderId','') IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.sales_orders source_order
    WHERE source_order.id = (p_payload->>'salesOrderId')::UUID AND source_order.company_id = p_company_id
      AND source_order.business_unit_id = p_business_unit_id AND source_order.deleted_at IS NULL
  ) THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID'; END IF;
  IF p_payload ? 'lineItems' THEN
    v_lines := p_payload->'lineItems';
    IF jsonb_typeof(v_lines) IS DISTINCT FROM 'array' OR jsonb_array_length(v_lines) NOT BETWEEN 1 AND 500
      OR EXISTS (SELECT 1 FROM jsonb_array_elements(v_lines) line
        WHERE jsonb_typeof(line) <> 'object' OR line - ARRAY['itemId','description','quantity','uomId',
          'pricingTier','pricingTierName','unitPrice','discount','taxRate','frameConfiguration',
          'frameComponents','matLayers','frameSizes'] <> '{}'::JSONB) THEN
      RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID';
    END IF;
    PERFORM public.assert_active_transaction_items(p_company_id,
      public.transaction_payload_item_ids(v_lines));
    IF EXISTS (SELECT 1 FROM jsonb_to_recordset(v_lines) AS line("itemId" UUID,quantity NUMERIC,
      "uomId" UUID,"unitPrice" NUMERIC,discount NUMERIC,"taxRate" NUMERIC)
      WHERE line."itemId" IS NULL OR line.quantity IS NULL OR line.quantity <= 0
        OR line.quantity > 1000000000 OR line.quantity::TEXT IN ('NaN','Infinity','-Infinity')
        OR line."unitPrice" IS NULL OR line."unitPrice" < 0 OR line."unitPrice" > 1000000000000
        OR line."unitPrice"::TEXT IN ('NaN','Infinity','-Infinity')
        OR COALESCE(line.discount,0) NOT BETWEEN 0 AND 100
        OR COALESCE(line."taxRate",0) NOT BETWEEN 0 AND 100
        OR NOT EXISTS (SELECT 1 FROM public.units_of_measure unit
          WHERE unit.id = line."uomId" AND unit.company_id = p_company_id
            AND unit.is_active IS TRUE AND unit.deleted_at IS NULL)
    ) THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID'; END IF;
    SELECT SUM(line.quantity*line."unitPrice"),
      SUM(line.quantity*line."unitPrice"*COALESCE(line.discount,0)/100),
      SUM(line.quantity*line."unitPrice"*(1-COALESCE(line.discount,0)/100)*COALESCE(line."taxRate",0)/100)
    INTO v_subtotal,v_discount,v_tax
    FROM jsonb_to_recordset(v_lines) AS line(quantity NUMERIC,"unitPrice" NUMERIC,
      discount NUMERIC,"taxRate" NUMERIC);
  ELSE
    v_subtotal := (v_existing->>'subtotal')::NUMERIC;
    v_discount := (v_existing->>'discount')::NUMERIC;
    v_tax := (v_existing->>'tax')::NUMERIC;
  END IF;
  v_total := v_subtotal-v_discount+v_tax;
  IF v_total < v_paid OR v_total::TEXT IN ('NaN','Infinity','-Infinity') THEN
    RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID';
  END IF;
  IF v_is_create THEN
    INSERT INTO public.sales_invoices (company_id,business_unit_id,customer_id,warehouse_id,
      custom_fields,sales_order_id,invoice_date,due_date,status,subtotal,discount_amount,tax_amount,
      total_amount,amount_paid,amount_due,billing_address_line1,billing_city,billing_state,
      billing_postal_code,billing_country,payment_terms,notes,created_by,updated_by)
    VALUES (p_company_id,p_business_unit_id,(v_header->>'customerId')::UUID,
      NULLIF(v_header->>'warehouseId','')::UUID,v_custom_fields,
      NULLIF(v_header->>'salesOrderId','')::UUID,(v_header->>'invoiceDate')::DATE,
      (v_header->>'dueDate')::DATE,'draft',v_subtotal,v_discount,v_tax,v_total,0,v_total,
      v_header->>'billingAddress',v_header->>'billingCity',v_header->>'billingState',
      v_header->>'billingPostalCode',v_header->>'billingCountry',v_header->>'paymentTerms',
      v_header->>'notes',p_user_id,p_user_id)
    RETURNING id,invoice_code INTO v_id,v_code;
  ELSE
    UPDATE public.sales_invoices SET customer_id = (v_header->>'customerId')::UUID,
      warehouse_id = NULLIF(v_header->>'warehouseId','')::UUID,custom_fields = v_custom_fields,
      invoice_date = (v_header->>'invoiceDate')::DATE,due_date = (v_header->>'dueDate')::DATE,
      subtotal = v_subtotal,discount_amount = v_discount,tax_amount = v_tax,total_amount = v_total,
      amount_due = v_total-v_paid,billing_address_line1 = v_header->>'billingAddress',
      billing_city = v_header->>'billingCity',billing_state = v_header->>'billingState',
      billing_postal_code = v_header->>'billingPostalCode',billing_country = v_header->>'billingCountry',
      payment_terms = v_header->>'paymentTerms',notes = v_header->>'notes',updated_by = p_user_id
    WHERE id = v_id AND company_id = p_company_id;
  END IF;
  IF v_lines IS NOT NULL THEN
    DELETE FROM public.sales_invoice_items WHERE invoice_id = v_id AND company_id = p_company_id;
    INSERT INTO public.sales_invoice_items (company_id,invoice_id,item_id,item_description,quantity,
      uom_id,pricing_tier,pricing_tier_name,rate,discount_percent,discount_amount,tax_percent,
      tax_amount,line_total,sort_order,created_by,updated_by)
    SELECT p_company_id,v_id,(line.value->>'itemId')::UUID,COALESCE(line.value->>'description',''),
      (line.value->>'quantity')::NUMERIC,(line.value->>'uomId')::UUID,
      NULLIF(line.value->>'pricingTier',''),NULLIF(line.value->>'pricingTierName',''),
      (line.value->>'unitPrice')::NUMERIC,COALESCE((line.value->>'discount')::NUMERIC,0),
      (line.value->>'quantity')::NUMERIC*(line.value->>'unitPrice')::NUMERIC
        *COALESCE((line.value->>'discount')::NUMERIC,0)/100,
      COALESCE((line.value->>'taxRate')::NUMERIC,0),
      (line.value->>'quantity')::NUMERIC*(line.value->>'unitPrice')::NUMERIC
        *(1-COALESCE((line.value->>'discount')::NUMERIC,0)/100)
        *COALESCE((line.value->>'taxRate')::NUMERIC,0)/100,
      (line.value->>'quantity')::NUMERIC*(line.value->>'unitPrice')::NUMERIC
        *(1-COALESCE((line.value->>'discount')::NUMERIC,0)/100)
        *(1+COALESCE((line.value->>'taxRate')::NUMERIC,0)/100),
      line.ordinality-1,p_user_id,p_user_id
    FROM jsonb_array_elements(v_lines) WITH ORDINALITY AS line(value,ordinality);
  END IF;
  -- Commission records are integrity data and commit with the invoice.
  v_employee_id := NULLIF(p_payload->>'primaryEmployeeId','')::UUID;
  SELECT customer_id INTO v_customer_id FROM public.sales_invoices
  WHERE id = v_id AND company_id = p_company_id;
  IF v_employee_id IS NULL AND v_is_create THEN
    SELECT customer.billing_city,customer.billing_state INTO v_city,v_state
    FROM public.customers customer
    WHERE customer.id = v_customer_id AND customer.company_id = p_company_id;
    IF NULLIF(v_city,'') IS NOT NULL OR NULLIF(v_state,'') IS NOT NULL THEN
      SELECT territory.employee_id INTO v_employee_id
      FROM public.employee_distribution_locations territory
      JOIN public.employees employee ON employee.id = territory.employee_id
        AND employee.company_id = p_company_id AND employee.is_active IS TRUE
        AND employee.deleted_at IS NULL
      WHERE territory.company_id = p_company_id AND territory.deleted_at IS NULL
        AND CASE WHEN NULLIF(v_city,'') IS NOT NULL THEN territory.city = v_city
          ELSE territory.region_state = v_state END
      ORDER BY territory.is_primary DESC NULLS LAST,territory.id LIMIT 1;
      IF v_employee_id IS NULL THEN
        SELECT employee.id INTO v_employee_id FROM public.employees employee
        WHERE employee.company_id = p_company_id AND employee.role = 'sales_agent'
          AND employee.is_active IS TRUE AND employee.deleted_at IS NULL
        ORDER BY employee.created_at,employee.id LIMIT 1;
      END IF;
    END IF;
  END IF;
  IF v_employee_id IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM public.employees employee
      WHERE employee.id = v_employee_id AND employee.company_id = p_company_id
        AND employee.is_active IS TRUE AND employee.deleted_at IS NULL) THEN
      RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID';
    END IF;
    INSERT INTO public.invoice_employees (company_id,invoice_id,employee_id,
      commission_split_percentage,commission_amount,created_by)
    SELECT p_company_id,v_id,employee.id,100,v_total*employee.commission_rate/100,p_user_id
    FROM public.employees employee WHERE employee.id = v_employee_id
    ON CONFLICT (invoice_id,employee_id) DO NOTHING;
  END IF;
  UPDATE public.invoice_employees commission
  SET commission_amount = v_total*employee.commission_rate/100*commission.commission_split_percentage/100
  FROM public.employees employee
  WHERE commission.invoice_id = v_id AND commission.company_id = p_company_id
    AND employee.id = commission.employee_id AND employee.company_id = p_company_id;
  SELECT COALESCE(SUM(commission_amount),0),COUNT(*) INTO v_commission,v_count
  FROM public.invoice_employees WHERE invoice_id = v_id AND company_id = p_company_id;
  UPDATE public.sales_invoices SET commission_total = v_commission,commission_split_count = v_count,
    primary_employee_id = COALESCE(v_employee_id,primary_employee_id)
  WHERE id = v_id AND company_id = p_company_id;
  RETURN CASE WHEN v_is_create THEN jsonb_build_object('id',v_id,'invoiceNumber',v_code)
    ELSE jsonb_build_object('success',TRUE) END;
EXCEPTION
  WHEN invalid_text_representation OR numeric_value_out_of_range OR invalid_datetime_format
    OR datetime_field_overflow OR invalid_parameter_value OR division_by_zero THEN
    RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID';
END $$;

CREATE OR REPLACE FUNCTION public.create_stock_entry_transaction(
  p_company_id UUID,p_business_unit_id UUID,p_user_id UUID,p_payload JSONB,
  p_pos_transaction_id UUID DEFAULT NULL,p_van_invoice_id UUID DEFAULT NULL
)
RETURNS JSONB LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp AS $$
DECLARE
  v_id UUID;
  v_code TEXT;
  v_type TEXT := p_payload->>'transactionType';
  v_warehouse_id UUID;
  v_location_id UUID;
  v_default_location_id UUID;
  v_lines JSONB;
  v_before JSONB;
  v_allocations JSONB;
  v_sign NUMERIC;
  v_date DATE;
BEGIN
  PERFORM public.assert_transaction_entry_context(p_company_id,p_business_unit_id,p_user_id,
    CASE WHEN p_pos_transaction_id IS NOT NULL THEN 'pos'
      WHEN p_van_invoice_id IS NOT NULL THEN 'van_sales' ELSE 'stock_transactions' END,'create');
  IF p_pos_transaction_id IS NOT NULL AND p_van_invoice_id IS NOT NULL THEN
    RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID';
  END IF;
  v_warehouse_id := NULLIF(p_payload->>'warehouseId','')::UUID;
  v_date := COALESCE((p_payload->>'transactionDate')::DATE,CURRENT_DATE);
  IF p_payload IS NULL OR jsonb_typeof(p_payload) <> 'object'
    OR octet_length(p_payload::TEXT) > 1000000
    OR p_payload - ARRAY['transactionType','transactionDate','warehouseId','fromLocationId',
      'toLocationId','referenceType','referenceId','referenceCode','notes','items'] <> '{}'::JSONB
    OR v_type NOT IN ('in','out') OR v_type IS NULL
    OR jsonb_typeof(p_payload->'items') IS DISTINCT FROM 'array'
    OR jsonb_array_length(p_payload->'items') NOT BETWEEN 1 AND 500
    OR length(COALESCE(p_payload->>'notes','')) > 10000
    OR EXISTS (SELECT 1 FROM jsonb_array_elements(p_payload->'items') line
      WHERE jsonb_typeof(line) <> 'object' OR line - ARRAY['itemId','quantity','uomId','unitCost',
        'batchNo','serialNo','expiryDate','notes'] <> '{}'::JSONB) THEN
    RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID';
  END IF;
  IF EXISTS (SELECT 1 FROM jsonb_to_recordset(p_payload->'items') AS line("itemId" UUID,
    quantity NUMERIC,"unitCost" NUMERIC)
    WHERE line."itemId" IS NULL OR line.quantity IS NULL OR line.quantity <= 0
      OR line.quantity > 1000000000 OR line.quantity::TEXT IN ('NaN','Infinity','-Infinity')
      OR COALESCE(line."unitCost",0) < 0 OR COALESCE(line."unitCost",0) > 1000000000000
      OR COALESCE(line."unitCost",0)::TEXT IN ('NaN','Infinity','-Infinity')
  ) THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID'; END IF;
  IF p_pos_transaction_id IS NOT NULL THEN
    PERFORM transaction.id FROM public.pos_transactions transaction
    WHERE transaction.id = p_pos_transaction_id AND transaction.company_id = p_company_id
      AND transaction.business_unit_id = p_business_unit_id AND transaction.cashier_id = p_user_id
      AND transaction.status = 'completed' FOR UPDATE;
    IF NOT FOUND OR v_type <> 'out' OR p_payload->>'referenceType' IS DISTINCT FROM 'pos_transaction'
      OR NULLIF(p_payload->>'referenceId','')::UUID IS DISTINCT FROM p_pos_transaction_id
      OR EXISTS (SELECT 1 FROM public.stock_transactions transaction
        WHERE transaction.company_id = p_company_id AND transaction.reference_type = 'pos_transaction'
          AND transaction.reference_id = p_pos_transaction_id AND transaction.deleted_at IS NULL)
      OR NOT EXISTS (SELECT 1 FROM public.sales_invoices invoice
        WHERE invoice.company_id = p_company_id AND invoice.business_unit_id = p_business_unit_id
          AND invoice.created_by = p_user_id AND invoice.status = 'paid' AND invoice.deleted_at IS NULL
          AND invoice.custom_fields->>'posTransactionId' = p_pos_transaction_id::TEXT
          AND invoice.warehouse_id = v_warehouse_id)
      OR EXISTS (
        WITH expected AS (
          SELECT line.item_id,item.uom_id,line.unit_price,SUM(line.quantity) quantity
          FROM public.pos_transaction_items line
          JOIN public.items item ON item.id = line.item_id AND item.company_id = p_company_id
            AND item.is_stock_item IS TRUE
          WHERE line.pos_transaction_id = p_pos_transaction_id
          GROUP BY line.item_id,item.uom_id,line.unit_price
        ), submitted AS (
          SELECT line."itemId" item_id,COALESCE(line."uomId",item.uom_id) uom_id,
            COALESCE(line."unitCost",0) unit_price,SUM(line.quantity) quantity
          FROM jsonb_to_recordset(p_payload->'items') AS line("itemId" UUID,"uomId" UUID,
            "unitCost" NUMERIC,quantity NUMERIC)
          JOIN public.items item ON item.id = line."itemId" AND item.company_id = p_company_id
          GROUP BY line."itemId",COALESCE(line."uomId",item.uom_id),COALESCE(line."unitCost",0)
        )
        SELECT 1 FROM expected FULL JOIN submitted
          ON submitted.item_id = expected.item_id AND submitted.uom_id = expected.uom_id
            AND submitted.unit_price = expected.unit_price
        WHERE expected.quantity IS DISTINCT FROM submitted.quantity
      ) THEN
      RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID';
    END IF;
  END IF;
  IF p_van_invoice_id IS NOT NULL THEN
    PERFORM invoice.id FROM public.sales_invoices invoice
    JOIN public.sales_orders source_order ON source_order.id=invoice.sales_order_id
      AND source_order.company_id=p_company_id AND source_order.business_unit_id=p_business_unit_id
      AND source_order.created_by=p_user_id AND source_order.deleted_at IS NULL
      AND source_order.status IN ('confirmed','invoiced')
    JOIN public.users actor ON actor.id=p_user_id AND actor.company_id=p_company_id
      AND actor.van_warehouse_id=invoice.warehouse_id
    WHERE invoice.id=p_van_invoice_id AND invoice.company_id=p_company_id
      AND invoice.business_unit_id=p_business_unit_id AND invoice.created_by=p_user_id
      AND invoice.status='paid' AND invoice.deleted_at IS NULL
      AND invoice.custom_fields->>'vanSale'='true' AND invoice.warehouse_id=v_warehouse_id
    FOR UPDATE OF invoice;
    IF NOT FOUND OR v_type<>'out' OR p_payload->>'referenceType' IS DISTINCT FROM 'sales_invoice'
      OR NULLIF(p_payload->>'referenceId','')::UUID IS DISTINCT FROM p_van_invoice_id
      OR EXISTS (SELECT 1 FROM public.stock_transactions transaction
        WHERE transaction.company_id=p_company_id AND transaction.reference_type='sales_invoice'
          AND transaction.reference_id=p_van_invoice_id AND transaction.deleted_at IS NULL)
      OR EXISTS (
        WITH expected AS (
          SELECT line.item_id,line.uom_id,line.rate unit_price,SUM(line.quantity) quantity
          FROM public.sales_invoice_items line
          JOIN public.items item ON item.id=line.item_id AND item.company_id=p_company_id AND item.is_stock_item IS TRUE
          WHERE line.invoice_id=p_van_invoice_id AND line.company_id=p_company_id AND line.deleted_at IS NULL
          GROUP BY line.item_id,line.uom_id,line.rate
        ), submitted AS (
          SELECT line."itemId" item_id,COALESCE(line."uomId",item.uom_id) uom_id,
            COALESCE(line."unitCost",0) unit_price,SUM(line.quantity) quantity
          FROM jsonb_to_recordset(p_payload->'items') AS line("itemId" UUID,"uomId" UUID,
            "unitCost" NUMERIC,quantity NUMERIC)
          JOIN public.items item ON item.id=line."itemId" AND item.company_id=p_company_id
          GROUP BY line."itemId",COALESCE(line."uomId",item.uom_id),COALESCE(line."unitCost",0)
        )
        SELECT 1 FROM expected FULL JOIN submitted ON submitted.item_id=expected.item_id
          AND submitted.uom_id=expected.uom_id AND submitted.unit_price=expected.unit_price
        WHERE expected.quantity IS DISTINCT FROM submitted.quantity
      ) THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID'; END IF;
  END IF;
  PERFORM public.assert_active_transaction_items(p_company_id,
    public.transaction_payload_item_ids(p_payload->'items'));
  PERFORM warehouse.id FROM public.warehouses warehouse
  WHERE warehouse.id = v_warehouse_id AND warehouse.company_id = p_company_id
    AND warehouse.business_unit_id = p_business_unit_id AND warehouse.is_active IS TRUE
    AND warehouse.deleted_at IS NULL FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID'; END IF;
  SELECT jsonb_agg(line.value || jsonb_build_object('uomId',
      COALESCE(NULLIF(line.value->>'uomId','')::UUID,item.uom_id),'ordinal',line.ordinality)
    ORDER BY line.ordinality)
  INTO v_lines FROM jsonb_array_elements(p_payload->'items') WITH ORDINALITY line(value,ordinality)
  JOIN public.items item ON item.id = (line.value->>'itemId')::UUID AND item.company_id = p_company_id;
  IF EXISTS (SELECT 1 FROM jsonb_to_recordset(v_lines) AS line("itemId" UUID,quantity NUMERIC,
    "uomId" UUID,"unitCost" NUMERIC)
    JOIN public.items item ON item.id = line."itemId"
    WHERE item.is_stock_item IS NOT TRUE OR line.quantity IS NULL OR line.quantity <= 0
      OR line.quantity > 1000000000 OR line.quantity::TEXT IN ('NaN','Infinity','-Infinity')
      OR COALESCE(line."unitCost",0) < 0 OR COALESCE(line."unitCost",0) > 1000000000000
      OR COALESCE(line."unitCost",0)::TEXT IN ('NaN','Infinity','-Infinity')
      OR NOT EXISTS (SELECT 1 FROM public.units_of_measure unit
        WHERE unit.id = line."uomId" AND unit.company_id = p_company_id
          AND unit.is_active IS TRUE AND unit.deleted_at IS NULL)
  ) THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID'; END IF;

  SELECT location.id INTO v_default_location_id FROM public.warehouse_locations location
  WHERE location.company_id = p_company_id AND location.warehouse_id = v_warehouse_id
    AND location.is_active IS TRUE AND location.is_storable IS TRUE AND location.deleted_at IS NULL
  ORDER BY location.code,location.id LIMIT 1;
  IF v_default_location_id IS NULL THEN
    -- Only first-use location creation serializes; normal checkouts do not lock the warehouse exclusively.
    PERFORM pg_advisory_xact_lock(hashtextextended('stock-entry-location:'||v_warehouse_id::TEXT,0));
    SELECT location.id INTO v_default_location_id FROM public.warehouse_locations location
    WHERE location.company_id = p_company_id AND location.warehouse_id = v_warehouse_id
      AND location.is_active IS TRUE AND location.is_storable IS TRUE AND location.deleted_at IS NULL
    ORDER BY location.code,location.id LIMIT 1;
    IF v_default_location_id IS NULL THEN
      INSERT INTO public.warehouse_locations (company_id,warehouse_id,name,location_type,
        is_pickable,is_storable,is_active,created_by,updated_by)
      VALUES (p_company_id,v_warehouse_id,'Main','bin',TRUE,TRUE,TRUE,p_user_id,p_user_id)
      RETURNING id INTO v_default_location_id;
    END IF;
  END IF;
  v_location_id := COALESCE(NULLIF(p_payload->>CASE WHEN v_type='in' THEN 'toLocationId'
    ELSE 'fromLocationId' END,'')::UUID,v_default_location_id);
  PERFORM location.id FROM public.warehouse_locations location
  WHERE location.id = v_location_id AND location.company_id = p_company_id
    AND location.warehouse_id = v_warehouse_id AND location.is_active IS TRUE
    AND location.is_storable IS TRUE AND location.deleted_at IS NULL FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID'; END IF;
  IF v_type = 'in' AND EXISTS (
    SELECT 1 FROM jsonb_to_recordset(v_lines) AS line("itemId" UUID,"batchNo" TEXT)
    JOIN public.item_batches batch ON batch.company_id=p_company_id AND batch.item_id=line."itemId"
      AND batch.warehouse_id=v_warehouse_id
      AND batch.batch_code=COALESCE(NULLIF(BTRIM(line."batchNo"),''),'UNTRACKED')
    LEFT JOIN public.item_batch_locations location ON location.company_id=p_company_id
      AND location.item_batch_id=batch.id AND location.location_id=v_location_id
    WHERE batch.deleted_at IS NOT NULL OR location.deleted_at IS NOT NULL
  ) THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID'; END IF;
  IF v_type = 'in' THEN
    INSERT INTO public.item_warehouse (company_id,item_id,warehouse_id,current_stock,reserved_stock,
      default_location_id,created_by,updated_by)
    SELECT p_company_id,line."itemId",v_warehouse_id,0,0,v_location_id,p_user_id,p_user_id
    FROM jsonb_to_recordset(v_lines) AS line("itemId" UUID) GROUP BY line."itemId"
    ON CONFLICT (company_id,item_id,warehouse_id) DO NOTHING;
  END IF;
  PERFORM stock.id FROM public.item_warehouse stock
  WHERE stock.company_id = p_company_id AND stock.warehouse_id = v_warehouse_id
    AND stock.item_id IN (SELECT line."itemId" FROM jsonb_to_recordset(v_lines) AS line("itemId" UUID))
  ORDER BY stock.item_id FOR UPDATE;
  IF EXISTS (
    SELECT 1 FROM (SELECT line."itemId",SUM(line.quantity) quantity
      FROM jsonb_to_recordset(v_lines) AS line("itemId" UUID,quantity NUMERIC) GROUP BY line."itemId") requested
    LEFT JOIN public.item_warehouse stock ON stock.company_id = p_company_id
      AND stock.warehouse_id = v_warehouse_id AND stock.item_id = requested."itemId"
      AND stock.deleted_at IS NULL AND stock.is_active IS TRUE
    WHERE stock.id IS NULL OR (v_type='out' AND COALESCE(stock.available_stock,0)<requested.quantity)
  ) THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INSUFFICIENT_STOCK'; END IF;
  SELECT jsonb_object_agg(stock.item_id::TEXT,COALESCE(stock.current_stock,0)) INTO v_before
  FROM public.item_warehouse stock
  WHERE stock.company_id = p_company_id AND stock.warehouse_id = v_warehouse_id
    AND stock.item_id IN (SELECT line."itemId" FROM jsonb_to_recordset(v_lines) AS line("itemId" UUID));
  v_sign := CASE WHEN v_type='in' THEN 1 ELSE -1 END;
  INSERT INTO public.stock_transactions (company_id,business_unit_id,transaction_type,
    transaction_date,warehouse_id,from_location_id,to_location_id,reference_type,reference_id,
    reference_code,status,notes,created_by,updated_by)
  VALUES (p_company_id,p_business_unit_id,v_type,v_date,v_warehouse_id,
    CASE WHEN v_type='out' THEN v_location_id ELSE NULL END,
    CASE WHEN v_type='in' THEN v_location_id ELSE NULL END,
    NULLIF(p_payload->>'referenceType',''),NULLIF(p_payload->>'referenceId','')::UUID,
    NULLIF(p_payload->>'referenceCode',''),'draft',p_payload->>'notes',p_user_id,p_user_id)
  RETURNING id,transaction_code INTO v_id,v_code;
  INSERT INTO public.stock_transaction_items (company_id,transaction_id,item_id,quantity,uom_id,
    unit_cost,total_cost,qty_before,qty_after,valuation_rate,stock_value_before,stock_value_after,
    posting_date,posting_time,batch_no,serial_no,expiry_date,notes,created_by,updated_by)
  SELECT p_company_id,v_id,line."itemId",line.quantity,line."uomId",COALESCE(line."unitCost",0),
    line.quantity*COALESCE(line."unitCost",0),
    (v_before->>line."itemId"::TEXT)::NUMERIC+v_sign*line.prior_quantity,
    (v_before->>line."itemId"::TEXT)::NUMERIC+v_sign*(line.prior_quantity+line.quantity),
    COALESCE(line."unitCost",0),
    ((v_before->>line."itemId"::TEXT)::NUMERIC+v_sign*line.prior_quantity)*COALESCE(line."unitCost",0),
    ((v_before->>line."itemId"::TEXT)::NUMERIC+v_sign*(line.prior_quantity+line.quantity))*COALESCE(line."unitCost",0),
    v_date,LOCALTIME,NULLIF(line."batchNo",''),NULLIF(line."serialNo",''),
    NULLIF(line."expiryDate",'')::DATE,line.notes,p_user_id,p_user_id
  FROM (SELECT entry."itemId",entry.quantity,entry."uomId",entry."unitCost",entry."batchNo",
      entry."serialNo",entry."expiryDate",entry.notes,
      COALESCE(SUM(entry.quantity) OVER (PARTITION BY entry."itemId" ORDER BY entry.ordinal
        ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING),0) prior_quantity
    FROM jsonb_to_recordset(v_lines) AS entry("itemId" UUID,quantity NUMERIC,"uomId" UUID,
      "unitCost" NUMERIC,"batchNo" TEXT,"serialNo" TEXT,"expiryDate" TEXT,notes TEXT,ordinal BIGINT)
  ) line;

  IF v_type='in' THEN
    INSERT INTO public.item_batches (company_id,item_id,warehouse_id,batch_code,received_at,
      qty_on_hand,qty_reserved,created_by,updated_by)
    SELECT p_company_id,line."itemId",v_warehouse_id,COALESCE(NULLIF(BTRIM(line."batchNo"),''),'UNTRACKED'),
      NOW(),SUM(line.quantity),0,p_user_id,p_user_id
    FROM jsonb_to_recordset(v_lines) AS line("itemId" UUID,quantity NUMERIC,"batchNo" TEXT)
    GROUP BY line."itemId",COALESCE(NULLIF(BTRIM(line."batchNo"),''),'UNTRACKED')
    ON CONFLICT (company_id,item_id,warehouse_id,batch_code) DO UPDATE
      SET qty_on_hand = item_batches.qty_on_hand+EXCLUDED.qty_on_hand,updated_by = p_user_id;
    INSERT INTO public.item_batch_locations (company_id,item_id,warehouse_id,location_id,item_batch_id,
      qty_on_hand,qty_reserved,created_by,updated_by)
    SELECT p_company_id,line."itemId",v_warehouse_id,v_location_id,batch.id,SUM(line.quantity),0,p_user_id,p_user_id
    FROM jsonb_to_recordset(v_lines) AS line("itemId" UUID,quantity NUMERIC,"batchNo" TEXT)
    JOIN public.item_batches batch ON batch.company_id = p_company_id AND batch.item_id = line."itemId"
      AND batch.warehouse_id = v_warehouse_id
      AND batch.batch_code = COALESCE(NULLIF(BTRIM(line."batchNo"),''),'UNTRACKED')
      AND batch.deleted_at IS NULL
    GROUP BY line."itemId",batch.id
    ON CONFLICT (company_id,item_id,warehouse_id,location_id,item_batch_id) DO UPDATE
      SET qty_on_hand = item_batch_locations.qty_on_hand+EXCLUDED.qty_on_hand,updated_by = p_user_id;
  ELSE
    PERFORM batch.id FROM public.item_batches batch
    WHERE batch.company_id = p_company_id AND batch.warehouse_id = v_warehouse_id
      AND batch.deleted_at IS NULL
      AND batch.item_id IN (SELECT line."itemId" FROM jsonb_to_recordset(v_lines) AS line("itemId" UUID))
    ORDER BY batch.id FOR UPDATE;
    PERFORM location.id FROM public.item_batch_locations location
    WHERE location.company_id = p_company_id AND location.warehouse_id = v_warehouse_id
      AND location.deleted_at IS NULL
      AND (p_pos_transaction_id IS NOT NULL OR p_van_invoice_id IS NOT NULL OR location.location_id = v_location_id)
      AND location.item_id IN (SELECT line."itemId" FROM jsonb_to_recordset(v_lines) AS line("itemId" UUID))
    ORDER BY location.item_batch_id,location.id FOR UPDATE;
    WITH requested AS (
      SELECT line."itemId" item_id,SUM(line.quantity) quantity
      FROM jsonb_to_recordset(v_lines) AS line("itemId" UUID,quantity NUMERIC) GROUP BY line."itemId"
    ), candidates AS (
      SELECT location.id,location.item_batch_id,location.item_id,requested.quantity,
        GREATEST(location.qty_on_hand-location.qty_reserved,0) available,
        COALESCE(SUM(GREATEST(location.qty_on_hand-location.qty_reserved,0)) OVER (
          PARTITION BY location.item_id ORDER BY batch.received_at,location.created_at,location.id
          ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING),0) prior_quantity
      FROM public.item_batch_locations location
      JOIN requested ON requested.item_id = location.item_id
      JOIN public.item_batches batch ON batch.id = location.item_batch_id AND batch.deleted_at IS NULL
      WHERE location.company_id = p_company_id AND location.warehouse_id = v_warehouse_id
        AND location.deleted_at IS NULL
        AND (p_pos_transaction_id IS NOT NULL OR p_van_invoice_id IS NOT NULL OR location.location_id = v_location_id)
    )
    SELECT COALESCE(jsonb_agg(jsonb_build_object('id',candidate.id,'batchId',candidate.item_batch_id,
      'itemId',candidate.item_id,'quantity',LEAST(candidate.available,
        GREATEST(candidate.quantity-candidate.prior_quantity,0)))),'[]'::JSONB)
    INTO v_allocations FROM candidates candidate
    WHERE LEAST(candidate.available,GREATEST(candidate.quantity-candidate.prior_quantity,0)) > 0;
    IF EXISTS (
      SELECT 1 FROM (SELECT line."itemId",SUM(line.quantity) quantity
        FROM jsonb_to_recordset(v_lines) AS line("itemId" UUID,quantity NUMERIC) GROUP BY line."itemId") requested
      LEFT JOIN (SELECT allocation."itemId",SUM(allocation.quantity) quantity
        FROM jsonb_to_recordset(v_allocations) AS allocation("itemId" UUID,quantity NUMERIC)
        GROUP BY allocation."itemId") allocated ON allocated."itemId" = requested."itemId"
      WHERE COALESCE(allocated.quantity,0) < requested.quantity
    ) THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INSUFFICIENT_STOCK'; END IF;
    UPDATE public.item_batch_locations location
    SET qty_on_hand = location.qty_on_hand-allocation.quantity,updated_by = p_user_id
    FROM jsonb_to_recordset(v_allocations) AS allocation(id UUID,quantity NUMERIC)
    WHERE location.id = allocation.id AND location.company_id = p_company_id;
    UPDATE public.item_batches batch SET qty_on_hand = batch.qty_on_hand-allocation.quantity,
      updated_by = p_user_id
    FROM (SELECT allocation."batchId",SUM(allocation.quantity) quantity
      FROM jsonb_to_recordset(v_allocations) AS allocation("batchId" UUID,quantity NUMERIC)
      GROUP BY allocation."batchId") allocation
    WHERE batch.id = allocation."batchId" AND batch.company_id = p_company_id;
  END IF;
  UPDATE public.item_warehouse stock
  SET current_stock = stock.current_stock+v_sign*requested.quantity,updated_by = p_user_id
  FROM (SELECT line."itemId",SUM(line.quantity) quantity
    FROM jsonb_to_recordset(v_lines) AS line("itemId" UUID,quantity NUMERIC) GROUP BY line."itemId") requested
  WHERE stock.company_id = p_company_id AND stock.warehouse_id = v_warehouse_id
    AND stock.item_id = requested."itemId";
  UPDATE public.stock_transactions SET status='posted',updated_by=p_user_id WHERE id=v_id;
  RETURN jsonb_build_object('id',v_id,'transactionCode',v_code,
    'message','Stock transaction created successfully');
EXCEPTION
  WHEN invalid_text_representation OR numeric_value_out_of_range OR invalid_datetime_format
    OR datetime_field_overflow OR invalid_parameter_value OR division_by_zero THEN
    RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID';
END $$;

CREATE OR REPLACE FUNCTION public.checkout_pos_transaction(
  p_company_id UUID,p_business_unit_id UUID,p_user_id UUID,p_payload JSONB
)
RETURNS JSONB LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp AS $$
DECLARE
  v_id UUID;
  v_code TEXT;
  v_now TIMESTAMPTZ := NOW();
  v_customer_id UUID;
  v_customer_name TEXT;
  v_payment_terms TEXT;
  v_warehouse_id UUID;
  v_cashier_name TEXT;
  v_items JSONB;
  v_stock_items JSONB;
  v_payments JSONB := p_payload->'payments';
  v_subtotal NUMERIC;
  v_discount NUMERIC;
  v_tax NUMERIC;
  v_total NUMERIC;
  v_paid NUMERIC;
  v_stock_result JSONB;
  v_stock_id UUID;
  v_invoice_id UUID;
  v_invoice_code TEXT;
  v_sale_journal_id UUID;
  v_cogs_journal_id UUID;
  v_cogs NUMERIC;
  v_accounts JSONB;
  v_response_items JSONB;
  v_response_payments JSONB;
  v_invoice_payment_ids JSONB;
  v_invoice_payment_codes JSONB;
BEGIN
  PERFORM public.assert_transaction_entry_context(p_company_id,p_business_unit_id,p_user_id,'pos','create');
  v_warehouse_id := NULLIF(p_payload->>'warehouseId','')::UUID;
  v_customer_id := NULLIF(p_payload->>'customerId','')::UUID;
  IF p_payload IS NULL OR jsonb_typeof(p_payload) <> 'object'
    OR octet_length(p_payload::TEXT) > 1000000
    OR p_payload - ARRAY['customerId','warehouseId','items','payments','notes'] <> '{}'::JSONB
    OR jsonb_typeof(p_payload->'items') IS DISTINCT FROM 'array'
    OR jsonb_array_length(p_payload->'items') NOT BETWEEN 1 AND 500
    OR jsonb_typeof(v_payments) IS DISTINCT FROM 'array' OR jsonb_array_length(v_payments) NOT BETWEEN 1 AND 100
    OR length(COALESCE(p_payload->>'notes','')) > 10000
    OR EXISTS (SELECT 1 FROM jsonb_array_elements(p_payload->'items') line
      WHERE jsonb_typeof(line) <> 'object' OR line - ARRAY['itemId','itemCode','itemName','quantity',
        'pricingTier','pricingTierName','unitPrice','discount'] <> '{}'::JSONB)
    OR EXISTS (SELECT 1 FROM jsonb_array_elements(v_payments) payment
      WHERE jsonb_typeof(payment) <> 'object' OR payment - ARRAY['method','amount','reference'] <> '{}'::JSONB)
  THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID'; END IF;
  -- This share lock is held through every sale, inventory, invoice and accounting write.
  PERFORM public.assert_active_transaction_items(p_company_id,
    public.transaction_payload_item_ids(p_payload->'items'));
  IF EXISTS (SELECT 1 FROM jsonb_to_recordset(p_payload->'items') AS line("itemId" UUID,
      quantity NUMERIC,"unitPrice" NUMERIC,discount NUMERIC)
    WHERE line."itemId" IS NULL OR line.quantity IS NULL OR line.quantity <= 0
      OR line.quantity > 1000000000 OR line.quantity::TEXT IN ('NaN','Infinity','-Infinity')
      OR line."unitPrice" IS NULL OR line."unitPrice" < 0 OR line."unitPrice" > 1000000000000
      OR line."unitPrice"::TEXT IN ('NaN','Infinity','-Infinity')
      OR COALESCE(line.discount,0) < 0 OR COALESCE(line.discount,0) > 1000000000000
      OR COALESCE(line.discount,0)::TEXT IN ('NaN','Infinity','-Infinity'))
    OR EXISTS (SELECT 1 FROM jsonb_to_recordset(v_payments) AS payment(method TEXT,amount NUMERIC,reference TEXT)
      WHERE payment.method IS NULL OR payment.method NOT IN ('cash','credit_card','debit_card','gcash','paymaya')
        OR payment.amount IS NULL OR payment.amount <= 0 OR payment.amount > 1000000000000
        OR payment.amount::TEXT IN ('NaN','Infinity','-Infinity') OR length(COALESCE(payment.reference,''))>100)
  THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID'; END IF;
  SELECT COALESCE(v_warehouse_id,actor.van_warehouse_id),
    COALESCE(NULLIF(BTRIM(CONCAT_WS(' ',actor.first_name,actor.last_name)),''),'Unknown')
  INTO v_warehouse_id,v_cashier_name FROM public.users actor WHERE actor.id=p_user_id;
  IF NOT EXISTS (SELECT 1 FROM public.warehouses warehouse
    WHERE warehouse.id = v_warehouse_id AND warehouse.company_id = p_company_id
      AND warehouse.business_unit_id = p_business_unit_id AND warehouse.is_active IS TRUE
      AND warehouse.deleted_at IS NULL) THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID'; END IF;
  SELECT jsonb_agg(line.value || jsonb_build_object('id',gen_random_uuid(),'ordinal',line.ordinality,
      'discount',LEAST(COALESCE((line.value->>'discount')::NUMERIC,0),
        (line.value->>'quantity')::NUMERIC*(line.value->>'unitPrice')::NUMERIC),
      'lineTotal',ROUND((line.value->>'quantity')::NUMERIC*(line.value->>'unitPrice')::NUMERIC
        -LEAST(COALESCE((line.value->>'discount')::NUMERIC,0),
          (line.value->>'quantity')::NUMERIC*(line.value->>'unitPrice')::NUMERIC),2)) ORDER BY line.ordinality)
  INTO v_items FROM jsonb_array_elements(p_payload->'items') WITH ORDINALITY line(value,ordinality);
  SELECT ROUND(SUM(line.quantity*line."unitPrice"),2),ROUND(SUM(line.discount),2)
  INTO v_subtotal,v_discount FROM jsonb_to_recordset(v_items) AS line(quantity NUMERIC,"unitPrice" NUMERIC,discount NUMERIC);
  v_total := ROUND(v_subtotal-v_discount,2);
  v_tax := ROUND(v_total-v_total/1.12,2);
  SELECT SUM(payment.amount) INTO v_paid FROM jsonb_to_recordset(v_payments) AS payment(amount NUMERIC);
  IF v_total <= 0 OR v_paid < v_total THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID'; END IF;

  IF v_customer_id IS NULL THEN
    SELECT customer.id,customer.customer_name,customer.payment_terms
    INTO v_customer_id,v_customer_name,v_payment_terms FROM public.customers customer
    WHERE customer.company_id=p_company_id AND customer.customer_code='WALK-IN' AND customer.deleted_at IS NULL;
    IF v_customer_id IS NULL THEN
      INSERT INTO public.customers (company_id,customer_code,customer_name,customer_type,payment_terms,
        credit_limit,is_active,created_by,updated_by)
      VALUES (p_company_id,'WALK-IN','Walk-in Customer','individual','cash',0,TRUE,p_user_id,p_user_id)
      ON CONFLICT (company_id,customer_code) DO NOTHING;
      SELECT customer.id,customer.customer_name,customer.payment_terms
      INTO v_customer_id,v_customer_name,v_payment_terms FROM public.customers customer
      WHERE customer.company_id=p_company_id AND customer.customer_code='WALK-IN' AND customer.deleted_at IS NULL;
    END IF;
  ELSE
    SELECT customer.customer_name,customer.payment_terms INTO v_customer_name,v_payment_terms
    FROM public.customers customer WHERE customer.id=v_customer_id AND customer.company_id=p_company_id
      AND customer.deleted_at IS NULL;
    IF NOT FOUND THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID'; END IF;
  END IF;
  IF v_customer_id IS NULL THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID'; END IF;
  INSERT INTO public.pos_transactions (company_id,business_unit_id,transaction_date,customer_id,
    customer_name,subtotal,total_discount,tax_rate,total_tax,total_amount,amount_paid,change_amount,
    status,cashier_id,cashier_name,notes,created_by,updated_by)
  VALUES (p_company_id,p_business_unit_id,v_now,v_customer_id,v_customer_name,v_subtotal,v_discount,
    12,v_tax,v_total,v_paid,v_paid-v_total,'completed',p_user_id,v_cashier_name,p_payload->>'notes',p_user_id,p_user_id)
  RETURNING id,transaction_code INTO v_id,v_code;
  INSERT INTO public.pos_transaction_items (id,pos_transaction_id,item_id,item_code,item_name,
    quantity,pricing_tier,pricing_tier_name,unit_price,discount,line_total)
  SELECT line.id,v_id,line."itemId",item.item_code,item.item_name,line.quantity,
    NULLIF(line."pricingTier",''),NULLIF(line."pricingTierName",''),line."unitPrice",line.discount,line."lineTotal"
  FROM jsonb_to_recordset(v_items) AS line(id UUID,"itemId" UUID,quantity NUMERIC,"pricingTier" TEXT,
    "pricingTierName" TEXT,"unitPrice" NUMERIC,discount NUMERIC,"lineTotal" NUMERIC,ordinal BIGINT)
  JOIN public.items item ON item.id=line."itemId" AND item.company_id=p_company_id ORDER BY line.ordinal;
  INSERT INTO public.pos_transaction_payments (pos_transaction_id,payment_method,amount,reference)
  SELECT v_id,payment.method,payment.amount,payment.reference
  FROM jsonb_to_recordset(v_payments) AS payment(method TEXT,amount NUMERIC,reference TEXT);



  INSERT INTO public.sales_invoices (company_id,business_unit_id,customer_id,warehouse_id,
    invoice_date,due_date,status,subtotal,discount_amount,tax_amount,total_amount,amount_paid,
    amount_due,payment_terms,notes,custom_fields,created_by,updated_by)
  VALUES (p_company_id,p_business_unit_id,v_customer_id,v_warehouse_id,v_now::DATE,v_now::DATE,'paid',
    v_subtotal,v_discount,v_tax,v_total,v_total,0,COALESCE(v_payment_terms,'cash'),
    COALESCE(p_payload->>'notes','POS invoice for '||v_code),
    jsonb_build_object('posTransactionId',v_id,'posTransactionCode',v_code),p_user_id,p_user_id)
  RETURNING id,invoice_code INTO v_invoice_id,v_invoice_code;
  INSERT INTO public.sales_invoice_items (company_id,invoice_id,item_id,item_description,quantity,
    uom_id,pricing_tier,pricing_tier_name,rate,discount_percent,discount_amount,tax_percent,tax_amount,
    line_total,sort_order,created_by,updated_by)
  SELECT p_company_id,v_invoice_id,line."itemId",item.item_name,line.quantity,item.uom_id,
    NULLIF(line."pricingTier",''),NULLIF(line."pricingTierName",''),line."unitPrice",
    CASE WHEN line.quantity*line."unitPrice">0 THEN line.discount/(line.quantity*line."unitPrice")*100 ELSE 0 END,
    line.discount,12,ROUND(line."lineTotal"-line."lineTotal"/1.12,2),line."lineTotal",line.ordinal-1,p_user_id,p_user_id
  FROM jsonb_to_recordset(v_items) AS line("itemId" UUID,quantity NUMERIC,"unitPrice" NUMERIC,
    discount NUMERIC,"lineTotal" NUMERIC,"pricingTier" TEXT,"pricingTierName" TEXT,ordinal BIGINT)
  JOIN public.items item ON item.id=line."itemId" AND item.company_id=p_company_id ORDER BY line.ordinal;
  SELECT jsonb_agg(jsonb_build_object('itemId',line."itemId",'quantity',line.quantity,
    'uomId',item.uom_id,'unitCost',line."unitPrice") ORDER BY line.ordinal)
  INTO v_stock_items FROM jsonb_to_recordset(v_items) AS line("itemId" UUID,quantity NUMERIC,"unitPrice" NUMERIC,ordinal BIGINT)
  JOIN public.items item ON item.id=line."itemId" AND item.company_id=p_company_id AND item.is_stock_item IS TRUE;
  IF v_stock_items IS NOT NULL THEN
    v_stock_result := public.create_stock_entry_transaction(p_company_id,p_business_unit_id,p_user_id,
      jsonb_build_object('transactionType','out','transactionDate',v_now::DATE,'warehouseId',v_warehouse_id,
        'referenceType','pos_transaction','referenceId',v_id,'referenceCode',v_code,
        'notes','POS Sale - '||v_code,'items',v_stock_items),v_id);
    v_stock_id := (v_stock_result->>'id')::UUID;
  END IF;

  WITH payments AS (
    SELECT payment.value->>'method' method,(payment.value->>'amount')::NUMERIC amount,
      payment.value->>'reference' reference,payment.ordinality,
      COALESCE(SUM((payment.value->>'amount')::NUMERIC) OVER (ORDER BY payment.ordinality
        ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING),0) prior_amount
    FROM jsonb_array_elements(v_payments) WITH ORDINALITY payment(value,ordinality)
  )
  INSERT INTO public.invoice_payments (company_id,business_unit_id,invoice_id,payment_date,
    amount,payment_method,reference,notes,created_by,updated_by)
  SELECT p_company_id,p_business_unit_id,v_invoice_id,v_now::DATE,
    LEAST(payment.amount,GREATEST(v_total-payment.prior_amount,0)),
    CASE payment.method WHEN 'paymaya' THEN 'maya' WHEN 'debit_card' THEN 'other' ELSE payment.method END,
    COALESCE(NULLIF(payment.reference,''),'POS '||v_code),'POS payment for '||v_code,p_user_id,p_user_id
  FROM payments payment WHERE LEAST(payment.amount,GREATEST(v_total-payment.prior_amount,0))>0
  ORDER BY payment.ordinality;

  SELECT jsonb_object_agg(account.account_number,account.id) INTO v_accounts
  FROM public.accounts account WHERE account.company_id=p_company_id AND account.is_active IS TRUE
    AND account.deleted_at IS NULL AND account.account_number IN ('A-1000','R-4000','L-2100','C-5000','A-1200');
  IF v_accounts IS NULL OR NOT v_accounts ?& ARRAY['A-1000','R-4000'] OR (v_tax>0 AND NOT v_accounts ? 'L-2100') THEN
    RAISE EXCEPTION 'TRANSACTION_ENTRY_ACCOUNTING_UNAVAILABLE';
  END IF;
  INSERT INTO public.journal_entries (company_id,business_unit_id,posting_date,reference_type,
    reference_id,reference_code,description,status,source_module,total_debit,total_credit,
    posted_at,posted_by,created_by,updated_by)
  VALUES (p_company_id,p_business_unit_id,v_now::DATE,'pos_transaction',v_id,v_code,'POS Sale - '||v_code,
    'posted','POS',v_total,v_total,v_now,p_user_id,p_user_id,p_user_id) RETURNING id INTO v_sale_journal_id;
  INSERT INTO public.journal_lines (company_id,journal_entry_id,account_id,debit,credit,description,line_number,created_by)
  SELECT p_company_id,v_sale_journal_id,(v_accounts->>line.account_number)::UUID,line.debit,line.credit,
    line.description||v_code,line.ordinal,p_user_id
  FROM (VALUES ('A-1000',v_total,0::NUMERIC,'Cash received - POS ',1),
    ('R-4000',0::NUMERIC,v_total-v_tax,'Sales revenue - POS ',2),
    ('L-2100',0::NUMERIC,v_tax,'Sales tax collected - POS ',3))
    line(account_number,debit,credit,description,ordinal)
  WHERE line.debit>0 OR line.credit>0;
  SELECT COALESCE(SUM(total_cost),0) INTO v_cogs FROM public.stock_transaction_items
  WHERE transaction_id=v_stock_id AND company_id=p_company_id;
  IF v_cogs>0 THEN
    IF NOT v_accounts ?& ARRAY['C-5000','A-1200'] THEN
      RAISE EXCEPTION 'TRANSACTION_ENTRY_ACCOUNTING_UNAVAILABLE';
    END IF;
    INSERT INTO public.journal_entries (company_id,business_unit_id,posting_date,reference_type,
      reference_id,reference_code,description,status,source_module,total_debit,total_credit,
      posted_at,posted_by,created_by,updated_by)
    VALUES (p_company_id,p_business_unit_id,v_now::DATE,'pos_transaction',v_id,v_code,'COGS - POS Sale '||v_code,
      'posted','COGS',v_cogs,v_cogs,v_now,p_user_id,p_user_id,p_user_id) RETURNING id INTO v_cogs_journal_id;
    INSERT INTO public.journal_lines (company_id,journal_entry_id,account_id,debit,credit,description,line_number,created_by)
    VALUES (p_company_id,v_cogs_journal_id,(v_accounts->>'C-5000')::UUID,v_cogs,0,'COGS - POS '||v_code,1,p_user_id),
      (p_company_id,v_cogs_journal_id,(v_accounts->>'A-1200')::UUID,0,v_cogs,'Inventory reduction - POS '||v_code,2,p_user_id);
  END IF;
  SELECT jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id',line.id,'itemId',line.item_id,
    'itemCode',line.item_code,'itemName',line.item_name,'quantity',line.quantity,'pricingTier',line.pricing_tier,
    'pricingTierName',line.pricing_tier_name,'unitPrice',line.unit_price,'discount',line.discount,
    'lineTotal',line.line_total)) ORDER BY source.ordinal)
  INTO v_response_items FROM public.pos_transaction_items line
  JOIN jsonb_to_recordset(v_items) AS source(id UUID,ordinal BIGINT) ON source.id=line.id
  WHERE line.pos_transaction_id=v_id;
  SELECT jsonb_agg(jsonb_strip_nulls(jsonb_build_object('method',payment.payment_method,'amount',payment.amount,
    'reference',payment.reference)) ORDER BY payment.created_at,payment.id)
  INTO v_response_payments FROM public.pos_transaction_payments payment WHERE payment.pos_transaction_id=v_id;
  SELECT jsonb_agg(payment.id ORDER BY payment.payment_code),jsonb_agg(payment.payment_code ORDER BY payment.payment_code)
  INTO v_invoice_payment_ids,v_invoice_payment_codes FROM public.invoice_payments payment
  WHERE payment.invoice_id=v_invoice_id AND payment.company_id=p_company_id;
  RETURN jsonb_build_object('data',jsonb_build_object('id',v_id,'companyId',p_company_id,
    'transactionNumber',v_code,'transactionDate',v_now,'customerId',v_customer_id,'customerName',v_customer_name,
    'items',v_response_items,'subtotal',v_subtotal,'totalDiscount',v_discount,'taxRate',12,'totalTax',v_tax,
    'totalAmount',v_total,'payments',v_response_payments,'amountPaid',v_paid,'changeAmount',v_paid-v_total,
    'status','completed','cashierId',p_user_id,'cashierName',v_cashier_name,'notes',p_payload->>'notes',
    'createdAt',v_now,'updatedAt',v_now),
    'integrations',jsonb_strip_nulls(jsonb_build_object('stockTransactionId',v_stock_id,
      'saleJournalEntryId',v_sale_journal_id,'cogsJournalEntryId',v_cogs_journal_id,
      'salesInvoiceId',v_invoice_id,'salesInvoiceNumber',v_invoice_code,
      'invoicePaymentIds',v_invoice_payment_ids,'invoicePaymentCodes',v_invoice_payment_codes)));
EXCEPTION
  WHEN invalid_text_representation OR numeric_value_out_of_range OR invalid_datetime_format
    OR datetime_field_overflow OR invalid_parameter_value OR division_by_zero THEN
    RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID';
END $$;

CREATE OR REPLACE FUNCTION public.process_van_sale_transaction(
  p_company_id UUID,p_business_unit_id UUID,p_user_id UUID,p_payload JSONB
)
RETURNS JSONB LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp AS $$
DECLARE
  v_order_id UUID;
  v_order_code TEXT;
  v_invoice_id UUID;
  v_invoice_code TEXT;
  v_customer_id UUID;
  v_warehouse_id UUID;
  v_assigned_warehouse_id UUID;
  v_employee_id UUID;
  v_lines JSONB := p_payload->'lineItems';
  v_payments JSONB;
  v_stock_lines JSONB;
  v_stock_result JSONB;
  v_subtotal NUMERIC;
  v_discount NUMERIC;
  v_tax NUMERIC;
  v_total NUMERIC;
  v_paid NUMERIC;
  v_cogs NUMERIC;
  v_commission NUMERIC := 0;
  v_city TEXT;
  v_state TEXT;
  v_accounts JSONB;
  v_invoice_journal_id UUID;
  v_cogs_journal_id UUID;
  v_payment_ids JSONB;
  v_payment_codes JSONB;
  v_response_payments JSONB;
BEGIN
  PERFORM public.assert_transaction_entry_context(p_company_id,p_business_unit_id,p_user_id,'van_sales','create');
  IF p_payload IS NULL OR jsonb_typeof(p_payload) IS DISTINCT FROM 'object'
    OR octet_length(p_payload::TEXT)>1000000
    OR p_payload-ARRAY['customerId','warehouseId','lineItems','payments','notes']<>'{}'::JSONB
    OR jsonb_typeof(v_lines) IS DISTINCT FROM 'array' OR jsonb_array_length(v_lines) NOT BETWEEN 1 AND 500
    OR jsonb_typeof(p_payload->'payments') IS DISTINCT FROM 'array'
    OR jsonb_array_length(p_payload->'payments') NOT BETWEEN 1 AND 100
    OR length(COALESCE(p_payload->>'notes',''))>10000
    OR EXISTS (SELECT 1 FROM jsonb_array_elements(v_lines) line
      WHERE jsonb_typeof(line) IS DISTINCT FROM 'object'
        OR line-ARRAY['itemId','description','quantity','uomId','unitPrice','discount']<>'{}'::JSONB)
    OR EXISTS (SELECT 1 FROM jsonb_array_elements(p_payload->'payments') payment
      WHERE jsonb_typeof(payment) IS DISTINCT FROM 'object'
        OR payment-ARRAY['paymentMethod','amount','reference']<>'{}'::JSONB)
  THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID'; END IF;
  v_customer_id := NULLIF(p_payload->>'customerId','')::UUID;
  v_warehouse_id := NULLIF(p_payload->>'warehouseId','')::UUID;
  SELECT actor.van_warehouse_id,actor.employee_id INTO v_assigned_warehouse_id,v_employee_id
  FROM public.users actor WHERE actor.id=p_user_id AND actor.company_id=p_company_id
    AND actor.is_active IS TRUE AND actor.deleted_at IS NULL FOR SHARE;
  IF v_assigned_warehouse_id IS NULL OR v_assigned_warehouse_id IS DISTINCT FROM v_warehouse_id THEN
    RAISE EXCEPTION 'TRANSACTION_ENTRY_FORBIDDEN';
  END IF;
  PERFORM warehouse.id FROM public.warehouses warehouse
  WHERE warehouse.id=v_warehouse_id AND warehouse.company_id=p_company_id
    AND warehouse.business_unit_id=p_business_unit_id AND warehouse.is_active IS TRUE
    AND warehouse.deleted_at IS NULL FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID'; END IF;
  PERFORM customer.id FROM public.customers customer
  WHERE customer.id=v_customer_id AND customer.company_id=p_company_id AND customer.deleted_at IS NULL FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID'; END IF;
  PERFORM public.assert_active_transaction_items(p_company_id,public.transaction_payload_item_ids(v_lines));
  IF EXISTS (SELECT 1 FROM jsonb_to_recordset(v_lines) AS line("itemId" UUID,description TEXT,
    quantity NUMERIC,"uomId" UUID,"unitPrice" NUMERIC,discount NUMERIC)
    WHERE line."itemId" IS NULL OR line.quantity IS NULL OR line.quantity<=0 OR line.quantity>1000000000
      OR line.quantity::TEXT IN ('NaN','Infinity','-Infinity')
      OR line."unitPrice" IS NULL OR line."unitPrice"<0 OR line."unitPrice">1000000000000
      OR line."unitPrice"::TEXT IN ('NaN','Infinity','-Infinity')
      OR COALESCE(line.discount,0) NOT BETWEEN 0 AND 100
      OR length(COALESCE(line.description,''))>10000
      OR NOT EXISTS (SELECT 1 FROM public.units_of_measure unit WHERE unit.id=line."uomId"
        AND unit.company_id=p_company_id AND unit.is_active IS TRUE AND unit.deleted_at IS NULL))
    OR EXISTS (SELECT 1 FROM jsonb_to_recordset(p_payload->'payments') AS payment("paymentMethod" TEXT,
      amount NUMERIC,reference TEXT)
      WHERE payment."paymentMethod" IS NULL
        OR payment."paymentMethod" NOT IN ('cash','check','credit_card','bank_transfer','gcash','paymaya','other')
        OR payment.amount IS NULL OR payment.amount<=0 OR payment.amount>1000000000000
        OR payment.amount::TEXT IN ('NaN','Infinity','-Infinity') OR length(COALESCE(payment.reference,''))>255)
  THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID'; END IF;
  SELECT SUM(line.quantity*line."unitPrice"),
    SUM(line.quantity*line."unitPrice"*COALESCE(line.discount,0)/100),
    SUM(line.quantity*line."unitPrice"*(1-COALESCE(line.discount,0)/100)*12/100)
  INTO v_subtotal,v_discount,v_tax
  FROM jsonb_to_recordset(v_lines) AS line(quantity NUMERIC,"unitPrice" NUMERIC,discount NUMERIC);
  v_total := v_subtotal-v_discount+v_tax;
  SELECT SUM(payment.amount) INTO v_paid
  FROM jsonb_to_recordset(p_payload->'payments') AS payment(amount NUMERIC);
  -- Preserve the existing van screen's exclusive VAT math and one-cent rounded-payment tolerance.
  IF v_total<=0 OR ABS(ROUND(v_paid,2)-ROUND(v_total,2))>0.01 THEN
    RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID';
  END IF;
  SELECT jsonb_agg(payment.value||jsonb_build_object('id',gen_random_uuid(),
    'journalId',gen_random_uuid(),'ordinal',payment.ordinality,
    'paymentMethod',CASE WHEN payment.value->>'paymentMethod'='paymaya' THEN 'maya'
      ELSE payment.value->>'paymentMethod' END) ORDER BY payment.ordinality)
  INTO v_payments FROM jsonb_array_elements(p_payload->'payments') WITH ORDINALITY payment(value,ordinality);
  INSERT INTO public.sales_orders (company_id,business_unit_id,order_date,customer_id,
    expected_delivery_date,status,subtotal,discount_amount,tax_amount,total_amount,payment_terms,
    notes,created_by,updated_by)
  VALUES (p_company_id,p_business_unit_id,CURRENT_DATE,v_customer_id,CURRENT_DATE,'confirmed',
    v_subtotal,v_discount,v_tax,v_total,'Cash',COALESCE(p_payload->>'notes','Van sales order'),p_user_id,p_user_id)
  RETURNING id,order_code INTO v_order_id,v_order_code;
  INSERT INTO public.sales_order_items (company_id,order_id,item_id,item_description,quantity,uom_id,
    rate,discount_percent,discount_amount,tax_percent,tax_amount,line_total,sort_order,created_by,updated_by)
  SELECT p_company_id,v_order_id,(line.value->>'itemId')::UUID,line.value->>'description',
    (line.value->>'quantity')::NUMERIC,(line.value->>'uomId')::UUID,(line.value->>'unitPrice')::NUMERIC,
    COALESCE((line.value->>'discount')::NUMERIC,0),
    (line.value->>'quantity')::NUMERIC*(line.value->>'unitPrice')::NUMERIC*COALESCE((line.value->>'discount')::NUMERIC,0)/100,
    12,(line.value->>'quantity')::NUMERIC*(line.value->>'unitPrice')::NUMERIC
      *(1-COALESCE((line.value->>'discount')::NUMERIC,0)/100)*12/100,
    (line.value->>'quantity')::NUMERIC*(line.value->>'unitPrice')::NUMERIC
      *(1-COALESCE((line.value->>'discount')::NUMERIC,0)/100)*1.12,
    line.ordinality-1,p_user_id,p_user_id
  FROM jsonb_array_elements(v_lines) WITH ORDINALITY line(value,ordinality);
  INSERT INTO public.sales_invoices (company_id,business_unit_id,customer_id,sales_order_id,warehouse_id,
    invoice_date,due_date,status,subtotal,discount_amount,tax_amount,total_amount,amount_paid,amount_due,
    payment_terms,notes,primary_employee_id,custom_fields,created_by,updated_by)
  VALUES (p_company_id,p_business_unit_id,v_customer_id,v_order_id,v_warehouse_id,CURRENT_DATE,CURRENT_DATE,
    'paid',v_subtotal,v_discount,v_tax,v_total,v_total,0,'Cash',
    COALESCE(p_payload->>'notes','Van sales invoice'),v_employee_id,jsonb_build_object('vanSale',TRUE),p_user_id,p_user_id)
  RETURNING id,invoice_code INTO v_invoice_id,v_invoice_code;
  INSERT INTO public.sales_invoice_items (company_id,invoice_id,item_id,item_description,quantity,uom_id,
    rate,discount_percent,discount_amount,tax_percent,tax_amount,line_total,sort_order,created_by,updated_by)
  SELECT p_company_id,v_invoice_id,line.item_id,line.item_description,line.quantity,line.uom_id,line.rate,
    line.discount_percent,line.discount_amount,line.tax_percent,line.tax_amount,line.line_total,line.sort_order,p_user_id,p_user_id
  FROM public.sales_order_items line WHERE line.order_id=v_order_id AND line.company_id=p_company_id
  ORDER BY line.sort_order;
  INSERT INTO public.invoice_payments (id,company_id,business_unit_id,invoice_id,payment_date,
    amount,payment_method,reference,notes,created_by,updated_by)
  SELECT payment.id,p_company_id,p_business_unit_id,v_invoice_id,CURRENT_DATE,payment.amount,
    payment."paymentMethod",COALESCE(NULLIF(payment.reference,''),
      'Van Sales - '||v_invoice_code||' - '||payment."paymentMethod"),
    COALESCE(p_payload->>'notes','Van sales payment via '||payment."paymentMethod"),p_user_id,p_user_id
  FROM jsonb_to_recordset(v_payments) AS payment(id UUID,amount NUMERIC,"paymentMethod" TEXT,reference TEXT,ordinal BIGINT)
  ORDER BY payment.ordinal;
  SELECT jsonb_agg(jsonb_build_object('itemId',line.item_id,'quantity',line.quantity,
    'uomId',line.uom_id,'unitCost',line.rate) ORDER BY line.sort_order)
  INTO v_stock_lines FROM public.sales_invoice_items line
  JOIN public.items item ON item.id=line.item_id AND item.company_id=p_company_id AND item.is_stock_item IS TRUE
  WHERE line.invoice_id=v_invoice_id AND line.company_id=p_company_id;
  IF v_stock_lines IS NOT NULL THEN
    v_stock_result := public.create_stock_entry_transaction(p_company_id,p_business_unit_id,p_user_id,
      jsonb_build_object('transactionType','out','transactionDate',CURRENT_DATE,'warehouseId',v_warehouse_id,
        'referenceType','sales_invoice','referenceId',v_invoice_id,'referenceCode',v_invoice_code,
        'notes','Stock deduction for invoice '||v_invoice_code,'items',v_stock_lines),NULL,v_invoice_id);
  END IF;

  -- Preserve the driver's explicit employee assignment and the existing territory auto-assignment rule.
  IF v_employee_id IS NULL THEN
    SELECT customer.billing_city,customer.billing_state INTO v_city,v_state
    FROM public.customers customer WHERE customer.id=v_customer_id AND customer.company_id=p_company_id;
    IF NULLIF(v_city,'') IS NOT NULL OR NULLIF(v_state,'') IS NOT NULL THEN
      SELECT territory.employee_id INTO v_employee_id FROM public.employee_distribution_locations territory
      JOIN public.employees employee ON employee.id=territory.employee_id AND employee.company_id=p_company_id
        AND employee.is_active IS TRUE AND employee.deleted_at IS NULL
      WHERE territory.company_id=p_company_id AND territory.deleted_at IS NULL
        AND CASE WHEN NULLIF(v_city,'') IS NOT NULL THEN territory.city=v_city ELSE territory.region_state=v_state END
      ORDER BY territory.is_primary DESC NULLS LAST,territory.id LIMIT 1;
      IF v_employee_id IS NULL THEN
        SELECT employee.id INTO v_employee_id FROM public.employees employee
        WHERE employee.company_id=p_company_id AND employee.role='sales_agent' AND employee.is_active IS TRUE
          AND employee.deleted_at IS NULL ORDER BY employee.created_at,employee.id LIMIT 1;
      END IF;
    END IF;
  END IF;
  IF v_employee_id IS NOT NULL THEN
    SELECT v_total*employee.commission_rate/100 INTO v_commission FROM public.employees employee
    WHERE employee.id=v_employee_id AND employee.company_id=p_company_id
      AND employee.is_active IS TRUE AND employee.deleted_at IS NULL FOR SHARE;
    IF NOT FOUND THEN RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID'; END IF;
    INSERT INTO public.invoice_employees (company_id,invoice_id,employee_id,commission_split_percentage,
      commission_amount,created_by) VALUES (p_company_id,v_invoice_id,v_employee_id,100,v_commission,p_user_id);
    UPDATE public.sales_invoices SET primary_employee_id=v_employee_id,commission_total=v_commission,
      commission_split_count=1 WHERE id=v_invoice_id;
  END IF;
  SELECT jsonb_object_agg(account.account_number,account.id) INTO v_accounts FROM public.accounts account
  WHERE account.company_id=p_company_id AND account.is_active IS TRUE AND account.deleted_at IS NULL
    AND account.account_number IN ('A-1000','A-1100','R-4000','C-5000','A-1200');
  IF v_accounts IS NULL OR NOT v_accounts ?& ARRAY['A-1000','A-1100','R-4000'] THEN
    RAISE EXCEPTION 'TRANSACTION_ENTRY_ACCOUNTING_UNAVAILABLE';
  END IF;
  INSERT INTO public.journal_entries (company_id,business_unit_id,posting_date,reference_type,
    reference_id,reference_code,description,status,source_module,total_debit,total_credit,
    posted_at,posted_by,created_by,updated_by)
  VALUES (p_company_id,p_business_unit_id,CURRENT_DATE,'sales_invoice',v_invoice_id,v_invoice_code,
    'Van sales invoice '||v_invoice_code,'posted','AR',v_total,v_total,NOW(),p_user_id,p_user_id,p_user_id)
  RETURNING id INTO v_invoice_journal_id;
  INSERT INTO public.journal_lines (company_id,journal_entry_id,account_id,debit,credit,description,line_number,created_by)
  VALUES (p_company_id,v_invoice_journal_id,(v_accounts->>'A-1100')::UUID,v_total,0,
      'AR from customer - Invoice '||v_invoice_code,1,p_user_id),
    (p_company_id,v_invoice_journal_id,(v_accounts->>'R-4000')::UUID,0,v_total,
      'Revenue from Invoice '||v_invoice_code,2,p_user_id);
  INSERT INTO public.journal_entries (id,company_id,business_unit_id,posting_date,reference_type,
    reference_id,reference_code,description,status,source_module,total_debit,total_credit,
    posted_at,posted_by,created_by,updated_by)
  SELECT source."journalId",p_company_id,p_business_unit_id,CURRENT_DATE,'invoice_payment',payment.id,
    v_invoice_code,'Van sales payment for '||v_invoice_code||' via '||payment.payment_method,
    'posted','AR',payment.amount,payment.amount,NOW(),p_user_id,p_user_id,p_user_id
  FROM jsonb_to_recordset(v_payments) AS source(id UUID,"journalId" UUID)
  JOIN public.invoice_payments payment ON payment.id=source.id AND payment.company_id=p_company_id;
  INSERT INTO public.journal_lines (company_id,journal_entry_id,account_id,debit,credit,description,line_number,created_by)
  SELECT p_company_id,source."journalId",(v_accounts->>line.account)::UUID,
    CASE WHEN line.ordinal=1 THEN payment.amount ELSE 0 END,
    CASE WHEN line.ordinal=2 THEN payment.amount ELSE 0 END,
    line.description||v_invoice_code,line.ordinal,p_user_id
  FROM jsonb_to_recordset(v_payments) AS source(id UUID,"journalId" UUID)
  JOIN public.invoice_payments payment ON payment.id=source.id AND payment.company_id=p_company_id
  CROSS JOIN (VALUES ('A-1000','Payment received - Invoice ',1),
    ('A-1100','AR payment for Invoice ',2)) line(account,description,ordinal);
  SELECT COALESCE(SUM(line.total_cost),0) INTO v_cogs FROM public.stock_transaction_items line
  WHERE line.transaction_id=NULLIF(v_stock_result->>'id','')::UUID AND line.company_id=p_company_id;
  IF v_cogs>0 THEN
    IF NOT v_accounts ?& ARRAY['C-5000','A-1200'] THEN
      RAISE EXCEPTION 'TRANSACTION_ENTRY_ACCOUNTING_UNAVAILABLE';
    END IF;
    INSERT INTO public.journal_entries (company_id,business_unit_id,posting_date,reference_type,
      reference_id,reference_code,description,status,source_module,total_debit,total_credit,
      posted_at,posted_by,created_by,updated_by)
    VALUES (p_company_id,p_business_unit_id,CURRENT_DATE,'sales_invoice',v_invoice_id,v_invoice_code,
      'COGS for van sales invoice '||v_invoice_code,'posted','COGS',v_cogs,v_cogs,NOW(),p_user_id,p_user_id,p_user_id)
    RETURNING id INTO v_cogs_journal_id;
    INSERT INTO public.journal_lines (company_id,journal_entry_id,account_id,debit,credit,description,line_number,created_by)
    VALUES (p_company_id,v_cogs_journal_id,(v_accounts->>'C-5000')::UUID,v_cogs,0,'COGS - Invoice '||v_invoice_code,1,p_user_id),
      (p_company_id,v_cogs_journal_id,(v_accounts->>'A-1200')::UUID,0,v_cogs,'Inventory reduction - Invoice '||v_invoice_code,2,p_user_id);
  END IF;
  UPDATE public.sales_orders SET status='invoiced',updated_by=p_user_id
  WHERE id=v_order_id AND company_id=p_company_id;
  SELECT jsonb_agg(payment.id ORDER BY source.ordinal),jsonb_agg(payment.payment_code ORDER BY source.ordinal),
    jsonb_agg(jsonb_build_object('paymentCode',payment.payment_code,'method',payment.payment_method,
      'amount',payment.amount) ORDER BY source.ordinal)
  INTO v_payment_ids,v_payment_codes,v_response_payments
  FROM jsonb_to_recordset(v_payments) AS source(id UUID,ordinal BIGINT)
  JOIN public.invoice_payments payment ON payment.id=source.id AND payment.company_id=p_company_id;
  RETURN jsonb_build_object('success',TRUE,'data',jsonb_build_object('orderNumber',v_order_code,
    'invoiceNumber',v_invoice_code,'paymentCodes',v_payment_codes,'payments',v_response_payments,
    'totalAmount',ROUND(v_total,2),'orderId',v_order_id,'invoiceId',v_invoice_id,'paymentIds',v_payment_ids));
EXCEPTION
  WHEN invalid_text_representation OR numeric_value_out_of_range OR invalid_datetime_format
    OR datetime_field_overflow OR invalid_parameter_value OR division_by_zero THEN
    RAISE EXCEPTION 'TRANSACTION_ENTRY_INVALID';
END $$;

REVOKE ALL ON FUNCTION public.assert_transaction_entry_context(UUID,UUID,UUID,TEXT,TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.save_purchase_order_transaction(UUID,UUID,UUID,UUID,JSONB) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.save_sales_invoice_transaction(UUID,UUID,UUID,UUID,JSONB) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_stock_entry_transaction(UUID,UUID,UUID,JSONB,UUID,UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.checkout_pos_transaction(UUID,UUID,UUID,JSONB) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.process_van_sale_transaction(UUID,UUID,UUID,JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.assert_transaction_entry_context(UUID,UUID,UUID,TEXT,TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_purchase_order_transaction(UUID,UUID,UUID,UUID,JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_sales_invoice_transaction(UUID,UUID,UUID,UUID,JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_stock_entry_transaction(UUID,UUID,UUID,JSONB,UUID,UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.checkout_pos_transaction(UUID,UUID,UUID,JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.process_van_sale_transaction(UUID,UUID,UUID,JSONB) TO authenticated;

COMMIT;
