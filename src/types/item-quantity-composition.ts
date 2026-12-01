import type { ItemStockPagination } from "@/types/inventory-location";

export type ItemQuantityType = "on_hand" | "available";

export type ItemQuantityCompositionRow = {
  id: string;
  rowType: "batch" | "pending_putaway" | "unassigned" | "reservation_adjustment";
  warehouseId: string;
  warehouseCode: string;
  warehouseName: string;
  locationId: string | null;
  locationCode: string | null;
  locationName: string | null;
  /** Address built from location names. Null for paths with no names or no assigned location. */
  locationPath: string | null;
  batchId: string | null;
  batchCode: string | null;
  quantity: number;
  /** Reserved quantity of a batch row; null for rows without a batch identity. */
  reservedQuantity: number | null;
  /** Full-scope subtotal of this row's warehouse, including rows on other pages. */
  warehouseQuantity: number;
  /** Full-scope subtotal of this row's location (or unassigned group) in its warehouse. */
  locationQuantity: number;
  receivedAt: string | null;
  expirationDate: string | null;
};

export type ItemQuantityCompositionSummary = {
  totalQuantity: number;
  /** Available = onHandQuantity - reservedQuantity - pendingPutawayQuantity. */
  onHandQuantity: number;
  reservedQuantity: number;
  pendingPutawayQuantity: number;
  unitCode: string;
};

export type ItemQuantityCompositionResponse = {
  data: ItemQuantityCompositionRow[];
  summary: ItemQuantityCompositionSummary;
  pagination: ItemStockPagination;
};
