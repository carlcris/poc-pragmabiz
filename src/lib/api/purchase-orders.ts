import type {
  PurchaseOrder,
  CreatePurchaseOrderRequest,
  UpdatePurchaseOrderRequest,
  PurchaseOrderFilters,
  PurchaseOrdersResponse,
  SavePurchaseOrderResponse,
} from "@/types/purchase-order";

const API_BASE = "/api/purchase-orders";

export const purchaseOrdersApi = {
  getPurchaseOrders: async (filters?: PurchaseOrderFilters): Promise<PurchaseOrdersResponse> => {
    const params = new URLSearchParams();
    if (filters?.search) params.append("search", filters.search);
    if (filters?.status && filters.status !== "all") params.append("status", filters.status);
    if (filters?.supplierId) params.append("supplier_id", filters.supplierId);
    if (filters?.dateFrom) params.append("from_date", filters.dateFrom);
    if (filters?.dateTo) params.append("to_date", filters.dateTo);
    if (filters?.page) params.append("page", filters.page.toString());
    if (filters?.limit) params.append("limit", filters.limit.toString());

    const response = await fetch(`${API_BASE}?${params.toString()}`);
    if (!response.ok) throw new Error("Failed to fetch purchase orders");
    return response.json();
  },

  getPurchaseOrder: async (id: string): Promise<PurchaseOrder> => {
    const response = await fetch(`${API_BASE}/${id}`);
    if (!response.ok) throw new Error("Failed to fetch purchase order");
    return response.json();
  },

  createPurchaseOrder: async (
    data: CreatePurchaseOrderRequest
  ): Promise<SavePurchaseOrderResponse> => {
    const response = await fetch(API_BASE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      throw new Error("Failed to create purchase order", {
        cause: await response.json().catch(() => null),
      });
    }
    return response.json();
  },

  updatePurchaseOrder: async (
    id: string,
    data: UpdatePurchaseOrderRequest
  ): Promise<SavePurchaseOrderResponse> => {
    const response = await fetch(`${API_BASE}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      throw new Error("Failed to update purchase order", {
        cause: await response.json().catch(() => null),
      });
    }
    return response.json();
  },

  deletePurchaseOrder: async (id: string): Promise<void> => {
    const response = await fetch(`${API_BASE}/${id}`, {
      method: "DELETE",
    });
    if (!response.ok) throw new Error("Failed to delete purchase order");
  },

  submitPurchaseOrder: async (id: string): Promise<void> => {
    const response = await fetch(`${API_BASE}/${id}/submit`, {
      method: "POST",
    });
    if (!response.ok) throw new Error("Failed to submit purchase order");
  },

  approvePurchaseOrder: async (id: string): Promise<void> => {
    const response = await fetch(`${API_BASE}/${id}/approve`, {
      method: "POST",
    });
    if (!response.ok) throw new Error("Failed to approve purchase order");
  },

  cancelPurchaseOrder: async (id: string): Promise<void> => {
    const response = await fetch(`${API_BASE}/${id}/cancel`, {
      method: "POST",
    });
    if (!response.ok) throw new Error("Failed to cancel purchase order");
  },

  completePurchaseOrder: async (id: string): Promise<void> => {
    const response = await fetch(`${API_BASE}/${id}/complete`, {
      method: "POST",
    });
    if (!response.ok) throw new Error("Failed to complete purchase order");
  },
};
