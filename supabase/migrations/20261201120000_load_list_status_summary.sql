BEGIN;

-- Per-status counts for the Load Lists page status rail. Applies the same business unit
-- scope and non-status filters as GET /api/load-lists so each count matches the list a
-- user sees after picking that status. Late = in transit with an ETA before p_as_of_date,
-- matching the Stock In Transit summary.
CREATE FUNCTION public.get_load_list_status_summary(
  p_company_id UUID,
  p_business_unit_id UUID,
  p_as_of_date DATE,
  p_supplier_id UUID DEFAULT NULL,
  p_destination_business_unit_id UUID DEFAULT NULL,
  p_search TEXT DEFAULT NULL,
  p_start_date DATE DEFAULT NULL,
  p_end_date DATE DEFAULT NULL
)
RETURNS TABLE (
  load_list_status TEXT,
  load_list_count BIGINT,
  late_load_list_count BIGINT
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
SELECT
  load_lists.status::TEXT AS load_list_status,
  COUNT(*) AS load_list_count,
  COUNT(*) FILTER (
    WHERE load_lists.status = 'in_transit'
      AND load_lists.estimated_arrival_date < p_as_of_date
  ) AS late_load_list_count
FROM public.load_lists
WHERE load_lists.company_id = p_company_id
  AND load_lists.deleted_at IS NULL
  AND (
    load_lists.business_unit_id = p_business_unit_id
    OR load_lists.destination_business_unit_id = p_business_unit_id
  )
  AND (p_supplier_id IS NULL OR load_lists.supplier_id = p_supplier_id)
  AND (
    p_destination_business_unit_id IS NULL
    OR load_lists.destination_business_unit_id = p_destination_business_unit_id
  )
  AND (p_start_date IS NULL OR load_lists.estimated_arrival_date >= p_start_date)
  AND (p_end_date IS NULL OR load_lists.estimated_arrival_date <= p_end_date)
  AND (
    p_search IS NULL
    OR p_search = ''
    OR load_lists.ll_number ILIKE ('%' || p_search || '%')
    OR load_lists.supplier_ll_number ILIKE ('%' || p_search || '%')
    OR load_lists.container_number ILIKE ('%' || p_search || '%')
    OR load_lists.seal_number ILIKE ('%' || p_search || '%')
    OR load_lists.batch_number ILIKE ('%' || p_search || '%')
  )
GROUP BY load_lists.status;
$$;

COMMENT ON FUNCTION public.get_load_list_status_summary(
  UUID, UUID, DATE, UUID, UUID, TEXT, DATE, DATE
) IS 'Returns load list counts per status for a business unit scope and the Load Lists page filters, plus late in-transit counts as of a business date.';

REVOKE EXECUTE ON FUNCTION public.get_load_list_status_summary(
  UUID, UUID, DATE, UUID, UUID, TEXT, DATE, DATE
) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.get_load_list_status_summary(
  UUID, UUID, DATE, UUID, UUID, TEXT, DATE, DATE
) TO authenticated;

COMMIT;
