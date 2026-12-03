import type {
  LoadList,
  LoadListDetail,
  CreateLoadListRequest,
  UpdateLoadListRequest,
  LoadListFilters,
  LoadListsResponse,
  LoadListScheduleFilters,
  LoadListScheduleResponse,
  UpdateLoadListStatusRequest,
  UpdateLoadListTransitDetailsRequest,
  LoadListSRLink,
  CreateLoadListSRLinkRequest,
  EligibleLoadListRequisitionItemFilters,
  EligibleLoadListRequisitionItemsResponse,
} from "@/types/load-list";
import { apiClient } from "@/lib/api";
import { LOAD_LIST_SCHEDULE_LIMIT_PARAMS } from "@/lib/load-lists/schedule-groups";
import { LOAD_LIST_SCHEDULE_GROUPS } from "@/types/load-list";

const API_BASE = "/api/load-lists";

export const loadListsApi = {
  getLoadLists: async (filters?: LoadListFilters): Promise<LoadListsResponse> => {
    const params = new URLSearchParams();
    if (filters?.search) params.append("search", filters.search);
    if (filters?.status && filters.status !== "all") params.append("status", filters.status);
    if (filters?.supplierId) params.append("supplierId", filters.supplierId);
    if (filters?.destinationBusinessUnitId) {
      params.append("destinationBusinessUnitId", filters.destinationBusinessUnitId);
    }
    if (filters?.dateFrom) params.append("startDate", filters.dateFrom);
    if (filters?.dateTo) params.append("endDate", filters.dateTo);
    if (filters?.page) params.append("page", filters.page.toString());
    if (filters?.limit) params.append("limit", filters.limit.toString());
    if (filters?.includeStatusSummary) params.append("includeStatusSummary", "true");

    return apiClient.get<LoadListsResponse>(`${API_BASE}?${params.toString()}`);
  },

  getLoadListSchedule: async (
    filters: LoadListScheduleFilters
  ): Promise<LoadListScheduleResponse> => {
    const params = new URLSearchParams({ view: "schedule" });
    if (filters.search) params.append("search", filters.search);
    if (filters.status && filters.status !== "all") params.append("status", filters.status);
    if (filters.supplierId) params.append("supplierId", filters.supplierId);
    if (filters.destinationBusinessUnitId) {
      params.append("destinationBusinessUnitId", filters.destinationBusinessUnitId);
    }
    for (const group of LOAD_LIST_SCHEDULE_GROUPS) {
      params.append(LOAD_LIST_SCHEDULE_LIMIT_PARAMS[group], filters.groupLimits[group].toString());
    }

    return apiClient.get<LoadListScheduleResponse>(`${API_BASE}?${params.toString()}`);
  },

  getLoadList: async (id: string): Promise<LoadListDetail> => {
    return apiClient.get<LoadListDetail>(`${API_BASE}/${id}`);
  },

  createLoadList: async (data: CreateLoadListRequest): Promise<LoadList> => {
    return apiClient.post<LoadList>(API_BASE, data);
  },

  updateLoadList: async (id: string, data: UpdateLoadListRequest): Promise<LoadList> => {
    return apiClient.put<LoadList>(`${API_BASE}/${id}`, data);
  },

  deleteLoadList: async (id: string): Promise<void> => {
    await apiClient.delete(`${API_BASE}/${id}`);
  },

  updateLoadListStatus: async (
    id: string,
    data: UpdateLoadListStatusRequest
  ): Promise<{ id: string; llNumber: string; status: string; message: string }> => {
    return apiClient.patch<{ id: string; llNumber: string; status: string; message: string }>(
      `${API_BASE}/${id}/status`,
      data
    );
  },

  updateLoadListTransitDetails: async (
    id: string,
    data: UpdateLoadListTransitDetailsRequest
  ): Promise<{ id: string; llNumber: string }> => {
    return apiClient.patch<{ id: string; llNumber: string }>(
      `${API_BASE}/${id}/transit-details`,
      data
    );
  },

  linkSRsToLoadList: async (
    id: string,
    data: CreateLoadListSRLinkRequest
  ): Promise<{ message: string; linksCreated: number }> => {
    return apiClient.post<{ message: string; linksCreated: number }>(
      `${API_BASE}/${id}/link-requisitions`,
      data
    );
  },

  getLoadListSRLinks: async (id: string): Promise<{ data: LoadListSRLink[] }> => {
    return apiClient.get<{ data: LoadListSRLink[] }>(`${API_BASE}/${id}/link-requisitions`);
  },

  getEligibleRequisitionItems: async (
    id: string,
    filters?: EligibleLoadListRequisitionItemFilters
  ): Promise<EligibleLoadListRequisitionItemsResponse> => {
    const params = new URLSearchParams();
    if (filters?.search) params.set("search", filters.search);
    if (filters?.loadListItemId) params.set("loadListItemId", filters.loadListItemId);
    if (filters?.page) params.set("page", filters.page.toString());
    if (filters?.limit) params.set("limit", filters.limit.toString());
    return apiClient.get<EligibleLoadListRequisitionItemsResponse>(
      `${API_BASE}/${id}/eligible-requisition-items?${params.toString()}`
    );
  },

  removeLoadListSRLink: async (id: string, linkId: string): Promise<{ message: string }> => {
    const params = new URLSearchParams({ link_id: linkId });
    return apiClient.delete<{ message: string }>(
      `${API_BASE}/${id}/link-requisitions?${params.toString()}`
    );
  },
};
