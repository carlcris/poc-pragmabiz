import type { ItemUnitOption } from "@/types/item";

export const LOAD_LIST_STATUSES = [
  "draft",
  "confirmed",
  "in_transit",
  "arrived",
  "receiving",
  "pending_approval",
  "received",
  "cancelled",
] as const;

export type LoadListStatus = (typeof LOAD_LIST_STATUSES)[number];

export type LoadListItem = {
  id: string;
  loadListId: string;
  itemId: string;
  itemUnitOptionId?: string | null;
  uomId?: string;
  uomCode?: string;
  itemUnitOption?: ItemUnitOption | null;
  unitName: string;
  qtyPerUnit: number;
  item?: {
    id: string;
    code: string;
    name: string;
  };
  loadListQty: number;
  unitPrice: number | null;
  totalPrice: number | null;
  notes?: string;
};

export type LoadListCapabilities = {
  canViewTotalAmount: boolean;
  canViewUnitPrice: boolean;
  canLinkStockRequisitions: boolean;
  canMarkInTransit: boolean;
  canMarkArrived: boolean;
};

export type LoadList = {
  id: string;
  llNumber: string;
  supplierLlNumber?: string;
  companyId: string;
  sourceBusinessUnitId: string;
  sourceBusinessUnit?: {
    id: string;
    name: string;
    code: string;
  } | null;
  destinationBusinessUnitId: string;
  destinationBusinessUnit?: {
    id: string;
    name: string;
    code: string;
  } | null;
  supplierId: string;
  supplier?: {
    id: string;
    name: string;
    code: string;
    contactPerson?: string;
    email?: string;
    phone?: string;
  } | null;
  isSourceBusinessUnit: boolean;
  isTargetBusinessUnit: boolean;
  containerNumber?: string;
  sealNumber?: string;
  batchNumber?: string;
  linerName?: string;
  estimatedArrivalDate?: string;
  actualArrivalDate?: string;
  loadDate?: string;
  status: LoadListStatus;
  currency: string | null;
  totalAmount?: number | null;
  notes?: string;
  items: LoadListItem[];
  capabilities?: LoadListCapabilities;
  createdBy: string;
  createdByUser?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  } | null;
  receivedBy?: string;
  receivedByUser?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  } | null;
  approvedBy?: string;
  approvedByUser?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  } | null;
  receivedDate?: string;
  approvedDate?: string;
  createdAt: string;
  updatedAt: string;
  updatedBy?: string;
  deletedAt?: string;
};

export type LoadListDetail = Omit<LoadList, "items"> & {
  items: (LoadListItem & { isLinkedToStockRequisition: boolean })[];
};

export type CreateLoadListRequest = {
  supplierId: string;
  destinationBusinessUnitId: string;
  supplierLlNumber?: string;
  containerNumber?: string;
  sealNumber?: string;
  batchNumber?: string;
  loadDate?: string;
  currency?: string | null;
  notes?: string;
  items: {
    itemId: string;
    itemUnitOptionId?: string;
    uomId?: string;
    loadListQty: number;
    unitPrice: number;
    notes?: string;
  }[];
};

export type UpdateLoadListRequest = Omit<CreateLoadListRequest, "destinationBusinessUnitId">;

export type UpdateLoadListStatusRequest = {
  status: LoadListStatus;
  estimatedArrivalDate?: string;
  linerName?: string;
};

export type UpdateLoadListTransitDetailsRequest = {
  linerName?: string | null;
  estimatedArrivalDate?: string | null;
};

export const LOAD_LIST_TRANSIT_DETAILS_ERROR_CODES = [
  "INVALID_LOAD_LIST_TRANSIT_DETAILS",
  "LOAD_LIST_TRANSIT_DETAILS_SCOPE_REQUIRED",
  "LOAD_LIST_TRANSIT_DETAILS_FORBIDDEN",
  "LOAD_LIST_TRANSIT_DETAILS_UNAVAILABLE",
] as const;

export type LoadListTransitDetailsErrorCode =
  (typeof LOAD_LIST_TRANSIT_DETAILS_ERROR_CODES)[number];

export type LoadListFilters = {
  search?: string;
  status?: LoadListStatus | "all";
  supplierId?: string;
  destinationBusinessUnitId?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
  includeStatusSummary?: boolean;
};

export type LoadListStatusSummary = {
  /** Business date the late count is measured against (YYYY-MM-DD). */
  asOfDate: string;
  total: number;
  lateCount: number;
  counts: Record<LoadListStatus, number>;
};

/** Arrival groups of the Load Lists schedule view, in display order. */
export const LOAD_LIST_SCHEDULE_GROUPS = [
  "past_eta",
  "unscheduled",
  "upcoming",
  "arrived",
] as const;

export type LoadListScheduleGroupKey = (typeof LOAD_LIST_SCHEDULE_GROUPS)[number];

export type LoadListScheduleGroupLimits = Record<LoadListScheduleGroupKey, number>;

export type LoadListScheduleFilters = {
  search?: string;
  status?: LoadListStatus | "all";
  supplierId?: string;
  destinationBusinessUnitId?: string;
  groupLimits: LoadListScheduleGroupLimits;
};

export type LoadListScheduleGroup = {
  data: LoadList[];
  total: number;
  limit: number;
};

export type LoadListScheduleResponse = {
  groups: Record<LoadListScheduleGroupKey, LoadListScheduleGroup>;
  capabilities?: LoadListCapabilities;
  statusSummary: LoadListStatusSummary;
};

export type LoadListsResponse = {
  data: LoadList[];
  capabilities?: LoadListCapabilities;
  statusSummary?: LoadListStatusSummary;
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

// SR to LL Linking types
export const LOAD_LIST_LINK_ERROR_CODES = [
  "LOAD_LIST_LINK_PACK_MISMATCH",
  "LOAD_LIST_LINK_STATUS_CONFLICT",
  "LOAD_LIST_ITEMS_NOT_FOUND",
] as const;

export type LoadListLinkErrorCode = (typeof LOAD_LIST_LINK_ERROR_CODES)[number];

export type LoadListSRLink = {
  id: string;
  fulfilledQty: number;
  loadListItem: {
    id: string;
    loadListQty: number;
    itemUnitOptionId: string | null;
    unitName: string;
    qtyPerUnit: number;
    item: {
      id: string;
      code: string;
      name: string;
    };
  };
  srItem: {
    id: string;
    itemUnitOptionId: string | null;
    unitName: string | null;
    qtyPerUnit: number | null;
    requestedQty: number;
    fulfilledQty: number;
    item?: {
      id: string;
      code: string;
      name: string;
    };
    sr: {
      id: string;
      srNumber: string;
      requisitionDate: string;
      status: string;
    };
  };
};

export type CreateLoadListSRLinkRequest = {
  links: {
    loadListItemId: string;
    srItemId: string;
    fulfilledQty: number;
  }[];
};

export type EligibleLoadListRequisitionItem = {
  id: string;
  stockRequisitionId: string;
  stockRequisitionNumber: string;
  stockRequisitionStatus: "submitted" | "partially_fulfilled";
  requisitionDate: string;
  itemId: string;
  itemCode: string;
  itemName: string;
  itemUnitOptionId: string | null;
  unitName: string | null;
  qtyPerUnit: number | null;
  requestedQty: number;
  fulfilledQty: number;
  outstandingQty: number;
};

export type EligibleLoadListRequisitionItemFilters = {
  search?: string;
  loadListItemId?: string;
  page?: number;
  limit?: number;
};

export type EligibleLoadListRequisitionItemsResponse = {
  data: EligibleLoadListRequisitionItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};
