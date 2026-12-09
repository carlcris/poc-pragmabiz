-- Rollback-only fixtures; domain writes run as authenticated with RLS enabled.
-- docker exec -i supabase_db_backend psql -X -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/tests/atomic-transaction-item-entry.sql
BEGIN;
CREATE TEMP TABLE atomic_entry_context ON COMMIT DROP AS
SELECT actor.id actor_id,actor.company_id,business_unit.id business_unit_id,supplier.id supplier_id,
  unit.id uom_id,gen_random_uuid() warehouse_id,gen_random_uuid() location_id,
  gen_random_uuid() item_id,gen_random_uuid() inactive_item_id,gen_random_uuid() service_item_id,
  gen_random_uuid() customer_id,gen_random_uuid() employee_id,'ATOMIC-'||LEFT(gen_random_uuid()::TEXT,12) prefix
FROM public.users actor
JOIN public.user_business_unit_access access_row ON access_row.user_id=actor.id
JOIN public.business_units business_unit ON business_unit.id=access_row.business_unit_id
  AND business_unit.company_id=actor.company_id AND business_unit.is_active IS TRUE
JOIN public.suppliers supplier ON supplier.company_id=actor.company_id AND supplier.deleted_at IS NULL
JOIN public.units_of_measure unit ON unit.company_id=actor.company_id
  AND unit.is_active IS TRUE AND unit.deleted_at IS NULL
WHERE actor.is_active IS TRUE AND actor.deleted_at IS NULL
  AND public.user_has_permission(actor.id,'purchase_orders','create',business_unit.id)
  AND public.user_has_permission(actor.id,'purchase_orders','edit',business_unit.id)
  AND public.user_has_permission(actor.id,'sales_invoices','create',business_unit.id)
  AND public.user_has_permission(actor.id,'sales_invoices','edit',business_unit.id)
  AND public.user_has_permission(actor.id,'pos','create',business_unit.id)
  AND public.user_has_permission(actor.id,'van_sales','create',business_unit.id)
  AND public.user_has_permission(actor.id,'stock_transactions','create',business_unit.id)
ORDER BY actor.id,business_unit.id,supplier.id,unit.id LIMIT 1;
DO $$ BEGIN
  IF NOT EXISTS(SELECT 1 FROM atomic_entry_context) THEN
    RAISE EXCEPTION 'Atomic entry tests need an active actor with all four module permissions';
  END IF;
END $$;
GRANT SELECT ON atomic_entry_context TO authenticated;
SELECT set_config('request.jwt.claim.sub',actor_id::TEXT,TRUE),
  set_config('request.jwt.claims',jsonb_build_object('sub',actor_id,'role','authenticated',
    'current_business_unit_id',business_unit_id)::TEXT,TRUE) FROM atomic_entry_context;
INSERT INTO public.warehouses (id,company_id,business_unit_id,warehouse_code,warehouse_name,
  is_active,created_by,updated_by)
SELECT warehouse_id,company_id,business_unit_id,prefix,'Atomic entry fixture',TRUE,actor_id,actor_id
FROM atomic_entry_context;
INSERT INTO public.warehouse_locations (id,company_id,warehouse_id,name,location_type,
  is_storable,is_pickable,is_active,created_by,updated_by)
SELECT location_id,company_id,warehouse_id,'Atomic entry bin','bin',TRUE,TRUE,TRUE,actor_id,actor_id
FROM atomic_entry_context;
INSERT INTO public.items (id,company_id,item_code,item_name,uom_id,item_type,is_active,is_stock_item,created_by,updated_by)
SELECT fixture.id,context.company_id,context.prefix||fixture.suffix,fixture.name,context.uom_id,
  CASE WHEN fixture.suffix='-SERVICE' THEN 'service' ELSE 'product' END,
  fixture.active,fixture.suffix<>'-SERVICE',context.actor_id,context.actor_id
FROM atomic_entry_context context
CROSS JOIN LATERAL (VALUES (context.item_id,'-ACTIVE','Atomic active item',TRUE),
  (context.inactive_item_id,'-INACTIVE','Atomic inactive item',FALSE),
  (context.service_item_id,'-SERVICE','Atomic service item',TRUE)) fixture(id,suffix,name,active);
INSERT INTO public.customers (id,company_id,customer_code,customer_name,created_by,updated_by)
SELECT customer_id,company_id,prefix,'Atomic entry customer',actor_id,actor_id FROM atomic_entry_context;
INSERT INTO public.employees (id,company_id,employee_code,first_name,last_name,email,hire_date,
  commission_rate,created_by,updated_by)
SELECT employee_id,company_id,prefix,'Atomic','Agent',prefix||'@example.test',CURRENT_DATE,10,actor_id,actor_id
FROM atomic_entry_context;
-- Assign only inside this rollback fixture; the driver's original assignment is restored by ROLLBACK.
UPDATE public.users actor SET van_warehouse_id=context.warehouse_id,employee_id=context.employee_id
FROM atomic_entry_context context WHERE actor.id=context.actor_id;
INSERT INTO public.item_warehouse (company_id,item_id,warehouse_id,current_stock,reserved_stock,
  default_location_id,created_by,updated_by)
SELECT company_id,item_id,warehouse_id,20,0,location_id,actor_id,actor_id FROM atomic_entry_context;
INSERT INTO public.item_warehouse (company_id,item_id,warehouse_id,current_stock,reserved_stock,
  default_location_id,created_by,updated_by)
SELECT company_id,inactive_item_id,warehouse_id,7,0,location_id,actor_id,actor_id FROM atomic_entry_context;
INSERT INTO public.item_batches (company_id,item_id,warehouse_id,batch_code,received_at,qty_on_hand,
  qty_reserved,created_by,updated_by)
SELECT company_id,item_id,warehouse_id,prefix,CURRENT_TIMESTAMP-INTERVAL '1 day',20,0,actor_id,actor_id
FROM atomic_entry_context;
INSERT INTO public.item_batch_locations (company_id,item_id,warehouse_id,location_id,item_batch_id,
  qty_on_hand,qty_reserved,created_by,updated_by)
SELECT context.company_id,context.item_id,context.warehouse_id,context.location_id,batch.id,20,0,
  context.actor_id,context.actor_id FROM atomic_entry_context context
JOIN public.item_batches batch ON batch.company_id=context.company_id AND batch.item_id=context.item_id
  AND batch.warehouse_id=context.warehouse_id AND batch.batch_code=context.prefix;

CREATE FUNCTION pg_temp.reject_atomic_entry_write() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF current_setting('test.atomic_entry_failure',TRUE) = TG_TABLE_NAME THEN
    RAISE EXCEPTION 'FORCED_ATOMIC_ENTRY_FAILURE';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER atomic_entry_po_failure BEFORE INSERT ON public.purchase_order_items
  FOR EACH ROW EXECUTE FUNCTION pg_temp.reject_atomic_entry_write();
CREATE TRIGGER atomic_entry_invoice_failure BEFORE INSERT ON public.sales_invoice_items
  FOR EACH ROW EXECUTE FUNCTION pg_temp.reject_atomic_entry_write();
CREATE TRIGGER atomic_entry_commission_failure BEFORE INSERT ON public.invoice_employees
  FOR EACH ROW EXECUTE FUNCTION pg_temp.reject_atomic_entry_write();
CREATE TRIGGER atomic_entry_stock_failure BEFORE INSERT ON public.stock_transaction_items
  FOR EACH ROW EXECUTE FUNCTION pg_temp.reject_atomic_entry_write();
CREATE TRIGGER atomic_entry_pos_failure BEFORE INSERT ON public.journal_lines
  FOR EACH ROW EXECUTE FUNCTION pg_temp.reject_atomic_entry_write();
CREATE TRIGGER atomic_entry_payment_failure BEFORE INSERT ON public.invoice_payments
  FOR EACH ROW EXECUTE FUNCTION pg_temp.reject_atomic_entry_write();

SET LOCAL ROLE authenticated;
DO $$
DECLARE
  c RECORD;
  v_po JSONB;
  v_invoice JSONB;
  v_stock JSONB;
  v_pos JSONB;
  v_service_pos JSONB;
  v_van JSONB;
  v_service_van JSONB;
  v_result JSONB;
  v_payload JSONB;
  v_bad JSONB;
  v_domain TEXT;
  v_id UUID;
  v_po_id UUID;
  v_invoice_id UUID;
  v_snapshot JSONB;
  v_after JSONB;
  v_message TEXT;
BEGIN
  SELECT actor_id,company_id,business_unit_id,supplier_id,uom_id,warehouse_id,location_id,item_id,
    inactive_item_id,service_item_id,customer_id,employee_id,prefix INTO c FROM atomic_entry_context;
  v_po := jsonb_build_object('supplierId',c.supplier_id,'orderDate',CURRENT_DATE,
    'expectedDeliveryDate',CURRENT_DATE+1,'deliveryAddress','Test','deliveryCity','Test',
    'deliveryState','Test','deliveryCountry','Philippines','deliveryPostalCode','1000',
    'items',jsonb_build_array(jsonb_build_object('itemId',c.item_id,'quantity',2,'uomId',c.uom_id,
      'rate',10,'discountPercent',0,'taxPercent',0)));
  v_invoice := jsonb_build_object('customerId',c.customer_id,'warehouseId',c.warehouse_id,
    'invoiceDate',CURRENT_DATE,'dueDate',CURRENT_DATE+1,'primaryEmployeeId',c.employee_id,
    'lineItems',jsonb_build_array(jsonb_build_object('itemId',c.item_id,'quantity',2,
      'uomId',c.uom_id,'unitPrice',10,'discount',10,'taxRate',12)));
  v_stock := jsonb_build_object('transactionType','in','warehouseId',c.warehouse_id,
    'toLocationId',c.location_id,'items',jsonb_build_array(jsonb_build_object('itemId',c.item_id,
      'quantity',5,'unitCost',4,'batchNo','ATOMIC-IN')));
  v_pos := jsonb_build_object('customerId',c.customer_id,'warehouseId',c.warehouse_id,
    'items',jsonb_build_array(jsonb_build_object('itemId',c.item_id,'itemCode','ignored',
      'itemName','ignored','quantity',1,'unitPrice',112,'discount',0)),
    'payments',jsonb_build_array(jsonb_build_object('method','cash','amount',120)));

  v_van := jsonb_build_object('customerId',c.customer_id,'warehouseId',c.warehouse_id,
    'lineItems',jsonb_build_array(jsonb_build_object('itemId',c.item_id,'description','Van active item',
      'quantity',1,'uomId',c.uom_id,'unitPrice',100,'discount',0)),
    'payments',jsonb_build_array(jsonb_build_object('paymentMethod','cash','amount',60),
      jsonb_build_object('paymentMethod','gcash','amount',52)));

  v_result := public.save_purchase_order_transaction(c.company_id,c.business_unit_id,c.actor_id,
    p_payload=>v_po);
  v_po_id := (v_result->>'id')::UUID;
  IF (v_result->>'totalAmount')::NUMERIC <> 20 OR v_result->>'orderCode' IS NULL THEN
    RAISE EXCEPTION 'Purchase order success/totals/code failed'; END IF;
  v_result := public.save_purchase_order_transaction(c.company_id,c.business_unit_id,c.actor_id,v_po_id,
    jsonb_build_object('items',jsonb_build_array(jsonb_build_object('itemId',c.item_id,
      'quantity',3,'uomId',c.uom_id,'rate',20))));
  IF (v_result->>'totalAmount')::NUMERIC <> 60
    OR (SELECT SUM(quantity) FROM public.purchase_order_items WHERE purchase_order_id=v_po_id)<>3 THEN
    RAISE EXCEPTION 'Purchase order draft replacement failed'; END IF;
  v_result := public.save_sales_invoice_transaction(c.company_id,c.business_unit_id,c.actor_id,p_payload=>v_invoice);
  v_invoice_id := (v_result->>'id')::UUID;
  IF v_result->>'invoiceNumber' IS NULL OR NOT EXISTS (SELECT 1 FROM public.sales_invoices
    WHERE id=v_invoice_id AND total_amount=20.16 AND commission_total=2.016 AND commission_split_count=1)
    OR NOT EXISTS (SELECT 1 FROM public.invoice_employees WHERE invoice_id=v_invoice_id AND commission_amount=2.016) THEN
    RAISE EXCEPTION 'Invoice/commission success failed'; END IF;
  PERFORM public.save_sales_invoice_transaction(c.company_id,c.business_unit_id,c.actor_id,v_invoice_id,
    jsonb_build_object('lineItems',jsonb_build_array(jsonb_build_object('itemId',c.item_id,
      'quantity',3,'uomId',c.uom_id,'unitPrice',10))));
  IF NOT EXISTS (SELECT 1 FROM public.sales_invoices WHERE id=v_invoice_id AND total_amount=30 AND commission_total=3) THEN
    RAISE EXCEPTION 'Invoice commission totals not reconciled'; END IF;
  PERFORM public.create_stock_entry_transaction(c.company_id,c.business_unit_id,c.actor_id,v_stock);
  IF (SELECT current_stock FROM public.item_warehouse WHERE item_id=c.item_id AND warehouse_id=c.warehouse_id)<>25
    OR (SELECT SUM(qty_on_hand) FROM public.item_batches WHERE item_id=c.item_id AND warehouse_id=c.warehouse_id)<>25
    OR (SELECT SUM(qty_on_hand) FROM public.item_batch_locations WHERE item_id=c.item_id AND warehouse_id=c.warehouse_id)<>25 THEN
    RAISE EXCEPTION 'Stock in atomic reconciliation failed'; END IF;
  PERFORM public.create_stock_entry_transaction(c.company_id,c.business_unit_id,c.actor_id,
    v_stock || jsonb_build_object('transactionType','out','fromLocationId',c.location_id,
      'items',jsonb_build_array(jsonb_build_object('itemId',c.item_id,'quantity',2,'unitCost',4))));
  IF (SELECT current_stock FROM public.item_warehouse WHERE item_id=c.item_id AND warehouse_id=c.warehouse_id)<>23 THEN
    RAISE EXCEPTION 'Stock out failed'; END IF;
  v_result := public.checkout_pos_transaction(c.company_id,c.business_unit_id,c.actor_id,v_pos);
  v_id := (v_result->'data'->>'id')::UUID;
  IF (v_result->'data'->>'totalAmount')::NUMERIC<>112 OR (v_result->'data'->>'totalTax')::NUMERIC<>12
    OR (v_result->'data'->>'changeAmount')::NUMERIC<>8
    OR (SELECT current_stock FROM public.item_warehouse WHERE item_id=c.item_id AND warehouse_id=c.warehouse_id)<>22
    OR NOT EXISTS (SELECT 1 FROM public.sales_invoices WHERE id=(v_result->'integrations'->>'salesInvoiceId')::UUID
      AND status='paid' AND total_amount=112 AND amount_paid=112 AND amount_due=0)
    OR (SELECT SUM(amount) FROM public.invoice_payments WHERE invoice_id=(v_result->'integrations'->>'salesInvoiceId')::UUID)<>112
    OR (SELECT COUNT(*) FROM public.journal_entries WHERE reference_type='pos_transaction' AND reference_id=v_id)<>2 THEN
    RAISE EXCEPTION 'POS checkout inventory/invoice/payments/accounting failed'; END IF;
  v_service_pos := public.checkout_pos_transaction(c.company_id,c.business_unit_id,c.actor_id,
    v_pos || jsonb_build_object('items',jsonb_build_array(jsonb_build_object('itemId',c.service_item_id,
      'quantity',1,'unitPrice',112))));
  BEGIN
    PERFORM public.create_stock_entry_transaction(c.company_id,c.business_unit_id,c.actor_id,
      jsonb_build_object('transactionType','out','warehouseId',c.warehouse_id,'referenceType','pos_transaction',
        'referenceId',v_service_pos->'data'->>'id','items',jsonb_build_array(jsonb_build_object(
          'itemId',c.item_id,'quantity',1,'unitCost',112))),
      (v_service_pos->'data'->>'id')::UUID);
    RAISE EXCEPTION 'Service-only POS permitted unrelated stock entry';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM<>'TRANSACTION_ENTRY_INVALID' THEN RAISE; END IF;
  END;

  v_result := public.process_van_sale_transaction(c.company_id,c.business_unit_id,c.actor_id,v_van);
  IF v_result->>'success'<>'true' OR (v_result->'data'->>'totalAmount')::NUMERIC<>112
    OR jsonb_array_length(v_result->'data'->'payments')<>2
    OR jsonb_array_length(v_result->'data'->'paymentCodes')<>2
    OR NOT EXISTS (SELECT 1 FROM public.sales_orders WHERE id=(v_result->'data'->>'orderId')::UUID
      AND status='invoiced' AND total_amount=112 AND tax_amount=12)
    OR NOT EXISTS (SELECT 1 FROM public.sales_invoices WHERE id=(v_result->'data'->>'invoiceId')::UUID
      AND status='paid' AND total_amount=112 AND amount_paid=112 AND amount_due=0 AND commission_total=11.2)
    OR (SELECT SUM(amount) FROM public.invoice_payments WHERE invoice_id=(v_result->'data'->>'invoiceId')::UUID)<>112
    OR (SELECT current_stock FROM public.item_warehouse WHERE item_id=c.item_id AND warehouse_id=c.warehouse_id)<>21
    OR (SELECT COUNT(*) FROM public.journal_entries WHERE reference_id=(v_result->'data'->>'invoiceId')::UUID
      OR reference_id IN (SELECT id FROM public.invoice_payments WHERE invoice_id=(v_result->'data'->>'invoiceId')::UUID))<>4
  THEN RAISE EXCEPTION 'Atomic van SO/invoice/payments/stock/commissions/AR/COGS success failed'; END IF;
  v_result := public.process_van_sale_transaction(c.company_id,c.business_unit_id,c.actor_id,
    v_van||jsonb_build_object('lineItems',jsonb_build_array(
      jsonb_build_object('itemId',c.item_id,'quantity',0.03,'uomId',c.uom_id,'unitPrice',0.17),
      jsonb_build_object('itemId',c.item_id,'quantity',0.03,'uomId',c.uom_id,'unitPrice',0.17)),
      'payments',jsonb_build_array(jsonb_build_object('paymentMethod','cash','amount',0.01))));
  IF (v_result->'data'->>'totalAmount')::NUMERIC<>0.01
    OR NOT EXISTS (SELECT 1 FROM public.sales_invoices WHERE id=(v_result->'data'->>'invoiceId')::UUID
      AND subtotal=0.0102 AND tax_amount=0.0012 AND total_amount=0.0114)
  THEN RAISE EXCEPTION 'Van fractional multi-line tax math was rounded early'; END IF;
  PERFORM public.process_van_sale_transaction(c.company_id,c.business_unit_id,c.actor_id,
    v_van||jsonb_build_object('payments',jsonb_build_array(jsonb_build_object('paymentMethod','cash','amount',112.01))));
  FOREACH v_bad IN ARRAY ARRAY[jsonb_build_object('payments',jsonb_build_array(
    jsonb_build_object('paymentMethod','cash','amount',112.02))),jsonb_build_object('payments',jsonb_build_array(
    jsonb_build_object('paymentMethod','cash','amount',111.98)))] LOOP
    BEGIN
      PERFORM public.process_van_sale_transaction(c.company_id,c.business_unit_id,c.actor_id,v_van||v_bad);
      RAISE EXCEPTION 'Van payment outside one-cent tolerance was accepted';
    EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'TRANSACTION_ENTRY_INVALID' THEN RAISE; END IF; END;
  END LOOP;
  v_service_van := public.process_van_sale_transaction(c.company_id,c.business_unit_id,c.actor_id,
    v_van||jsonb_build_object('lineItems',jsonb_build_array(jsonb_build_object('itemId',c.service_item_id,
      'quantity',1,'uomId',c.uom_id,'unitPrice',100))));
  BEGIN
    PERFORM public.create_stock_entry_transaction(c.company_id,c.business_unit_id,c.actor_id,
      jsonb_build_object('transactionType','out','warehouseId',c.warehouse_id,'referenceType','sales_invoice',
        'referenceId',v_service_van->'data'->>'invoiceId','items',jsonb_build_array(jsonb_build_object(
          'itemId',c.item_id,'quantity',1,'uomId',c.uom_id,'unitCost',100))),NULL,
      (v_service_van->'data'->>'invoiceId')::UUID);
    RAISE EXCEPTION 'Service-only van invoice permitted unrelated stock entry';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'TRANSACTION_ENTRY_INVALID' THEN RAISE; END IF; END;
  BEGIN
    PERFORM public.process_van_sale_transaction(c.company_id,c.business_unit_id,c.actor_id,
      v_van||jsonb_build_object('warehouseId',gen_random_uuid()));
    RAISE EXCEPTION 'Unassigned van warehouse was accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'TRANSACTION_ENTRY_FORBIDDEN' THEN RAISE; END IF; END;

  -- Failed line writes must roll back earlier inserted/updated headers, stock and commissions.
  FOREACH v_domain IN ARRAY ARRAY['purchase_order_items','purchase_order_update','sales_invoice_items','invoice_employees',
    'stock_transaction_items','journal_lines','van_payment','van_stock','van_commission','van_journal'] LOOP
    SELECT jsonb_build_object('po',(SELECT COUNT(*) FROM public.purchase_orders),
      'poLines',(SELECT COUNT(*) FROM public.purchase_order_items),
      'salesOrders',(SELECT COUNT(*) FROM public.sales_orders),'salesOrderLines',(SELECT COUNT(*) FROM public.sales_order_items),
      'invoice',(SELECT COUNT(*) FROM public.sales_invoices),'invoiceLines',(SELECT COUNT(*) FROM public.sales_invoice_items),
      'commissions',(SELECT COUNT(*) FROM public.invoice_employees),'pos',(SELECT COUNT(*) FROM public.pos_transactions),
      'customers',(SELECT COUNT(*) FROM public.customers),'posLines',(SELECT COUNT(*) FROM public.pos_transaction_items),
      'posPayments',(SELECT COUNT(*) FROM public.pos_transaction_payments),
      'poTotal',(SELECT total_amount FROM public.purchase_orders WHERE id=v_po_id),
      'invoiceTotal',(SELECT total_amount FROM public.sales_invoices WHERE id=v_invoice_id),
      'commissionTotal',(SELECT commission_total FROM public.sales_invoices WHERE id=v_invoice_id),
      'stock',(SELECT COUNT(*) FROM public.stock_transactions),'stockLines',(SELECT COUNT(*) FROM public.stock_transaction_items),
      'payments',(SELECT COUNT(*) FROM public.invoice_payments),'journals',(SELECT COUNT(*) FROM public.journal_entries),
      'journalLines',(SELECT COUNT(*) FROM public.journal_lines),
      'quantity',(SELECT current_stock FROM public.item_warehouse WHERE item_id=c.item_id AND warehouse_id=c.warehouse_id),
      'batches',(SELECT SUM(qty_on_hand) FROM public.item_batches WHERE item_id=c.item_id AND warehouse_id=c.warehouse_id),
      'locations',(SELECT SUM(qty_on_hand) FROM public.item_batch_locations WHERE item_id=c.item_id AND warehouse_id=c.warehouse_id))
    INTO v_snapshot;
    PERFORM set_config('test.atomic_entry_failure',CASE WHEN v_domain='purchase_order_update'
      THEN 'purchase_order_items' WHEN v_domain='van_payment' THEN 'invoice_payments'
      WHEN v_domain='van_stock' THEN 'stock_transaction_items' WHEN v_domain='van_commission' THEN 'invoice_employees'
      WHEN v_domain='van_journal' THEN 'journal_lines' ELSE v_domain END,TRUE);
    BEGIN
      CASE v_domain
        WHEN 'purchase_order_items' THEN
          PERFORM public.save_purchase_order_transaction(c.company_id,c.business_unit_id,c.actor_id,p_payload=>v_po);
        WHEN 'purchase_order_update' THEN
          PERFORM public.save_purchase_order_transaction(c.company_id,c.business_unit_id,c.actor_id,v_po_id,v_po);
        WHEN 'sales_invoice_items' THEN
          PERFORM public.save_sales_invoice_transaction(c.company_id,c.business_unit_id,c.actor_id,v_invoice_id,v_invoice-'primaryEmployeeId');
        WHEN 'invoice_employees' THEN
          PERFORM public.save_sales_invoice_transaction(c.company_id,c.business_unit_id,c.actor_id,p_payload=>v_invoice);
        WHEN 'stock_transaction_items' THEN
          PERFORM public.create_stock_entry_transaction(c.company_id,c.business_unit_id,c.actor_id,v_stock);
        WHEN 'van_payment' THEN PERFORM public.process_van_sale_transaction(c.company_id,c.business_unit_id,c.actor_id,v_van);
        WHEN 'van_stock' THEN PERFORM public.process_van_sale_transaction(c.company_id,c.business_unit_id,c.actor_id,v_van);
        WHEN 'van_commission' THEN PERFORM public.process_van_sale_transaction(c.company_id,c.business_unit_id,c.actor_id,v_van);
        WHEN 'van_journal' THEN PERFORM public.process_van_sale_transaction(c.company_id,c.business_unit_id,c.actor_id,v_van);
        ELSE PERFORM public.checkout_pos_transaction(c.company_id,c.business_unit_id,c.actor_id,v_pos-'customerId');
      END CASE;
      RAISE EXCEPTION 'Failure fixture did not reject %',v_domain;
    EXCEPTION WHEN raise_exception THEN
      IF SQLERRM<>'FORCED_ATOMIC_ENTRY_FAILURE' THEN RAISE; END IF;
    END;
    PERFORM set_config('test.atomic_entry_failure','',TRUE);
    SELECT jsonb_build_object('po',(SELECT COUNT(*) FROM public.purchase_orders),
      'poLines',(SELECT COUNT(*) FROM public.purchase_order_items),
      'salesOrders',(SELECT COUNT(*) FROM public.sales_orders),'salesOrderLines',(SELECT COUNT(*) FROM public.sales_order_items),
      'invoice',(SELECT COUNT(*) FROM public.sales_invoices),'invoiceLines',(SELECT COUNT(*) FROM public.sales_invoice_items),
      'commissions',(SELECT COUNT(*) FROM public.invoice_employees),'pos',(SELECT COUNT(*) FROM public.pos_transactions),
      'customers',(SELECT COUNT(*) FROM public.customers),'posLines',(SELECT COUNT(*) FROM public.pos_transaction_items),
      'posPayments',(SELECT COUNT(*) FROM public.pos_transaction_payments),
      'poTotal',(SELECT total_amount FROM public.purchase_orders WHERE id=v_po_id),
      'invoiceTotal',(SELECT total_amount FROM public.sales_invoices WHERE id=v_invoice_id),
      'commissionTotal',(SELECT commission_total FROM public.sales_invoices WHERE id=v_invoice_id),
      'stock',(SELECT COUNT(*) FROM public.stock_transactions),'stockLines',(SELECT COUNT(*) FROM public.stock_transaction_items),
      'payments',(SELECT COUNT(*) FROM public.invoice_payments),'journals',(SELECT COUNT(*) FROM public.journal_entries),
      'journalLines',(SELECT COUNT(*) FROM public.journal_lines),
      'quantity',(SELECT current_stock FROM public.item_warehouse WHERE item_id=c.item_id AND warehouse_id=c.warehouse_id),
      'batches',(SELECT SUM(qty_on_hand) FROM public.item_batches WHERE item_id=c.item_id AND warehouse_id=c.warehouse_id),
      'locations',(SELECT SUM(qty_on_hand) FROM public.item_batch_locations WHERE item_id=c.item_id AND warehouse_id=c.warehouse_id))
    INTO v_after;
    IF v_snapshot IS DISTINCT FROM v_after THEN RAISE EXCEPTION 'Partial writes remain after % failure',v_domain; END IF;
  END LOOP;

  -- Previously selected stale items cannot be saved, but their saved references and stock remain readable.
  UPDATE public.items SET is_active=FALSE WHERE id=c.item_id;
  IF NOT EXISTS(SELECT 1 FROM public.purchase_order_items WHERE purchase_order_id=v_po_id AND item_id=c.item_id)
    OR NOT EXISTS(SELECT 1 FROM public.sales_invoice_items WHERE invoice_id=v_invoice_id AND item_id=c.item_id)
    OR NOT EXISTS(SELECT 1 FROM public.item_warehouse WHERE item_id=c.inactive_item_id AND current_stock=7) THEN
    RAISE EXCEPTION 'Inactive historical references or stock became hidden'; END IF;
  PERFORM public.save_purchase_order_transaction(c.company_id,c.business_unit_id,c.actor_id,v_po_id,'{"notes":"Historical metadata remains editable"}');
  PERFORM public.save_sales_invoice_transaction(c.company_id,c.business_unit_id,c.actor_id,v_invoice_id,'{"notes":"Historical metadata remains editable"}');
  FOREACH v_domain IN ARRAY ARRAY['po','invoice','stock','pos','van'] LOOP
    BEGIN
      CASE v_domain
        WHEN 'po' THEN PERFORM public.save_purchase_order_transaction(c.company_id,c.business_unit_id,c.actor_id,v_po_id,v_po);
        WHEN 'invoice' THEN PERFORM public.save_sales_invoice_transaction(c.company_id,c.business_unit_id,c.actor_id,v_invoice_id,v_invoice-'primaryEmployeeId');
        WHEN 'stock' THEN PERFORM public.create_stock_entry_transaction(c.company_id,c.business_unit_id,c.actor_id,v_stock);
        WHEN 'pos' THEN PERFORM public.checkout_pos_transaction(c.company_id,c.business_unit_id,c.actor_id,v_pos);
        ELSE PERFORM public.process_van_sale_transaction(c.company_id,c.business_unit_id,c.actor_id,v_van);
      END CASE;
      RAISE EXCEPTION 'Inactive selection was accepted by %',v_domain;
    EXCEPTION WHEN raise_exception THEN
      IF SQLERRM<>'TRANSACTION_ITEM_INACTIVE' THEN RAISE; END IF;
    END;
  END LOOP;
  UPDATE public.items SET is_active=TRUE WHERE id=c.item_id;
  FOREACH v_bad IN ARRAY ARRAY['{"supplierId":"not-a-uuid"}'::JSONB,
    '{"orderDate":"not-a-date"}'::JSONB,'{"items":{}}'::JSONB,
    jsonb_build_object('items',jsonb_build_array(jsonb_build_object('itemId',c.item_id,
      'quantity','not-a-number','uomId',c.uom_id,'rate',10)))] LOOP
    BEGIN
      PERFORM public.save_purchase_order_transaction(c.company_id,c.business_unit_id,c.actor_id,v_po_id,v_bad);
      RAISE EXCEPTION 'Invalid typed payload was accepted';
    EXCEPTION WHEN raise_exception THEN
      IF SQLERRM<>'TRANSACTION_ENTRY_INVALID' THEN RAISE; END IF;
    END;
  END LOOP;
  FOREACH v_bad IN ARRAY ARRAY[v_stock-'items',v_stock||'{"items":null}'::JSONB,
    v_stock||'{"items":[]}'::JSONB,v_stock||'{"items":[{"quantity":1,"unitCost":4}]}'::JSONB,
    v_stock||'{"items":[{"itemId":null,"quantity":1}]}'::JSONB,
    v_stock||'{"warehouseId":"not-a-uuid"}'::JSONB] LOOP
    BEGIN
      PERFORM public.create_stock_entry_transaction(c.company_id,c.business_unit_id,c.actor_id,v_bad);
      RAISE EXCEPTION 'Malformed stock selection was accepted';
    EXCEPTION WHEN raise_exception THEN
      IF SQLERRM<>'TRANSACTION_ENTRY_INVALID' THEN RAISE; END IF;
    END;
  END LOOP;
  BEGIN
    PERFORM public.checkout_pos_transaction(c.company_id,c.business_unit_id,c.actor_id,v_pos-'items');
    RAISE EXCEPTION 'Missing POS selection was accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM<>'TRANSACTION_ENTRY_INVALID' THEN RAISE; END IF;
  END;
  BEGIN
    PERFORM public.checkout_pos_transaction(c.company_id,c.business_unit_id,c.actor_id,
      v_pos||'{"customerId":"not-a-uuid"}'::JSONB);
    RAISE EXCEPTION 'Malformed POS customer was accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM<>'TRANSACTION_ENTRY_INVALID' THEN RAISE; END IF;
  END;
  BEGIN
    PERFORM public.save_purchase_order_transaction(c.company_id,c.business_unit_id,gen_random_uuid(),p_payload=>v_po);
    RAISE EXCEPTION 'Actor impersonation was accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM<>'TRANSACTION_ENTRY_UNAUTHORIZED' THEN RAISE; END IF;
  END;
  BEGIN
    PERFORM public.save_sales_invoice_transaction(gen_random_uuid(),c.business_unit_id,c.actor_id,p_payload=>v_invoice);
    RAISE EXCEPTION 'Other-company context was accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM<>'TRANSACTION_ENTRY_FORBIDDEN' THEN RAISE; END IF;
  END;
  RAISE NOTICE 'Atomic transaction entry: active success, draft saves, commissions, stock/POS/van reconciliation, rollback, stale selection, history, source validation and invalid values passed';
END $$;
RESET ROLE;
ROLLBACK;
