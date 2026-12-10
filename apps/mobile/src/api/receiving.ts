import { apiRequest } from "@/api/client";
import type {
  DeliveryNoteDetail,
  DeliveryNoteSummary,
  GrnDetail,
  GrnLine,
  LoadListDetail,
  LoadListReceivingDetail,
  LoadListSummary,
  ReceivingInboxDocumentKind,
  ReceivingInboxKindFilter,
  ReceivingInboxPage,
  ReceivingInboxRow,
  ReceivingInboxStage,
  ReceivingInboxStageCount,
  ReceivingInboxStageFilter,
  ReceivingLine,
  ReceivingUnexpectedItem,
  ReceivingUnexpectedItemStatus,
  RecordDeliveryNoteReceivingScanResult,
  RecordDeliveryNoteReceivingScanPayload,
  ResolvedDeliveryNoteReceivingItem,
  SubmitGrnReceivingPayload,
  SubmitDeliveryNoteReceivingPayload,
  UpdateGrnReceivingPayload,
} from "@/contracts/receiving";
import { asArray, asRecord, firstRecord, maybeStr, num, str } from "@/utils/record";

type ListResponse = {
  data?: unknown;
};

const normalizeLoadList = (value: unknown): LoadListSummary => {
  const record = asRecord(value);
  const supplier = asRecord(record.supplier);
  return {
    id: str(record.id),
    llNumber: str(record.llNumber || record.ll_number),
    status: str(record.status, "unknown"),
    supplierName: str(supplier.name || supplier.supplier_name, "Unknown supplier"),
    estimatedArrivalDate: maybeStr(record.estimatedArrivalDate || record.estimated_arrival_date),
    itemCount: num(record.itemCount || record.item_count || asArray(record.items).length),
  };
};

const normalizeLoadListDetail = (value: unknown): LoadListDetail => {
  const record = asRecord(value);
  const summary = normalizeLoadList(record);
  const destinationBusinessUnit = asRecord(
    record.destinationBusinessUnit || record.destination_business_unit
  );
  return {
    ...summary,
    supplierLlNumber: maybeStr(record.supplierLlNumber || record.supplier_ll_number),
    destinationBusinessUnitName: maybeStr(
      destinationBusinessUnit.name || destinationBusinessUnit.code
    ),
    actualArrivalDate: maybeStr(record.actualArrivalDate || record.actual_arrival_date),
    containerNumber: maybeStr(record.containerNumber || record.container_number),
    sealNumber: maybeStr(record.sealNumber || record.seal_number),
    batchNumber: maybeStr(record.batchNumber || record.batch_number),
  };
};

const normalizeGrnLine = (value: unknown): GrnLine => {
  const record = asRecord(value);
  const item = asRecord(record.item);
  const unitOption = asRecord(record.itemUnitOption || record.item_unit_option);
  return {
    id: str(record.id),
    itemName: str(
      record.itemName || record.item_name || item.name || item.item_name,
      "Unnamed item"
    ),
    itemCode: str(record.itemCode || record.item_code || item.code || item.item_code),
    unitLabel: str(
      record.unitName ||
        record.unit_name ||
        unitOption.displayLabel ||
        unitOption.display_label ||
        unitOption.optionLabel ||
        unitOption.option_label,
      "unit"
    ),
    expectedQty: num(record.loadListQty || record.load_list_qty),
    expectedBaseQty: num(
      record.expectedBaseQty ||
        record.expected_base_qty ||
        record.loadListQty ||
        record.load_list_qty
    ),
    receivedQty: num(record.receivedQty || record.received_qty),
    damagedQty: num(record.damagedQty || record.damaged_qty),
    boxCount: num(record.numBoxes || record.num_boxes),
    notes: maybeStr(record.notes),
  };
};

const normalizeGrn = (value: unknown): GrnDetail => {
  const record = asRecord(value);
  return {
    id: str(record.id),
    grnNumber: str(record.grnNumber || record.grn_number),
    status: str(record.status, "unknown"),
    warehouseId: maybeStr(record.warehouseId || record.warehouse_id),
    receivingDate: maybeStr(record.receivingDate || record.receiving_date),
    deliveryDate: maybeStr(record.deliveryDate || record.delivery_date),
    items: asArray(record.items).map(normalizeGrnLine),
  };
};

const normalizeReceivingLine = (value: unknown): ReceivingLine => {
  const record = asRecord(value);
  const item = firstRecord(record.item || record.items);
  const request = firstRecord(record.stock_requests);
  const sourceWarehouse = firstRecord(record.fulfilling_warehouse);
  const unitOption = firstRecord(
    record.itemUnitOption || record.item_unit_option || record.item_unit_options
  );
  const latestActiveScan = asArray(
    record.deliveryNoteItemReceivingScans || record.delivery_note_item_receiving_scans
  ).reduce<{ id: string; timestamp: string } | null>((latest, value) => {
    const scan = asRecord(value);
    const id = str(scan.id);
    const voidedAt = maybeStr(scan.voidedAt || scan.voided_at);
    if (!id || voidedAt) return latest;

    const timestamp = str(scan.scannedAt || scan.scanned_at || scan.createdAt || scan.created_at);
    if (
      !latest ||
      timestamp > latest.timestamp ||
      (timestamp === latest.timestamp && id > latest.id)
    ) {
      return { id, timestamp };
    }

    return latest;
  }, null);
  const unitOptionUnit = firstRecord(unitOption.units_of_measure);
  const unit = firstRecord(record.unit || record.units_of_measure);
  const allocatedQty = num(
    record.dispatchedQty ??
      record.dispatched_qty ??
      record.allocatedQty ??
      record.allocated_qty ??
      record.quantity
  );
  const receivedQty = num(record.receivedQty || record.received_qty || record.receivedQuantity);
  const varianceQty = num(
    record.receivingVarianceQty || record.receiving_variance_qty,
    receivedQty - allocatedQty
  );

  return {
    id: str(record.id || record.delivery_note_item_id),
    itemId: str(record.itemId || record.item_id || item.id),
    itemUnitOptionId: maybeStr(
      record.itemUnitOptionId || record.item_unit_option_id || unitOption.id
    ),
    requestCode: maybeStr(request.request_code),
    sourceWarehouseCode: maybeStr(sourceWarehouse.warehouse_code),
    name: str(record.itemName || record.item_name || item.item_name || item.name, "Unnamed item"),
    code: str(record.itemCode || record.item_code || item.item_code || item.code),
    barcode: maybeStr(record.barcode || unitOption.barcode),
    suggestedBatchLocationSku: maybeStr(
      record.suggestedBatchLocationSku || record.suggested_batch_location_sku
    ),
    uom: str(
      record.uomLabel ||
        record.uom_label ||
        record.uomSymbol ||
        record.uom_symbol ||
        unitOption.option_label ||
        unitOptionUnit.symbol ||
        unitOptionUnit.name ||
        unit.symbol ||
        unit.name,
      "unit"
    ),
    allocatedQty,
    receivedQty,
    varianceQty,
    receivingStatus: str(
      record.receivingStatus || record.receiving_status,
      varianceQty === 0 ? "exact" : varianceQty < 0 ? "short" : "over"
    ),
    latestActiveScanId: latestActiveScan?.id || null,
  };
};

const extractDeliveryItems = (record: Record<string, unknown>) =>
  asArray(record.items || record.deliveryNoteItems || record.delivery_note_items)
    .filter((line) => asRecord(line).is_voided !== true)
    .map(normalizeReceivingLine);

const normalizeDeliveryNote = (value: unknown): DeliveryNoteSummary => {
  const record = asRecord(value);
  const items = extractDeliveryItems(record);
  const totalQty =
    num(record.totalQty || record.total_qty || record.allocatedQty || record.allocated_qty) ||
    items.reduce((sum, item) => sum + item.allocatedQty, 0);
  const receivedQty =
    num(record.receivedQty || record.received_qty || record.receivedQuantity) ||
    items.reduce((sum, item) => sum + item.receivedQty, 0);

  return {
    id: str(record.id),
    code: str(record.dnNo || record.dn_no || record.code),
    status: str(record.status, "unknown"),
    fulfillmentMode: str(record.fulfillmentMode || record.fulfillment_mode, "Warehouse Transfer"),
    dispatchedAt: maybeStr(record.dispatchedAt || record.dispatched_at),
    receivingStartedAt: maybeStr(record.receivingStartedAt || record.receiving_started_at),
    receivedQty,
    totalQty,
  };
};

const UNEXPECTED_ITEM_STATUSES = new Set<string>(["pending_review", "accepted", "resolved"]);

const isUnexpectedItemStatus = (value: string): value is ReceivingUnexpectedItemStatus =>
  UNEXPECTED_ITEM_STATUSES.has(value);

// Each unexpected scan is its own exception row; group them per item, unit and review status.
// Rejected exceptions were not received, so they are left out.
const normalizeUnexpectedItems = (value: unknown): ReceivingUnexpectedItem[] => {
  const groups = new Map<string, ReceivingUnexpectedItem>();
  const latestScannedAtByKey = new Map<string, string>();
  for (const entry of asArray(value)) {
    const record = asRecord(entry);
    const status = str(record.status);
    if (!isUnexpectedItemStatus(status)) continue;

    const itemId = str(record.item_id);
    const itemUnitOptionId = maybeStr(record.item_unit_option_id);
    const key = `${itemId}:${itemUnitOptionId ?? ""}:${status}`;
    const exceptionId = str(record.id);
    const scannedQty = num(record.accepted_qty);
    const scannedAt = str(record.scanned_at);
    const existing = groups.get(key);
    if (existing) {
      existing.scannedQty += scannedQty;
      existing.exceptionIds.push(exceptionId);
      const latestScannedAt = latestScannedAtByKey.get(key) ?? "";
      if (
        scannedAt > latestScannedAt ||
        (scannedAt === latestScannedAt && exceptionId > existing.latestExceptionId)
      ) {
        existing.latestExceptionId = exceptionId;
        latestScannedAtByKey.set(key, scannedAt);
      }
      continue;
    }

    const item = firstRecord(record.items);
    const unitOption = firstRecord(record.item_unit_options);
    const unitOptionUnit = firstRecord(unitOption.units_of_measure);
    const unit = firstRecord(record.units_of_measure);
    groups.set(key, {
      itemId,
      itemUnitOptionId,
      name: str(item.item_name, "Unnamed item"),
      code: str(item.item_code),
      uom: str(
        unitOption.option_label || unitOptionUnit.symbol || unit.symbol || unit.name,
        "unit"
      ),
      status,
      scannedQty,
      exceptionIds: [exceptionId],
      latestExceptionId: exceptionId,
    });
    latestScannedAtByKey.set(key, scannedAt);
  }
  return Array.from(groups.values());
};

const normalizeDeliveryDetail = (value: unknown): DeliveryNoteDetail => {
  const record = asRecord(value);
  const summary = normalizeDeliveryNote(record);
  return {
    ...summary,
    sourceBusinessUnitName: maybeStr(asRecord(record.fulfilling_business_unit).name),
    notes: maybeStr(record.notes),
    items: extractDeliveryItems(record),
    unexpectedItems: normalizeUnexpectedItems(record.delivery_note_receiving_exceptions),
  };
};

const normalizeReceivingScanResult = (value: unknown): RecordDeliveryNoteReceivingScanResult => {
  const record = asRecord(value);
  return {
    type: str(record.type),
    scanId: maybeStr(record.scanId || record.scan_id),
    exceptionId: maybeStr(record.exceptionId || record.exception_id),
    deliveryNoteItemId: maybeStr(record.deliveryNoteItemId || record.delivery_note_item_id),
    isUnexpected: record.isUnexpected === true || record.is_unexpected === true,
    isOverReceived: record.isOverReceived === true || record.is_over_received === true,
  };
};

export const RECEIVING_INBOX_PAGE_SIZE = 20;

const RECEIVING_INBOX_STAGES: ReceivingInboxStage[] = [
  "ready",
  "in_progress",
  "expected",
  "awaiting_approval",
  "completed",
];

const asInboxStage = (value: unknown): ReceivingInboxStage | null =>
  RECEIVING_INBOX_STAGES.find((stage) => stage === value) ?? null;

const asInboxKind = (value: unknown): ReceivingInboxDocumentKind | null =>
  value === "load_list" || value === "delivery_note" ? value : null;

const maybeNum = (value: unknown): number | null =>
  value === null || value === undefined ? null : num(value);

const normalizeInboxRow = (value: unknown): ReceivingInboxRow | null => {
  const record = asRecord(value);
  const kind = asInboxKind(record.kind);
  const stage = asInboxStage(record.stage);
  const id = str(record.id);
  if (!kind || !stage || !id) return null;

  return {
    kind,
    id,
    code: str(record.code, "-"),
    counterpartyName: maybeStr(record.counterpartyName),
    status: str(record.status, "unknown"),
    stage,
    expectedAt: maybeStr(record.expectedAt),
    completedAt: maybeStr(record.completedAt),
    lineCount: num(record.lineCount),
    doneQty: maybeNum(record.doneQty),
    totalQty: maybeNum(record.totalQty),
  };
};

const normalizeInboxStageCount = (value: unknown): ReceivingInboxStageCount | null => {
  const record = asRecord(value);
  const kind = asInboxKind(record.kind);
  const stage = asInboxStage(record.stage);
  if (!kind || !stage) return null;
  return { kind, stage, count: num(record.count) };
};

export const listReceivingInbox = async ({
  stage,
  kind,
  search,
  page,
}: {
  stage: ReceivingInboxStageFilter;
  kind: ReceivingInboxKindFilter;
  search: string;
  page: number;
}): Promise<ReceivingInboxPage> => {
  const response = asRecord(
    await apiRequest<unknown>("/api/mobile/receiving/inbox", {
      query: { stage, kind, search, page, limit: RECEIVING_INBOX_PAGE_SIZE },
    })
  );
  const access = asRecord(response.access);
  const pagination = asRecord(response.pagination);

  return {
    rows: asArray(response.data)
      .map(normalizeInboxRow)
      .filter((row): row is ReceivingInboxRow => row !== null),
    stageCounts: asArray(response.stageCounts)
      .map(normalizeInboxStageCount)
      .filter((count): count is ReceivingInboxStageCount => count !== null),
    access: {
      loadLists: access.loadLists === true,
      deliveryNotes: access.deliveryNotes === true,
    },
    page: num(pagination.page, page),
    totalPages: num(pagination.totalPages),
    total: num(pagination.total),
  };
};

export const getLoadListReceiving = async (
  id: string,
  includeGrn: boolean
): Promise<LoadListReceivingDetail> => {
  const response = asRecord(
    await apiRequest<unknown>(`/api/load-lists/${id}/receiving-detail`, {
      query: { includeGrn },
    })
  );

  return {
    loadList: normalizeLoadListDetail(response.loadList),
    grn: includeGrn && response.grn ? normalizeGrn(response.grn) : null,
  };
};

export const updateGrnReceiving = async (
  id: string,
  data: UpdateGrnReceivingPayload
): Promise<GrnDetail> => {
  const response = asRecord(
    await apiRequest<unknown>(`/api/grns/${id}`, {
      method: "PUT",
      body: data,
    })
  );
  return normalizeGrn(response.grn);
};

export const startGrnReceiving = (id: string) =>
  apiRequest<unknown>(`/api/grns/${id}/start-receiving`, {
    method: "POST",
  });

export const pauseGrnReceiving = (id: string) =>
  apiRequest<unknown>(`/api/grns/${id}/pause-receiving`, {
    method: "POST",
  });

export const submitGrnReceiving = async (
  id: string,
  data: SubmitGrnReceivingPayload
): Promise<GrnDetail> => {
  const response = asRecord(
    await apiRequest<unknown>(`/api/grns/${id}/submit`, {
      method: "POST",
      body: data,
    })
  );
  return normalizeGrn(response.grn);
};

export const getDeliveryNote = async (id: string) => {
  const response = await apiRequest<ListResponse | unknown>(`/api/delivery-notes/${id}`, {
    query: { receivingOnly: true },
  });
  return normalizeDeliveryDetail(asRecord(response).data || response);
};

export const listReceivingWarehouses = async () => {
  const response = await apiRequest<ListResponse>("/api/lookups/warehouses", {
    query: {
      scope: "current_business_unit",
      page: 1,
      limit: 50,
    },
  });
  return asArray(response.data).map((row) => {
    const record = asRecord(row);
    return {
      id: str(record.id),
      code: str(record.code),
      name: str(record.name),
    };
  });
};

export const startReceiving = (id: string, receivingWarehouseId: string) =>
  apiRequest<{ data?: unknown }>(`/api/delivery-notes/${id}/start-receiving`, {
    method: "POST",
    body: { receivingWarehouseId },
  });

export const recordDeliveryNoteReceivingScan = async (
  id: string,
  data: RecordDeliveryNoteReceivingScanPayload
) => {
  const response = await apiRequest<{ result?: unknown; deliveryNote?: unknown }>(
    `/api/delivery-notes/${id}/receiving-scans`,
    {
      method: "POST",
      body: data,
    }
  );

  return {
    result: normalizeReceivingScanResult(response.result),
    deliveryNote: normalizeDeliveryDetail(response.deliveryNote),
  };
};

export const resolveDeliveryNoteReceivingItem = async (
  id: string,
  data: RecordDeliveryNoteReceivingScanPayload
): Promise<ResolvedDeliveryNoteReceivingItem> => {
  const response = await apiRequest<{ data: ResolvedDeliveryNoteReceivingItem }>(
    `/api/delivery-notes/${id}/resolve-receiving-item`,
    { method: "POST", body: data }
  );
  return response.data;
};

export const voidDeliveryNoteReceivingScan = async (id: string, scanId: string) => {
  const response = await apiRequest<unknown>(
    `/api/delivery-notes/${id}/receiving-scans/${scanId}/void`,
    {
      method: "POST",
      body: { reason: "Removed from mobile receiving count" },
    }
  );

  return normalizeDeliveryDetail(asRecord(response).data || response);
};

export const voidDeliveryNoteReceivingException = async (id: string, exceptionId: string) => {
  const response = await apiRequest<unknown>(
    `/api/delivery-notes/${id}/receiving-exceptions/${exceptionId}/void`,
    {
      method: "POST",
      body: { reason: "Removed from mobile receiving count" },
    }
  );

  return normalizeDeliveryDetail(asRecord(response).data || response);
};

export const submitReceiving = async (id: string, data: SubmitDeliveryNoteReceivingPayload) => {
  const response = await apiRequest<unknown>(`/api/delivery-notes/${id}/submit-receiving`, {
    method: "POST",
    body: data,
  });

  return normalizeDeliveryDetail(asRecord(response).data || response);
};
