export type VanItemOption = {
  itemId: string;
  itemCode: string;
  itemName: string;
  unitPrice: number;
  availableStock: number;
  uomId: string;
  uomName: string;
  categoryName?: string;
};

export type VanItemsResponse = {
  data: VanItemOption[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};

export type VanAdjustmentItemOption = VanItemOption & {
  currentStock: number;
  unitCost: number;
};

export type VanAdjustmentItemsResponse = Omit<VanItemsResponse, "data"> & {
  data: VanAdjustmentItemOption[];
};
